(() => {
  const generic = [
    "ins.adsbygoogle",
    '[id^="div-gpt-ad"]',
    "[data-ad-slot]",
    "[data-ad-client]",
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    ".ad-banner",
    ".advertisement-banner",
    '[aria-label="Advertisement"]',
    '[aria-label="advertisement"]',
  ];
  const youtube = [
    "ytd-ad-slot-renderer",
    "ytd-display-ad-renderer",
    "ytd-promoted-sparkles-web-renderer",
    "ytd-promoted-video-renderer",
    "ytd-in-feed-ad-layout-renderer",
    "ytd-banner-promo-renderer",
    ".ytp-ad-overlay-container",
  ];
  const isYoutube =
    location.hostname === "youtube.com" ||
    location.hostname.endsWith(".youtube.com");
  let active = false,
    assist = false,
    privacy = false,
    sheet,
    observer,
    timer,
    pending = new Set(),
    overflow = false,
    flushTimer,
    delta = 0,
    revision = 0;
  let selectors = generic.join(",");
  const seen = new WeakSet();
  let skipCounts = new WeakMap();
  let adWasActive = false;
  const report = () => {
    const count = delta;
    delta = 0;
    flushTimer = null;
    for (let remaining = count; remaining > 0; remaining -= 10000)
      chrome.runtime
        .sendMessage({ type: "hidden", count: Math.min(remaining, 10000) })
        .catch(() => {});
  };
  function countElement(el) {
    if (seen.has(el) || !el.isConnected || el.closest("template")) return;
    // Count a container once, not nested ad markup twice.
    if (el.parentElement?.closest(selectors)) return;
    seen.add(el);
    delta++;
    if (!flushTimer) flushTimer = setTimeout(report, 800);
  }
  function scan(root) {
    if (root.nodeType === 1 && root.matches(selectors)) countElement(root);
    root.querySelectorAll?.(selectors).forEach(countElement);
  }
  function skipAvailable() {
    if (!assist || !isYoutube) return;
    const player = document.querySelector("#movie_player.ad-showing");
    if (!player) {
      if (adWasActive) skipCounts = new WeakMap();
      adWasActive = false;
      return;
    }
    adWasActive = true;
    for (const button of player.querySelectorAll(
      ".ytp-ad-skip-button,.ytp-skip-ad-button,.ytp-ad-skip-button-modern",
    )) {
      const count = skipCounts.get(button) || 0;
      if (count < 3 && !button.disabled && button.getClientRects().length) {
        skipCounts.set(button, count + 1);
        button.click();
      }
    }
  }
  function flush() {
    timer = null;
    if (!active) return;
    if (overflow) {
      scan(document);
      overflow = false;
    } else for (const root of pending) if (root.isConnected) scan(root);
    pending.clear();
    skipAvailable();
  }
  function observe() {
    observer = new MutationObserver((records) => {
      for (const record of records) {
        const nodes =
          record.type === "attributes" ? [record.target] : record.addedNodes;
        for (const node of nodes)
          if (node.nodeType === 1) {
            if (overflow) continue;
            let covered = false;
            for (const queued of pending) {
              if (queued === node || queued.contains(node)) {
                covered = true;
                break;
              }
            }
            if (covered) continue;
            for (const queued of pending)
              if (node.contains(queued)) pending.delete(queued);
            if (pending.size < 150) pending.add(node);
            else {
              overflow = true;
              pending.clear();
            }
          }
      }
      if (!timer && (pending.size || overflow)) timer = setTimeout(flush, 200);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "id",
        "data-ad-slot",
        "data-ad-client",
        "aria-label",
      ],
    });
  }
  async function update() {
    const version = ++revision;
    try {
      const res = await chrome.runtime.sendMessage({ type: "page-state" });
      if (!res?.ok || version !== revision) return;
      privacy = res.value.privacy;
      document.dispatchEvent(
        new CustomEvent("hush:privacy-state", {
          detail: privacy ? "on" : "off",
        }),
      );
      const next = res.value.active && res.value.cosmetic;
      assist = res.value.youtube;
      const nextSelectors = [
        ...generic,
        ...(isYoutube && assist ? youtube : []),
      ].join(",");
      observer?.disconnect();
      observer = null;
      clearTimeout(timer);
      timer = null;
      pending.clear();
      overflow = false;
      active = next;
      selectors = nextSelectors;
      if (active) {
        if (!sheet) {
          sheet = document.createElement("style");
          sheet.dataset.hush = "cosmetic";
          (document.head || document.documentElement).append(sheet);
        }
        sheet.textContent = selectors + "{display:none!important}";
        scan(document);
        skipAvailable();
        observe();
      } else {
        sheet?.remove();
        sheet = null;
        clearTimeout(flushTimer);
        flushTimer = null;
        delta = 0;
      }
    } catch {
      /* Context invalidated by extension update. */
    }
  }
  // Page-observed signals are advisory, not trusted evidence of every request.
  const signalTimes = new Map();
  document.addEventListener("hush:permission-attempt", (e) => {
    if (!privacy) return;
    if (
      !["geolocation", "camera", "microphone", "notifications"].includes(
        e.detail,
      )
    )
      return;
    const now = Date.now();
    if (now - (signalTimes.get(e.detail) || 0) < 5000) return;
    signalTimes.set(e.detail, now);
    chrome.runtime
      .sendMessage({ type: "permission-attempt", kind: e.detail })
      .catch(() => {});
  });
  let toast, toastTimer;
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (
      sender.id !== chrome.runtime.id ||
      msg?.type !== "privacy-notice" ||
      window !== window.top
    )
      return;
    toast?.remove();
    clearTimeout(toastTimer);
    toast = document.createElement("div");
    const root = toast.attachShadow({ mode: "closed" });
    const box = document.createElement("div");
    box.setAttribute("role", "status");
    box.textContent = `Hush Privacy Guard · ${msg.kind} request observed on ${msg.host}. Guard is set to deny access.`;
    box.style.cssText =
      "font:13px/1.5 system-ui;color:#f3f4f5;background:#151719;border:1px solid #52685c;border-radius:12px;padding:14px 18px;box-shadow:0 8px 30px #0005;max-width:340px";
    const close = document.createElement("button");
    close.textContent = "Dismiss";
    close.style.cssText =
      "display:block;margin-top:8px;padding:4px 0;color:#c1e7d1;border:0;background:none;cursor:pointer;font:inherit";
    close.onclick = () => toast?.remove();
    box.append(close);
    root.append(box);
    toast.style.cssText =
      "all:initial!important;position:fixed!important;right:16px!important;bottom:16px!important;z-index:2147483647!important";
    document.documentElement.append(toast);
    toastTimer = setTimeout(() => toast?.remove(), 6500);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.settings) update();
  });
  if (document.documentElement) update();
  else document.addEventListener("DOMContentLoaded", update, { once: true });
})();

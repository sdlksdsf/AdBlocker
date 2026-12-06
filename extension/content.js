// Small, conservative CSS filter. No polling, MutationObserver, or request interception.
(() => {
  const selectors = [
    "ins.adsbygoogle",
    '[id^="div-gpt-ad"]',
    "[data-ad-slot]",
    "[data-ad-client]",
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
  ];
  let sheet,
    reported = false;
  async function update() {
    try {
      const res = await chrome.runtime.sendMessage({ type: "page-state" });
      if (!res?.ok) return;
      if (res.value.active && res.value.cosmetic) {
        if (!sheet) {
          sheet = document.createElement("style");
          sheet.textContent = selectors.join(",") + "{display:none!important}";
          (document.head || document.documentElement).append(sheet);
        }
        if (!reported) {
          reported = true;
          const count = document.querySelectorAll(selectors.join(",")).length;
          if (count)
            await chrome.runtime.sendMessage({
              type: "hidden",
              count: Math.min(count, 10000),
            });
        }
      } else {
        sheet?.remove();
        sheet = null;
      }
    } catch {
      /* Extension updated or context invalidated. */
    }
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.settings) update();
  });
  update();
})();

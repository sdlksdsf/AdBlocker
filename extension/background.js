import { applyGuard, guardGranted } from "./privacy.js";
import {
  defaults,
  validateSettings,
  exceptionRules,
  isExcepted,
} from "./core.js";
let queue = Promise.resolve();
function exclusive(fn) {
  const task = queue.then(fn);
  queue = task.catch(() => {});
  return task;
}
async function settings() {
  return {
    ...defaults,
    ...(await chrome.storage.local.get("settings")).settings,
  };
}
async function apply(s) {
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map((x) => x.id),
    addRules: exceptionRules(s),
  });
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: s.trackers ? ["ads", "trackers"] : ["ads"],
    disableRulesetIds: s.trackers ? [] : ["trackers"],
  });
  await chrome.declarativeNetRequest.setExtensionActionOptions({
    displayActionCountAsBadgeText: true,
  });
  await chrome.action.setBadgeBackgroundColor({
    color: s.enabled ? "#a8edc5" : "#777777",
  });
}
async function initialize() {
  const s = await settings();
  if (s.privacy && !(await guardGranted())) s.privacy = false;
  await applyGuard(s.privacy);
  await apply(s);
  await chrome.storage.local.set({ settings: s });
}
chrome.runtime.onInstalled.addListener(() =>
  exclusive(initialize).catch(console.error),
);
chrome.runtime.onStartup.addListener(() =>
  exclusive(initialize).catch(console.error),
);
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return;
  // Only our top-level UI documents may invoke privileged commands.
  const internal =
    ["popup.html", "options.html"].some(
      (page) => sender.url === chrome.runtime.getURL(page),
    ) &&
    (sender.frameId === undefined || sender.frameId === 0);
  let task;
  if (msg?.type === "page-state" && sender.tab) {
    task = (async () => {
      const s = await settings();
      let host = "";
      try {
        host = new URL(sender.tab.url || sender.url).hostname;
      } catch {}
      return {
        active: s.enabled && !isExcepted(host, s.exceptions),
        cosmetic: s.cosmetic,
        youtube: s.youtube,
        privacy: s.privacy,
        privacyNotices: s.privacyNotices,
      };
    })();
  } else if (internal && msg?.type === "get-settings") task = settings();
  else if (internal && msg?.type === "save-settings")
    task = exclusive(async () => {
      if (
        !msg.patch ||
        typeof msg.patch !== "object" ||
        Array.isArray(msg.patch)
      )
        throw new Error("Settings patch must be an object.");
      const old = await settings();
      const next = validateSettings({ ...old, ...msg.patch });
      try {
        if (next.privacy !== old.privacy) await applyGuard(next.privacy);
        await apply(next);
        await chrome.storage.local.set({ settings: next });
      } catch (error) {
        if (next.privacy !== old.privacy)
          await applyGuard(old.privacy).catch(console.error);
        await apply(old);
        throw error;
      }
      return next;
    });
  else if (internal && msg?.type === "get-privacy-events")
    task = chrome.storage.session
      .get("privacyEvents")
      .then((r) => r.privacyEvents || []);
  else if (internal && msg?.type === "clear-privacy-events")
    task = exclusive(() => chrome.storage.session.set({ privacyEvents: [] }));
  else if (
    msg?.type === "permission-attempt" &&
    sender.tab &&
    ["geolocation", "camera", "microphone", "notifications"].includes(msg.kind)
  )
    task = exclusive(async () => {
      const s = await settings();
      if (!s.privacy) return;
      let host;
      try {
        host = new URL(sender.url).hostname;
      } catch {
        return;
      }
      if (!host) return;
      const { privacyEvents = [] } =
        await chrome.storage.session.get("privacyEvents");
      const now = Date.now();
      if (
        privacyEvents.some(
          (e) =>
            e.tabId === sender.tab.id &&
            e.host === host &&
            e.kind === msg.kind &&
            now - e.time < 5000,
        )
      )
        return;
      const entry = { host, kind: msg.kind, time: now, tabId: sender.tab.id };
      await chrome.storage.session.set({
        privacyEvents: [entry, ...privacyEvents].slice(0, 100),
      });
      await chrome.action.setTitle({
        tabId: sender.tab.id,
        title: `Hush · Privacy Guard: ${msg.kind} attempt observed on ${host}`,
      });
      if (s.privacyNotices)
        chrome.tabs
          .sendMessage(
            sender.tab.id,
            { type: "privacy-notice", kind: msg.kind, host },
            { frameId: 0 },
          )
          .catch(() => {});
    });
  else if (internal && msg?.type === "reset-stats")
    task = exclusive(() => chrome.storage.local.set({ hiddenTotal: 0 }));
  else if (
    msg?.type === "hidden" &&
    sender.tab &&
    Number.isInteger(msg.count) &&
    msg.count > 0 &&
    msg.count <= 10000
  ) {
    task = exclusive(async () => {
      const s = await settings();
      let host = "";
      try {
        host = new URL(sender.tab.url || sender.url).hostname;
      } catch {}
      if (!s.enabled || !s.cosmetic || isExcepted(host, s.exceptions)) return;
      const { hiddenTotal = 0 } = await chrome.storage.local.get("hiddenTotal");
      await chrome.storage.local.set({
        hiddenTotal: Math.min(
          Number.MAX_SAFE_INTEGER,
          (Number.isSafeInteger(hiddenTotal) && hiddenTotal >= 0
            ? hiddenTotal
            : 0) + msg.count,
        ),
      });
    });
  } else return;
  Promise.resolve(task).then(
    (value) => respond({ ok: true, value }),
    (e) => respond({ ok: false, error: e.message }),
  );
  return true;
});

// Revoking optional permission must never leave the UI claiming active protection.
chrome.permissions.onRemoved.addListener(() =>
  exclusive(async () => {
    const s = await settings();
    if (s.privacy && !(await guardGranted())) {
      await applyGuard(false).catch(() => {});
      await chrome.storage.local.set({ settings: { ...s, privacy: false } });
    }
  }).catch(console.error),
);

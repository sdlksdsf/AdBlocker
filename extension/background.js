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
  const internal = sender.url?.startsWith(chrome.runtime.getURL(""));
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
      };
    })();
  } else if (internal && msg?.type === "get-settings") task = settings();
  else if (internal && msg?.type === "save-settings")
    task = exclusive(async () => {
      const old = await settings();
      const next = validateSettings({ ...old, ...msg.patch });
      try {
        await apply(next);
        await chrome.storage.local.set({ settings: next });
      } catch (error) {
        await apply(old);
        throw error;
      }
      return next;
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
      await chrome.storage.local.set({ hiddenTotal: hiddenTotal + msg.count });
    });
  } else return;
  Promise.resolve(task).then(
    (value) => respond({ ok: true, value }),
    (e) => respond({ ok: false, error: e.message }),
  );
  return true;
});

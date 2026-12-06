import { send, $, theme, switchState, showError } from "./ui.js";
import { guardPermissions } from "./privacy.js";
import { isExcepted } from "./core.js";
let s,
  tab,
  host = "",
  supported = false,
  busy = false;
function render() {
  theme(s);
  const active = s.enabled && !isExcepted(host, s.exceptions);
  $("site").textContent = host || "Browser page";
  $("heading").textContent = active
    ? "A quieter corner of the web."
    : "Take a little pause.";
  $("status").textContent = !supported
    ? "Not available on this page"
    : !s.enabled
      ? "Ad blocking is paused"
      : active
        ? "Protection is on"
        : "Protection is paused on this site";
  $("protection").classList.toggle("paused", !active);
  switchState("site-toggle", active);
  switchState("trackers", s.trackers);
  switchState("privacy", s.privacy);
  $("privacy").disabled = busy;
  $("guard-status").textContent = s.privacy
    ? "Permission blocking on · all regular tabs"
    : "Optional permission protection";
  $("power").disabled = $("site-toggle").disabled =
    !supported || !s.enabled || busy;
  $("trackers").disabled = busy;
  $("reload").disabled = !supported;
}
async function change(patch) {
  if (busy) return;
  busy = true;
  render();
  try {
    s = await send("save-settings", { patch });
    $("error").textContent = "";
    $("reload").textContent = "Reload page to apply network changes";
  } catch (e) {
    showError(e);
  } finally {
    busy = false;
    render();
  }
}
async function toggle() {
  const exceptions = isExcepted(host, s.exceptions)
    ? s.exceptions.filter((x) => host !== x && !host.endsWith("." + x))
    : [...s.exceptions, host];
  await change({ exceptions });
}
$("settings").onclick = () => chrome.runtime.openOptionsPage();
$("power").onclick = toggle;
$("site-toggle").onclick = toggle;
$("trackers").onclick = () => change({ trackers: !s.trackers });
$("reload").onclick = async () => {
  try {
    await chrome.tabs.reload(tab.id);
    window.close();
  } catch (e) {
    showError(e);
  }
};
async function init() {
  try {
    s = await send("get-settings");
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      const url = new URL(tab?.url);
      host = url.hostname;
      supported =
        ["http:", "https:"].includes(url.protocol) &&
        ![
          "chromewebstore.google.com",
          "addons.opera.com",
          "microsoftedge.microsoft.com",
        ].includes(host);
    } catch {}
    render();
    const { hiddenTotal = 0 } = await chrome.storage.local.get("hiddenTotal");
    $("hidden").textContent = hiddenTotal.toLocaleString();
    if (supported) await refreshStats();
    await privacyActivity();
  } catch (e) {
    showError(e);
  }
}
async function refreshStats() {
  $("refresh-stats").disabled = true;
  try {
    const result = await chrome.declarativeNetRequest.getMatchedRules({
      tabId: tab.id,
    });
    const [{ default: ads }, { default: trackers }] = await Promise.all([
      import("./rules-index.js"),
      import("./rules-index-trackers.js"),
    ]);
    const a = new Set(ads),
      t = new Set(trackers);
    $("blocked").textContent = result.rulesMatchedInfo
      .filter((m) => m.rule.rulesetId === "ads" && a.has(m.rule.ruleId))
      .length.toLocaleString();
    $("tracked").textContent = result.rulesMatchedInfo
      .filter((m) => m.rule.rulesetId === "trackers" && t.has(m.rule.ruleId))
      .length.toLocaleString();
  } catch {
    $("blocked").textContent = $("tracked").textContent = "—";
    $("blocked").title = $("tracked").title =
      "Browser feedback unavailable. Use the native toolbar counter.";
  } finally {
    $("refresh-stats").disabled = false;
  }
}
async function privacyActivity() {
  try {
    const events = await send("get-privacy-events");
    const recent = events.find((e) => e.tabId === tab?.id);
    $("last-attempt").textContent = recent
      ? `Observed ${recent.kind} attempt · ${new Date(recent.time).toLocaleTimeString()}`
      : s?.privacy
        ? "No recent observed requests for this tab."
        : "";
  } catch {}
}
$("privacy").onclick = async () => {
  if (busy || !s) return;
  try {
    if (
      !s.privacy &&
      !(await chrome.permissions.request({ permissions: guardPermissions }))
    )
      throw new Error(
        "Privacy Guard was not enabled. Permission was declined.",
      );
    await change({ privacy: !s.privacy });
    await privacyActivity();
  } catch (e) {
    showError(e);
  }
};
$("privacy-activity").onclick = () => chrome.runtime.openOptionsPage();
$("refresh-stats").onclick = () => supported && refreshStats();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.hiddenTotal)
    $("hidden").textContent = (
      changes.hiddenTotal.newValue || 0
    ).toLocaleString();
  if (area === "local" && changes.settings) {
    s = { ...s, ...changes.settings.newValue };
    render();
  }
  if (area === "session" && changes.privacyEvents) privacyActivity();
});
init();

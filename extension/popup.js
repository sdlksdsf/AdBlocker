import { send, $, theme, switchState, showError } from "./ui.js";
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
      ? "All protection is paused"
      : active
        ? "Protection is on"
        : "Protection is paused on this site";
  $("protection").classList.toggle("paused", !active);
  switchState("site-toggle", active);
  switchState("trackers", s.trackers);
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
    if (supported) {
      try {
        const result = await chrome.declarativeNetRequest.getMatchedRules({
          tabId: tab.id,
        });
        const [{ default: ads }, { default: trackers }] = await Promise.all([
          import("./rules-index.js"),
          import("./rules-index-trackers.js"),
        ]);
        const count = result.rulesMatchedInfo.filter((m) =>
          (m.rule.rulesetId === "ads"
            ? ads
            : m.rule.rulesetId === "trackers"
              ? trackers
              : []
          ).includes(m.rule.ruleId),
        ).length;
        $("blocked").textContent = count.toLocaleString();
      } catch {
        $("blocked").textContent = "—";
        $("blocked").title =
          "Match feedback unavailable; see native toolbar badge.";
      }
    }
  } catch (e) {
    showError(e);
  }
}
init();

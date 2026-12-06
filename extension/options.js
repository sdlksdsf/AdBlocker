import { guardPermissions } from "./privacy.js";
import { send, $, theme, switchState, showError } from "./ui.js";
import { hostname, validateSettings } from "./core.js";
let s,
  busy = false;
function render() {
  document.body.dataset.ready = "true";
  document.querySelectorAll("button").forEach((b) => {
    b.disabled = busy;
  });
  theme(s);
  [
    "enabled",
    "trackers",
    "cosmetic",
    "privacy",
    "privacyNotices",
    "youtube",
  ].forEach((k) => switchState(k, s[k]));
  switchState("theme", s.theme === "light");
  $("exceptions").replaceChildren();
  $("empty").hidden = s.exceptions.length > 0;
  for (const host of s.exceptions) {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = host;
    const b = document.createElement("button");
    b.textContent = "Remove";
    b.setAttribute("aria-label", "Remove " + host);
    b.onclick = () =>
      save({ exceptions: s.exceptions.filter((x) => x !== host) });
    li.append(span, b);
    $("exceptions").append(li);
  }
}
async function save(patch) {
  if (busy) return false;
  busy = true;
  render();
  try {
    s = await send("save-settings", { patch });
    render();
    $("toast").textContent =
      "Settings saved. Reload pages to apply network changes.";
    $("error").textContent = "";
    return true;
  } catch (e) {
    showError(e);
    return false;
  } finally {
    busy = false;
    render();
  }
}
for (const key of [
  "enabled",
  "trackers",
  "cosmetic",
  "privacyNotices",
  "youtube",
])
  $(key).onclick = () => s && save({ [key]: !s[key] });
$("theme").onclick = () =>
  s && save({ theme: s.theme === "dark" ? "light" : "dark" });
$("add-site").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const h = hostname($("hostname").value);
    if (await save({ exceptions: [...new Set([...s.exceptions, h])] }))
      $("hostname").value = "";
  } catch (e) {
    showError(e);
  }
};
$("reset").onclick = async () => {
  try {
    await send("reset-stats");
    $("toast").textContent = "Hidden-element count reset.";
  } catch (e) {
    showError(e);
  }
};
$("export").onclick = () => {
  if (!s) return;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "hush-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  try {
    const file = $("file").files[0];
    if (!file) return;
    if (file.size > 100000) throw new Error("Settings file is too large.");
    const parsed = validateSettings(JSON.parse(await file.text()));
    // Imports cannot silently request or enable a newly privileged feature.
    if (parsed.privacy && !s.privacy)
      throw new Error(
        "Enable Privacy Guard explicitly before importing a backup with it enabled.",
      );
    await save(parsed);
  } catch (e) {
    showError(e);
  } finally {
    $("file").value = "";
  }
};
send("get-settings")
  .then((value) => {
    s = value;
    render();
  })
  .catch(showError);

$("privacy").onclick = async () => {
  if (busy || !s) return;
  try {
    if (
      !s.privacy &&
      !(await chrome.permissions.request({ permissions: guardPermissions }))
    )
      throw new Error("Permission declined. Privacy Guard remains off.");
    if (await save({ privacy: !s.privacy }))
      $("toast").textContent = s.privacy
        ? "Privacy Guard enabled. Reload open tabs for API guards and activity reporting."
        : "Privacy Guard disabled. Browser permission defaults restored. Reload open tabs.";
  } catch (e) {
    showError(e);
  }
};
async function loadActivity() {
  try {
    const events = await send("get-privacy-events");
    $("privacy-events").replaceChildren();
    if (!events.length) {
      const empty = document.createElement("li");
      empty.textContent = "No observed permission attempts this session.";
      $("privacy-events").append(empty);
    }
    for (const e of events) {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = e.host;
      const sub = document.createElement("span");
      sub.textContent = `${e.kind} · ${new Date(e.time).toLocaleString()} · page-reported`;
      li.append(title, sub);
      $("privacy-events").append(li);
    }
  } catch (e) {
    showError(e);
  }
}
$("clear-privacy-events").onclick = async () => {
  try {
    await send("clear-privacy-events");
    await loadActivity();
    $("toast").textContent = "Permission activity cleared.";
  } catch (e) {
    showError(e);
  }
};
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.privacyEvents) loadActivity();
  if (area === "local" && changes.settings) {
    s = { ...s, ...changes.settings.newValue };
    render();
  }
});
loadActivity();

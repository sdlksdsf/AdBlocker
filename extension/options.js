import { send, $, theme, switchState, showError } from "./ui.js";
import { hostname, validateSettings } from "./core.js";
let s,
  busy = false;
function render() {
  theme(s);
  ["enabled", "trackers", "cosmetic"].forEach((k) => switchState(k, s[k]));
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
  }
}
for (const key of ["enabled", "trackers", "cosmetic"])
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

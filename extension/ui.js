export async function send(type, extra = {}) {
  const r = await chrome.runtime.sendMessage({ type, ...extra });
  if (!r?.ok)
    throw new Error(
      r?.error || "The extension is unavailable. Try reloading it.",
    );
  return r.value;
}
export const $ = (id) => document.getElementById(id);
export function theme(s) {
  document.body.classList.toggle("light", s.theme === "light");
}
export function switchState(id, on) {
  $(id).setAttribute("aria-checked", String(on));
}
export function showError(e) {
  $("error").textContent = e.message || String(e);
}

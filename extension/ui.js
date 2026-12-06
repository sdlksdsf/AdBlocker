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

document.addEventListener("click", (e) => {
  const target = e.target.closest("button,a,summary");
  if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  target.animate([{ scale: 1 }, { scale: 0.96 }, { scale: 1 }], {
    duration: 220,
    easing: "cubic-bezier(.2,.8,.2,1)",
  });
});

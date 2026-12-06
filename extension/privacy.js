// Browser-enforced permission rules are the security boundary; page hooks only
// deny selected API calls early and provide best-effort, page-observable signals.
export const guardPermissions = ["contentSettings", "scripting", "privacy"];
const categories = ["geolocation", "camera", "microphone", "notifications"];
const scriptId = "hush-privacy-guard";
export async function guardGranted() {
  return chrome.permissions.contains({ permissions: guardPermissions });
}
export async function applyGuard(enabled) {
  const granted = await guardGranted();
  if (enabled && !granted)
    throw new Error("Allow the optional Privacy Guard permissions first.");

  if (enabled) {
    for (const [setting, value] of [
      [
        chrome.privacy.network.webRTCIPHandlingPolicy,
        "disable_non_proxied_udp",
      ],
      [chrome.privacy.websites.hyperlinkAuditingEnabled, false],
    ]) {
      const state = await setting.get({});
      if (
        ![
          "controllable_by_this_extension",
          "controlled_by_this_extension",
        ].includes(state.levelOfControl)
      )
        throw new Error(
          "Another extension or browser policy controls a required privacy setting.",
        );
      await setting.set({ value, scope: "regular" });
    }
    for (const key of categories)
      await chrome.contentSettings[key].set({
        primaryPattern: "<all_urls>",
        setting: "block",
        scope: "regular",
      });
    const existing = await chrome.scripting.getRegisteredContentScripts({
      ids: [scriptId],
    });
    if (!existing.length)
      await chrome.scripting.registerContentScripts([
        {
          id: scriptId,
          js: ["privacy-main.js"],
          matches: ["http://*/*", "https://*/*"],
          allFrames: true,
          runAt: "document_start",
          world: "MAIN",
          persistAcrossSessions: true,
        },
      ]);
  } else {
    if (await chrome.permissions.contains({ permissions: ["privacy"] })) {
      await chrome.privacy.network.webRTCIPHandlingPolicy.clear({
        scope: "regular",
      });
      await chrome.privacy.websites.hyperlinkAuditingEnabled.clear({
        scope: "regular",
      });
    }
    if (await chrome.permissions.contains({ permissions: ["contentSettings"] }))
      for (const key of categories)
        await chrome.contentSettings[key].clear({ scope: "regular" });
    if (await chrome.permissions.contains({ permissions: ["scripting"] })) {
      const existing = await chrome.scripting.getRegisteredContentScripts({
        ids: [scriptId],
      });
      if (existing.length)
        await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
    }
  }
}

import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../extension/core.js";
let listener,
  installed,
  store = {},
  rules = [],
  enabled = ["ads", "trackers"],
  failNext = false;
let granted = false,
  registered = [],
  settingsCalls = [];
const privacySetting = {
  get: async () => ({ levelOfControl: "controllable_by_this_extension" }),
  set: async () => {},
  clear: async () => {},
};
globalThis.chrome = {
  privacy: {
    network: { webRTCIPHandlingPolicy: privacySetting },
    websites: { hyperlinkAuditingEnabled: privacySetting },
  },
  permissions: {
    contains: async () => granted,
    onRemoved: { addListener: () => {} },
  },
  scripting: {
    getRegisteredContentScripts: async () => registered,
    registerContentScripts: async (scripts) => {
      registered = scripts;
    },
    unregisterContentScripts: async () => {
      registered = [];
    },
  },
  contentSettings: Object.fromEntries(
    ["location", "camera", "microphone", "notifications"].map((k) => [
      k,
      {
        set: async (v) => settingsCalls.push([k, "set", v]),
        clear: async (v) => settingsCalls.push([k, "clear", v]),
      },
    ]),
  ),
  tabs: { sendMessage: async () => {} },
  runtime: {
    id: "test-extension",
    getURL: (p) => "chrome-extension://test-extension/" + p,
    onInstalled: { addListener: (f) => (installed = f) },
    onStartup: { addListener: () => {} },
    onMessage: { addListener: (f) => (listener = f) },
  },
  storage: {
    session: {
      get: async (key) => ({ [key]: store[key] }),
      set: async (obj) => Object.assign(store, obj),
    },
    local: {
      get: async (key) =>
        typeof key === "string" ? { [key]: store[key] } : { ...store },
      set: async (obj) => {
        Object.assign(store, obj);
      },
    },
  },
  declarativeNetRequest: {
    getDynamicRules: async () => rules,
    updateDynamicRules: async ({ addRules }) => {
      if (failNext) {
        failNext = false;
        throw new Error("Simulated browser error");
      }
      rules = addRules;
    },
    updateEnabledRulesets: async ({ enableRulesetIds }) => {
      enabled = enableRulesetIds;
    },
    setExtensionActionOptions: async () => {},
  },
  action: { setBadgeBackgroundColor: async () => {}, setTitle: async () => {} },
};
await import("../extension/background.js");
const internal = {
  id: "test-extension",
  url: "chrome-extension://test-extension/options.html",
};
function message(msg, sender = internal) {
  return new Promise((resolve) => {
    const handled = listener(msg, sender, resolve);
    if (!handled) resolve(undefined);
  });
}
test("worker serializes settings updates, applies rules, and retains independent toggles", async () => {
  store = { settings: { ...defaults } };
  const [a, b] = await Promise.all([
    message({ type: "save-settings", patch: { trackers: false } }),
    message({ type: "save-settings", patch: { exceptions: ["example.com"] } }),
  ]);
  assert.ok(a.ok && b.ok);
  assert.equal(store.settings.trackers, false);
  assert.deepEqual(enabled, ["ads"]);
  assert.equal(rules[0].condition.requestDomains[0], "example.com");
});
test("worker rejects unauthorized page-side preference changes", async () => {
  const result = await message(
    { type: "save-settings", patch: { enabled: false } },
    {
      id: "test-extension",
      url: "https://example.com",
      tab: { id: 1, url: "https://example.com" },
    },
  );
  assert.equal(result, undefined);
  assert.equal(store.settings.enabled, true);
});
test("cosmetic page state follows the top-level site exception", async () => {
  const r = await message(
    { type: "page-state" },
    {
      id: "test-extension",
      url: "https://third-party.test",
      tab: { id: 1, url: "https://sub.example.com" },
    },
  );
  assert.equal(r.value.active, false);
});
test("invalid settings and API failure do not persist new preferences", async () => {
  let r = await message({
    type: "save-settings",
    patch: { exceptions: ["https://example.com"] },
  });
  assert.equal(r.ok, false);
  failNext = true;
  r = await message({ type: "save-settings", patch: { enabled: false } });
  assert.equal(r.ok, false);
  assert.equal(store.settings.enabled, true);
  assert.equal(rules[0].condition.requestDomains[0], "example.com");
});
test("cosmetic statistics respect protection and can be reset", async () => {
  const sender = {
    id: "test-extension",
    url: "https://news.test",
    tab: { id: 1, url: "https://news.test" },
  };
  await message({ type: "hidden", count: 4 }, sender);
  assert.equal(store.hiddenTotal, 4);
  await message({ type: "hidden", count: 10001 }, sender);
  assert.equal(store.hiddenTotal, 4);
  await message({ type: "reset-stats" });
  assert.equal(store.hiddenTotal, 0);
});

test("Privacy Guard requires optional permission, blocks four categories, and cleanly disables", async () => {
  let r = await message({ type: "save-settings", patch: { privacy: true } });
  assert.equal(r.ok, false);
  assert.equal(store.settings.privacy, false);
  granted = true;
  r = await message({ type: "save-settings", patch: { privacy: true } });
  assert.ok(r.ok);
  assert.equal(registered[0].world, "MAIN");
  assert.equal(settingsCalls.filter((c) => c[1] === "set").length, 4);
  const sender = {
    id: "test-extension",
    url: "https://camera.test/path?secret=1",
    tab: { id: 9, url: "https://camera.test" },
  };
  await message({ type: "permission-attempt", kind: "camera" }, sender);
  await message({ type: "permission-attempt", kind: "camera" }, sender);
  assert.equal(store.privacyEvents.length, 1);
  assert.equal(store.privacyEvents[0].host, "camera.test");
  assert.ok(!JSON.stringify(store.privacyEvents).includes("secret"));
  await message({ type: "clear-privacy-events" });
  assert.deepEqual(store.privacyEvents, []);
  r = await message({ type: "save-settings", patch: { privacy: false } });
  assert.ok(r.ok);
  assert.deepEqual(registered, []);
  assert.equal(settingsCalls.filter((c) => c[1] === "clear").length, 4);
});

test("privileged messages reject foreign IDs, unknown extension pages and child frames", async () => {
  for (const sender of [
    { ...internal, id: "foreign-extension" },
    { ...internal, url: "chrome-extension://test-extension/unknown.html" },
    { ...internal, url: internal.url + ".evil" },
    { ...internal, frameId: 1 },
    { ...internal, url: "https://evil.test" },
  ]) {
    for (const type of [
      "get-settings",
      "save-settings",
      "reset-stats",
      "get-privacy-events",
      "clear-privacy-events",
    ])
      assert.equal(
        await message({ type, patch: { enabled: false } }, sender),
        undefined,
      );
  }
});
test("malformed messages and settings patches cannot mutate state", async () => {
  const before = JSON.stringify(store);
  for (const msg of [null, [], "save-settings", { type: "unknown" }])
    assert.equal(await message(msg), undefined);
  for (const patch of [null, [], "bad"])
    assert.equal((await message({ type: "save-settings", patch })).ok, false);
  assert.equal(JSON.stringify(store), before);
});

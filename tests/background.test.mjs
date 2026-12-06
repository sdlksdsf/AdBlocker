import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../extension/core.js";
let listener,
  installed,
  store = {},
  rules = [],
  enabled = ["ads", "trackers"],
  failNext = false;
globalThis.chrome = {
  runtime: {
    id: "test-extension",
    getURL: (p) => "chrome-extension://test-extension/" + p,
    onInstalled: { addListener: (f) => (installed = f) },
    onStartup: { addListener: () => {} },
    onMessage: { addListener: (f) => (listener = f) },
  },
  storage: {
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
  action: { setBadgeBackgroundColor: async () => {} },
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

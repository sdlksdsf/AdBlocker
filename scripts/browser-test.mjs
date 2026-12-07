process.on("uncaughtException", (error) => {
  const message = (error.stack || String(error))
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");
  if (process.env.CI)
    console.error("::error title=Browser integration failure::" + message);
  else console.error(error);
  process.exit(1);
});
import { chromium as playwright, expect } from "@playwright/test";
import chromium from "@sparticuz/chromium";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
// The serverless browser bundles NSS; extract locally on minimal Linux images.
if (
  process.platform === "linux" &&
  !process.env.CHROMIUM_PATH &&
  !process.env.USE_FULL_CHROMIUM
) {
  const dir = path.resolve(".cache/browser-libs");
  if (!fs.existsSync(dir + "/lib/libnspr4.so")) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      dir + "/libs.tar",
      zlib.brotliDecompressSync(
        fs.readFileSync("node_modules/@sparticuz/chromium/bin/al2023.tar.br"),
      ),
    );
    execFileSync("tar", ["-xf", dir + "/libs.tar", "-C", dir]);
  }
  process.env.LD_LIBRARY_PATH =
    dir +
    "/lib" +
    (process.env.LD_LIBRARY_PATH ? ":" + process.env.LD_LIBRARY_PATH : "");
}
const executablePath =
  process.env.CHROMIUM_PATH ||
  (process.env.USE_FULL_CHROMIUM
    ? playwright.executablePath()
    : await chromium.executablePath());
const launchArgs =
  process.env.CHROMIUM_PATH || process.env.USE_FULL_CHROMIUM
    ? ["--no-sandbox", "--disable-dev-shm-usage"]
    : chromium.args;
const browser = await playwright.launch({
  executablePath,
  args: launchArgs,
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.evaluate(() => document.fonts.ready);
// Visit each reveal target before a full-page capture; do not fake a scroll listener.
for (const target of await page.locator(".reveal").all())
  await target.scrollIntoViewIfNeeded();
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(700);
await page.screenshot({ path: "docs/website-dark.png", fullPage: true });
await page
  .getByRole("button", { name: "Pause demo protection", exact: true })
  .click();
assert.equal(
  await page
    .getByRole("switch", { name: "Demo ad blocking", exact: true })
    .getAttribute("aria-checked"),
  "false",
);
await page.getByRole("button", { name: "Toggle color theme" }).click();
assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
await page.reload();
assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
for (const target of await page.locator(".reveal").all())
  await target.scrollIntoViewIfNeeded();
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(700);
await page.screenshot({ path: "docs/website-light.png", fullPage: true });
await page.getByRole("button", { name: "Get Hush", exact: true }).click();
await page.getByRole("button", { name: "Opera", exact: true }).last().click();
assert.equal(
  await page.locator("dialog code").textContent(),
  "opera://extensions",
);
const download = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("link", { name: /Download Hush/ }).click(),
]);
const releaseVersion = JSON.parse(
  fs.readFileSync("extension/manifest.json"),
).version;
assert.equal(download[0].suggestedFilename(), `hush-${releaseVersion}.zip`);
await page.keyboard.press("Escape");
await page.locator("dialog").waitFor({ state: "hidden" });
await page.getByRole("button", { name: "Privacy policy", exact: true }).click();
assert.ok(
  await page
    .getByRole("heading", { name: "Privacy policy", exact: true })
    .isVisible(),
);
await page.keyboard.press("Escape");
await page.locator("dialog").waitFor({ state: "hidden" });
await page.getByText("Will it block every ad?", { exact: true }).click();
assert.ok(
  await page
    .getByText("No blocker can promise that.", { exact: false })
    .isVisible(),
);
await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://localhost:5173");
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
);
for (const target of await page.locator(".reveal").all())
  await target.scrollIntoViewIfNeeded();
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(700);
await page.screenshot({ path: "docs/website-mobile.png", fullPage: true });
await page.getByRole("button", { name: "Toggle navigation" }).click();
assert.ok(await page.locator(".nav-links").isVisible());
await page.emulateMedia({ reducedMotion: "reduce" });
await page.reload();
assert.ok(
  await page
    .locator(".feature-card")
    .first()
    .evaluate((el) => getComputedStyle(el).opacity === "1"),
);
for (const width of [390, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    `No overflow at ${width}`,
  );
}
assert.deepEqual(errors, []);
// Render the actual popup code against a deterministic browser-API fixture.
// This tests UI behavior, not native Chromium extension loading.
const ui = await browser.newPage({ viewport: { width: 400, height: 850 } });
ui.on("pageerror", (e) => errors.push(e.message));
await ui.addInitScript(() => {
  let settings = {
    enabled: true,
    trackers: true,
    cosmetic: true,
    privacy: false,
    privacyNotices: true,
    youtube: true,
    exceptions: [],
    theme: "dark",
  };
  window.chrome = {
    runtime: {
      sendMessage: async (m) => ({
        ok: true,
        value:
          m.type === "save-settings"
            ? (settings = { ...settings, ...m.patch })
            : m.type === "get-privacy-events"
              ? []
              : settings,
      }),
      openOptionsPage: () => {},
    },
    storage: {
      local: { get: async () => ({ hiddenTotal: 0 }) },
      onChanged: { addListener: () => {} },
    },
    permissions: { request: async () => true },
    tabs: {
      query: async () => [{ id: 1, url: "https://example.com" }],
      reload: async () => {},
    },
    declarativeNetRequest: {
      getMatchedRules: async () => ({ rulesMatchedInfo: [] }),
    },
  };
});
await ui.goto("http://localhost:5173/extension/popup.html");
await ui.getByText("Protection is on", { exact: true }).waitFor();
await ui.evaluate(() => (document.body.style.maxHeight = "none"));
await ui
  .locator("body")
  .screenshot({ path: "public/extension-screenshot.png" });
await ui.evaluate(() => (document.body.style.maxHeight = ""));
await ui
  .getByRole("button", { name: "Toggle protection for this site" })
  .click();
await ui
  .getByText("Protection is paused on this site", { exact: true })
  .waitFor();
await ui
  .getByRole("switch", { name: "Block known trackers", exact: true })
  .click();
assert.equal(
  await ui
    .getByRole("switch", { name: "Block known trackers", exact: true })
    .getAttribute("aria-checked"),
  "false",
);
await ui.getByRole("switch", { name: "Privacy Guard", exact: true }).click();
assert.equal(
  await ui
    .getByRole("switch", { name: "Privacy Guard", exact: true })
    .getAttribute("aria-checked"),
  "true",
);
// Both count categories must ignore allow/dynamic rules.
await ui.evaluate(() => {
  chrome.declarativeNetRequest.getMatchedRules = async () => ({
    rulesMatchedInfo: [
      { rule: { rulesetId: "ads", ruleId: 1 } },
      { rule: { rulesetId: "trackers", ruleId: 1 } },
      { rule: { rulesetId: "_dynamic", ruleId: 1 } },
    ],
  });
});
await ui.getByRole("button", { name: "Refresh counters" }).click();
await ui.waitForFunction(
  () =>
    document.querySelector("#blocked").textContent === "1" &&
    document.querySelector("#tracked").textContent === "1",
);
assert.equal(await ui.locator("#blocked").textContent(), "1");
assert.equal(await ui.locator("#tracked").textContent(), "1");
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Website browser checks passed: themes, demo, modal, downloads, privacy, FAQ, mobile, no runtime errors.",
);
if (!process.env.RUN_EXTENSION) {
  console.log(
    "Popup UI fixture checks passed. Native-extension tests skipped: set RUN_EXTENSION=1 and CHROMIUM_PATH to a full Chromium binary.",
  );
  process.exit(0);
}
const ext = process.cwd() + "/extension";
const context = await playwright.launchPersistentContext("", {
  executablePath,
  headless: true,
  ignoreDefaultArgs: ["--disable-extensions"],
  args: [
    ...launchArgs.filter(
      (a) => !a.includes("disable-extensions") && !a.includes("single-process"),
    ),
    "--disable-extensions-except=" + ext,
    "--load-extension=" + ext,
    "--host-resolver-rules=MAP hush-fixture.test 127.0.0.1, MAP ad.doubleclick.net 127.0.0.1",
    "--no-proxy-server",
  ],
  viewport: { width: 1100, height: 850 },
});
let worker =
  context.serviceWorkers()[0] ||
  (await context.waitForEvent("serviceworker", { timeout: 15000 }));
const id = new URL(worker.url()).host;
const options = await context.newPage();
await options.goto(`chrome-extension://${id}/options.html`);
await options.waitForFunction(() =>
  document.querySelector("#empty")?.textContent.includes("No exceptions"),
);
await options
  .getByRole("textbox", { name: "Website hostname" })
  .fill("example.com");
await options.getByRole("button", { name: "Add site", exact: true }).click();
await options.getByRole("button", { name: "Remove example.com" }).waitFor();
let rules = await worker.evaluate(() =>
  chrome.declarativeNetRequest.getDynamicRules(),
);
assert.equal(rules[0].condition.requestDomains[0], "example.com");
await options.getByRole("button", { name: "Remove example.com" }).click();
await options
  .getByRole("button", { name: "Remove example.com" })
  .waitFor({ state: "detached" });
await options.getByRole("switch", { name: "Global protection" }).click();
await options.waitForFunction(
  () =>
    document.querySelector("#enabled").getAttribute("aria-checked") === "false",
);
rules = await worker.evaluate(() =>
  chrome.declarativeNetRequest.getDynamicRules(),
);
assert.equal(rules[0].condition.urlFilter, "*");
await options.getByRole("switch", { name: "Global protection" }).click();
await options.waitForFunction(
  () =>
    document.querySelector("#enabled").getAttribute("aria-checked") === "true",
);
await options.getByRole("switch", { name: "Block known trackers" }).click();
await options.waitForFunction(
  () =>
    document.querySelector("#trackers").getAttribute("aria-checked") ===
    "false",
);
assert.deepEqual(
  await worker.evaluate(() =>
    chrome.declarativeNetRequest.getEnabledRulesets(),
  ),
  ["ads"],
);
await options.getByRole("switch", { name: "Block known trackers" }).click();
await options.screenshot({ path: "docs/settings.png", fullPage: true });
const popup = await context.newPage();
await popup.goto(`chrome-extension://${id}/popup.html`);
await popup.waitForFunction(
  () => document.querySelector("#status").textContent !== "Loading protection…",
);
await popup.locator("body").screenshot({ path: "docs/extension-runtime.png" });
assert.equal(await popup.locator("#error").textContent(), "");
console.log(
  "Real Chromium extension loaded. Rulesets, exception add/remove, global pause, tracker toggle, popup and settings passed.",
);
// End-to-end network fixture: both hostnames resolve locally. No real ad requests.
const fixtureServer = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  if (req.url.startsWith("/hush-ad-fixture")) {
    res.end("allowed");
    return;
  }
  res.setHeader("Content-Type", "text/html");
  res.end(
    '<!doctype html><title>Hush test</title><p id="content">Legitimate content</p><ins class="adsbygoogle">Ad fixture</ins>',
  );
});
await new Promise((resolve) => fixtureServer.listen(0, "127.0.0.1", resolve));
const port = fixtureServer.address().port;
try {
  const fixture = await context.newPage();
  await fixture.goto(`http://hush-fixture.test:${port}`);
  await fixture.waitForFunction(
    () => getComputedStyle(document.querySelector("ins")).display === "none",
  );
  assert.ok(await fixture.locator("#content").isVisible());
  await expect
    .poll(
      async () =>
        (await worker.evaluate(() => chrome.storage.local.get("hiddenTotal")))
          .hiddenTotal || 0,
      { timeout: 10000 },
    )
    .toBeGreaterThanOrEqual(1);
  const before =
    (await worker.evaluate(() => chrome.storage.local.get("hiddenTotal")))
      .hiddenTotal || 0;
  await fixture.evaluate(() => {
    const banner = document.createElement("div");
    banner.className = "ad-banner";
    banner.id = "dynamic-banner";
    banner.textContent = "Dynamic ad";
    document.body.append(banner);
  });
  await fixture.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#dynamic-banner")).display ===
      "none",
  );
  await expect
    .poll(
      async () =>
        (await worker.evaluate(() => chrome.storage.local.get("hiddenTotal")))
          .hiddenTotal || 0,
      { timeout: 10000 },
    )
    .toBe(before + 1);
  await fixture.evaluate(() => {
    const el = document.querySelector("#dynamic-banner");
    el.remove();
    document.body.append(el);
  });
  await fixture.waitForTimeout(1100);
  assert.equal(
    (await worker.evaluate(() => chrome.storage.local.get("hiddenTotal")))
      .hiddenTotal,
    before + 1,
  );

  const failure = fixture.waitForEvent("requestfailed", (r) =>
    r.url().includes("/hush-ad-fixture"),
  );
  const result = await fixture.evaluate(async (url) => {
    try {
      return await (await fetch(url)).text();
    } catch {
      return "blocked";
    }
  }, `http://ad.doubleclick.net:${port}/hush-ad-fixture`);
  assert.equal(result, "blocked");
  assert.equal(
    (await failure).failure().errorText,
    "net::ERR_BLOCKED_BY_CLIENT",
  );
  await options
    .getByRole("textbox", { name: "Website hostname" })
    .fill("hush-fixture.test");
  await options.getByRole("button", { name: "Add site", exact: true }).click();
  await options
    .getByRole("button", { name: "Remove hush-fixture.test" })
    .waitFor();
  await fixture.reload();
  await fixture.waitForFunction(
    () => getComputedStyle(document.querySelector("ins")).display !== "none",
  );
  assert.equal(
    await fixture.evaluate(
      async (url) => await (await fetch(url)).text(),
      `http://ad.doubleclick.net:${port}/hush-ad-fixture`,
    ),
    "allowed",
  );
  console.log(
    "Native network blocking confirmed (ERR_BLOCKED_BY_CLIENT); per-site exception restores local ad endpoint and cosmetic content.",
  );
  // Fully intercepted local fixture. Never downloads a real YouTube video/ad.
  const yt = await context.newPage();
  await yt.route("https://www.youtube.com/hush-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>YouTube Assist fixture</title><ytd-ad-slot-renderer>Sponsored fixture</ytd-ad-slot-renderer><div id="movie_player" class="ad-showing"><button class="ytp-ad-skip-button" onclick="this.dataset.clicked='yes';document.querySelector('#movie_player').classList.remove('ad-showing')">Skip</button><video id="content-video"></video></div>`,
    }),
  );
  await yt.goto("https://www.youtube.com/hush-fixture");
  await yt.waitForFunction(
    () =>
      document.querySelector(".ytp-ad-skip-button").dataset.clicked === "yes",
  );
  assert.equal(
    await yt
      .locator("ytd-ad-slot-renderer")
      .evaluate((el) => getComputedStyle(el).display),
    "none",
  );
  assert.equal(await yt.locator("video").evaluate((el) => el.currentTime), 0);
  await options
    .getByRole("switch", { name: "YouTube Assist", exact: true })
    .click();
  await options.waitForFunction(
    () =>
      document.querySelector("#youtube").getAttribute("aria-checked") ===
      "false",
  );
  await yt.reload();
  await yt.waitForTimeout(500);
  assert.notEqual(
    await yt
      .locator("ytd-ad-slot-renderer")
      .evaluate((el) => getComputedStyle(el).display),
    "none",
  );
  assert.equal(
    await yt.locator(".ytp-ad-skip-button").getAttribute("data-clicked"),
    null,
  );
  console.log(
    "YouTube Assist fixture passed: known banner hidden, exposed ad skip button clicked, video timeline unchanged, toggle disables assistance.",
  );
} finally {
  await context.close();
  await new Promise((resolve) => fixtureServer.close(resolve));
}

// Permission declarations differ only in this test fixture: optional privileges
// are pregranted so headless CI can test browser enforcement without clicking
// a browser-chrome permission prompt. Shipping manifest remains opt-in.
const guardDir = path.resolve(".cache/guard-extension");
fs.rmSync(guardDir, { recursive: true, force: true });
fs.cpSync(ext, guardDir, { recursive: true });
const guardManifest = JSON.parse(fs.readFileSync(guardDir + "/manifest.json"));
guardManifest.permissions.push(...guardManifest.optional_permissions);
delete guardManifest.optional_permissions;
fs.writeFileSync(guardDir + "/manifest.json", JSON.stringify(guardManifest));
const guarded = await playwright.launchPersistentContext("", {
  executablePath,
  headless: true,
  ignoreDefaultArgs: ["--disable-extensions"],
  args: [
    ...launchArgs,
    "--disable-extensions-except=" + guardDir,
    "--load-extension=" + guardDir,
  ],
});
try {
  const sw =
    guarded.serviceWorkers()[0] ||
    (await guarded.waitForEvent("serviceworker"));
  const guardId = new URL(sw.url()).host;
  const settingsPage = await guarded.newPage();
  await settingsPage.goto(`chrome-extension://${guardId}/options.html`);
  await settingsPage.locator('body[data-ready="true"]').waitFor();
  await settingsPage
    .getByRole("switch", { name: "Privacy Guard", exact: true })
    .click();
  await settingsPage.waitForFunction(
    () =>
      document.querySelector("#privacy").getAttribute("aria-checked") ===
        "true" || Boolean(document.querySelector("#error").textContent),
  );
  assert.equal(
    await settingsPage.locator("#error").textContent(),
    "",
    "Guard must enable without an API error",
  );
  for (const category of [
    "location",
    "camera",
    "microphone",
    "notifications",
  ]) {
    assert.equal(
      await sw.evaluate(
        async (key) =>
          (
            await chrome.contentSettings[key].get({
              primaryUrl: "https://example.com",
            })
          ).setting,
        category,
      ),
      "block",
    );
  }
  assert.equal(
    await sw.evaluate(
      async () =>
        (await chrome.privacy.network.webRTCIPHandlingPolicy.get({})).value,
    ),
    "disable_non_proxied_udp",
  );
  assert.equal(
    await sw.evaluate(
      async () =>
        (await chrome.privacy.websites.hyperlinkAuditingEnabled.get({})).value,
    ),
    false,
  );
  const guardedPage = await guarded.newPage();
  await guardedPage.goto("http://localhost:5173");
  await guardedPage.waitForFunction(() => window.__hushGuardInstalled === true);
  const denied = await guardedPage.evaluate(
    () =>
      new Promise((resolve) =>
        navigator.geolocation.getCurrentPosition(
          () => resolve("allowed"),
          (e) => resolve(e.code),
        ),
      ),
  );
  assert.equal(denied, 1);
  const mediaDenied = await guardedPage.evaluate(async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      return "allowed";
    } catch (e) {
      return e.name;
    }
  });
  assert.equal(mediaDenied, "NotAllowedError");
  assert.equal(
    await guardedPage.evaluate(() => Notification.requestPermission()),
    "denied",
  );
  await expect
    .poll(
      async () =>
        (await sw.evaluate(() => chrome.storage.session.get("privacyEvents")))
          .privacyEvents?.length || 0,
      { timeout: 10000 },
    )
    .toBeGreaterThanOrEqual(4);
  await settingsPage
    .getByRole("button", { name: "Clear permission activity" })
    .click();
  await settingsPage
    .getByText("No observed permission attempts this session.")
    .waitFor();
  await settingsPage
    .getByRole("switch", { name: "Privacy Guard", exact: true })
    .click();
  await settingsPage.waitForFunction(
    () =>
      document.querySelector("#privacy").getAttribute("aria-checked") ===
      "false",
  );
  assert.deepEqual(
    await sw.evaluate(() => chrome.scripting.getRegisteredContentScripts()),
    [],
  );
  assert.notEqual(
    await sw.evaluate(
      async () =>
        (
          await chrome.contentSettings.location.get({
            primaryUrl: "https://example.com",
          })
        ).setting,
    ),
    "block",
  );
  await guardedPage.reload();
  assert.equal(
    await guardedPage.evaluate(() => window.__hushGuardInstalled),
    undefined,
  );
  console.log(
    "Native Privacy Guard verified: four blocked permission categories, WebRTC policy, link auditing, local attempt signals, clear, disable and script cleanup.",
  );
} finally {
  await guarded.close();
}

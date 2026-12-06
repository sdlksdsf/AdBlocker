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
import { chromium as playwright } from "@playwright/test";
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
assert.equal(download[0].suggestedFilename(), "hush-0.1.0.zip");
await page.keyboard.press("Escape");
assert.ok(!(await page.locator("dialog").isVisible()));
await page.getByRole("button", { name: "Privacy policy", exact: true }).click();
assert.ok(
  await page
    .getByRole("heading", { name: "Privacy policy", exact: true })
    .isVisible(),
);
await page.keyboard.press("Escape");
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
await page.screenshot({ path: "docs/website-mobile.png", fullPage: true });
await page.getByRole("button", { name: "Toggle navigation" }).click();
assert.ok(await page.locator(".nav-links").isVisible());
assert.deepEqual(errors, []);
// Render the actual popup code against a deterministic browser-API fixture.
// This tests UI behavior, not native Chromium extension loading.
const ui = await browser.newPage({ viewport: { width: 360, height: 650 } });
await ui.addInitScript(() => {
  let settings = {
    enabled: true,
    trackers: true,
    cosmetic: true,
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
            : settings,
      }),
      openOptionsPage: () => {},
    },
    storage: { local: { get: async () => ({ hiddenTotal: 0 }) } },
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
await ui
  .locator("body")
  .screenshot({ path: "public/extension-screenshot.png" });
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
} finally {
  await context.close();
  await new Promise((resolve) => fixtureServer.close(resolve));
}

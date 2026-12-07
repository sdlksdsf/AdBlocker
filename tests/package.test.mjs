import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { unzipSync, strFromU8 } from "fflate";

test("release archive is deterministic, self-contained and excludes workspace files", () => {
  execFileSync(process.execPath, ["scripts/package.mjs"]);
  const manifest = JSON.parse(fs.readFileSync("extension/manifest.json"));
  const file = `public/downloads/hush-${manifest.version}.zip`;
  const first = fs.readFileSync(file);
  execFileSync(process.execPath, ["scripts/package.mjs"]);
  assert.deepEqual(first, fs.readFileSync(file));
  const entries = unzipSync(first);
  assert.equal(Object.keys(entries).length, 23);
  assert.deepEqual(JSON.parse(strFromU8(entries["manifest.json"])), manifest);
  for (const name of Object.keys(entries)) {
    assert.ok(!name.includes("..") && !name.startsWith("/"));
    assert.ok(!/node_modules|\.env|\.git|test|COUNTRY_ROUTING/.test(name));
  }
  for (const name of [
    "LICENSE",
    "PRIVACY.md",
    "THIRD_PARTY_NOTICES.md",
    "background.js",
    "popup.html",
    "options.html",
  ])
    assert.ok(entries[name], name);
  for (const rule of manifest.declarative_net_request.rule_resources)
    assert.ok(entries[rule.path]);
  assert.ok(
    fs
      .readFileSync(`${file}.sha256`, "utf8")
      .startsWith(createHash("sha256").update(first).digest("hex")),
  );
});

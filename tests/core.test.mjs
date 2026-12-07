import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  defaults,
  hostname,
  isExcepted,
  exceptionRules,
  validateSettings,
} from "../extension/core.js";
test("hostnames are normalized, not interpreted as URLs", () => {
  assert.equal(hostname(" EXAMPLE.com. "), "example.com");
  assert.equal(hostname("bücher.de"), "xn--bcher-kva.de");
  for (const input of [
    "",
    "https://foo.com",
    "foo.com/x",
    "foo.com?x=1",
    "*.com",
    "foo bar",
    "user@foo.com",
    "-foo.com",
  ])
    assert.throws(() => hostname(input));
});
test("exceptions include children but not suffix-lookalikes", () => {
  assert.ok(isExcepted("news.example.com", ["example.com"]));
  assert.ok(isExcepted("example.com", ["example.com"]));
  assert.ok(!isExcepted("notexample.com", ["example.com"]));
  assert.ok(!isExcepted("example.com.evil.test", ["example.com"]));
});
test("global pause and per-site exceptions override static priorities", () => {
  const rules = exceptionRules({ ...defaults, exceptions: ["example.com"] });
  assert.equal(rules[0].action.type, "allowAllRequests");
  assert.equal(rules[0].priority, 100000);
  assert.deepEqual(rules[0].condition.requestDomains, ["example.com"]);
  assert.equal(
    exceptionRules({ ...defaults, enabled: false })[0].condition.urlFilter,
    "*",
  );
  assert.deepEqual(exceptionRules(defaults), []);
});
test("settings reject malformed imports and deduplicate exceptions", () => {
  assert.deepEqual(
    validateSettings({
      ...defaults,
      exceptions: ["EXAMPLE.com", "example.com"],
    }).exceptions,
    ["example.com"],
  );
  assert.throws(() => validateSettings({ ...defaults, enabled: "yes" }));
  assert.throws(() =>
    validateSettings({ ...defaults, exceptions: Array(501).fill("x.com") }),
  );
  assert.throws(() =>
    validateSettings({ ...defaults, exceptions: ["<script>"] }),
  );
});
test("bundled rules are valid unique supported rules and below guaranteed budget", () => {
  let count = 0;
  for (const name of ["easylist", "easyprivacy"]) {
    const rules = JSON.parse(fs.readFileSync(`extension/rules/${name}.json`));
    count += rules.length;
    assert.equal(new Set(rules.map((r) => r.id)).size, rules.length);
    for (const r of rules) {
      assert.ok(["block", "allow", "allowAllRequests"].includes(r.action.type));
      assert.ok(r.id > 0);
      assert.ok((r.priority || 1) < 100000);
      assert.ok(Object.keys(r.condition).length > 0);
    }
  }
  assert.ok(count < 30000);
  assert.ok(count > 10000);
});
test("manifest has no telemetry or persistent background permissions", () => {
  const m = JSON.parse(fs.readFileSync("extension/manifest.json"));
  assert.equal(m.manifest_version, 3);
  assert.equal(m.background.type, "module");
  assert.ok(!m.permissions.includes("webRequest"));
  assert.ok(!m.permissions.includes("declarativeNetRequestFeedback"));
  for (const r of m.declarative_net_request.rule_resources)
    assert.ok(fs.existsSync("extension/" + r.path));
});

test("hostnames reject URL normalization tricks and oversized DNS labels", () => {
  for (const input of [
    "example.com\\evil",
    "%65xample.com",
    "a".repeat(64) + ".com",
    "foo.com\nbar",
  ])
    assert.throws(() => hostname(input));
  for (const value of [null, [], false, "settings"])
    assert.throws(() => validateSettings(value));
});
test("release manifest excludes externally callable surfaces and remote execution", () => {
  const m = JSON.parse(fs.readFileSync("extension/manifest.json"));
  assert.equal(m.externally_connectable, undefined);
  assert.equal(m.web_accessible_resources, undefined);
  assert.equal(m.update_url, undefined);
  const csp = m.content_security_policy.extension_pages;
  for (const directive of [
    "script-src 'self'",
    "object-src 'none'",
    "connect-src 'none'",
    "frame-ancestors 'none'",
  ])
    assert.ok(csp.includes(directive));
  for (const name of fs
    .readdirSync("extension")
    .filter((x) => x.endsWith(".js"))) {
    const code = fs.readFileSync(`extension/${name}`, "utf8");
    assert.ok(
      !/\beval\s*\(|new\s+Function\s*\(|\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(/.test(
        code,
      ),
      name,
    );
  }
});

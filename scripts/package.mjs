import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { zipSync } from "fflate";

// Explicit allowlist: never ship accidental secrets, test fixtures or research.
const paths = [
  "manifest.json",
  "background.js",
  "content.js",
  "core.js",
  "options.html",
  "options.js",
  "popup.html",
  "popup.js",
  "privacy.js",
  "privacy-main.js",
  "ui.js",
  "ui.css",
  "rules-index.js",
  "rules-index-trackers.js",
  "rules/easylist.json",
  "rules/easyprivacy.json",
  ...[16, 32, 48, 128].map((n) => `icons/${n}.png`),
];
const manifest = JSON.parse(fs.readFileSync("extension/manifest.json"));
const version = manifest.version;
if (!/^\d+\.\d+\.\d+$/.test(version))
  throw new Error("Invalid release version");
const files = {};
for (const name of paths) {
  const source = path.join("extension", name);
  if (!fs.lstatSync(source).isFile())
    throw new Error(`Not a regular file: ${source}`);
  files[name] = [
    new Uint8Array(fs.readFileSync(source)),
    { mtime: new Date("2026-01-01T00:00:00Z") },
  ];
}
for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md", "PRIVACY.md"])
  files[name] = [
    new Uint8Array(fs.readFileSync(name)),
    { mtime: new Date("2026-01-01T00:00:00Z") },
  ];
const output = `public/downloads/hush-${version}.zip`;
fs.mkdirSync("public/downloads", { recursive: true });
const zip = zipSync(files, { level: 9 });
fs.writeFileSync(output, zip);
fs.writeFileSync(
  `${output}.sha256`,
  `${createHash("sha256").update(zip).digest("hex")}  hush-${version}.zip\n`,
);
console.log(
  `Packaged Hush ${version}: ${Object.keys(files).length} allowlisted files; ${output}`,
);

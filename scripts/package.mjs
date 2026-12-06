import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";
const files = {};
function walk(dir, base = "") {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = path.posix.join(base, item.name);
    if (item.isDirectory()) walk(path.join(dir, item.name), name);
    else
      files[name] = new Uint8Array(fs.readFileSync(path.join(dir, item.name)));
  }
}
walk("extension");
for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md", "PRIVACY.md"])
  files[name] = new Uint8Array(fs.readFileSync(name));
fs.mkdirSync("public/downloads", { recursive: true });
fs.writeFileSync(
  "public/downloads/hush-0.1.0.zip",
  zipSync(files, { level: 9 }),
);
console.log("Packaged Hush 0.1.0:", Object.keys(files).length, "files");

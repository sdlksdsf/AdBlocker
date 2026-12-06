// Deliberately pinned: review upstream changes and update this SHA before a new release.
import fs from "node:fs";
const ref = "6f9cfb93d0d1253846d3e2a05aa1200b88448302";
for (const [name, out] of [
  ["easylist", "rules-index"],
  ["easyprivacy", "rules-index-trackers"],
]) {
  const url = `https://api.github.com/repos/uBlockOrigin/uBOL-home/contents/chromium/rulesets/main/${name}.json?ref=${ref}`;
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github.raw+json" },
  });
  if (!response.ok) throw new Error(`GitHub: ${response.status}`);
  const input = await response.json();
  if (!Array.isArray(input)) throw new Error("Unexpected upstream format");
  const rules = input.filter((r) =>
    ["block", "allow", "allowAllRequests"].includes(r.action.type),
  );
  fs.writeFileSync(`extension/rules/${name}.json`, JSON.stringify(rules));
  fs.writeFileSync(
    `extension/${out}.js`,
    "export default " +
      JSON.stringify(
        rules.filter((r) => r.action.type === "block").map((r) => r.id),
      ) +
      ";\n",
  );
  console.log(name, rules.length);
}

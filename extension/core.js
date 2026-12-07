export const defaults = {
  enabled: true,
  trackers: true,
  cosmetic: true,
  privacy: false,
  privacyNotices: true,
  youtube: true,
  exceptions: [],
  theme: "dark",
};
export function hostname(input) {
  if (typeof input !== "string" || input.length > 253)
    throw new Error("Enter a valid hostname.");
  const raw = input.trim().toLowerCase();
  if (!raw || /[\s\\/%@?#:*]/.test(raw))
    throw new Error(
      "Use a hostname only, like example.com (no path or protocol).",
    );
  const host = new URL("https://" + raw).hostname.replace(/\.$/, "");
  if (
    host.length > 253 ||
    host.split(".").some((label) => label.length > 63) ||
    !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(
      host,
    )
  )
    throw new Error("Enter a valid hostname.");
  return host;
}
export function isExcepted(host, exceptions) {
  return exceptions.some((x) => host === x || host.endsWith("." + x));
}
export function exceptionRules(settings) {
  if (!settings.enabled)
    return [
      {
        id: 1,
        priority: 100000,
        action: { type: "allowAllRequests" },
        condition: {
          resourceTypes: ["main_frame", "sub_frame"],
          urlFilter: "*",
        },
      },
    ];
  return settings.exceptions.map((domain, i) => ({
    id: i + 1,
    priority: 100000,
    action: { type: "allowAllRequests" },
    condition: {
      requestDomains: [domain],
      resourceTypes: ["main_frame", "sub_frame"],
    },
  }));
}
export function validateSettings(s) {
  if (!s || typeof s !== "object" || Array.isArray(s))
    throw new Error("Settings must be an object.");
  const result = { ...defaults };
  for (const key of ["enabled", "trackers", "cosmetic"]) {
    if (typeof s[key] !== "boolean") throw new Error("Invalid " + key);
    result[key] = s[key];
  }
  for (const key of ["privacy", "privacyNotices", "youtube"]) {
    if (s[key] !== undefined && typeof s[key] !== "boolean")
      throw new Error("Invalid " + key);
    result[key] = s[key] ?? defaults[key];
  }
  if (!Array.isArray(s.exceptions) || s.exceptions.length > 500)
    throw new Error("A maximum of 500 site exceptions is supported.");
  result.exceptions = [...new Set(s.exceptions.map(hostname))].sort();
  result.theme = s.theme === "light" ? "light" : "dark";
  return result;
}

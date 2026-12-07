# Hush privacy policy for Microsoft Edge and compatible browsers

Effective December 6, 2026 · version 0.2.1

## No transmission of your browsing activity

Hush does not transmit browsing activity, page content, personal data, URLs, permission events or statistics to its maintainers. There is no account, analytics SDK, telemetry, backend, remote code execution or remote filter-update request. Network filtering runs in the browser using bundled lists.

## Local preferences and statistics

Browser local storage holds protection preferences, site exceptions, theme preference and a recorded total of cosmetically hidden ad containers. A container is counted once per element per document lifetime, including newly inserted banners; repeat visits count independently. Updates are batched. Cosmetic totals are not lifetime network blocks or unique visible-ad counts.

The popup separately shows browser-retained ad-rule and tracker-rule matches for the active tab. These may include earlier visits in that tab. They are refreshed on demand, not polled in the background. If feedback is unavailable, Hush displays a dash rather than a fabricated zero. The browser maintains its own native toolbar action count. These counters must not be added together.

Reset cosmetic totals and remove exceptions in Settings. Exported backups include preferences and site exceptions, not permission events. Handle backup files privately. Uninstalling removes extension storage and browser overrides; delete exported backups separately. Hush does not sync this data.

## Optional Privacy Guard

Privacy Guard is off by default and requests `contentSettings`, `scripting` and `privacy` only when explicitly enabled. It:

- Blocks geolocation, camera, microphone and notifications in regular-profile browsing, including access previously granted by the user.
- Restricts non-proxied WebRTC UDP and disables hyperlink auditing (ping requests). This can affect calls and website behavior.
- Registers a page hook for selected permission APIs on newly loaded pages, independent of ad-blocking exceptions.

Disabling clears **Hush's** overrides; underlying browser preferences then apply. It unregisters future hooks and tells existing hooks to stop denying calls. Reload open tabs for full cleanup. Close already-streaming tabs to stop existing media streams. Incognito is not covered. Other extensions and enterprise policy can affect settings.

### Session-only permission activity

When Guard is enabled, the page hook reports selected API attempts. Up to 100 events are retained in `chrome.storage.session`: requesting hostname, permission category, timestamp and tab ID. No coordinates, media, page text, full URLs or query strings are stored. Clear this log in Settings. Disabling Guard stops new collection; existing records remain until cleared or the browser session ends. Quiet page notices can be turned off separately without disabling enforcement or logging.

Page scripts can imitate or evade these reports; early, worker-based and previously cached API calls may be missed. This is **not a complete security audit**. Browser content settings enforce the selected blocks independently of the advisory signals.

### Limits

Hush does not hide your public IP address or approximate IP-based location. It does not prevent all fingerprinting, cookies, sensors, tracking or other permission APIs. It is not a VPN, proxy or anonymity service. YouTube Assist is a cosmetic/skip-button helper, not guaranteed in-stream ad blocking.

## Permissions explained

Required:

- `declarativeNetRequest`: bundled network rules, site exceptions and native action counts.
- `storage`: local preferences/counters and session-only permission events.
- `activeTab`: identify the current tab on opening Hush and obtain its retained rule matches where supported.
- HTTP/HTTPS website access: apply cosmetic CSS, inspect ad-container selectors, and apply site-specific rules. Hush does not read passwords, form values or page text.

Optional, requested only when enabling Privacy Guard:

- `contentSettings`: block selected browser permissions.
- `scripting`: register the permission-observation/denial hook on web pages.
- `privacy`: restrict WebRTC policy and disable hyperlink auditing.

## Website and third parties

The website stores only its appearance preference (`hush-theme`). No analytics, tracking pixels, external fonts or third-party runtime scripts are included. Hosting providers such as Vercel may process ordinary request metadata, including IP addresses, for delivery/security under their policies. GitHub handles data when you follow source/support links. These services do not participate in extension filtering.

## Contact and changes

Contact maintainers through https://github.com/sdlksdsf/AdBlocker/issues. Do not publish sensitive browsing details or exported settings in public issues. Material changes will be documented before a new release. This policy covers this project's distribution, not modified third-party builds.

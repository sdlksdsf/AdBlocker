# Hush privacy policy

Effective December 6, 2026 · version 0.1.0

## Extension

Hush does not transmit browsing activity, page content, personal data, URLs, or statistics to its maintainers. There is no account, telemetry, analytics SDK, remote execution, remote update request, or backend. Network filtering is performed by your browser using bundled lists.

Local browser storage contains protection preferences, site exceptions, theme preference, and a total of ad containers found by cosmetic filtering at page load. This is not a browsing history. Counts are not associated with stored page URLs. No data is synced through Hush. The browser maintains its own transient rule-match records and toolbar action counts.

Reset the cosmetic counter in Settings. Remove individual exceptions in Settings. Uninstalling Hush removes its local extension storage. Exported settings contain your exceptions; handle these files privately.

### Permissions

- `declarativeNetRequest`: apply bundled browser-native network rules, per-site exceptions, and native toolbar action counts.
- `storage`: retain local preferences and a cosmetic count.
- `activeTab`: identify the current tab after you open Hush and request browser-retained rule matches for that tab. Some browsers restrict feedback.
- HTTP/HTTPS website access: apply cosmetic CSS and network exceptions across websites. Hush queries a small set of ad-container selectors; it does not read form values, passwords, or page text.

The extension does not use a persistent background page. Browser service workers are event-driven. Permission warnings describe broad browser capabilities, not data collection by Hush.

## Website

The website stores its selected appearance in local storage (`hush-theme`). There are no analytics, tracking pixels, external fonts, or third-party scripts. Hosting providers such as Vercel may process ordinary network metadata, including IP addresses, for delivery and abuse prevention under their policies. Source and support links open GitHub, which has its own privacy practices. These services are not part of extension filtering.

## Contact and changes

Contact maintainers through https://github.com/sdlksdsf/AdBlocker/issues. Do not publish sensitive information in public issues. Material changes will be documented before a new release. The policy applies to the code shipped by this project; modified third-party distributions may differ.

# Hush 0.2.0

## Interface

- Neutral near-black and matched light surfaces; larger readable labels and body text.
- One-shot IntersectionObserver scroll reveals; no scroll-event layout loop or scrolling hijack.
- Button press feedback, switch spring transitions, modal entry/exit, and FAQ expansion feedback.
- Reduced-motion fallbacks, responsive overflow checks at 390/768/1024/1440 pixels.
- Original generated Hush monogram; recognizable browser-vendor artwork instead of letter approximations.

## Filtering and counters

- Mutation-driven, batched checks for added/changed banner containers; no permanent polling loop.
- WeakSet deduplication counts each cosmetic container once per document lifetime, excluding nested ad containers. Reinserted elements do not inflate totals. New page visits count independently.
- Ad-rule and tracker-rule matches shown separately; allow/dynamic rules excluded. Refresh on demand. Browser-retained tab history is explicitly labeled; a dash means unavailable feedback.
- Cosmetic totals are separate from network-rule matches. They must not be summed into a fictional number of unique ads.
- YouTube Assist hides known sponsored containers and clicks exposed, visible skip buttons only when the player reports an ad. No stream rewriting, forced seek, or guaranteed YouTube in-stream ad removal. Site changes can break selectors.

## Optional Privacy Guard

Explicitly grants `contentSettings`, `scripting`, and `privacy` permissions only on opt-in. Applies independently of ad-filtering exceptions to regular-profile browsing, not incognito.

- Browser content settings block geolocation, camera, microphone, and notifications, including previously granted access.
- WebRTC policy restricts non-proxied UDP; hyperlink auditing is disabled. Calls may be affected.
- A MAIN-world hook on newly loaded pages denies selected API calls early and emits advisory attempt signals. The browser's content settings—not those page hooks—enforce permission blocking.
- Up to 100 hostname/type/time/tab-ID events are retained in browser session memory. No coordinates, media, full URLs or query strings. Clear in Settings; not synced or transmitted.
- Quiet page notices can be disabled. These reports are page-observable and spoofable, can miss early/worker/previously cached calls, and are not a complete security audit.
- Disabling clears Hush's rules/settings (restoring underlying browser preferences), unregisters future hooks, and updates existing-page hooks. Reload tabs for full cleanup; close existing media streams manually.
- Revoking optional permissions turns off the UI setting and clears remaining Hush overrides where APIs remain accessible.

**Not anonymity:** public IP/approximate IP location, fingerprinting, cookies, other sensors/APIs and all forms of tracking are not hidden. Other extensions or enterprise policy can affect control. No VPN/proxy is provided.

## Upgrade

Download `hush-0.2.0.zip`, replace the existing extracted files, click Reload in the browser's extension manager, and reload tabs. Existing preferences migrate with new features defaulted safely (Privacy Guard off). Backups cannot silently enable new privileges.

## Verification

Unit/API-fixture tests and website/popup checks run locally. Full native Chromium CI tests include dynamic banner deduplication, network exceptions, four permission categories, WebRTC/link-auditing settings, signal logging, clearing and disabling. The headless privacy-enforcement fixture pregrants optional permissions in a test-only manifest to avoid automating browser chrome; production retains opt-in permissions. Manual grant/deny UX and other browsers still need testing.

Native Chromium/Linux verification passed in [GitHub run 47662787506](https://github.com/sdlksdsf/AdBlocker/actions/runs/47662787506), including network filtering, banner deduplication, the controlled YouTube Assist fixture, and optional-guard browser enforcement/cleanup. This does not certify every production YouTube format, browser vendor, operating system, or the manual optional-permission prompt.

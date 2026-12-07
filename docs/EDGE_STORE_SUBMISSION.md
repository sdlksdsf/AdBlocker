# Hush 0.2.1 — Microsoft Edge Add-ons submission guide

Prepared December 6, 2026. This is a release candidate, not a claim of Microsoft approval or an independent penetration test. Do not publish until the manual Edge gates below are complete. No VPN, proxy, country-changing or IP-hiding functionality is included.

## 1. What Microsoft requires

First-party references checked for this preparation:
- Registration and fees: https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account
- Submission fields, assets, privacy, certification: https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension
- Policies: https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies

Register in the **Microsoft Edge program**, not a paid Windows app publishing program. Microsoft says there is no registration fee for Edge extension submissions. Users can install Hush for free; this package contains no billing, account, purchase, advertising or subscription system.

You need:
- A Microsoft account (MSA) as primary owner. A work/school account alone cannot enroll; organizations can link Entra afterward.
- A Partner Center account enrolled in the Microsoft Edge program.
- An individual account for an individual/unincorporated project, or a company account only for a registered business you are authorized to represent. Use truthful identity/contact information. Company verification can take days to weeks.
- A publisher display name you have the right to use. Check Hush name/icon conflicts yourself; this audit did not establish trademark clearance or store-name availability.
- An accessible privacy-policy URL and monitored support channel.
- ZIP with manifest at its root, store description, language and logo. Small promotional tile included even though the detailed current submission page treats it as optional. Screenshots are optional.

Enable MFA/passkeys on Microsoft and GitHub accounts. Keep recovery methods private. Use least-privilege collaborators. Never share passwords, recovery codes or publishing tokens in chat, issues or repository files. Protect the publisher account: a compromised publishing account can distribute a malicious update even when today's package is safe.

## 2. Prepared files

Run `npm ci`, `npm test`, and `npm run build` from the repository root.

- Upload **public/downloads/hush-0.2.1.zip** as the extension package.
- Its SHA-256 is in **public/downloads/hush-0.2.1.zip.sha256**.
- Logo: **docs/edge-store/logo-300.png** (300 × 300 PNG).
- Small promotional tile: **docs/edge-store/small-tile-440x280.png** (440 × 280 PNG).
- Privacy policy: **PRIVACY.md** (included in the ZIP).
- Source/license: repository, LICENSE and THIRD_PARTY_NOTICES.md; keep the exact corresponding release source available for GPL compliance.

Do not upload the whole repository, the website build, a nested extension folder, research documents, test fixtures, node_modules, or the old 0.2.0 ZIP. Do not manually modify the ZIP after verification. Rebuild and retest if anything changes.

The ZIP contains 23 allowlisted files, not a recursive copy of arbitrary workspace files. No store screenshots are supplied as certified Edge screenshots: the existing website/popup mock images are not proof of a native Edge run. If adding screenshots, capture the actual extension in Edge; use at most six, each exactly 640 × 480 or 1280 × 800, without stretching. Do not use mock counters as live results or imply vendor endorsement. An optional large tile must be 1400 × 560.

## 3. Mandatory manual Edge gates (not yet performed)

Use a clean, current stable **Microsoft Edge** profile with no other blockers. Repeat relevant checks on the OS versions you claim to support. Keep a dated record of Edge/OS version and results.

1. Extract the exact final ZIP, open `edge://extensions`, enable Developer mode, choose **Load unpacked**, select the folder containing manifest.json. Confirm version 0.2.1 and no manifest/service-worker errors. Also test upgrade from 0.2.0 preserving preferences.
2. On an ordinary HTTPS page, open the popup. Toggle site protection, reload, verify filtering changes and no errors. Confirm browser-internal pages/store pages show unavailable rather than claiming protection.
3. Test global pause/resume, trackers on/off, cosmetic on/off, YouTube Assist on/off, dark/light themes, exception add/remove, parent-domain exceptions, export/import, and reset statistics. Try malformed JSON, an oversized backup and invalid hostnames. Expect readable errors, no saved changes.
4. Fresh install: Guard must be off. Click enable and **deny** the native optional-permission prompt. Guard must remain off. Repeat and **accept**. Confirm the UI and browser settings agree. Test revocation through Edge extension settings and restart Edge.
5. On a controlled HTTPS test site, verify new geolocation, camera, microphone and notification requests are denied with Guard on; disable Guard and confirm Hush's overrides are released. Check conflicting extension/enterprise policy behavior if available. Existing media streams need closing; reload tabs for page-hook cleanup.
6. Verify WebRTC/call behavior is disclosed; Guard restricts non-proxied UDP. Check an ordinary call workflow with Guard on and off. Do not claim IP anonymity.
7. Review page-reported activity, clear it, restart the browser, verify session-only retention. Website scripts can forge or evade these observations; the log is not authoritative security evidence.
8. Test several real news/search/video sites, including current YouTube. Document breakage and performance. No universal YouTube in-stream blocking claim is allowed. Network counts and hidden-container totals have different meanings.
9. Inspect the extension service-worker/popup network panels: no telemetry or external code loads. Keep page website requests distinct from extension-origin requests.
10. Disable/uninstall and confirm Hush's browser overrides disappear. Check that exported backups are not automatically deleted and the policy says so.
11. Open the privacy and support URLs signed out. Ensure the policy matches this ZIP. Review source/license notices. Check keyboard focus, switch labels, readable errors and reduced-motion behavior.
12. Check the current Developer Policies and Partner Center validation messages again. Review the precise ZIP hash immediately before uploading.

A failing gate blocks submission. Do not substitute a successful npm build or mocked browser tests for these steps.

## 4. Create the account and listing

1. Open https://partner.microsoft.com/dashboard and sign in with your MSA.
2. Open **Account settings → Programs → Microsoft Edge → Get started** (or the Edge registration form if displayed directly).
3. Choose truthful country/region and account type; enter publisher/contact details. Read the agreement and accept it yourself. Complete all required verification.
4. In the Edge dashboard choose **Create new extension**.
5. Upload the exact **hush-0.2.1.zip**. Resolve every validation error. The manifest supplies the extension name and short description.
6. **Availability:** choose Public for all real users to find it. Select the markets you can support and legally distribute in. Do not claim access in every jurisdiction. Hidden visibility can instead be used for an initial limited-link rollout.
7. **Properties:** choose the closest relevant category offered (such as Productivity); enter English as the supported language. Use the support and website URLs below. Answer every current field truthfully; the dashboard may change.
8. Complete **Privacy** using section 6, not blanket claims that no browsing-related data is ever accessed.
9. **Store listings → English (United States):** paste the description below, upload the logo and optionally the small tile. Optional screenshots must pass the native Edge gate.
10. Save every section, inspect the listing preview, then **Publish** → paste certification notes → **Publish**. This submits for review; it does not guarantee immediate publication.
11. Microsoft says certification can take up to seven business days. Track email/dashboard results. If rejected, fix the stated issue and resubmit; do not evade review.
12. After status becomes **In the Store**, install from the public listing into a clean Edge profile and repeat the critical checks. Then put the actual approved store URL on the website. Do not invent an extension ID or mark it available in the store beforehand.

## 5. Copy-ready listing

**Name (manifest):** Hush — A quieter browser

**Short description (manifest):** Free, open-source ad and tracker blocking. Native filtering, per-site controls, and no telemetry.

**Full description:**

Hush is a free, open-source ad and tracker blocker for Microsoft Edge. It uses bundled network-filtering rules and cosmetic hiding to reduce common ads and tracking requests, with controls for individual websites.

Features:
• Turn ad blocking on or off, or pause it for a website.
• Control tracker blocking and cosmetic ad hiding separately.
• See browser-retained network rule matches for the active tab and a separate total of hidden ad containers.
• Use light or dark appearance and export or import your preferences.
• Optionally enable Privacy Guard to deny location, camera, microphone and notification access in regular-profile browsing. Guard also restricts non-proxied WebRTC UDP and disables hyperlink auditing; this may affect calls and website behavior.
• View a session-only list of selected, page-reported permission attempts and clear it at any time. These reports can be imitated or missed and are not a complete security audit.
• YouTube Assist hides selected sponsored elements and clicks available skip buttons. It does not guarantee removal of in-stream ads.

Hush does not require an account and does not send browsing activity, statistics or permission events to its maintainers. Preferences and cosmetic totals stay in your browser; permission activity is session-only. No remote executable code or telemetry is included. Optional Privacy Guard permissions are requested only when you enable it.

Ad blocking can affect website behavior. Pause Hush for a site and reload if needed. Browser-internal and protected store pages are not supported. Privacy Guard is not incognito protection and does not stop already-running media streams. Reload tabs after changing Guard settings.

Hush is not a VPN, proxy, malware scanner or anonymity service. It does not hide your public IP or guarantee that every ad or tracker is blocked. It is an independent project, not affiliated with Microsoft or the filter-list maintainers.

**Suggested search terms:** ad blocker; tracker blocker; privacy; open source

**Website:** https://hush-adblock.vercel.app (currently deployed site may still describe 0.2.0; update separately before relying on new download links)

**Support:** https://github.com/sdlksdsf/AdBlocker/issues

**Privacy URL:** https://github.com/sdlksdsf/AdBlocker/blob/arena/a79b75b3-adblocker/PRIVACY.md

Before submitting, verify the policy URL is publicly accessible signed out and contains the 0.2.1 policy. Keep the branch public and preserve this URL, or host the same policy at a stable website path before changing the listing URL. Do not point at a modal that reviewers cannot directly link to.

## 6. Privacy form and permission justifications

**Single purpose:** Reduce unwanted ads, tracking and related privacy intrusions while browsing Microsoft Edge, with user-controlled filtering and optional browser permission protection.

**Required permissions:**
- `declarativeNetRequest`: apply bundled ad/tracker rules, user-requested site exceptions and browser-native action counts without intercepting request bodies.
- `storage`: retain local preferences, exceptions, appearance and cosmetic counts, plus session-only permission activity. No browser sync or developer transmission.
- `activeTab`: identify the current website when the user opens Hush and request browser-retained rule matches for that tab where supported.
- `http://*/*` and `https://*/*`: filtering and cosmetic content scripts must work across user-visited websites, not only a predefined site list. Scripts inspect ad-element selectors, not passwords, form values or page text. All-frame access handles embedded ad containers.

**Optional permissions, requested on explicit Guard enable:**
- `contentSettings`: set/release Hush's regular-profile location, camera, microphone and notification blocking rules.
- `scripting`: register/unregister the bundled MAIN-world permission API hook on newly loaded web pages. It provides advisory observations, not trusted page evidence.
- `privacy`: restrict non-proxied WebRTC UDP and disable hyperlink auditing while Guard is enabled; release overrides when disabled.

**Remote code:** No. All executable extension scripts and rules are packaged. Updates are delivered through Edge Add-ons after publication; there is no custom update_url or runtime download/evaluation mechanism.

**Data usage:** Read the exact current form wording. The extension DOES locally access the active site's URL/hostname, rule matches, site exceptions, cosmetic element counts and, with Guard on, requesting hostname, category, time and tab ID for up to 100 events. It does NOT transmit these to the developer or third parties. No browsing history API, credentials, page contents, financial, health or communications data are collected by Hush. If the form asks about access/use (not only off-device collection), disclose the applicable browsing/website activity categories. Do not claim “no data accessed.” Explain local-only processing in the free-text fields and policy. No sale, advertising use, creditworthiness use or unrelated sharing. The account owner must personally verify and certify the statements.

## 7. Copy-ready certification notes

Hush 0.2.1 requires no account, payment, backend or test credentials. All executable code and network rules are bundled. Install on current Microsoft Edge; open an ordinary HTTP/HTTPS page and open the toolbar popup. Use the site switch and reload to pause/resume network filtering. Open Settings for global controls, exceptions, theme, backups and cosmetic total reset.

Privacy Guard is OFF by default. Enable it explicitly and accept the optional permission prompt. Declining must leave it off. On a controlled HTTPS page, newly requested location/camera/microphone/notification access should be denied. Guard also restricts non-proxied WebRTC UDP and disables hyperlink auditing, which can affect calls. Disable Guard to release Hush's overrides; reload tabs to fully clean up page hooks. Existing media streams must be stopped separately. It applies to regular-profile browsing, not incognito protection.

Permission activity contains up to 100 session-only page-reported observations and can be cleared in Settings. Pages can imitate or evade these reports; browser content settings enforce blocks independently. No events are transmitted externally.

YouTube Assist is only a cosmetic/available-skip-button helper, not guaranteed in-stream ad blocking. Network counters are browser-retained per-tab rule matches, while hidden-container totals are separate lifetime cosmetic observations. Protected browser/store pages cannot be filtered. There is no VPN, IP masking, country routing, telemetry, remote code, account or subscription feature.

## 8. Release and maintenance responsibilities

- Automated checks do not prove absence of vulnerabilities. Keep the publisher account and dependencies secure; review every update.
- Enable GitHub private vulnerability reporting in repository security settings and verify the private reporting link before relying on it. Do not invite sensitive exploit reports in public issues.
- Retain this release's exact source and SHA-256. GPL notices and corresponding source must remain available to recipients.
- Monitor support and Edge reviews. Maintain bundled filters with reviewed source changes and new store-reviewed versions, not remote executable code.
- Increment the manifest version for every update. Upload through Partner Center; preserve the store identity for existing users.
- Investigate any unintended privilege change, browsing data transmission or account compromise before shipping another update. Remove/disable a harmful release and notify affected users as appropriate.

## 9. Verified release-candidate results

- Tested source commit: `8e5612f07073c93f1ad5cc13cf44c2614ae7f330`.
- CI: https://github.com/sdlksdsf/AdBlocker/actions/runs/47881783128 — **SUCCESS** for check/package, native Chromium, and native Microsoft Edge on Linux.
- 17 unit/package tests passed; local npm audit reported zero known dependency vulnerabilities.
- Native Edge tests load the extension and exercise its actual worker/UI and controlled-page filtering. Optional Guard enforcement is tested with a pregranted fixture, not the interactive prompt. This is not Windows/macOS or real YouTube certification.
- Public privacy policy URL was fetched successfully and returned the 0.2.1 policy.
- Final locally built extension ZIP SHA-256: `efe7fb13be7d83b6829d18d090c9845dacb899b303653dca2ba139c1d7e40df0`.
- CI artifact downloads were blocked by this workspace's outbound host restrictions; no byte-for-byte comparison with the hosted CI artifact was performed. The local archive's deterministic rebuild test passed. CI artifacts remain available through the run page for the owner.
- Store account, publisher name clearance, manual gates, store upload/review and public store installation are **pending**. Website production deployment was not changed by this preparation.

**Decision: prepared for owner acceptance testing; not yet cleared for public submission.** Complete section 3 before pressing Publish.

### Follow-up credential check

An additional offline source/history/build/archive secret scan found no unresolved credential findings after reviewing public hashes and a bundled React false positive. The scan is now a CI gate and validates itself with a synthetic detection canary. See EDGE_SECURITY_REVIEW.md for scope and exclusions. The extension ZIP itself is unchanged; its SHA-256 above still applies. No API keys or shared backend credentials are needed to install or use Hush.

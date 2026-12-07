<div align="center">
  <img src="public/brand/hush-mark.png" width="64" alt="Hush icon" />
  <h1>Hush</h1>
  <p><strong>The internet. Without the interruptions.</strong></p>
  <p>A free, open-source Chromium ad blocker and its companion website.<br>Native network filtering. Per-site controls. No accounts or telemetry.</p>
  <p><a href="https://hush-adblock.vercel.app">Website & download</a> · <a href="#install">Install</a> · <a href="#features">Features</a> · <a href="#development">Development</a> · <a href="PRIVACY.md">Privacy</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
  <img src="https://img.shields.io/badge/Manifest-V3-acebc5?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/license-GPL--3.0--or--later-acebc5?style=flat-square" alt="GPL-3.0-or-later" />
  <img src="https://img.shields.io/badge/status-early_release-acebc5?style=flat-square" alt="Early release" />
</div>

---

> **Release status:** 0.2.1 is an Edge submission candidate, not a browser-store listing. The website is a working download and installation portal. Automated native Chromium integration passes in GitHub CI; individual browser/OS QA and store review remain release gates. See [testing](#testing). No claims of universal ad blocking, undetectability, or zero resource use.

## Features

- **Native network filtering** — 13,032 bundled EasyList / EasyPrivacy block and allow rules, processed by `declarativeNetRequest`.
- **Per-site control** — pause any hostname and its subdomains, or pause protection globally.
- **Independent tracker filtering** — enable or disable the EasyPrivacy ruleset.
- **Conservative cosmetic filtering** — CSS hides common ad containers, with bounded, mutation-driven checks for dynamically inserted banners and deduplicated counts.
- **Transparent statistics** — native toolbar action counts, recent per-tab block matches when the browser allows access, and a separately labeled local cosmetic count. Optional Privacy Guard events stay in session memory.
- **Local-only preferences** — dark/light appearance, import/export, site exceptions, and counter reset. No sync, accounts, advertising SDKs, or telemetry.
- **Small runtime** — no extension framework, third-party runtime scripts, persistent background page, or remote filtering service.
- **A complete companion site** — responsive dark/light design, interactive demo, actual popup-interface capture, downloadable ZIP, installation guide, FAQ, and privacy policy.

### Interface

<p align="center"><img src="public/extension-screenshot.png" width="360" alt="Hush popup interface" /></p>

The capture above uses the actual popup HTML/CSS with deterministic example-site data. It is not evidence of production blocking performance. The website's interactive preview uses explicitly labeled example counts.

<details>
<summary>Website — dark appearance</summary>
<img src="docs/website-dark.png" width="850" alt="Hush website in dark mode" />
</details>
<details>
<summary>Website — light appearance</summary>
<img src="docs/website-light.png" width="850" alt="Hush website in light mode" />
</details>

## New in 0.2

Larger typography, neutral-black/light themes, reduced-motion-aware interaction and scroll animations, dynamic banner counting, YouTube skip-button assistance, and optional Privacy Guard with local permission-attempt activity. **Not a VPN, anonymity tool, or guaranteed YouTube ad blocker.** Read [release details and limitations](docs/RELEASE_0.2.md).

## Install

1. Download `hush-0.2.1.zip` from the website, or build it with `npm ci && npm run build`.
2. Extract the archive into a permanent folder. Alternatively, load the repository's `extension/` directory directly.
3. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`
4. Enable **Developer mode**, choose **Load unpacked**, and select the directory containing `manifest.json`.
5. Pin Hush to the toolbar and reload existing website tabs.

**Update:** replace the files in the same extension directory and click Reload on the browser's extensions page. Lists ship with releases; Hush does not fetch remote rules. Unpacked extensions do not automatically update.

**Uninstall:** use your browser's extension manager. Local extension preferences and counters are removed. Exported backup files must be deleted separately.

### Compatibility

| Platform                      | Status                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| Chrome 121+, desktop          | Target platform; native Chromium CI passes, manual Chrome QA required                |
| Edge / Brave / Opera, desktop | Chromium-compatible target; individual browser QA required                           |
| Windows / macOS / Linux       | Supported through compatible desktop browsers; not a system-wide blocker             |
| Android                       | Only browsers that support loading compatible MV3 extensions; not Chrome for Android |
| Firefox / Safari / iOS        | Not supported by this build                                                          |

There is no native desktop installer or Android APK. Hush is a browser extension, not a VPN or device-wide ad blocker.

## How it works

The browser evaluates static network lists without waking a JavaScript request handler. Site exceptions use higher-priority dynamic `allowAllRequests` rules. The service worker wakes for installation, settings changes, and small content-script messages, then becomes idle.

A content script installs conservative cosmetic CSS after reading protection preferences. It checks added or changed elements in bounded batches, counting each matching container once per document lifetime, including across frames. Cosmetic totals **do not equal lifetime network blocks** and must not be summed with network matches. Pausing removes this stylesheet. Network preference changes need a page reload.

The popup requests recent browser-retained matches for the active tab via `activeTab`. It filters out allow rules when calculating recent blocks. If the browser refuses feedback, it displays a dash rather than inventing a number; the native toolbar badge remains available. Counts are not transmitted.

### Known limitations

- Network-only subsets of community lists; redirect rules, header modifications, scriptlets, and advanced anti-adblock workarounds are excluded.
- First-party ads, video ads, anti-adblock walls, and custom ad formats can get through. Hush does not bypass paywalls or promise YouTube ad removal.
- Cosmetic selectors may hide non-ad content on unusually designed pages; turn cosmetic filtering off or add an exception.
- Browser-internal pages, extension stores, and other protected pages cannot be filtered like ordinary websites.
- No browser-store review, signed CRX distribution, automated update channel, native mobile app, or measured performance benchmark yet.
- Limits: 500 site exceptions, 13,032 bundled rules (below Chromium's 30,000 guaranteed static-rule baseline).

## Development

Requires Node.js 22.12+ and npm. No application environment variables, API keys, database, or backend required.

```sh
npm ci
npm run dev          # website on 0.0.0.0:5173
npm test             # pure logic + service-worker API-fixture tests
npm run build        # ZIP in public/downloads, website in dist/
npm run preview      # preview production website
```

```text
extension/           Manifest V3 extension; load directly without a build
  background.js      Serialized settings operations and native-rule management
  content.js         Conservative cosmetic stylesheet
  popup.*            Toolbar interface
  options.*          Settings, site exceptions, import/export
  rules/             Pinned, GPL-licensed community network rules
src/                 React website (not shipped in the extension)
public/              Self-hosted assets and generated downloads
scripts/             Packaging, pinned rules refresh, browser checks
tests/               Core and mocked service-worker tests
```

### Refreshing lists

`node scripts/update-rules.mjs` reproduces the pinned rules. Before changing the pin, review the upstream source and licenses, update `THIRD_PARTY_NOTICES.md`, validate rule budgets, run tests, test on target browsers, and increment the release version. Keep the version in the manifest, package metadata, website, and packaging script consistent.

### Testing

`npm test` exercises hostname validation, rule precedence, settings serialization, rollback on API failure, message authorization, cosmetic-state handling, and bundled-rule integrity.

With the development server running:

```sh
npm run test:browser
```

The bundled headless-shell browser runs website checks and actual popup UI code against a deterministic browser-API fixture. These tests passed for theme persistence, mobile overflow, navigation, demo toggles, downloads, FAQ/privacy dialogs, and popup switches. A minimal Linux image may use the bundled NSS libraries extracted under `.cache/`.

**Native extension integration passed on GitHub’s full Chromium/Linux runner** ([verified run](https://github.com/sdlksdsf/AdBlocker/actions/runs/47662787506)). The real extension loaded, site exceptions updated native rules, global pause and tracker switches changed rulesets, and a controlled local ad endpoint was blocked with `ERR_BLOCKED_BY_CLIENT`. Allowlisting the fixture site restored the request and cosmetic content. Legitimate page content remained visible. Version 0.2 CI also verifies dynamic-container deduplication, a controlled YouTube skip-button fixture, and Privacy Guard enforcement/cleanup. The privacy test uses a separate manifest with pregranted optional permissions; the production manifest remains opt-in. Manual prompt UX still needs QA.

The development sandbox only provides headless-shell and cannot run that native suite locally. GitHub CI installs full Chromium and runs it automatically. You can also run it with a full extension-capable executable:

```sh
RUN_EXTENSION=1 CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

Before a stable release, complete the manual checks in [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md). Mocked API tests are not a substitute for native filtering tests.

### Deployment

The website is a static Vite build. `vercel.json` supplies build settings and security headers. Deploy `dist/` on a static host, or connect this repository to Vercel with `npm run build` and output directory `dist`. The ZIP is rebuilt as part of every build; no binaries need to be committed.

## Privacy & security

Read [PRIVACY.md](PRIVACY.md) for permissions, storage, retention, and hosting details. Read [SECURITY.md](SECURITY.md) before reporting a security concern. No passwords or browsing details should be posted in public issues.

## Contributing

Bug reports, compatibility testing, accessibility improvements, and careful filter changes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please include browser/version, reproduction steps, and whether disabling network or cosmetic filtering resolves the issue; redact sensitive URLs.

## Credits & license

Hush is GPL-3.0-or-later. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Network lists are derived from uBlock Origin Lite's compiled EasyList and EasyPrivacy rules. The UI uses self-hosted DM Sans and Lucide icons.

Independent project. No browser-vendor affiliation. Provided without warranty.

## Microsoft Edge store submission

See [the submission kit](docs/EDGE_STORE_SUBMISSION.md) for account setup, exact upload files, copy-ready listing and privacy disclosures, certification notes and mandatory manual Edge gates. See [security review](docs/EDGE_SECURITY_REVIEW.md) for scope, changes and residual risks. Hush is not yet approved or published in Edge Add-ons. The deployed website may lag this candidate until separately updated.

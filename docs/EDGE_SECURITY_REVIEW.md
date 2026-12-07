# Edge release candidate security review — Hush 0.2.1

Date: 2026-12-06. Scope: repository extension source, packaging, permissions, storage disclosures and automated tests. This is a source review and regression-test pass, not an independent penetration test, malware certification, guarantee of store acceptance or guarantee of zero vulnerabilities.

## Threat model

Untrusted inputs: visited pages and their DOM, synthetic page events, imported settings, malformed runtime messages, dependency updates, filter-source changes. Trusted components: browser extension isolation, packaged scripts, the authenticated publisher and release toolchain. The user can inspect/change a local unpacked copy; open-source software is not protected by hiding code. No API keys or shared backend credentials are needed or embedded.

Highest-impact operational threat: compromise of the Microsoft publisher account or GitHub release source. Mitigate with MFA/passkeys, restricted collaborator access, reviewed changes and preserving exact release hashes/source. These account settings require owner verification and were not certified by this review.

## Implemented hardening

- Privileged runtime commands require matching extension ID, exact popup/options document URL, and top-level frame when frame information is supplied. Content scripts cannot read settings/event logs or mutate settings through those commands.
- Malformed messages/settings patches reject without saving changes. Imported settings have a 100KB limit and 500-exception limit. Field types are checked and unknown settings are discarded.
- Hostname validation now rejects backslashes and percent-encoded URL normalization tricks, overlong DNS labels and overlong resulting hostnames. Text is rendered with textContent, not HTML interpolation.
- Extension-page CSP permits only packaged scripts, rejects objects, base changes, form submission, framing and outbound connections. No externally_connectable or web_accessible_resources declaration. No runtime eval/new Function, custom update URL or remote executable downloads were found in the reviewed extension.
- Incognito/InPrivate is explicitly disabled in the manifest, matching the regular-profile scope of Guard.
- Counter addition saturates at Number.MAX_SAFE_INTEGER and repairs invalid existing totals instead of allowing unsafe arithmetic.
- ZIP packaging uses a fixed file allowlist, rejects nonregular source files, emits SHA-256 and deterministic timestamps, and includes license/privacy/notices. Regression tests verify archive entries and reproducibility.
- CI has read-only repository permissions and separate Chromium and Microsoft Edge native integration jobs. No publishing secrets or automatic store deployment were introduced.

## Existing safeguards reviewed

- Only required DNR/storage/activeTab plus HTTP/HTTPS hosts are requested at install. Guard requests contentSettings/scripting/privacy only on explicit enable.
- No cookies/history/debugger/nativeMessaging/proxy permissions. No country routing included.
- Runtime sender ID is checked. Settings changes are serialized; browser-rule application failures trigger rollback.
- Backups cannot silently enable a previously disabled Guard. Optional permission removal updates state.
- Privacy events are capped at 100 session entries; only hostname/category/time/tab ID are retained. Content-script signals throttle each category; worker deduplicates repeated same-tab/host/category observations.
- Cosmetic work batches mutations and counts distinct containers. Count reports are bounded. This is not a guarantee against resource exhaustion by arbitrarily large hostile pages.
- Browser contentSettings are the enforcement boundary; page hooks and DOM notices are advisory and forgeable. This limitation is explicitly disclosed in UI policy/listing text.
- Filters are bundled from pinned upstream source; supported action types exclude redirects and header modification. Licenses and provenance are retained.

## Residual risks and release blockers

- Browser bugs, supply-chain compromise, malicious publisher updates and local device compromise are not eliminated by these checks.
- MAIN-world page hooks can be bypassed or forged, and permission logs are not authoritative. Never use those signals to grant privileges or claim complete protection.
- Browser settings can conflict with enterprise policy or other extensions. Media streams already running are not stopped; reload is needed for full hook cleanup.
- All-site content-script access is powerful but needed for site-wide cosmetic filtering. Browser isolation is relied upon; no claim of formal verification is made.
- Filtering can break websites and does not guarantee YouTube in-stream removal. Bundled lists become stale without reviewed updates.
- npm audit is a point-in-time advisory lookup, not a full dependency/source audit.
- Owner must complete manual native Edge grant/deny, upgrade, policy conflict, disable/uninstall, real-site, accessibility and performance checks in EDGE_STORE_SUBMISSION.md before public submission.
- Owner must verify publisher identity/name rights, support monitoring, private vulnerability reporting, privacy-form declarations and signed-out policy URL access.

## Evidence

Local tests: 17 passing tests after hardening, including malicious/malformed message cases, hostname normalization, CSP/surface checks, rule validation and deterministic ZIP tests. `npm audit --json`: zero known vulnerabilities at review time. `npm run build`: successful; benign Lucide bundler directive warnings remain. `git diff --check`: clean at review time.

Native browser CI outcomes are recorded in the release result section of EDGE_STORE_SUBMISSION.md after runs complete. Headless Guard enforcement tests use a fixture with optional permissions pregranted; they do not verify the interactive permission prompt. Manual Edge gates remain separate even if CI passes.

## Follow-up: secrets and release-pipeline audit

A dedicated offline `detect-secrets 1.5.0` scan covers tracked/untracked nonignored source text, unique reachable Git-history text blobs (including deleted versions), built website text, and unpacked release archives including nested source/submission ZIPs. Binary assets, ignored local environment files, credentials held by the platform, unreachable Git objects and third-party service dashboards are outside scope. No candidate credentials are sent to verification endpoints. Findings report location/type only, never raw values.

The scanner includes a synthetic private-key-header canary and refuses to report success unless detection works. Reviewed false positives are the public upstream filter commit, syntactically valid npm integrity checksums, and one exact finding digest for a greedy match across bundled React code. The React finding is 118621 characters of code after a password-input keyword, not a credential; a changed match requires review. No broad file exclusion was used to dismiss it.

Local scan found no unresolved credential findings. The extension requires no provider API key, database credential, service-role key, private signing key, shared password or backend token. No secret rotation was indicated by the reviewed results. This is not proof that unknown or unusually formatted secrets cannot exist.

Prevention added: credential/deployment-state ignore patterns, full-history offline scanning as a CI release gate, checkout credentials not persisted, and GitHub Actions pinned to exact commits. Git ignore rules do not protect a secret already committed; the historical scan is separate. If a real secret is ever found, revoke/rotate it first and coordinate history cleanup; merely deleting its current file is insufficient.

Store-policy readiness remains as documented in EDGE_STORE_SUBMISSION.md. No excessive new runtime permissions, remote executable code, telemetry or unsupported privacy claims were added. Microsoft certification, publisher-name rights, owner privacy declarations and interactive/manual acceptance gates still cannot be signed off by this automated scan.

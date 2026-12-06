# Stable-release gates

Automated checks completed locally and in GitHub CI:

- [x] Core logic, manifest/rules validation and mocked service-worker tests
- [x] Production site build and downloadable ZIP generation
- [x] Website desktop/mobile browser checks, dark/light persistence and dialogs
- [x] Actual popup HTML/JS tested against a deterministic browser-API fixture
- [x] Full native Chromium extension load, settings and ruleset updates on Linux CI
- [x] Native network rejection (`ERR_BLOCKED_BY_CLIENT`) using a locally resolved known ad hostname
- [x] Per-site exception restores the blocked local request and cosmetic content
- [x] Ordinary fixture page content remains visible

Evidence: https://github.com/sdlksdsf/AdBlocker/actions/runs/47659860702

Still required before advertising a stable browser-store release:

- [ ] Load the real extension in Chrome, Edge, Brave and Opera; confirm no manifest/ruleset/service-worker errors
- [ ] Request a known blocked endpoint and verify `ERR_BLOCKED_BY_CLIENT`; do not treat a DNS failure as blocking
- [ ] Verify legitimate content and upstream allow rules remain usable
- [ ] Add a site exception, reload, and confirm network + cosmetic protection is disabled for it and subdomains
- [ ] Verify unrelated sites remain protected
- [ ] Toggle global pause/resume and tracker filtering, reload, and test actual requests
- [ ] Check iframe behavior, navigation, service-worker suspension/restart and browser restarts
- [ ] Verify native toolbar counts, activeTab match access and fallback on browsers denying feedback
- [ ] Import/export preferences, malformed files, max exceptions and local counter reset
- [ ] Keyboard/screen-reader review, zoom, high contrast and reduced-motion preferences
- [ ] Measure CPU/memory and page-load costs on representative sites; publish methodology before performance claims
- [ ] Windows/macOS/Linux checks; separately investigate named Android browsers before claiming support
- [ ] Recheck list licenses, source availability, permissions disclosure and privacy policy
- [ ] Store developer-account setup, listing screenshots, reviewer instructions and review approval
- [ ] Publish versioned release assets and checksum; establish filter-update/release schedule

No guarantee of complete video-ad removal, anti-adblock evasion, or zero overhead is made.

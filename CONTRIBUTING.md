# Contributing to Hush

Thank you for helping make the browser quieter.

1. Open an issue describing the bug or proposed change. Avoid sensitive URLs, screenshots, and browsing details.
2. Keep a change focused. The extension uses plain JavaScript; React is only for the website.
3. Run `npm ci`, `npm test`, and `npm run build`. Test the website with `npm run test:browser` while the dev server is running.
4. For extension changes, also load `extension/` in a full Chromium browser. Verify protection, exceptions, and reload behavior against the release checklist.
5. Include accessibility and reduced-motion behavior in UI testing. Avoid remote code, analytics, polling, or unexplained permissions.
6. Document new third-party assets and licenses. Filter changes must preserve upstream provenance and exceptions.

Contributions are licensed under GPL-3.0-or-later. Changes should not introduce claims of universal ad blocking, undetectability, or unmeasured performance guarantees.

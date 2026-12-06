# Third-party notices

Hush is an independent project, not affiliated with browser vendors, EasyList, AdGuard, or uBlock Origin.

## Bundled network filtering data

- Source: https://github.com/uBlockOrigin/uBOL-home
- Pinned commit: `6f9cfb93d0d1253846d3e2a05aa1200b88448302`
- Retrieved December 6, 2026.
- Inputs: `chromium/rulesets/main/easylist.json` and `chromium/rulesets/main/easyprivacy.json`.
- Maintainers: uBlock Origin Lite contributors and EasyList / EasyPrivacy contributors.
- Upstream distribution license: GNU GPL version 3. EasyList / EasyPrivacy source filter lists are dual-licensed GPL-3.0-or-later / CC-BY-SA-3.0. Hush uses the GPL option.
- Upstream filter project: https://github.com/easylist/easylist
- Modification: retain only block, allow, and allowAllRequests actions; preserve identifiers, conditions, and priorities. Omit redirects and header modifications (Hush does not bundle upstream redirect resources or scriptlets).
- Bundled result: 3,754 EasyList rules; 9,278 EasyPrivacy rules. A single rule may cover multiple domains. These are network-only subsets, not full uBO Lite filtering.
- Corresponding source and changes are available in this repository. See `scripts/update-rules.mjs` for reproducible retrieval from the pinned upstream source.
- LICENSE contains the complete GPLv3 text. Preserve this notice with redistributed packages.

## Website dependencies and assets

- React / React DOM — MIT, Meta Platforms, Inc. and affiliates.
- Lucide icons — ISC, Lucide contributors.
- DM Sans — SIL Open Font License 1.1, retained in `public/fonts/LICENSE.txt`; self-hosted font distributed via @fontsource-variable/dm-sans.
- Vite — MIT, Vite contributors (build tooling).
- fflate — MIT, Arjun Barrett (packaging tooling).

The Hush wordmark, icon, interface, CSS sphere, and CSS illustrations are original project assets. Browser names are trademarks of their respective owners. Monochrome browser symbols are illustrative, not endorsements.

# Palette v0.5 — Token Mapping (local test build)

This version extends the supplied Palette v0.3 source (uploaded as v0.4 ZIP). It keeps the same local Node.js / Express / Playwright architecture and browser interface. No cloud services, new dependencies, external AI API, or Git deployment are required.

## Run on Windows

1. Extract the entire ZIP to a new folder. Keep the old version separate.
2. Open Terminal in `palette-live-v0.5` (the folder containing `package.json`).
3. Run `npm install`.
4. Run `npx playwright install chromium` (you can skip this if the compatible browser is already installed).
5. Run `npm run dev` (or `npm start`).
6. Open http://localhost:4173. If the old app is already running on that port, stop it first with Ctrl+C in its terminal.

Enter a public URL, choose the viewport, and select Scan live site. The new Token Mapping tab opens after a successful scan. Use the search field, Changed only filter, expandable token groups, instance count buttons and hover/focus copy icon. Edit lets you choose a detected value or restore the master default; Reset restores the automatic recommendation. Mapping CSV exports the current mapping including overrides. The existing JSON/CSV/CSS exports still export extracted styles, not a Figma import file.

## Mapping behavior

- All six original source JSON files are bundled unchanged in `tokens/`, outside the public frontend folder. Only the Website-brand master is read for recommendations in this release. 112 eligible literal tokens are shown: the approved color groups and nine font-family roles. Protected groups and aliases are not modified. No source file is written by the application.
- Section colors use explicitly identified full-width semantic surfaces and their area; the page root is de-emphasized when sections exist. Neutral text and borders and interactive fills/labels use context and surface contrast. Extra brand groups are conservative: explicit author class hints such as `brand-primary-dark-base` can support a recommendation; otherwise defaults remain. Alpha and state tokens normally remain at their defaults unless matching evidence exists. No synthetic shade scales are generated.
- Font suggestions use the first declared named family on direct text with identifiable roles. Known unloaded web fonts and generic families are excluded from automatic recommendations; rendered glyph-level font identity is not verified, so font recommendations are capped at Medium confidence. Unclear roles retain defaults.
- Counts are derived from extracted matching rows (color properties or font-family occurrences), with role-specific evidence separate. The instance inspector shows exact raw browser values and pages of 100 records. Opaque integer RGB values may be shown as equivalent hex; translucent/fractional values are not rounded. Default color hex comes from the original Figma metadata; alpha defaults retain source precision.
- Overrides are session-only and limited to existing observed values or master defaults. Each new scan resets overrides. CSV includes the final suggested values. The original token structure is not overwritten or re-exported as a website-specific six-file package in this test version.

## Verification

`npm test` runs seven dependency-free Node tests (registry, exact counts, section/typography/interactive mappings, ambiguity, lossless display, master integrity, scan isolation). These tests passed during packaging. A real Chromium fixture was also executed in the development environment, using the actual extraction function and mapper; the UI was exercised against its 130 real extracted records using a test-only API response. The fixture tested the mapping table, instance inspector, overrides/reset, existing tab switching, and changed-only filter. Live network navigation and actual localhost clipboard success were not verified in the development environment. There is no fixture mode or fake scan response in the shipped application.

## Scope and limitations

This is a local test build, not the full Super Token production specification. The supplied ZIP supports one page / one viewport per scan, not sitemap discovery or multi-page aggregation. Those features remain outside this incremental release. The existing 12,000-element cap, in-memory scan lifecycle and CSS inventory remain. Pseudo-elements, iframes, shadow DOM and interactive state exploration are not implemented. Some sites may be restricted by robots.txt, authentication, bot protection or cross-origin stylesheet restrictions. The app binds to loopback only; do not expose it publicly. The original scanner's network restrictions are not a comprehensive public-deployment security boundary. Organizational approval is still needed for running local tooling or scanning company sites.

## Files

- `server.js`: original local server and real scan endpoint, now returning token recommendations.
- `extract-page.js`: original browser extraction, with role/surface context and direct font-family records added.
- `token-mapper.js`: registry and rule-based recommendations.
- `public/index.html`, `public/mapping-ui.js`: existing interface plus mapping tab.
- `tokens/`: byte-identical source token files.
- `tests/`: automated mapping checks.

## v0.6 workspace
Token Mapping now contains Brand Primitives (five categories) and Component Theming (Light/Dark Surface). All 1,317 tokens in those groups are visible. Automatic mapping remains limited to the existing 112 approved color/font literals. Component aliases show inherited changes and support manual reference selection for non-system local color aliases; no automatic alias retargeting. External aliases are preserved, not resolved. Other categories are read-only. Overrides are session-local; CSV export includes the workspace, not a Figma import file. Raw inventory tabs remain separate.

## v0.7
Brand Primitives and Component Theming are now the top-level navigation. Raw inventory tabs are removed from the UI; extraction, instance inspection and exports remain. Default port remains 4173; if occupied the server tries the next available port and prints its URL.

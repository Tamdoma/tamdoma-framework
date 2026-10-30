# Fork notes merged: declared-facts (A, B, C)

Sources: declared-facts-A.md, -B.md, -C.md in this folder, 2026-10-29, HEAD 06df22700d. Tags name the slots that wrote the point.

## Q1 composition resolution (#483)

- Options:
  - Resolve through declared records, delete the guesses (A,B,C). Keep checks 16, 17, 18 and their rules (A,B,C; X3).
  - Widen heuristics: rejected (A,B,C). Drop 16/18: rejected (A,B,C). Missing-record fallback to old guesses: rejected (B).
- Custom page file, slots differ:
  - Composition `page` → `.page-map.json` entry → route file in `sources` (A,B).
  - Composition `page` → Astro file-route rule (`/x/y/` → `src/pages/x/y.astro` or `x/y/index.astro`, `/` → `index.astro`), because `verify-astro-architecture.js` also runs at the pre-page gate (`subroutines/phases/pre-page-gate.md`) with `--composition-maps-path`, before any page map exists (C).
- Data file: page-map `data_file` (A,B,C); delete `src/data/pages/<slug>.json` and `src/data/<type>(s)/` (A,B,C).
- Template route and members, slots differ:
  - Open for the plan (A).
  - Writer manifest join, the same authority page assembly uses: `_shared/scripts/family-membership.ts` (`--compositions`, `--writer-manifest`), `unit_id` → `route` → page-map entries → dynamic route file in `sources`; writer manifest path wired as an explicit gate input, not searched (B; `page-assembly.md` "Choose each page's file" names that resolver).
  - A `[param]` route whose rendered tags match the template's component set (C).
- Component: `component` + `variant` → component map (`imageVariant` when `image`) → `astroComponent`; delete `compIdToPascalVariants` (A,B,C). Reuse `_shared/libraries/component-loader` and compare the real import and local alias (B).
- Check 17: look in the page and the resolved component file (A,B,C); a split in another section does not count (B).
- Check 18: resolved custom route file must exist and have no `[param]` segment (A,B,C).
- Evidence: `composition-checks.js` three `relPage === slug` copies and two `typeLower` route searches; `verify-composition-coverage.js` basename data paths; `kit/pattern-page-map-writer.cjs`; `page-assembly.md` steps 7 and 8 (`template` is the layout, B,C); composition and component-map contracts (A,B,C).
- Pitfalls:
  - Coverage fixture runners materialize data files with no page map (C names seven runners, B names reader-consistency, composition-spine, writer-proof tests). Removed by: materializers write the page-map entry from data they hold; expectations unchanged.
  - Stale-member and orphan detection lost with directory scans (B). Removed by: compare declared membership with page-map data files.
  - Ambiguous or missing binding (B,C). Removed by: a named finding, never a first match.
  - `data_file` is `src/data/_approved/pages/` in bindings vs `src/data/pages/` in coverage (A,C). Removed by: judge the file the page imports, which the binding names.
- Open: three spellings of a page's data path (C), recorded only.

## Q2 navigation action entry (#484)

- Pick: closed link-or-action union, `{label, href: string}` or `{label, href: null, action: "consent-open"}`; both, neither or an unknown action refused (A,B,C).
- Scope, slots differ: footer links only (B); every `invalidLink` caller, header too (C); footer named (A).
- Consumers: `collectNavigationClosureHrefs` already skips (A,B,C); `projectRelatedPageRoutes` crashes on `null` (B proved `TypeError ... reading 'split'`, C) → filter to string `href`; `dev-build-emdash/scripts/build-seed.ts` turns a missing href into `"#"` (C) → skip action entries.
- Render: `<button type="button" data-consent-open>`; `consent-lifecycle.md` declares `data-consent-open` beside `data-consent-accept` and the banner or CMP wiring listens for it (A,B,C).
- Proof, slots differ: validator, projection and nav-closure fixtures only (A,C); also a browser fixture that reopens the banner by keyboard without changing the stored choice (B).
- Rejected: any `action` string skipped (A,B,C); fragment href (A,B,C).

## Q3 script execution under consent (#485)

- Pick: read `privacy.consent.mode` and `default` (same fields `verify-consent-lifecycle.js` reads); deny-first: one pre-grant read, grant through the declared path, then today's polls; `none` or granted default: unchanged (A,B,C).
- Grant path: `simple_banner` clicks `[data-consent-accept]` through the existing `eval` op (A,B,C); `external_cmp` dispatches the `window` `consent_update` event the bridge listens for, not a `dataLayer.push` (B, fixture `external_cmp-denied-pass`; A said dataLayer).
- Pre-grant: loader request absent; `window.gtag` may exist (the consent-default stub defines it) (B; A said global absent). Single read after the existing settle wait (C).
- Missing accept marker on a deny-first site: named fail, not a timeout (A,B,C). Static gate: make the marker blocking for `simple_banner` so two gates agree (C asks); align contract wording (B).
- Proof, slots differ: stub-adapter self-test cases (A,C); plus a real browser transition fixture reusing `test/lead-trigger` (B).
- Consumers: `dev-build-emdash/scripts/gate-script-execution.ts` and its tests run this script on a deny-first EmDash fixture (C).
- Rejected: skip consent sites, seed storage (A,B,C); grant via direct `gtag` call (B); a second runtime consent gate (B).
- Probe (A, 2026-10-29): blepsis 0.1.0, `open_tab`, `navigate` to a loopback deny-first page, `network` (0 `gtag/js` lines), `eval typeof window.gtag` (`function`), `eval` click of `[data-consent-accept]` (`clicked`), `network` after 2 s (`gtag/js?id=G-PROBE00000` listed), `stop`. Cleanup: per-tab daemons stopped, server stopped, scratch removed; blepsis has no tab-close op (same as the gate today).

## Q4 painted background (#490)

- Options:
  - `elementsFromPoint` paint stack (A); rejected by B (hit testing skips `pointer-events: none`, pseudo-elements, mixed backings) and C (large rewrite, lands on unresolved over photos anyway).
  - Out-of-flow rule (B,C): walking up, an `absolute`, `fixed` or `sticky` box at or before the first opaque layer with no opaque layer inside it → `unresolved` ("out-of-flow overlay"); an opaque backing inside the box still scores. B prototyped it in scratch: the overlay fixture went from 2 false fails to 2 unresolved, all 16 self-test cases still passed.
  - Pixel sampling: rejected (A,B,C).
- `aria-hidden`, slots differ: report separately without failing (A); skip and count (C); keep scoring, WCAG exempts by function, not by accessibility exposure (B, W3C Understanding 1.4.3 and WAI-ARIA 1.2 `aria-hidden`, read 2026-10-29).
- Pitfalls: real overlay defects become unresolved (B,C), removed by the existing unresolved review path in `text-contrast-measurement.md`; an opaque layer inside the box keeps the score (B,C).

## Q5 root route (#491)

- Pick: delete the `entry === ""` clause in `readBuildOriginRoutes`; producer unchanged; non-string still refused (A,B,C). B proved `[""]` → `["/"]`, 12/12 site-capture tests before and after.
- Rejected: producer only, both, shared reader (A,B,C).

## Q6 split

- One issue, five leaves, one per report, no `blocked-by`, every leaf carrying all five sources (A,C). B wrote "one epic with five leaves" with the same five leaves and sources; an epic holds issues (shapes), so the tree is one issue.
- Q2 and Q3 share consent wording only, no code dependency (B,C).

## Off route candidates

- One built fixture site running the whole gate set (C): machinery, outside these outcomes.
- Three data-path spellings (C): recorded.

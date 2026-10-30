# Plan: footer-action-entry

Slot A synthesis from `brief.md` + `design.md`. Scope: navigation-spec-v1 footer links gain a second entry kind `{label, href: null, action}` with `action` from a closed list; header/dropdown/mega-menu links stay route-only; projections and the EmDash seed skip action entries; contract text states the union and the `<button type="button" data-consent-open>` render rule.

## Decisions

- D1: `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` exports `NAVIGATION_ACTIONS = ['consent-open']` (const array, frozen is not required by any caller; plain const). One list, one owner file, exported for future verifiers.
- D2: `invalidLink(link, label)` gains a guard before the href check: `link.action !== undefined` -> return `` `${label}.action is not allowed` ``. This refuses `action` on every desktop surface (top-level link/cta, dropdown `groups[].items[]`, mega-menu `categories[].items[]`) and on footer links that fall through to `invalidLink`. Extra keys such as `isFeatured` stay unjudged, as today.
- D3: new `invalidFooterLink(link, label)` used by `invalidNavigationSpec` for `footer.columns[].links[]` only:
  1. `link` must be an object (`` `${label} must be an object` ``).
  2. `link.label` must be a string (`` `${label}.label must be a string` ``).
  3. `link.action !== undefined`: action branch -> `link.href` must be `null` (`` `${label}.href must be null when action is set` ``), `link.action` must be a non-empty string (`` `${label}.action must be a non-empty string` ``) and a member of `NAVIGATION_ACTIONS` (`` `${label}.action must be one of: consent-open` ``). Returns null on pass.
  4. Otherwise `invalidLink(link, label)` (string `href` required; `neither` case -> `` `${label}.href must be a string` ``).
- D4: `projectRelatedPageRoutes` treats action entries as non-links, not as absent containers: filter `column.links` to `typeof link.href === 'string'` when collecting footer containers AND filter the resolved container's links to string `href` before `normalizeRouteHref` calls. The action entry must not strip a column from the container scan (a column holding only an action entry plus the consuming page must still resolve), and must never reach `normalizeRouteHref`.
- D5: `collectNavigationClosureHrefs` unchanged; `addHref` already drops non-string `href`.
- D6: `projectCountyGroupedCities` in `verify-canonical-data-source-fixtures.js` filters `column.links` to string `href` in the footer fallback branch, so an action entry in a county-labelled column cannot leak a `{href: null}` city into the dataset.
- D7: `dev-build-emdash/scripts/build-seed.ts` footer menu loop skips `link` entries whose `href` is not a string (`typeof link.href !== 'string' -> continue`); desktop/dropdown/mega-menu loops unchanged (spec refuses `action` there before it reaches the seed). If the skipped links leave `footerItems` empty, no `footer` menu is emitted (existing `footerItems.length > 0` guard).
- D8: Contract text updates:
  - `design-create-compositions/kit/contracts.md` Navigation Spec Schema: footer link entries are the union `{label, href: string}` | `{label, href: null, action}` with `action` in the closed list `["consent-open"]`; both/neither/unknown refused; `action` refused on desktop items.
  - `design-create-compositions/subroutines/finalize/composition-validator.md` Gate 5: add a check step for the union and the closed list.
  - `dev-build-astro/libraries/typed-nav-rendering.md`: footer action entries render as `<button type="button" data-consent-open>`; route links render as anchors (Q2 consumers line).
  - `dev-build-astro/subroutines/prep/shared-data-prepass.md`: Footer chrome carries `{label, action}` entries unchanged; canonical projections (county-grouped-cities slice, related-page-routes Step item 6) skip them.
  - `.claude/docs/canonical-data-sources.md`: `county-grouped-cities` and `related-page-routes` input-slice cells state that footer action entries are skipped; the agent-mediated fixture list gains `pass-related-page-routes-footer`.
  - `dev-build-astro/subroutines/analytics/consent-lifecycle.md`: the reopen control is a footer-rendered `<button type="button" data-consent-open>`; `simple_banner` reopens the banner on it, `external_cmp` opens the CMP on it.

Open design question resolution: every reader of `footer.columns` links found under `.claude/skills` and `.claude/hooks` was checked (`lib/navigation/index.js`, `verify-canonical-data-source-fixtures.js`, `build-seed.ts`, `blueprint-fixture.ts` producer-only, emdash `adapters.ts` copies footer chrome opaquely, satellite renderers/audit scripts use unrelated `columns` variables). The three consumers named in the design are the only spec/footer-link readers; D4/D6/D7 cover them. No fixture or spec under `.claude/` carries a desktop `action` key today, so refusing it (D2) breaks nothing.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` (owned code)
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` (selfTest harness; cases already added)
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (record + `projectCountyGroupedCities`)
- `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/{consent-open,footer-action-*,desktop-action}/` (new fixtures, committed)
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/pass-related-page-routes-footer/fixture.json` (new fixture, committed)
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` (footer menu loop ~line 455)
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` (committed case)
- `docs/reference-index.md`; contract docs listed under D8

## Interfaces

- `NAVIGATION_ACTIONS` (new export, `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js`).
- `invalidFooterLink` stays module-private; `invalidNavigationSpec` calls it for footer links. No export-shape change beyond `NAVIGATION_ACTIONS`.
- `verify-nav-closure.js` selfTest tuple gained a fifth element `expectedFindingContains` (substring match on stderr findings, landed at planning), used by the six new cases to pin `footer.columns[0].links[0]` / `desktop.items[0]` paths.

## Waves

| Wave | Unit | Owns | Prereq | Shared test resource |
|---|---|---|---|---|
| 1 | U1 nav-lib union + projection skip | `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js`; `verify-canonical-data-source-fixtures.js` (D6 filter only) | none | `nav-closure-selftest`, `canonical-fixtures` |
| 1 | U2 seed skip | `.claude/skills/dev-build-emdash/scripts/build-seed.ts` | none | `build-seed` |
| 2 | U3 contract text + doc assertions | the six doc files under D8; `verify-canonical-data-source-fixtures.js` doc-assertion record | U1 (its proof command reruns the harness containing the U1 fixture record) | `canonical-fixtures`, `footer-action-contract-docs` record |

U1 and U2 share a wave (disjoint paths, disjoint checks). U3 waits on U1 because `canonical-fixtures` runs the `pass-related-page-routes-footer` record, which needs D4. U3's own doc assertions ride the same harness, so they land with the docs, after U1.

## Done-criterion proofs

- C1 (spec with action entry loads, closure passes, projection returns no entry, seed emits no item; base refuses):
  - `akrogon run-check --name nav-closure-selftest -- node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` — `consent-open` fixture exits 0. RED observed at planning: `NAV_CLOSURE_SPEC_INVALID:...footer.columns[0].links[0].href must be a string`, exit 1. Size: seconds. Rerun: on any edit to `lib/navigation` or `verify-nav-closure.js`.
  - `akrogon run-check --name canonical-fixtures -- node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — `pass-related-page-routes-footer` dataset equals `[terms, contact]`. RED observed: `[FAIL] Cannot read properties of null (reading 'split')`. Size: seconds. Rerun: on any edit to `lib/navigation`, the verifier, or its fixtures.
  - `akrogon run-check --name build-seed -- bun test --isolate --timeout 240000 -t 'happy path' ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` — footer menu carries no `Cookie settings` item. RED observed: `expect(received).not.toContainEqual ... label: "Cookie settings"` (seeded as `#`). Size: seconds-minutes. Rerun: on any edit to `build-seed.ts` or the test.
  - "on the base commit the spec is refused" is proven by the red-first run above plus the permanent `footer-action-neither` case.
- C2 (each refusal, naming the entry's path):
  - `nav-closure-selftest` cases `footer-action-unknown`, `footer-action-blank`, `footer-action-both`, `footer-action-neither`, `desktop-action` each expect exit 1, `NAV_CLOSURE_SPEC_INVALID:` prefix and `footer.columns[0].links[0]` / `desktop.items[0]` path substring. RED observed at planning: both/neither/unknown/blank refuse for the old `href must be a string` reason (the union makes them deliberate breaks once it lands); `footer-action-both` and `desktop-action` exited 0 on the base. Size: seconds. Rerun: on any edit to `lib/navigation` or `verify-nav-closure.js`.
  - Trace check (decision vs condition): D3's action branch can break "both" only by accepting a string `href`; the `footer-action-both` fixture fails on exactly that (exit 0 post-change). It can break "unknown/blank" only by skipping the list/emptiness checks; those fixtures name their error kinds. It can break "neither" only by accepting `href: null` without `action`; that fixture fails on that. D2 can break "desktop refuses action" only by omitting the guard; `desktop-action` fails on that. No condition these decisions can reachably break lacks a case.
- C3 (unchanged verdicts/projections for action-free specs): the same `nav-closure-selftest` (10 pre-existing cases all still run) and `canonical-fixtures` (all pre-existing records incl. `pass-related-page-routes` isFeatured passthrough, `fail-related-page-routes-*`, `fail-empty-source`). D4's filter is a no-op on all-string containers; these fixtures prove it. Size: seconds.
- C4 (contract text states union, closed list, projection skip, `data-consent-open` button): `footer-action-contract-docs` record added to `verify-canonical-data-source-fixtures.js`, run via `canonical-fixtures`. Asserts: `contracts.md` names `consent-open` and the `href: null` action union in the Navigation Spec Schema section; `composition-validator.md` Gate 5 checks the closed action list; `shared-data-prepass.md` Footer chrome carries action entries and its projection inputs skip them; `canonical-data-sources.md` footer-reading projections skip action entries; `consent-lifecycle.md` and `typed-nav-rendering.md` carry `data-consent-open`. RED at planning: all assertions absent (docs unwritten). Size: seconds.

No paid actions, no env values, no operator steps. No browser test for the button reopen (chart Off route: it would test our own fixture page, not generated output).

## Doc checklist

- `.claude/skills/design-create-compositions/kit/contracts.md` — Navigation Spec Schema footer union + closed list.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 5 union check.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` — footer action render rule.
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — footer chrome carry + projection skip.
- `.claude/docs/canonical-data-sources.md` — projection skip + fixture list.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — reopen control contract.
- No agent definitions, hooks, or workflow docs affected.

## Notes for review

- Design "Q2 consumers" correction 3 replaces "the `typed-nav-rendering.md` line"; no existing line in that file covers footer rendering, so U3 adds the rule rather than replacing a line.
- `dev-build-astro/subroutines/phases/content-extraction.md` and `subroutines/finalize/page-assembly-finalize.md` mention `related-page-routes` but only for prop-ownership gating; their text stays consistent without edits, so they are not in the doc checklist. Flagging in case review reads them differently.

## Implementation notes

- 2026-10-29: F1 repair rejects `action` on dropdown and mega-menu desktop parents before type dispatch, as brief C2 requires header links carrying a string `href` and `action` to be refused; D2 omitted those parent branches.

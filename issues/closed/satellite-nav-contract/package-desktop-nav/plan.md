# Execution Plan — package-desktop-nav

Series: `issues/open/satellite-nav-contract/ISSUE.md`
Leaf root: `issues/open/satellite-nav-contract/package-desktop-nav/`
Inputs read: `brief.md`, `design.md` (locked decisions, open questions), `docs/reference-index.md`, `learnings/LESSONS.md`, and every live surface named in `## Grounding Anchors`.

## Inherited Intent Snapshot

- Requested change: the desktop nav contract is renderer-owned. A new optional chrome-only `{{{nav_links}}}` binding emits `<nav class="site-nav"><ul>` with the same ordered entries as `{{{nav}}}`; `{{{nav}}}` stays required once and gains a chrome-header-ancestor rule; the desktop `header_fit` measure judges whichever nav form a site shows; the design lane may vary desktop nav between a bar, a rail, and a collapsed toggle.
- Outcome sought (criteria): `{{{nav_links}}}` renders `nav.site-nav` list identical to the `{{{nav}}}` items; the binding is chrome-only at most once in validator and save check; `SITE_PACKAGE_HEADER` refuses `{{{nav}}}` outside a header ancestor in both; the freeze after 1.13.2 leaves non-`nav_links` output byte-identical and pin resolution unchanged; the desktop measure reports `form` plus inline `wrapped`/`broken_labels`/`overflow_px`/`links` and the verifier/rubric fail the defect set at ≥1024; a 1.13.2 site with only a collapsed toggle at ≥1024 measures `collapsed` and passes; stub captures carry the shape; the design lane describes and judges the three forms.

## Locked Design Decisions (verbatim anchors)

1. `{{{nav_links}}}` is optional, chrome-only, at most once, expands to `<nav class="site-nav"><ul>` + shared `<li><a class="text-role-link">` builder, emits no script. `{{{nav}}}` required exactly once, unchanged output.
2. `SITE_PACKAGE_HEADER`: `{{{nav}}}` needs an ancestor `<header>` or an element with class `site-header`/`site-topbar`; enforced by the validator and the save check; rule text lives in `SITE_PACKAGE_RULES`.
3. Version after `RENDERER_VERSION = "1.13.2"` (`render-sites.ts:81`); `PACKAGE_MIN_RENDERER` untouched.
4. Desktop `header_fit` (`page-measure.mjs` `measureHeaderFit`, widths ≥1024 only): locate lists solely through renderer hooks at document scope — pooled `<ul>` candidates, `nav.site-nav`, `details.site-menu` — dedup by element. Report `form` (`inline|collapsed|none|both`); for `inline` also `wrapped`, `broken_labels`, `overflow_px`, `links`. Verifier and rubric fail on `wrapped`, `broken_labels > 0`, `overflow_px > 0`, `form none`, `form both` at 1024/1440; pass a one-row bar, a single-column rail, or a visible collapsed toggle.
5. Design lane: `site-design` instructions describe the forms and hooks; `network-plan` directions name each site's desktop treatment; variety `desktop-chrome` names it in a reason.
6. New measured shape forces `REVIEW_CAPTURE_RECAPTURE` for old captures; stub capture + `HeaderFitMeasure` carry the new fields (design: "fields land in stub capture and measured type").

## Plan Decisions

- **P-D1 — `nav_links` markup shares the exact item string.** Extract `packageNavItemsHtml(nav: NavEntry[])` from `packageMenuHtml` (`site-package-render.ts:154-162`); `packageMenuHtml` calls it; new `packageNavLinksHtml(nav)` wraps it in `<nav class="site-nav"><ul>`/`</ul></nav>`. The `<li><a class="text-role-link">` strings are then identical by construction — no aria-current is added anywhere (the current `<li>` strings carry none; "identical" in the brief means the emitted strings).
- **P-D2 — `nav_links` rides the existing binding tables.** Add `"nav_links"` to `PAGE_KIND_BINDINGS.chrome` html list (`site-design.ts:69`) so `SITE_PACKAGE_BINDING` admits it for chrome and refuses it on templates through the kind-membership check in `validatePackageBindings`; add the at-most-once count to `checkPackageRender` beside the `{{{logo}}}` count (`site-design.ts:664`); add `nav_links` to `expandPackageBindings`'s `html` map (`site-package-render.ts:131`) fed by a new `navLinks` field on `PackageBindingContext`, set once beside `menuHtml` (`site-package-render.ts:577`); pass it at every `expandPackageBindings` call site (`:362`, `:376` and any other). `{{{nav}}}` and `{{{nav_links}}}` are never substrings of each other's full token, so replace order is free.
- **P-D3 — `SITE_PACKAGE_HEADER` is a DOM ancestor check in `checkPackageRender`.** Inside the chrome block (`site-design.ts:658+`), when `{{{nav}}}` count is exactly 1: `parseHtml(chrome)`, find the deepest element whose `innerHTML` contains the `{{{nav}}}` literal (walk `querySelectorAll('*')`, keep elements containing it, drop any with a containing descendant), then require `.closest('header') ?? .closest('.site-header') ?? .closest('.site-topbar')` non-null; else `push('SITE_PACKAGE_HEADER', pkg.chrome + ': {{{nav}}} sits outside <header>, .site-header and .site-topbar')`. No DOM on the `navCount !== 1` path — the binding-count violation already owns that failure.
- **P-D4 — Rule text placement.** New line between `SITE_PACKAGE_MAIN` and `SITE_PACKAGE_H1` in `SITE_PACKAGE_RULES` (`site-design.ts:160`): `SITE_PACKAGE_HEADER: chrome's {{{nav}}} menu sits under a <header> element or an element carrying site-header or site-topbar, so the header measure can identify the chrome.` The instruction-block `.md` files re-paste it verbatim (agreement check enforces equality).
- **P-D5 — Measure semantics.** `measureHeaderFit` (widths ≥1024): candidates = pooled `ul`s inside `headerRoot` (`header, .site-header, .site-topbar`), `nav.site-nav ul`, `details.site-menu ul`, all at document scope, deduped by element identity into `uls`; visible list = non-empty rect and non-zero size. `form`: `inline` when ≥1 visible list; else `collapsed` when a `details.site-menu` summary is visible; else `none`; `both` when ≥1 visible list AND a visible summary. `rows` groups all link rects by `rect.top` within 4px tolerance. `links` = deduped `a` descendants of visible lists (any depth, `:visible`) — 0 only when nothing is visible. `wrapped` = `rows > 1` and some row holds ≥2 links (a single-column rail fails `wrapped` even with many rows — design's rail pass); `broken_labels` = count of links whose own rect list spans >1 row group (word-split via `Range` over merged text-node buffers, falling back to the link's own rects when no text); `overflow_px` = `max(0, rightmostLinkRight - min(navBound.right, viewportWidth))` with `navBound = ul.closest('nav.site-nav') ?? ul.closest('.container') ?? (pooled ? ul : (headerRoot ?? ul))`. All keys emit for every form (uniform capture shape, P-D6); `wrapped`/`broken_labels`/`overflow_px`/`links` describe the visible lists, so `collapsed`/`none` naturally report `false`/`0`. `rows` and `links` stay unjudged diagnostics (a rail's `rows` counts its stacked rows). Widths <1024 keep `measurePhoneHeader`; `PHONE_HEADER_STUB` untouched.
- **P-D6 — Verifier contract.** `measuredStateFailures` signature becomes `(state, measured, width)`: for `header` at `width >= 1024` expected keys are `{form, wrapped, broken_labels, overflow_px, links}` (uniform shape, P-D5); below 1024 the phone key set is unchanged; `menu_open` unchanged. A measured failure for `header` ≥1024 = `form === 'none' || form === 'both' || wrapped === true || broken_labels > 0 || overflow_px > 0`. `requireMeasuredJudged` currently loops only `isMenu || isPhoneHeader` (`verify-rendered-review.ts:309-313`) — extend the header branch to every width, pass `value` through with `width`, and delete the `{brand_clipped…}` subset construction at `:341-346`. The `isPhoneHeader` rename is free (the width test already lives on `capture.width`).
- **P-D7 — Frozen-bundle test reuse.** `record-expectations.ts` exports `preparePackageRoot`, `packageSiteRefs`, `renderWithVersion`, `cleanRenderOutputs` so the new browser/render tests stage the committed chain packages and spawn `renderers/<v>/render.js` exactly the way `--record` does (same request JSON shape).
- **P-D8 — Committed capture fixtures.** All 68 `home-{1024,1440}-header.json` under `.claude/hooks/tests/fixtures/unit-outcome/` carried `{rows, overflow_px}`; rewritten in place at synthesis (already committed): `rows: 0 → {form:'none', wrapped:false, broken_labels:0, overflow_px:0, links:0, rows:0}`; `rows ≥1 → {form:'inline', wrapped:false, broken_labels:0, overflow_px:<kept>, links:3, rows:<kept>}`. Matches the phone-chrome-fit leaf precedent (stub cases updated to the current contract before re-record).
- **P-D9 — No `SITE_PACKAGE_HEADER` impact on committed packages.** All three fixture chromes (`site-1`, `site-2`, `site-2-repair`) already wrap `{{{nav}}}` in `<header>` — verified.
- **P-D10 — Version is `1.13.3`.** Patch bump, same cadence as 1.13.1→1.13.2 (backward-compatible package contract addition). Confirmed no competing bump on this base (`render-sites.ts:81` = `1.13.2`).

## Doc/Code Tensions

- `dev-render-satellite/SKILL.md:141` says "New sites use 1.13.2" and `:72` names `{{{nav}}}` only → both lines updated with `1.13.3`/`{{{nav_links}}}` (current-state doc, not history).
- `dev-render-satellite/kit/quickref.md:13` names `{{{nav}}}` only → one clause for `{{{nav_links}}}`.
- `rendered-review-verify.md:43` says "every menu-open and phone `header` capture" → rephrase to cover the desktop header contract (the code already applies to both widths).
- `rendered-satellite-review.md:74` restates the old `{rows, overflow_px}` rule → replaced by the form/defect wording.
- All three chain fixture chromes already satisfy `SITE_PACKAGE_HEADER` — no package edits needed (P-D9).

## Open Questions Resolved

- `rows`: kept as a diagnostic integer (count of link-top groups); the rubric no longer judges it. OQ `links` content → integer count.
- `.site-nav` scope: document scope per design; a `nav.site-nav` outside a header still measures (nav_links is chrome-permitted anywhere; the header rule governs `{{{nav}}}`, not `{{{nav_links}}}`).
- Word-boundary splitting: Range over merged text-node buffers per link.
- Dedup: element identity across the three hook selectors (a `nav.site-nav` inside `details.site-menu` counts once).
- `form` derivation order: visible lists → `inline`; no list + visible summary → `collapsed`; neither → `none`; list + summary → `both`. Both is checked after inline so a `nav_links` bar beside the required closed menu reports `both` — the design's own example.

## Missing Resources / Operator Blockers

None. `freeze-renderer.ts` runs inside the implementation (W2-U4); no operator-only resource, no grants, `readiness.yaml` is empty.

## Synthesis-Produced Tests (committed a3b187ffd5)

Criterion tests were written and committed on the leaf branch before product code, per the plan.synthesis contract. Each `akrogon run-check` log lives under `implementation/check-red-*.log` beside this file. Committed edits also include `writePackage`'s default chrome gaining `<header>` (synthetic packages stay valid under `SITE_PACKAGE_HEADER`) and the 68 unit-outcome capture JSONs restamped (P-D8). No test required new machinery — existing runners (`bun test`, `run-fixtures.ts`, `serveStatic`, `launchIsolatedBrowser`, frozen `render.js` spawn) cover every criterion.

| Criterion | New/extended tests | Recorded red |
|---|---|---|
| 1 | `site-package-render.test.ts` nav_links case; `package-freeze.test.ts` frozen expansion; `package-desktop-nav.test.ts` pristine case | `SITE_PACKAGE_BINDING: chrome.html: {{{nav_links}}}` (1.13.2 bundle + dev validator) |
| 2 | `site-design.test.ts` nav_links membership + count; `check-site-design.test.ts` template/chrome CLI cases | unknown binding on template pass-through; no count rule (double nav_links accepted) |
| 3 | `site-design.test.ts` header-ancestor matrix; `check-site-design.test.ts` `SITE_PACKAGE_HEADER` CLI case | `SITE_PACKAGE_HEADER` never emitted |
| 4 | `package-freeze.test.ts` byte-identical dist diff | trivially green today (same version both sides); meaningful after the bump |
| 5 | `page-measure.test.ts` reshaped + rail/wrapped/broken-label/both/dedup cases; `package-desktop-nav.test.ts` variant cases; `verify-rendered-review.test.ts` desktop rows | `Expected form/wrapped/broken_labels/links; got {rows, overflow_px}` |
| 6 | `package-desktop-nav.test.ts` 1.13.2 collapsed case | `{rows:0, overflow_px:0}` — no `form` field |
| 7 | `satellite-site-capture.test.ts` stub expectation; `page-measure.d.mts`; unit-outcome JSONs (P-D8) | stub emits `{rows:1, overflow_px:0}` |
| 8 | none — existing `design-instructions.test.ts` agreement + literal sweep proves the `.md` work (turns red on its own when the rule block text changes) | n/a — existing test |
| 9 | `verify-rendered-review.test.ts` missing-field + failure rows; `run-fixtures.ts` `gate-desktop-oldshape` case | gate accepts the old shape; no recapture halt |

## Grounding Anchors (verified line numbers)

- `site-design.ts:69` (`PAGE_KIND_BINDINGS.chrome`), `:148` (`SITE_PACKAGE_BINDING` text), `:160` (rule insertion point), `:531` (`validateSitePackage`), `:648-688` (`checkPackageRender`), `:12` (`node-html-parser` import — `closest`/`innerHTML` precedent at `:452/:475`).
- `site-package-render.ts:130-144` (`expandPackageBindings`), `:154-180` (`packageMenuHtml` item builder), `:413` (`packageNav`), `:577/:809` (`menuHtml` ctx), `:362/:376` (binding ctx call sites).
- `page-measure.mjs:1224-1296` (`measureHeaderFit`, `JS_CHROME_ROOT`/`JS_LISTS`/`JS_MENU_TOGGLE`/`visible`/`rectFor`), `:1352-1398` (`measurePhoneHeader` — untouched); `page-measure.d.mts:16` (`HeaderFitMeasure`), `:47` (signature).
- `satellite-site-capture.ts:294` (`header` state), `:307` (`STUB_STATE_MEASURE.header`), `:431` (stub env), `:514-515` (width dispatch).
- `verify-rendered-review.ts:219` (`measuredStateFailures` signature + phone/desktop branches at `:235-260`), `:274` (`requireMeasuredJudged`), `:309-313` (`isPhoneHeader` width gate), `:341-346` (phone-field subset to delete), `:353` (`REVIEW_CAPTURE_RECAPTURE` for missing fields), `:359` (`REVIEW_MEASURED_UNJUDGED`).
- `rendered-satellite-review.md:74` (rubric line), `rendered-satellite-variety.md:51/:62` (desktop-chrome bullets).
- `render-sites.ts:81` (`RENDERER_VERSION`), `:84` (`PACKAGE_MIN_RENDERER`); `freeze-renderer.ts` (whole — writes `renderers/<v>/` + records expectations).
- `record-expectations.ts:147` (`seedPackageSites`), `:179` (`preparePackageRoot`), `:229` (`renderWithVersion`), `:255` (`cleanRenderOutputs`), `:97` (`packageSiteRefs`).
- `site-design.test.ts:120` (`writePackage` chrome helper — now header-wrapped), `check-site-design.test.ts:20` (CLI runner), `package-freeze.test.ts:34` (`VERSION_DIR`), `site-package-render.test.ts` (render asserts), `page-measure.test.ts:204-281/:1467-1594` (header-fit cases — reshaped), `verify-rendered-review.test.ts:45` (`PASSING_DESKTOP_HEADER` — new shape), `satellite-site-capture.test.ts:247` (stub expectation — new shape).
- Design-lane verbatim publishers: `design-satellite-homepage/subroutines/units/site-design.md` (rule list + constraints), `units/network-plan.md` (rules + directions list), `repairs/site-design-repair.md` (rule list) — all checked by `check-design-instructions.ts` + `design-instructions.test.ts` (literal sweep asserts every `SITE_PACKAGE_*` string in site-design.ts appears in the block).
- Fixture data: `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{distinct-15,stub}/**` (68 desktop header JSONs, P-D8); `fixture-network/homepage-chain/site-packages/site-1` (chrome `:1` `<header>{{{logo}}}{{{nav}}}</header>`, `site.css` minimal — serves as the `nav_links` + collapsed/both staging).

## Execution Units

`checks: cheap=framework:verify:cheap` (akrogon.yaml). Proof commands below name the narrowest runnable scope per unit; the implement-end sweep is in `## Sweep`.

### Wave 1 (3 workers, independent files)

#### W1-U1 — Package contract + design instructions (criteria 2, 3, 8)

Files: `.claude/skills/_shared/libraries/site-design.ts`; `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`; `design-satellite-homepage/subroutines/units/site-design.md`; `units/network-plan.md`; `repairs/site-design-repair.md`; tests: `site-design.test.ts`, `check-site-design.test.ts`, `site-package-render.test.ts`.

Steps:
1. `site-design.ts`: add `'nav_links'` to `PAGE_KIND_BINDINGS.chrome` html; insert the `SITE_PACKAGE_HEADER` rule line (P-D4); in `checkPackageRender`'s chrome block add the `nav_links` at-most-once count and the header-ancestor check (P-D3).
2. `site-package-render.ts`: extract `packageNavItemsHtml`; add `packageNavLinksHtml`; add `navLinks` to `PackageBindingContext` and the `html` map; populate `navLinks` beside `menuHtml`; pass it through every `expandPackageBindings` call site.
3. Repaste `SITE_PACKAGE_RULES` verbatim into the three `.md` rule blocks; extend `site-design.md` constraints with the hooks + three desktop forms wording (design's instruction text); extend `network-plan.md` rules with the "directions name each site's desktop nav treatment" line and its directions bullet. `rendered-satellite-review.md` and `rendered-satellite-variety.md` live under `test-audit-design-impeccable/` — W1-U3 owns them; this unit owns only `design-satellite-homepage/**`.
4. Tests — `site-design.test.ts` (drive `validateSitePackage`/`checkPackageRender` via `writePackage`):
   - red: chrome `{{{nav}}}` outside any header → `SITE_PACKAGE_HEADER` violation; green after wrapping.
   - `{{{nav_links}}}` on a template → `SITE_PACKAGE_BINDING` violation; twice in chrome → `SITE_PACKAGE_BINDING` count violation; once in chrome → no violation.
   - `check-site-design.test.ts`: CLI cases for both (`nav_links` on a template fails; `{{{nav}}}` outside header fails naming `SITE_PACKAGE_HEADER`; `nav_links` once in a header-wrapped chrome passes).
   - `site-package-render.test.ts`: chrome with `{{{nav_links}}}{{{nav}}}` renders a page whose `nav.site-nav` `<li>` strings equal the `details.site-menu` `<li>` strings; a template carrying `{{{nav_links}}}` halts `SITE_PACKAGE_RENDER` (unexpanded binding).
5. Update `design-instructions.test.ts` expectation list — it enumerates rule ids? It asserts literal containment from the source, so no hardcoded list; verify only that it still passes (it sweeps `SITE_PACKAGE_*` literals). Check for a hardcoded rubric line in `check-homepage-directions` — none needed (directions stay prose).

Red evidence (recorded at synthesis, `akrogon run-check` logs under `implementation/`):
- `check red-site-design` — the header-ancestor case fails (`SITE_PACKAGE_HEADER` never emitted); the `{{{nav_links}}}{{{nav_links}}}`-in-chrome case fails (no count rule today); the template-membership and accepted-ancestor assertions hold already.
- `check red-check-site-design` — both CLI cases fail (`SITE_PACKAGE_HEADER` absent from output; `{{{nav_links}}}` in chrome exits 1 as an unknown binding).
- `check red-site-package-render` — the `nav.site-nav` assert fails: the binding expands to nothing renderable (unexpanded binding).

Acceptance: criteria 2, 3, 8 + instruction agreement green under `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`.

#### W1-U2 — Desktop measure rewrite (criteria 5, 9 partial)

Files: `page-measure.mjs`, `page-measure.d.mts`, `page-measure.test.ts` only.

Steps:
1. Rewrite the `measureHeaderFit` block per P-D5. Keep `JS_CHROME_ROOT` (still needed for the pooled/menu bound fallback), `visible`, `rectFor`, `JS_MENU_TOGGLE`; extend `JS_LISTS` or add the `nav.site-nav` + `details.site-menu` hooks; dedup by element.
2. `HeaderFitMeasure` in `page-measure.d.mts` → `{ form: 'inline'|'collapsed'|'none'|'both'; wrapped: boolean; broken_labels: number; overflow_px: number; links: number; rows: number }` (uniform emission, P-D5). Signature stays `(browser, url, width, height, pngPath)`.
3. `page-measure.test.ts`: reshape every `measureHeaderFit` expectation to the new object; keep each case's intent (`pkg-fit-1440` bar → `form:'inline'`, `links:3`; `noheader`/`topbar` cases keep their chrome-recognition assertions under the new shape; `menumode` → `form:'collapsed'`); add cheap non-bundle cases already possible at this point: `menumode` collapsed, a `none` case, dedup (a `nav.site-nav` inside `details.site-menu` counts once), a hand-served rail (`links` stacked 1-per-row → `wrapped:false`, `rows>1` tolerated) — hand-served HTML needs no frozen bundle.
4. Do NOT touch `satellite-site-capture.ts` (W2-U3) or add frozen-bundle browser cases (W3-U4).

Red evidence (recorded at synthesis): `check red-page-measure` — 5 fails, all on the new shape (`Expected form/wrapped/broken_labels/links keys; got {rows, overflow_px}`), including the new rail/wrapped/broken-label/both/dedup variants.

Acceptance: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts` green; the `.d.mts` change compiles under `skills:typecheck` consumers (covered by the cheap sweep).

#### W1-U3 — Capture + verifier + rubric + fixture JSONs (criteria 7, 9 partial)

Files: `satellite-site-capture.ts`; `verify-rendered-review.ts`; `verify-rendered-review.test.ts`; `satellite-site-capture.test.ts`; `run-fixtures.ts`; `rendered-satellite-review.md`; `rendered-satellite-variety.md`; `rendered-review-verify.md`; the 68 unit-outcome capture JSONs (P-D8 script).

Steps:
1. `satellite-site-capture.ts:307`: `STUB_STATE_MEASURE.header` → `{ form:'inline', wrapped:false, broken_labels:0, overflow_px:0, links:3, rows:1 }` (test expectation at `satellite-site-capture.test.ts:247` already asserts this shape). Width dispatch unchanged. Header comment refresh if it quotes the shape.
2. `verify-rendered-review.ts`: `measuredStateFailures` per P-D6 (width-param dispatch, keep phone/menu sets); `requireMeasuredJudged` drop the subset, pass `(value, width)`; update the `// shape` comments.
3. `verify-rendered-review.test.ts`: `PASSING_DESKTOP_HEADER` → new shape; add: missing `form`/`wrapped`/`links` at ≥1024 → `missing field: <f>`; `wrapped:true` and `form:'both'` and `form:'none'` each → `measured failure`; `form:'collapsed'` → pass; `form:'inline', links:0` → `measured failure`? No — links:0 with inline is contract-impossible (a visible list has ≥1 link); still assert `links` missing-field only. Keep phone/menu rows untouched.
4. `satellite-site-capture.test.ts:247`: expected stub → new object.
5. `run-fixtures.ts`: add one `expectVerifyHalt` case — an old-shape `{rows, overflow_px}` desktop header JSON at 1440 → `REVIEW_CAPTURE_RECAPTURE` naming `home-1440-header.json` + `missing field: form` (mirrors the `'gate-oldfield'` case shape). Written at synthesis and recorded red (see `## Red Evidence`); the implementation only needs it green.
6. Rubric `rendered-satellite-review.md:74`: replace the 1024/1440 clause with the judged fields — `form` `none`/`both`, `wrapped`, `broken_labels`>0, `overflow_px`>0 fail; keep `rows`/`links` named as diagnostics; add the one-line note that `nav.site-nav`, `details.site-menu`, `site-header`/`site-topbar` are renderer hooks the measure trusts. `rendered-satellite-variety.md:51,:62`: `desktop-chrome` gains "name the nav's desktop treatment (bar, rail, collapsed toggle) in the composition reason". `rendered-review-verify.md:43`: "every menu-open and `header` capture carries the current measured fields" (drop "phone", name the desktop fields parenthetically).
7. P-D8 rewrite over the 68 JSONs — already applied and committed at synthesis; nothing to do here.

Red evidence (recorded at synthesis):
- `check red-verify-review` — `measuredStateFailures returns the rubric's failure per shared case` fails on the new desktop rows; `the rubric names every field the cross-check judges` fails on `form`/`wrapped`/`broken_labels`/`links` (rubric edit is this unit's own step 6).
- `check red-capture-stub` — the stub expectation fails: emitted `{rows:1, overflow_px:0}` lacks `form`/`wrapped`/`broken_labels`/`links`.
- `check red-run-fixtures` — the new gate case fails: a `{rows, overflow_px}` desktop header JSON passes the current contract where `REVIEW_CAPTURE_RECAPTURE` is expected.

Acceptance: the two test files green + `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` green (it's inside `test:audit-satellite-network`; run the file directly for the unit, note the aggregate for the sweep).

### Wave 2 (1 unit, depends on W1-U1 code)

#### W2-U4 — Version bump + freeze + byte-identity (criteria 1, 4)

Files: `render-sites.ts:81` → `"1.13.3"`; `dev-render-satellite/SKILL.md:72,:141`; `kit/quickref.md:13`; `package-freeze.test.ts`; `record-expectations.ts` (export P-D7 helpers only — no logic change).

Steps:
1. Bump `RENDERER_VERSION` to `1.13.3`; update the SKILL.md `:72` binding description (`{{{nav}}}` menu + optional `{{{nav_links}}}` bar), `:141` "New sites use 1.13.3"; quickref chrome line adds `{{{nav_links}}}`.
2. Export `preparePackageRoot`, `packageSiteRefs`, `renderWithVersion`, `cleanRenderOutputs` from `record-expectations.ts`. (Not needed by the committed criterion tests — they stage via `seedChain` + `frozenRender` locally — but useful for the implementation's own verification; optional.)
3. Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — writes `renderers/1.13.3/` (bundle, assets incl. new site-design.ts + site-package-render.ts, `closure.json`, `runtimes.json`, `modules.json`) and `test/fixtures/renderer-expectations/1.13.3.json` (recorded against committed site-1/site-2 packages — P-D9 means they pass `SITE_PACKAGE_HEADER` under the frozen validator too).
4. `package-freeze.test.ts` additions:
   - c1 (written at synthesis): `seedChain` + committed site-1 package copy, inject `{{{nav_links}}}` after `{{{nav}}}`, spawn `renderers/<RENDERER_VERSION>/render.js`, assert `nav.site-nav` `<li>`s deep-equal the `details.site-menu` `<li>`s and no `nav.site-nav` script. Red recorded: `SITE_PACKAGE_BINDING: chrome.html: {{{nav_links}}}` from the current 1.13.2 bundle.
   - c4 (written at synthesis): same staging, render site-1 via `renderers/1.13.2/render.js` and `renderers/<RENDERER_VERSION>/render.js`, compare the two dist trees byte-for-byte. Note: this case is green-trivial today (RENDERER_VERSION is still 1.13.2); it becomes meaningful the moment the version bumps — the freeze + bump must keep it green.
   - Existing `VERSION_DIR`/frozen-menu/`runPackageExpectationCase` tests must stay green unchanged (they're version-agnostic via `RENDERER_VERSION`).

Acceptance: `bun test --isolate ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` green; `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` green (includes `run-render-sites` + `jsonld-slot-fill` version-agnostic paths).

### Wave 3 (1 unit, depends on the frozen 1.13.3 bundle)

#### W3-U5 — Rendered-boundary measure tests (criteria 1, 5, 6)

New file: `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` (runs under `test:render-satellite`). Reuses `fixture-ctx` + P-D7 exports + `static-http` + `page-measure.mjs` (`launchIsolatedBrowser`, `measureHeaderFit`, `resolveBrowserBinary` guard pattern from `page-measure.test.ts:64-79`).

Staging (shared `beforeAll`-style seed): `preparePackageRoot(runRoot)` → inject `{{{nav_links}}}` into the site-1 package copy → `renderWithVersion(renderers/1.13.3, site-1)` → serve `<site-1>/07-build/dist` via `serveStatic(root, transform)` where transform injects `<style>` before `</head>` for the CSS variants.

Cases (each = one `measureHeaderFit(browser, url, 1440, 800, png)` unless noted):

| Case | Injected CSS | Expectation |
|---|---|---|
| pristine (nav_links + closed menu) | none | `form:'both'` — the `nav_links` list beside the visible summary; criterion-1 also asserts nav.site-nav `<li>` ≡ details `<li>` in the served HTML |
| inline bar | `.site-menu{display:none} .site-nav>ul{display:flex;gap:1rem;list-style:none}` | `form:'inline'`, `wrapped:false`, `broken_labels:0`, `overflow_px:0`, `links`=nav count |
| wrapped bar | bar + `.site-nav{max-width:8rem}` (or oversized gaps) | `form:'inline'`, `wrapped:true` |
| broken label | bar + `a{font-size:2.4rem;max-width:2ch;overflow-wrap:break-word}` variant tuned to split one label mid-word | `form:'inline'`, `broken_labels≥1` |
| overflow | bar + `li{white-space:nowrap}` + wide padding | `overflow_px>0` |
| collapsed | `.site-nav{display:none}` (summary visible, menu closed) | `form:'collapsed'`, `wrapped:false`, `broken_labels:0`, `overflow_px:0` |
| none | `.site-nav{display:none} .site-menu{display:none}` | `form:'none'` |
| rail | `.site-menu{display:none} .site-nav>ul{display:block;list-style:none} .site-nav>ul>li{display:block}` | `form:'inline'`, `wrapped:false` (1-per-row), `rows>1` tolerated |
| 1.13.2 collapsed (criterion 6) | separate seed: render site-1 via `renderers/1.13.2/render.js` UNMODIFIED package, serve, measure at 1440 | `form:'collapsed'`, `wrapped:false`, `broken_labels:0`, `overflow_px:0` — the pre-binding renderer's closed menu measures collapsed, not `none` |

Tune each CSS variant to land its expected geometry; assert the diagnostic fields, not the pixel values, except `overflow_px>0`.

Red evidence (recorded at synthesis): all 6 cases fail — the five `nav_links` cases halt the 1.13.2 bundle at `SITE_PACKAGE_BINDING: chrome.html: {{{nav_links}}}`, and the 1.13.2 collapsed case returns the old `{rows:0, overflow_px:0}` shape with no `form`.

Acceptance: `bun test --isolate --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` green; full `bun run test:render-satellite` green in the sweep.

## Criterion → Proof Map

1. W3-U5 `pristine` case (bundle render + identical `<li>` sets) + W2-U4 c1. Proof: `package-desktop-nav.test.ts`, `package-freeze.test.ts`.
2. W1-U1 validator + CLI cases. Proof: `site-design.test.ts`, `check-site-design.test.ts`.
3. W1-U1 `SITE_PACKAGE_HEADER` cases (function + CLI). Proof: same.
4. W2-U4 c4 byte-diff + recorded `1.13.3.json` expectations (frozen-bundle resolution already covered by `runPackageExpectationCase`/`run-render-sites` pin tests). Proof: `package-freeze.test.ts`, `renderers/1.13.3/`, `renderer-expectations/1.13.3.json`.
5. W1-U2 reshaped unit cases + W3-U5 variants table + W1-U3 verifier cases. Proof: `page-measure.test.ts`, `package-desktop-nav.test.ts`, `verify-rendered-review.test.ts`, `rendered-satellite-review.md:74`.
6. W3-U5 `1.13.2 collapsed` case. Proof: `package-desktop-nav.test.ts`.
7. W1-U3 stub constant + P-D8 fixture rewrite + W1-U2 type. Proof: `satellite-site-capture.test.ts`, `verify-rendered-review.test.ts`, the 68 rewritten JSONs.
8. W1-U1 `.md` edits. Proof: `design-instructions.test.ts` (agreement + literal sweep).
9. W1-U2 `HeaderFitMeasure` + W1-U3 `measuredStateFailures` width dispatch + `requireMeasuredJudged` whole-value + P-D8. Proof: `verify-rendered-review.test.ts`, `run-fixtures.ts` new recapture case, `skills:typecheck` in sweep.

## Sweep

Configured cheap check: `bun run framework:verify:cheap` (includes `skills:typecheck`, which lists `satellite-site-capture.ts`, `verify-rendered-review.ts`, `site-package-render.ts`, `fixture-ctx.ts`, `record-expectations.ts`, `check-design-instructions.ts`, and transitively `site-design.ts`). The cheap check does not run the satellite test lanes — the leaf's implement-end proof runs, in order:

1. `bun run framework:verify:cheap`
2. `bun run test:render-satellite` — the whole `dev-render-satellite/test/` dir incl. `package-freeze`, `site-package-render`, `package-desktop-nav` browser cases and `run-render-sites`.
3. `bun run test:audit-satellite-network` — `run-fixtures.ts` + the test dir.
4. `bun run test:homepage-design` — `design-satellite-homepage/test/` (agreement + literal sweep), `site-design.test.ts`, `check-site-design.test.ts`, `check-site-design-reachability.test.ts`.
5. `bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts ./.claude/skills/_shared/libraries/page-measure.test.ts` — no package.json aggregate names these; run directly.

Browser-dependent cases need the Playwright-managed Chromium (or `CHROME_PATH`); `page-measure.test.ts` already encodes the resolution order — W3-U5 inherits it.

## Risks

- **R1 — Frozen bundle imports `node-html-parser`.** `site-design.ts` already imports it and already freezes into every ≥1.12.0 bundle's assets — the ancestor check adds no new specifier. Bundle import check (`record-expectations` `importCheck`) verifies builtins+in-repo only.
- **R2 — `checkPackageRender` parses chrome only when `nav` count is 1.** A broken `{{{nav}}}` count skips the ancestor check — acceptable (binding violation owns it, P-D3).
- **R3 — `headerFit` consumers.** Only `satellite-site-capture` (writer), `verify-rendered-review` (reader), `run-fixtures`/`unit-outcome` fixtures (data) touch the desktop shape — all covered; `workflow/scripts/check-unit-outcome-proof.test.ts` asserts only phone fields (verified `:442-446`), survives unchanged.
- **R4 — `both` for `nav_links` + menu.** Deliberate per design: an always-visible desktop bar beside the collapsed toggle is a fail-state the design lane is told to avoid (hide the toggle when the bar shows). The rubric text states it.
- **R5 — Expectations recording uses live packages.** `record-expectations --record` runs inside `freeze-renderer.ts` against the committed packages; P-D9 guarantees `SITE_PACKAGE_HEADER` green on them under the new source (and the frozen assets are the new source copied verbatim).
- **R6 — `measureHeaderFit` bound fallback.** When `headerRoot` is null and hooks find lists anyway (nav_links outside a header), `navBound` falls back to the `ul` itself → `overflow_px` measures link-vs-list overflow only. Documented in P-D5; no headerRoot halt remains.

## Implementation notes (2026-10-29)

- 2026-10-29 check.repair F1/F2/F4: follow design.md's Measure definitions over P-D5's incomplete formulas: two distinct visible lists produce both, overflow compares both container and viewport edges, and candidates use only the three documented renderer-hook selectors at document scope.

- W3-U5's test file `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` was authored and committed at plan.synthesis (`a3b187ffd5`), so the unit has no remaining code work: it degrades to a proof run A executes at implement end (the committed assertions are the check).
- Worker worktrees are `package-desktop-nav-u1..u4` under `/home/ivan/.akrogon/worktrees/framework/` per `worktree_store`; U1→brief-1, U2→brief-2, U3→brief-3, U4→brief-4.
- `render-sites.ts:84` `PACKAGE_MIN_RENDERER` stays untouched per the locked renderer policy.

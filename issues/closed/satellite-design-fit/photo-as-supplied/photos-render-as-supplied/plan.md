# Plan: photos-render-as-supplied

Pass: plan.synthesis, slot A. Sources: brief.md, design.md (signposts + photo-as-supplied Taken 1a-4a + standing design), live checkout.

## Decisions

- **D1** — One walk serves both declaration rules. Extract `checkPackageCssContent`'s source collection into `packageCssSources(packageDir, pkg)` and its parse loop into `checkPackageCssDecls(packageDir, pkg)`, which walks each source's decls once and emits `SITE_PACKAGE_CSS_CONTENT` and `SITE_PACKAGE_PHOTO_PIXELS` violations together. `validateSitePackage` pushes the unfiltered result. `checkPackageCssContent` keeps its signature and becomes a one-line `.filter(v => v.rule === 'SITE_PACKAGE_CSS_CONTENT')` over the same walk — the `--network` gate's export stays scoped to the content rule (Taken 4a). This is the one shared source list, no second walk, each source parsed once, and one parse-failure report per source (Taken 1a + design open-for-plan 2).
- **D2** — Property matching: `cssPropName(prop)` = `cssUnescape(prop).toLowerCase()`, with a leading `-webkit-` stripped once. Refused-property set `PHOTO_PIXEL_PROPS = ['filter', 'backdrop-filter', 'mix-blend-mode', 'background-blend-mode']`. Value judgment `photoPixelsValueOk(prop, value)` over `postcss-value-parser`:
  - Refuse when `valueParser(value).walk` finds a `var()` function at any depth (covers `filter: var(--fx)` and `drop-shadow(var(--s))`).
  - `filter` / `backdrop-filter`: pass only when the non-space nodes are the single word `none`, or every node is a `function` node named `drop-shadow` (filter) or `blur` (backdrop-filter) — a non-empty list allowed (spec grammar is `none | <filter-function-list>`; blur chains stay in-family).
  - `mix-blend-mode` / `background-blend-mode`: pass only a single word `normal`.
  - An empty node list refuses. `initial`, `unset`, `revert` refuse through the allowlists (they are word nodes that are not `none`/`normal`); no separate keyword check is added.
  - `!important` is not judged: postcss strips it into `decl.important`, `decl.value` never sees it, so a refused value with `!important` still refuses (Taken 2a, design open-for-plan 1).
- **D3** — One rules line after the `SITE_PACKAGE_CSS_CONTENT` line in `sitePackageRules`: `SITE_PACKAGE_PHOTO_PIXELS: photos render as supplied; the package frames them (crop, shape, size, position) and never changes their pixels — filter passes only none or a list of drop-shadow(), backdrop-filter only none or blur(), mix-blend-mode and background-blend-mode only normal, and var(), initial, unset and revert refuse in any of them.` No prose goes into `site-design.md` or `site-design-repair.md` (check-design-instructions contract — the subroutines carry no rule lines today and none is added).
- **D4** — `rendered-satellite-variety.md` Step 3 aspect bullet becomes: `- imagery: how photos are framed and placed (crop, shape, size, position) plus the site's own artwork (logo, mark). Photo subject, colour and tone are not part of it; subject keeps its Step 4 route.` The `desktop-chrome` bullet's "Name the matching or differing artwork in the `imagery` reason" line stays: artwork is now inside `imagery`'s definition, so the line is already consistent (design open-for-plan 3 — answered: no change needed).
- **D5** — Diff stays out of `network-text/gate.ts`, `check-site-design.ts`, frozen `renderers/*/render.js`, committed fixture packages and recordings. `renderSitePackage` calls `validateSitePackage` so the rule lands on live renders only when a new renderer version is frozen (Taken 4a; no version frozen here).

## Read-first

- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackageCssContent` (source list, parse loop, `cssUnescape`, `contentValueOk`, `declSourceLabel`), `sitePackageRules`, `validateSitePackage` tail call.
- `.claude/skills/_shared/libraries/site-design.test.ts` — `withPackage`, `writePackage`, `hasRule`, `rules`, the `package CSS content rule` describe the new tests sit beside.
- `.claude/skills/_shared/libraries/network-text/gate.ts` — the `--network` gate's single `checkPackageCssContent` call; stays untouched.
- `.claude/skills/_shared/scripts/check-site-design.ts` — save path calls `validateSitePackage`; `--network` path calls `gateNetworkText`.
- `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — prints-once contract for `SITE_PACKAGE_RULES`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — Step 3 aspect bullet (the only `imagery` definition).
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` — `parseVarietyFindings` over the three committed `variety-findings.json`.
- `docs/reference-index.md` → `.claude/skills/AREA.md`; `learnings/LESSONS.md` — `bun test` needs `./` paths and `--isolate`; `Test-Change:` trailers one line each.

## Needed interfaces

- `packageCssSources(packageDir: string, pkg: SitePackage): { name; css; attribute }[]` — new internal helper (not exported).
- `checkPackageCssDecls(packageDir: string, pkg: SitePackage): SitePackageViolation[]` — new internal merged walk (not exported).
- `checkPackageCssContent(packageDir, pkg): SitePackageViolation[]` — unchanged signature; now a filtered view.
- `validateSitePackage(packageDir, requiredKinds, contactProfile?)` — unchanged signature; returns photo findings too.
- `cssPropName(prop: string): string`, `photoPixelsValueOk(prop: string, value: string): boolean`, `PHOTO_PIXEL_PROPS` — new internals.
- `postcss-value-parser` (already imported as `valueParser`): `.walk` for nested `var()` detection, `.nodes` + `valueParser.stringify` shape reuse.

## Checklist

- **Wave 1 / U1** — `.claude/skills/_shared/libraries/site-design.ts`: apply D1-D3 (extract `packageCssSources`/`checkPackageCssDecls`, add `cssPropName`/`PHOTO_PIXEL_PROPS`/`photoPixelsValueOk`, the `PHOTO_PIXELS` rule line, filtered `checkPackageCssContent`, `validateSitePackage` tail swap). Owns: `site-design.ts`. Test files already landed: `1a7b36fc83`. Shared test resource: none (tmp-dir packages). Depends on: nothing.
- **Wave 1 / U2** — `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`: apply D4. Owns: that file. No shared resource, no dependency on U1. Disjoint owned paths — shares wave 1 with U1.

Docs affected: `rendered-satellite-variety.md` (the one human doc); no agent doc names rule text or the imagery definition elsewhere. `site-design.md`, `site-design-repair.md` untouched by contract.

## Criterion proofs

1. **Criterion 1** (`figure img { filter: grayscale(1) contrast(1.08) }` refused at save): `akrogon run-check --name photo-pixels -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` — test `a package holding filter: grayscale(1) contrast(1.08) is refused at save` asserts `SITE_PACKAGE_PHOTO_PIXELS` naming `site.css` + `filter` through `validateSitePackage` (the function the save CLI calls). Boundary: `validateSitePackage` return list. Before: no photo findings; after: the refusal. Catches the #857 repair shape. Size: seconds. Rerun trigger: diff to `site-design.ts` or its test.
2. **Criterion 2** (each refused property in each of the three sources, `-webkit-`, escaped, `var()`): same command — `each refused property is refused in the stylesheet, a <style> block and a style attribute` (4 properties x 3 sources = 12 refused decls, asserted as 3 findings per property) and `a -webkit- prefixed name, an escaped name and var() refuse`. Boundary: `packageCssSources` union + per-decl judgment. Catches: source walk gaps, unprefixed/escaped name misses.
3. **Criterion 3** (`filter: none`, `drop-shadow(...)`, `backdrop-filter: none`, `blur(...)`, `normal` blend modes pass): same command — `filter: none, drop-shadow() lists, backdrop-filter none and blur(), and normal blend modes pass` asserts zero `PHOTO_PIXELS` findings, and `global keywords and var() inside a passing shape refuse` asserts the named refusals (initial/unset/revert/var at any depth).
4. **Criterion 4** (rules text carries the photo rule once): `akrogon run-check --name rules-context -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` — `the package rules carry the photo-pixels rule once` asserts `SITE_PACKAGE_PHOTO_PIXELS:` occurs once in the export and once in the built designer context. Boundary: `SITE_PACKAGE_RULES` string + `buildContext` output.
5. **Criterion 5** (imagery = framing/placement + artwork only; committed findings stay schema-valid): proof is the diff — `git --no-pager diff origin/main...HEAD -- .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` shows only the aspect bullet rewritten per D4 — plus `akrogon run-check --name chain-review -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` re-parsing the three committed `variety-findings.json` (aspect key and schema unchanged). Size: seconds. Rerun trigger: diff to the .md or the findings files. **Unproven, stated**: the new wording's effect on a reviewing model — a paid variety review would show it; none runs here (brief criterion 5, design stated gaps). Record the reviewing seat reads: the .md diff, `variety-findings.json` files under `fixture-network/homepage-chain/review/{accept,favicon,negative}/`.
6. **Criterion 6** (`--network` and the gate's other callers report nothing new on a package holding a refused property): proof is the diff — `git --no-pager diff origin/main...HEAD -- .claude/skills/_shared/libraries/network-text/gate.ts .claude/skills/_shared/scripts/check-site-design.ts` shows no change — plus the `checkPackageCssContent reports nothing for a package holding only a refused photo property` test in the criterion-2/3 command asserting the exported contract reports `[]` for `filter: grayscale(1)`.
7. **Criterion 7** (no committed fixture package or paid recording changes): proof is the diff — `git --no-pager diff origin/main...HEAD --name-only` contains no `site-packages/`, no `recording/`, no `renderers/*/`, no `08-review/` capture files.

## Checked conditions

- **"refused at save"** (crit 1, condition: `filter: grayscale(1) contrast(1.08)` must be refused): natural red — test fails before the rule exists (red log below). The condition sits in `checkPackageCssDecls`'s decl walk; a walk or judgment gap is caught by the case. Reachable break verified by B1 (allowed-list collapse turns the refusal silent).
- **"refused in each of the three sources"** (crit 2, condition: stylesheet + `<style>` + style attribute all walk): B2 red — skipping attribute sources fails the 3-source test (and two pre-existing content tests). Stored in `packageCssSources`; same process, one run.
- **"prefixed/escaped/var names still refuse"** (crit 2, condition: name normalization + nested var detection): natural red + B3 — removing unescape/-webkit- strip fails the prefix/escape test; the `var()` arm fails naturally (allowlist would pass `var()` nowhere).
- **"passing values must pass"** (crit 3, condition: `none`/list judgments must accept): green at base is worthless; B1 red — collapsing both allowlists to `blur` fails the passing-values test.
- **"unparseable source reported once as SITE_PACKAGE_CSS_CONTENT; photo rule neither repeats nor silently skips"** (crit-design, condition: one CSS_CONTENT finding, zero PHOTO_PIXELS, no photo walk): B5 red — a second `PHOTO_PIXELS` parse finding fails the test's zero-photo assertion. The single-parse structure means "photo walks unparseable source" cannot exist: `continue` on `CssSyntaxError` precedes `walkDecls`; a photo rule that reported anyway would repeat — caught by B5's case shape.
- **"the gate reports nothing new"** (crit 6, condition: `checkPackageCssContent` returns no photo violations): B4 red — returning the unfiltered list fails the gate-exclusion test.
- **"the rules text carries it once"** (crit 4, condition: exactly one `SITE_PACKAGE_PHOTO_PIXELS:` line): natural red (assertion fails pre-change); a double line or a subroutine copy would fail the count — the subroutine sentinel test already guards copies.
- **"the imagery aspect asks for framing/placement/artwork only"** (crit 5): prose condition, no mechanical condition — judged on the diff (criterion's own proof); the findings files' schema shape is untouched so `parseVarietyFindings` coverage holds.
- **"no fixture/recording change"** (crit 7): diff-only; no condition a code decision can reach.
- Global keywords `initial`/`unset`/`revert` (crit 3, condition: must refuse): natural red via the keyword/var test; no explicit check needed — they are non-`none`/`normal` words, refused by the allowlist mechanism (traced).

## Red-at-planning record

`akrogon run-check --name photo-pixels-red -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` → exit 1: 5 fails / 44 pass, log `implementation/check-photo-pixels-red-1795511989435-3789536.log`. Failing: save-refusal, three-sources, webkit/escaped/var, global-keywords, rules-carries-once. Passing at base as expected: passing-values (nothing refuses yet), parse-once report, gate-exclusion export, all pre-existing tests.

Deliberate-break evidence (temporary implementation written, broken, run red, discarded before the test commit `1a7b36fc83`):

- B1 passing-values (fn allowlist collapsed to `blur` for both props): `check-break-passing-values-1795512150408-3818227.log` — `filter: none, drop-shadow() lists, ...` fails.
- B2 source-walk (style-attribute sources skipped): `check-break-source-walk-1795512158718-3818684.log` — the 3-source test fails plus two pre-existing CSS content tests.
- B3 name-normalization (`cssPropName` = lowercase only): `check-break-name-normalization-1795512168541-3819178.log` — `-webkit-`/escaped test fails.
- B4 gate-exclusion (`checkPackageCssContent` unfiltered): `check-break-gate-exclusion-1795512176436-3819617.log` — gate-exclusion test fails.
- B5 parse-once (photo rule also reports parse failures): `check-break-parse-once-1795512186063-3820363.log` — parse-once test fails.

Reference: temporary implementation at full green — `check-photo-pixels-green-impl-1795512143626-3817701.log` (49 pass / 0 fail) — then reverted; test diff committed `1a7b36fc83` (Test-Change trailers, one per file).

## Implementation notes

- 2026-11-24: recorded evidence so implementation stays inside the proven shape; the temp-impl diff is not kept — U1 reapplies D1-D3 from these decisions.
- 2026-11-24 (model-choice reading): criterion 5's `imagery` wording is a model's choice with no named one-right-answer source; its record (the .md bullet) gets function checks only — the diff plus schema-parse coverage — and no case asserts how a reviewing model weighs it. Function checks kept: the bullet's shape stays a list item under `Record same_design plus a non-empty reason`, the aspect key `imagery` is unchanged, the committed `variety-findings.json` files still parse.
- 2026-11-24: refresh — branch rebased onto origin/main `915c373d08` (prior base `f92ad6b21e`, prior test commit `f678ba07c8` replayed as `0fd585262c`).

## Notes

- No credentials named in design; `akrogon status` `Missing:` lines absent (env_names empty) — no blocker.
- No paid launches planned; no `timings.jsonl` budget needed (criteria 5's paid variety review is explicitly not run).
- Model-choice: criterion 5's wording effect on the reviewing model takes no test — the record (imagery aspect text) is product doc; the diff is the observable; a paid variety review stays unproven (N5 denies it at charting).
- Brief/design agreement: none in conflict; `SITE_PACKAGE_CSS_CONTENT` parse-failure detail message stays `CSS cannot be parsed` (existing) — the "existing parse-failure tests" the design names are the pinning describe's (kept green by the unchanged parse contract).
- Run is 2 units in 1 wave — not serial-solo.
- Slow-run restart boundaries: n/a — all proof commands are seconds-scale `bun test`.

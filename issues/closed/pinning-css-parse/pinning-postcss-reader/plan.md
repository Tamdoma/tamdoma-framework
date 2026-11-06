# Plan: pinning-postcss-reader

`checkPackagePinning` (`.claude/skills/_shared/libraries/site-design.ts`) reads
site-package CSS with `postcss` instead of the `matchAll(/([^{}]+)\{([^{}]*)\}/g)`
regex. Comments stop leaking into selectors and declarations, `@media` rules are
walked, declaration comparison is case-insensitive, and an unparseable source
fails with one `SITE_PACKAGE_PINNING` violation naming the source and the
`CssSyntaxError` line/column. Verdict semantics stay existence-based.

## Decisions

- **D1** — Sources and parse order. `checkPackagePinning` keeps its early
  returns (missing `pkg.chrome` file, missing `pkg.stylesheet` file, unresolved
  header); no source is read or parsed inside them. After the header resolves,
  every source is parsed up front: `site.css` first, then each chrome `<style>`
  element's `rawText`, in document order, each via its own `postcss.parse`.
  Reason: design 2a ordering — a `CssSyntaxError` anywhere produces only parse
  violations, never a sticky/static verdict.

- **D2** — Parse-failure shape. A `CssSyntaxError` from `postcss.parse`
  produces exactly one `SitePackageViolation('SITE_PACKAGE_PINNING', detail)`
  per failed source and the check returns only those violations (no verdict
  lines). Detail format: `<source>: CSS cannot be parsed: <reason> (line <L>,
  column <C>)` using `CssSyntaxError`'s `reason`, `line`, `column`. Source
  names: `pkg.stylesheet` (e.g. `site.css`) and `pkg.chrome + ' <style> block ' +
  N` with N the 1-based `<style>` index. Non-`CssSyntaxError` exceptions
  propagate (only parse failure is the violation contract).

- **D3** — Rule traversal. `root.walkRules` recurses into conditional at-rules
  (`@media`, `@supports`) by itself, so a flat `walkRules` over every parsed
  source covers the criterion-3 "rules inside `@media`" clause.

- **D4** — Selector list split. Per design correction 1a: strip block comments
  from `rule.selector` with `/\/\*[\s\S]*?\*\//g` before `postcss.list.comma`,
  then `.map(trim)` and drop empties. postcss retains a comment inside
  `rule.selector` when it directly borders a comma (`a/*,b*/,c` →
  `"a/*,b*/,c"`), and `list.comma` then mis-splits inside the comment.
  `list.comma` itself handles commas inside `:is()`/`not()` parens.

- **D5** — Selector matching. Each selector goes to the existing
  `chromeRoot.querySelectorAll(selector).includes(header)` against the header
  resolved by `HEADER_SELECTOR_PRIORITY`, inside the existing per-selector
  `try/catch` (a selector css-select rejects, e.g. `header::before`, counts as
  non-matching). Unchanged mechanism.

- **D6** — Declaration compare. A rule pins the header when it carries a decl
  whose `prop.toLowerCase() === 'position'` and `value.toLowerCase()` is
  `sticky` or `fixed` (`PINNING_POSITIONS`). postcss already strips
  `!important` into `decl.important`, so `position: sticky !important` still
  pins. No `walkDecls('position')` string filter (case-sensitive, per design
  correction 1a). `postcss-value-parser` not needed: `decl.value` excludes
  `!important` and trailing comments.

- **D7** — Import surface. One named import added to `site-design.ts`:
  `import postcss, { CssSyntaxError } from 'postcss'` (default export used for
  `parse`/`list`; named `CssSyntaxError` for `instanceof`). Verified on
  postcss@8.5.14: `import postcss, { parse, list, CssSyntaxError }` all bind.
  `postcss` and `postcss-value-parser` are already package.json deps; pure JS,
  `Bun.build` bundles it cleanly (probe: `Bun.build` on a `postcss` entry
  succeeds and the output runs; `Bun.build` on `site-design.ts` succeeds).
  Frozen `renderers/*/render.js` and `page-measure.mjs` untouched;
  `checkPackagePinning` is not in the frozen prepare path today, so frozen
  bundles keep their own reader.

- **D8** — Verdict logic unchanged. `sticky` spec + no pinning decl on the
  header → `SITE_PACKAGE_PINNING '<stylesheet>: the spec declares sticky; ...'`;
  `static` spec + pinning decl → `'...: the spec declares static; ...'`.
  Existence-based (design 3a): any matching rule declaring sticky or fixed
  pins. A commented-out declaration is invisible to postcss's decl walk and
  no longer counts.

- **D9** — No signature change. `checkPackagePinning(packageDir, pkg, pinning)`
  stays sync returning `SitePackageViolation[]`; `check-site-design.ts` keeps
  calling it only when `declaredPinning` is set, inside the
  `violations.length === 0` gate.

- **D10** — Test placement. Library-boundary cases land in a new
  `describe('checkPackagePinning CSS parsing')` block in
  `.claude/skills/_shared/libraries/site-design.test.ts` reusing its
  `withPackage`/`writePackage`/`hasRule` helpers; the criterion-1
  regression and the criterion-4 CLI case land in
  `.claude/skills/_shared/scripts/check-site-design.test.ts` beside the
  existing pinning tests on the real `site-packages/site-1` fixture —
  its `stageSite` carries the persona + content the frozen prepare path
  needs to reach the pinning check, which `writeSite` cannot (verified:
  `INPUT_MISSING ... persona.json` at `check cli-parse-red: 1`).

- **D11** — Criterion-5 proof split. The fixture clause is proved by the two
  existing committed-fixture tests (`the committed packages pass the save check
  silently`, `... under their seeded static specs`) rerun under the new reader;
  the frozen-surface clause is proved by a `git diff --name-only` observation
  at review showing only `site-design.ts` + the two test files changed.

## Read-first paths

- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackagePinning`
  (L789-836), `PINNING_VALUES`/`PINNING_POSITIONS`/`HEADER_SELECTOR_PRIORITY`
  (L109-111), `SitePackage.stylesheet`/`chrome` (L235-236), `violation()` helper.
- `.claude/skills/_shared/scripts/check-site-design.ts` — spec read
  (L182-196), pinning dispatch gate (L312-318).
- `.claude/skills/_shared/libraries/site-design.test.ts` — `writePackage`,
  `writeSite`, `withPackage`, `hasRule`, `runCli` helpers.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — `stageSite`,
  `stageSpec`, `runCheck` helpers and the existing pinning test block
  (L139-248).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/` —
  committed fixtures (site-1, site-2, site-2-repair); `site-1/chrome.html`
  carries `<header>{{{logo}}}{{{nav}}}</header>`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` —
  `Bun.build` bundling (L131-138); frozen output under
  `.claude/skills/dev-render-satellite/renderers/<v>/` (not to be edited).
- `.claude/guides/testing.md`, `bun:test` (toolkit `typescript: bun:test`).

## Needed interfaces

- `postcss@8.5.14` (already declared): `postcss.parse(css) → Root` throws
  `CssSyntaxError` (`name`, `reason`, `line`, `column`);
  `root.walkRules(cb)` (recurses into at-rules); `rule.selector`;
  `rule.walkDecls(cb)`; `decl.prop`, `decl.value`, `decl.important`;
  `postcss.list.comma(string) → string[]` (paren-aware).
- `node-html-parser` (existing): `chromeRoot.querySelectorAll('style')`,
  `style.rawText`, `querySelectorAll(selector).includes(header)`,
  selector-throw contract.

## File/criterion checklist (waves)

Every wave holds one unit → **serial-solo** run.

### Wave 1 — U1: postcss rule reader + criterion tests

Owns:
- `.claude/skills/_shared/libraries/site-design.ts` (`checkPackagePinning`
  body + its imports only)
- `.claude/skills/_shared/libraries/site-design.test.ts` (new
  `checkPackagePinning CSS parsing` describe)
- `.claude/skills/_shared/scripts/check-site-design.test.ts` (one new
  criterion-1 regression test)

Shared test resource: `withPackage`/`writeSite` scratch dirs are per-test
`mkdtemp`s; no shared live fixture mutated (CLI test appends to a copied
fixture under tmp). Prerequisite: none. Tests are committed on the leaf branch
before the product edit (plan.synthesis writes them; implement lands D1-D8).

Doc impact: **none** — `SITE_PACKAGE_RULES` text unchanged (rule statement
already describes existence semantics), no SKILL.md/process.md describes the
regex internals, `checkPackagePinning` signature unchanged. One line: no agent
or human doc is affected.

### Wave 2 — U2: criterion-5 frozen-surface observation

Owns: nothing (observation only). Runs `git diff --name-only` over the landed
leaf showing no `renderers/`, `freeze-renderer`, `page-measure.mjs`, or
`modules.json` path; rerun of the committed-fixture tests already covered by
U1's green run. Prerequisite: U1 landed.

## Done-criteria → observations

### Criterion 1 — comment before sticky rule: sticky spec passes, static spec fails

Observation (real boundary): `bun .claude/skills/_shared/scripts/check-site-design.ts <tmp site-1>` where `site.css` is appended with `/* apollo, header */ header { position: sticky; top: 0; }` — the #552 shape.
- Before: sticky spec wrongly fails (`/* apollo` becomes the selector).
- After: sticky spec exits 0; static spec exits 1 with `SITE_PACKAGE_PINNING`.
- Test: new `the apollo comment-before-rule regression` (name TBD) in
  `check-site-design.test.ts`, staged on committed `site-packages/site-1`.
- Product failure caught: comment leak into selector producing false-negative
  sticky (and the symmetric false-positive static).
- Size: seconds (~2s per CLI spawn). Rerun trigger: any change to
  `site-design.ts` or `check-site-design.ts`.
- Conditions checked (decision → case / traced reason):
  - D4 comment-strip must run before `list.comma` (a comma inside a
    comment could otherwise create a phantom selector or merge two real
    ones) → T3a `header/*,a*/` static-refusal case: the comma lives inside
    the comment; a split inside it yields `a*/` which either throws or
    fails to match `header`, so stripping-after-split or no-strip loses
    the pin. Base red: natural (base splits raw text on `,`).
  - The comment must not leak into the *selector text* → the same C1 case
    (`/* apollo, header */ header` keeps only `header`).

### Criterion 2 — commented-out sticky declaration: fails sticky, passes static

Observation: `checkPackagePinning` on a package whose only pinning evidence is
`header { /* position: sticky; */ color: red; }`.
- Before (base): the decl-regex sees `position: sticky` inside the comment →
  pinsHeader true → sticky spec passes, static spec fails. Backwards.
- After: returns verdict violation under `sticky` (no rule gives the header
  the position), `[]` under `static`.
- Test: T2 in `site-design.test.ts` (`pinningViolations` helper calling
  `checkPackagePinning` directly).
- Product failure caught: comment leak into declarations flipping both
  verdicts (the "other way" the brief names).
- Size: seconds. Rerun trigger: `site-design.ts` change.
- Conditions checked:
  - Commented-out decl must not count → T2 (the whole decl is inside
    `/* */`; postcss's decl walk never yields it).
  - *Partially* commented shapes (comment mid-declaration) → covered by
    postcss's real grammar; traced: `decl.prop`/`decl.value` come from the
    parser, not text scan, so any comment placement the parser discards
    cannot reach the compare.

### Criterion 3 — selector lists, @media, case-insensitive decls, matcher scope

Observation: `checkPackagePinning` under `static` (a pin must be found →
violation) and `sticky` (no pin → violation) across a matrix:
- T3a `header/*,a*/ { position: sticky }` → static PINNING (comment-bounded
  comma, proves D4 ordering).
- T3b `footer, header { position: sticky }` → static PINNING (a real comma
  still splits; guards against stripping commas).
- T4 `:is(header, .site-topbar) { position: sticky }` → static PINNING
  (comma inside `:is()` never splits; node-html-parser matches `:is()`,
  verified live).
- T5 `@media (min-width: 1px) { header { position: sticky } }` → static
  PINNING (D3 walkRules recursion).
- T6 `@supports (display: grid) { header { position: fixed } }` → static
  PINNING (conditional at-rule generality + `fixed` counts).
- T7 `header { POSITION: STICKY }` → static PINNING (D6 lowercase compare).
- T8 `header { position: absolute }` + `footer { position: sticky }` →
  sticky PINNING (a header rule with no pin decl and a pin on a
  non-matching selector do not pin).
- T9 `header::before { position: sticky }` → sticky PINNING (matcher-
  rejected selector is skipped, D5's catch).
- Base reds: T3a (raw `,` split), T4 (raw `,` split inside `:is()`), T7
  (case-sensitive decl regex) fail naturally. T5/T6/T8/T9 are green on
  base by accident (the regex reads flat `@media` bodies and the same
  catch exists) → shown red by temporary edits per case (see Red
  demonstration below).
- Product failure caught: regex's blind comma-split, case-sensitive decl
  scan, and shallow block scan each producing wrong verdicts.
- Size: seconds. Rerun trigger: `site-design.ts` / `node-html-parser` bump.
- Conditions checked:
  - Walk must recurse into conditional at-rules → T5 red-demonstrated via
    temporary edit `css.replace(/@media[^{]*\{|\}\s*$/g ...)` variant:
    edit the base scan line to pre-strip `@media ... }` bodies before
    `matchAll`; T5 then fails, proving the guard case can catch a shallow
    reader. Discarded before test commit.
  - Rejected selector must not crash or match → T9 red-demonstrated via
    temporary edit removing the `try/catch` around `querySelectorAll`:
    uncaught `Pseudo-elements are not supported by css-select` propagates,
    T9 fails.
  - Matchers-accepted selectors are what's compared → traced: the same
    `querySelectorAll` + `HEADER_SELECTOR_PRIORITY` header are reused
    unchanged, so matcher scope cannot drift from the check's own header.

### Criterion 4 — unparseable source: one PINNING violation naming source and position, no verdict

Observation: `checkPackagePinning` on corrupt CSS, plus one CLI case in
`check-site-design.test.ts` on the `stageSite` fixture (the only fixture
carrying the persona/content the frozen prepare path needs to reach the
pinning check — `writeSite` halts `INPUT_MISSING` upstream, verified live
at `check cli-parse-red: 1`).
- T10: `site.css` valid + `chrome.html` `<style>nav { color: red; } } extra</style>`
  under `static` → exactly one violation; detail contains `chrome.html`,
  `<style>`, and `line <n>, column <n>`; does not contain `the spec
  declares` (no verdict, although `site.css` carries `position: fixed`
  and would otherwise match it). Same under `sticky`.
- T11: `site.css` `'body { color: red; } } extra'` + `<style>nav { p: v } } extra</style>`
  under `sticky` → exactly two violations, one naming `site.css`, one
  naming the `<style>` block.
- T12 (CLI, landed in `check-site-design.test.ts` as `an unparseable
  stylesheet fails a declared pinning spec and is unread without one`):
  corrupt `site.css` + staged `pinning: static` spec → exit 1,
  `SITE_PACKAGE_PINNING` line naming `site.css` with `line <n>, column
  <n>`; output does not contain `the spec declares`. Corrupt `site.css` +
  **no** spec → output contains no `SITE_PACKAGE_PINNING`.
- Before (base): corrupt CSS exits 0 under a declared spec (the regex
  finds no matching rule and reads nothing wrong) — proved live by
  `check cli-parse-red3: 1` where `expect(declared.status).toBe(1)` saw 0.
  A `<style>`-block parse failure is impossible in base (no parse step).
- Product failure caught: silent misread of malformed CSS as sticky-or-
  static truth, which is how a real broken package either passes sticky
  falsely or fails with a misleading verdict.
- Size: seconds (CLI spawn ~1.5s). Rerun trigger: `site-design.ts`,
  `check-site-design.ts`, or postcss bump.
- Conditions checked:
  - Parse violations replace, never accompany, a verdict → T10 asserts
    `detail` lacks `the spec declares` while another source is valid and
    would have matched the verdict shape; T10's `site.css` carries
    `position: fixed` so a leaked static verdict would appear.
  - One violation per failed source, sources independent → T11 (two
    sources, two lines).
  - Parse position named → T10/T12 assert `line <n>` + `column <n>` appear;
    postcss `CssSyntaxError` supplies them (verified live:
    `Unclosed block` → line 1 col 1; `Unexpected }` → line 1 col 12).
  - "Check is reached" gate → traced reason: `check-site-design.ts` calls
    `checkPackagePinning` only inside `declaredPinning !== undefined` and
    `violations.length === 0`; T12's no-spec CLI case proves no parse
    violation can appear through the real caller. A temporary edit
    removing the `declaredPinning` guard is the violation; it is red-
    demonstrated by pointing T12's no-spec case at base (no violation can
    exist in base output) — recorded as a traced-not-edited case since the
    violating code doesn't exist yet.
  - Early returns parse nothing → T13: deleting `site.css` returns `[]`
    under `sticky`; a chrome without `header`/`site-header`/`site-topbar`
    returns `[]` even with corrupt CSS staged. Red-demonstrated via
    temporary edit hoisting `readFileSync(cssPath)` above the existsSync
    guard → ENOENT crash caught by T13.

### Criterion 5 — committed fixtures still pass; frozen prepare path and bundles unedited

Observation A (fixtures): `bun test
./.claude/skills/_shared/scripts/check-site-design.test.ts` pinning-related
tests — `the committed packages pass the save check silently`, `the
committed packages pass under their seeded static specs`, and the three
existing pinning tests stay green under the new reader.
- Base evidence (recorded now, green on base):
  `check pinning-baseline: 0` and `check pinning-baseline-2: 0`
  (5 pinning tests + both committed-package tests pass).
- Product failure caught: a reader regression rejecting real shipped CSS.
- Size: seconds. Rerun trigger: any change in `site-design.ts`,
  `check-site-design.test.ts`, or the `site-packages/` fixtures.
Observation B (frozen surface): `git diff --name-only AKROGON_BASE..HEAD`
(or `git status --porcelain`) lists only `site-design.ts`,
`site-design.test.ts`, `check-site-design.test.ts` — zero paths under
`.claude/skills/dev-render-satellite/renderers/`, `page-measure.mjs`,
`modules.json`, `freeze-renderer.ts`.
- Size: seconds. Rerun trigger: final diff review at implement/check.
- Bundler proof: `Bun.build` on a postcss-importing entry and on
  `site-design.ts` both succeed (planning probe; future freezes bundle the
  new import per design 4a).

## Red demonstration notes

Tests written at plan.synthesis (landed names):

- `site-design.test.ts` `checkPackagePinning CSS parsing` describe (7 tests)
- `check-site-design.test.ts`: `a comment before a sticky header rule does
  not hide the pin`; `an unparseable stylesheet fails a declared pinning
  spec and is unread without one`

Run results on base (regex reader = the violation; `check <label>: <exit>
<path>` cites the akrogon run-check logs under `implementation/`):

- `check lib-pinning-red2: 1` — 5 fail, 2 pass:
  - `a comment holding a comma...` FAIL — sticky spec sees no pin under
    `/* apollo, header */` / `header/*,a*/` (regex makes the comment the
    selector). Natural red.
  - `a commented-out sticky declaration no longer counts` FAIL —
    `header { /* position: sticky; */ }` wrongly pins: sticky passes,
    static refuses. The brief's "other way". Natural red.
  - `selector lists split...` FAIL — `:is(header, .site-topbar)` and
    `header, /* nav, footer */ .site-topbar` mis-split. Natural red.
  - `rules inside conditional at-rules...` FAIL on the `POSITION: STICKY`
    case (case-sensitive decl regex). Natural red for the case clause.
  - `an unparseable source emits one SITE_PACKAGE_PINNING...` FAIL —
    `found` empty: the base reader has no parse step. Natural red.
  - `a selector the matcher rejects...` PASS on base (existing catch) and
    `the early returns...` PASS on base — accidental greens; see below.
- `check cli-apollo-red: 1` — `a comment before a sticky header rule...`
  FAIL: `/* apollo, header */\nheader { position: sticky }` on
  `site-packages/site-1` under `pinning: sticky` exits 1, not 0. The #552
  reproduction. Natural red.
- `check cli-parse-red3: 1` — `an unparseable stylesheet...` FAIL: corrupt
  `site.css` under `pinning: static` exits **0** on base (the regex finds
  no rule to match). Natural red.
- `check lib-full-sanity: 1` — full `site-design.test.ts`: 24 pre-existing
  pass, only the 5 new cases fail (no collateral breakage).

Accidental-green guards shown red by temporary edit (all reverted before
commit; `git status` confirms only the two test files changed):

- Selector-catch guard (T9): removed the `try/catch` around
  `querySelectorAll` → `check tempedit-catch: 1`, uncaught
  `Pseudo-elements are not supported by css-select`.
- No-parse-in-early-return (T13): hoisted `readFileSync(cssPath)` above
  `existsSync` → `check tempedit-earlyreturn: 1`, ENOENT on the missing
  stylesheet.
- At-rule recursion (T5): stripped `@media` bodies before `matchAll` →
  `check tempedit-media: 1`, static spec stopped producing a violation.

The CLI "check reached" gate (T12's no-spec case) is recorded as traced,
not edited: `check-site-design.ts:317` calls `checkPackagePinning` only
under `declaredPinning !== undefined`, so a spec-less corrupt stylesheet
cannot produce a `SITE_PACKAGE_PINNING` parse violation in base output;
the asserted `not.toContain('SITE_PACKAGE_PINNING')` clause of
the unparseable-stylesheet test already fails on base today and will only
pass once the declared-spec arm proves the line exists when declared.

## Open limitations (preserved, not solved)

- Comment-strip regex `/\/\*[\s\S]*?\*\//g` operates on `rule.selector`
  text; a `/*` or `*/` literal inside an attribute string
  (`a[data-x="/*"]`) would be mis-stripped. Header-pinning selectors do not
  carry such literals; postcss-selector-parser is the heavier fix if it ever
  appears.

## Env / blockers

None. `env: []`, `grants: []`, no paid or live operations.

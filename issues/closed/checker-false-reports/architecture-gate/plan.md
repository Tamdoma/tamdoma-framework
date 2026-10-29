# Plan: architecture-gate

Brief: `issues/open/checker-false-reports/architecture-gate/brief.md` (criteria 1-7).
Design: same folder `design.md`; binding decisions Taken Q3, Q4 plus the leaf-review correction; the other questions belong to sibling leaves.

## Decisions

- D1 (Q3): `checkNestedParagraphSetHtml` matches `md(` only — `/{md\(/` via `set:html\s*=\s*\{md\(` — because `mdInline` (`marked.parseInline`) emits no `<p>`; the inline-in-`<p>` form is prescribed by rule 4 and four docs. Fail message and check-8 comments drop `mdInline()`. The `fail-nested-mdinline` fixture flips to an expected-pass case; a new `fail-nested-md` fixture keeps the `<p set:html={md(...)}>` negative. Rejected: changing build rules to require `md()` everywhere (design-locked).
- D2 (open-for-plan resolved): hard rule 1 in `content-rendering-helpers.md` becomes "`set:html` receiving a `Markdown`-typed value renders through `md()` for block contexts or `mdInline()` for inline contexts. No exceptions." (B's wording shape: names both helpers per rule 4.) The other four docs already agree and stay untouched: `kit/quickref.md` lines 27-28, `libraries/astro-syntax-quickref.md` lines 355-362, `libraries/content-separation-patterns.md` lines 373-374, `subroutines/phases/component-build.md` lines 106, 125, 167 — all read for this pass and none contradict criterion 1.
- D3 (Q4): `findComponentMapEntryForFile` is check 12's and check 13's shared lookup. Declared `astroComponent` values normalize by stripping a leading `src/components/` inside that function; path match (`declared === relPath`) first; basename match only when the declared value contains no `/` (unchanged rule). `scan-helpers.js` / `normalizeComponentPath` is unchanged and not owned. `checkContentAreaClasses` drops its `proseClassesByFile[basename]` map and uses the shared helper over entries carrying `contentArea.proseClasses`, so a `sections/Foo` entry can never judge `blocks/Foo.astro`.
- D4 (Q4): the enclosing opening tag is read whole — from the `<` enclosing `set:html` backward at brace depth 0, then forward to the first `>` outside quotes and `{...}` — so `>` inside `class="[&>p]:mt-2"` or inside a `class:list` expression no longer truncates the class source. No Astro parser.
- D5 (Q4 correction): class values come only from `class=` and `class:list=` on that tag. Certifying `class:list` entries: string literals, template literals (with `${id}` interpolation resolved like `class={`…`}`), bare identifiers resolved through frontmatter assignment (map branch: assignment text contains the map string; legacy branch: identifier name matches `contentAreaClasses*`), and object entries whose value is the literal `true`. Not certifying: object entries with any other value, `cond && x` expressions, other expression entries. No JavaScript evaluator.
- D6: the map-parity branch still requires the container's extracted class sources to contain the map's `proseClasses` string (inline, inside an object-true key, or via a resolved identifier); multi-token map strings are used so `prose` alone cannot satisfy `prose prose-…`. Legacy branch (no own map entry) requires `contentAreaClasses*`; the `mapAvailable`-but-unmatched fallback to `\bprose\b` stays as it is (no fixture forces it, behavior preserved).
- D7 (preserved): `checkBareProseInterpolation` logic unchanged — `hasMarkdownRender` accepts `md()` or `mdInline()`, `findBareMarkdownFieldInterpolations` unchanged; only its entry lookup benefits from D3's prefix acceptance. `fail-missing-map` behavior unchanged.
- D8: tests live in the existing `--self-test-markdown-fields` self-test (run by `test:sb-arch-markdown-fields` inside `test:sb-arch-selftests` inside `framework:verify`); no new script or runner (design-locked). Fixtures are new directories/files under `test/markdown-field-fixtures/`.

## Open-for-plan answers

- Whether `kit/quickref.md`, `libraries/astro-syntax-quickref.md`, `libraries/content-separation-patterns.md`, or `component-build.md` contradict criterion 1: no — all four prescribe `md()` for block / `mdInline()` for inline (quoted lines under D2). Only `content-rendering-helpers.md` rule 1 needs the wording fix (D2).
- F17 split: object entry with literal `true` certifies (base already passed it and must stay green); object entry with any other value and `cond && x` do not certify (base wrongly passed both; they flip to expected violations — this flip is the criterion's repaired false report, shown red on base).
- `scan-helpers.js` ownership (C's question): the prefix strip lives in `findComponentMapEntryForFile` (D3); `scan-helpers.js` is unowned.
- Red-first scope (B F8, C): only repaired false reports go red on base — mdInline-in-`<p>`, the two path forms, identifier-form and path-form `class:list`, `>`-before-prose, `>`-inside-`class:list`-expression, `contentAreaClasses*` in `class:list`, check-13 prefixed form. Preserved negatives and already-passing forms (bare filename, `class:list` string literal with bare entry, `>`-after-prose, object-true, `fail`/`fail-missing-map`/existing `fail` check-13 rel form) stay green.

## Read-first

- `.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js` — `checkNestedParagraphSetHtml`, `checkContentAreaClasses`, `findComponentMapEntryForFile`, `checkBareProseInterpolation`.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `runMarkdownFieldSelfTest` and check-8/12 banner text.
- `.claude/skills/dev-build-astro/scripts/lib/component-map.js` — `loadComponentMap` (unchanged).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter`, `normalizeComponentPath` (unchanged).
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` — hard rules 1-4.
- `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` — existing and new fixtures.
- `issues/chart/checker-false-reports/forks/checker-rules.md`, `slots/final-check-B.md` F17, `slots/final-check-C.md` — binding text.
- `learnings/LESSONS.md` — relevant: single-line `Test-Change:` trailers (2026-10-24); leaf artifacts live in the registered checkout's issues/ tree (2026-09-13); leaf worktree needs `bun install` before checks (2026-10-05, done).

## Interfaces

- `findComponentMapEntryForFile(componentEntries, componentsDir, file)` — shared by checks 12 and 13; gains the `src/components/` strip internally.
- `checkNestedParagraphSetHtml(projectPath)` — regex narrowed to `md(`.
- `checkContentAreaClasses(projectPath, componentLibraryPath, mockupPath)` — new module-local helpers for whole-tag read and class-source extraction; signature and result shape (`ok`, `files[{file,line,reason}]`, `message`) unchanged.
- `runMarkdownFieldSelfTest()` — gains the check-8 flip case, two check-12 fixture runs, the doc rule-1 assertion.

## Work units and waves

All product surfaces sit in one leaf-locked owned set and the diff is small; split units would share `rendering-checks.js` and `verify-astro-architecture.js`, so there is exactly one unit and the run is serial-solo: A implements this plan itself, no workers.

- U1 (sole unit, wave 1): edit `rendering-checks.js` (checks 8, 12, `findComponentMapEntryForFile`), `verify-astro-architecture.js` (header comment, check-8 print label — self-test body already committed in the test commit), `content-rendering-helpers.md` rule 1. Owns: the two scripts, the doc, the fixtures directory. Shared test resource: none. Prereqs: none.

## Checklist

- [ ] `rendering-checks.js`: check-8 regex `md(` only; message drops mdInline; `findComponentMapEntryForFile` strips `src/components/`; check 12 uses shared lookup + whole-tag read + `class:`/`class:list=` sources + certifying-entry rules.
- [ ] `verify-astro-architecture.js`: header "8." line and check-8 console banner drop `mdInline()`; self-test already updated in the test commit.
- [ ] `content-rendering-helpers.md`: rule 1 names `md()` block / `mdInline()` inline per rule 4.
- [ ] Docs affected: `content-rendering-helpers.md` (one rule line); no other agent or human doc changes (verified: `kit/quickref.md`, `libraries/astro-syntax-quickref.md`, `libraries/content-separation-patterns.md`, `component-build.md`, `contracts.md` require none).
- [ ] `scan-helpers.js`, `component-map.js`, `hasMarkdownRender`, `findBareMarkdownFieldInterpolations`: untouched.

## Criterion proofs

All proofs run through `test:sb-arch-markdown-fields` (one self-test invocation; seconds; rerun trigger: any change to `rendering-checks.js`, `verify-astro-architecture.js`, the fixtures, or `content-rendering-helpers.md`).

### Criterion 1 — `<p set:html={mdInline(x)}>` passes check 8; `<p set:html={md(x)}>` fails

Observation: `checkNestedParagraphSetHtml` verdict on the two dedicated fixtures — state before: mdInline fixture falsely fails (base run shows `Found 1 nested <p set:html={md()/mdInline()} violation(s)`); state after: mdInline fixture `ok`, md fixture still fails. Product failure caught: valid inline components blocked (#452).
Command: `akrogon run-check --name arch-gate-selftest -- bun run test:sb-arch-markdown-fields`
Base red evidence: `check arch-gate-selftest-base2: 1 …/check-arch-gate-selftest-base2-1793223901300-2954812.log` — `[FAIL] fixture fail-nested-mdinline: inline form should pass`.
Condition guard (D1 must reject `md(`): traced — `fail-nested-md` asserts `!nestedMd.ok`; base already reports it, and a violation (regex dropping `md(`) makes the fixture pass and the self-test fail (same `[FAIL] fixture fail-nested-md` line).

### Criterion 2 — rule 1 states md() block / mdInline() inline

Observation: the numbered rule-1 line inside the `**Hard rules:**` block of `content-rendering-helpers.md` names both `md()` and `mdInline()` — state before: rule 1 says every Markdown value must use `md()` (base run fails the doc assertion); state after: rule 1 names both. Product failure caught: build instructions requiring `md()` inside `<p>`, contradicting rule 4.
Command: same self-test — `[FAIL] doc rule 1` line proves.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — `[FAIL] doc rule 1: must name md() for block and mdInline() for inline contexts`.
Limitation: the assertion is presence-of-both-names in the rule-1 line, not a judgment of semantics; correctness of wording is review-judged (matches D2's bound wording). Guard case recorded: violation = rule 1 dropping `mdInline()` — temp edit produced the same FAIL line above (identical to base output since base violates).

### Criterion 3 — map entry found for bare filename, components-relative, and `src/components/`-prefixed `astroComponent`

Observation: `checkContentAreaClasses` verdict on `check12-pass` — `BlockBare.astro` (bare, `class="prose prose-slate antialiased"`), `SectionRel.astro` (`sections/…` declared, `class:list` string), `BlockPrefix.astro` (`src/components/blocks/…` declared, `class=`). State before: rel and prefixed forms unmatched → `missing contentAreaClasses` violations (base run lists SectionRel and BlockPrefix); state after: all three `ok`. Product failure caught: components keyed by path blocked (#453).
Command: same self-test — `[FAIL] fixture check12-pass`.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — violations for `SectionRel.astro`, `BlockPrefix.astro`; `BlockBare` absent (preserved green).
Condition guard (D3 path match must not fall back to basename for slash-bearing declarations): temp edit keying `proseClassesByFile` by `path.basename(entry.astroComponent)` made `check12-fail` report only 1 violation (`BlockSlaList` silently certified by another folder's entry) — `check arch-gate-guard-basename: 1 …/check-arch-gate-guard-basename-*.log`. Edit discarded before the test commit.

### Criterion 4 — `class:list` string, frontmatter-constant identifier, and `>` before the prose classes all pass; `>` after keeps passing

Observation: `checkContentAreaClasses` on `check12-pass` — `BlockId.astro` (`class:list={['block-id', proseClasses]}`), `SectionRel.astro` (string-literal entry, rel entry — also criterion 3), `BlockGtBefore.astro` (`class="[&>p]:mt-2 prose …"`), `BlockGtExpr.astro` (`class:list={[count > 2 && 'x-hidden', 'prose …']}`), `BlockGtAfter.astro` (`class="prose … [&>p]:mt-2"`, preserved). State before: identifier, rel-form, `>`-before, and `>`-in-expression forms all fail; state after: `ok`. Product failure caught: `class:list` and `[&>…]` tailwind patterns blocked (#453).
Command: same self-test.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — `BlockGtExpr`, `BlockId`, `BlockGtBefore`, `SectionRel` listed; `BlockGtAfter`, `BlockCondTrue`, `BlockBare` absent (preserved green per design).
Condition guards:
- D5 identifier resolution in `class:list`: violation case = certifying only literal entries (skip identifiers) — probe `check arch-gate-guard-stripbraces: 1` (temp edit stripping `{…}` spans) reported `BlockId` among new violations; edit discarded.
- D4 `{...}`-bounded tag read: same probe reported `BlockGtExpr` (`>` inside braces must not end the tag).
- D4 `>`-inside-quotes: base run already fails `BlockGtBefore` for exactly this mechanism.

### Criterion 5 — `contentAreaClasses*` identifier inside `class:list` passes the legacy branch

Observation: `checkContentAreaClasses` on `check12-pass` — `LegacyList.astro` (no own map entry, `class:list={['legacy-block', contentAreaClasses]}`). State before: `missing contentAreaClasses` (base run); state after: `ok`. Product failure caught: legacy components forced to restructure into `class={…}` (#453).
Command: same self-test.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — `LegacyList.astro:8 - missing contentAreaClasses`.
Condition guard (D5: `contentAreaClasses*` identifier certifies in `class:list` as it does in `class=`): same `arch-gate-guard-stripbraces` probe — stripping `{…}` entries reports `LegacyList` (would add a violation; the case catches skipping `class:list` identifiers).

### Criterion 6 — missing classes still fail; non-`true` object entries and `cond && x` fail; literal-`true` object entry passes; wrong-folder entry not applied

Observation: `checkContentAreaClasses` on `check12-fail` — `BlockMissing.astro` (matched entry, classes absent → `expected map proseClasses`), `BlockCondObj.astro` (`{ 'prose …': isActive }` → expected map cause), `BlockCondExpr.astro` (`wide && 'prose …'` → expected map cause), `BlockSlaList.astro` (map entry `sections/BlockSlaList.astro` must not judge `blocks/BlockSlaList.astro` → `missing contentAreaClasses`); `check12-pass` `BlockCondTrue` stays `ok`. State before: conditional entries wrongly certified (base reports 3 violations, `BlockCondObj`/`BlockCondExpr` absent); state after: all four named files violate for their own causes. Product failure caught: uncertified prose silently accepted.
Command: same self-test — per-file name + reason assertions.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — `check12-fail` reports 3 violations; `BlockCondObj.astro:7 - missing contentAreaClasses` (wrong cause: entry unmatched, not uncertified), `BlockCondExpr` absent.
Condition guards:
- Non-certifying conditionals: base run shows the flip (both files currently absent or wrong-caused).
- Object-`true` certification preserved: `check arch-gate-guard-stripbraces: 1` reports `BlockCondTrue` under a violation that strips object entries; edit discarded.
- Wrong-folder isolation: `check arch-gate-guard-basename: 1` — basename-fallback edit drops the `BlockSlaList` violation entirely.
- `BlockMissing` failing for `expected map proseClasses` proves the entry matched while classes did not — rules out a silent-skip implementation.

### Criterion 7 — check 13 enforces md()/mdInline() and rejects bare interpolation under every accepted map form

Observation: `checkBareProseInterpolation` on `pass` (rel, `src/components/`-prefixed, and bare entries all rendering `mdInline` → `ok`) and `fail` (rel `BlockSlaList`, prefixed `BlockPrefixed`, bare `BlockBare` each bare-interpolating → violations naming all three files). State before: prefixed and bare-form violations silently skipped (base `fail` reports only `BlockSlaList`); state after: all three reported. Product failure caught: markdownFields unenforced on path-form maps (#453 follow-through).
Command: same self-test.
Base red evidence: `check arch-gate-selftest-base2: 1 …` — `[FAIL] fixture fail: … should fail all three map path forms`.
Condition guard (D7: helper shared, enforcement unchanged): existing rel-form violation preserved on base; pass fixture adds prefixed + bare mdInline-rendering cases that certify only via the shared lookup, so a lookup restricted to check 12 leaves `fail` unenforced (the FAIL line above is exactly that state).

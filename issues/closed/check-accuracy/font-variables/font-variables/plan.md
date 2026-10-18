# Plan: font-variables

Debate: off (`debate: "no"` in state.yaml). Synthesized directly from brief + locked design.

## Decisions

- D1. Bounded declaration resolver inside `checkFontDelivery` family extraction: for each HTML file, collect every declaration of each custom property (`--name: value`) across `<style>` blocks and inline `style=` attributes into `Map<prop, values[]>` (all declarations kept; no cascade model). Evaluate each `font-family` declaration by recursively substituting `var(--name[, fallback])`: a declared name substitutes the concatenation of its declared values; an undeclared name substitutes its own fallback expression (itself recursively resolved); no declaration and no fallback contributes nothing usable. `!important` and CSS-wide keywords (`inherit`, `initial`, `revert`, `revert-layer`, `unset`) are stripped/treated as contributing no family. Cycles terminate via a visited set (treated as unresolvable). This is Taken item 1 + the 2026-10-17 correction (undeclared `var()` falls back like CSS; the named failure applies only when resolution ends with no usable family).
- D2. New finding code `FONT_VAR_UNRESOLVED`, emitted per undeclared `var()` reference inside a `font-family` declaration whose resolution ends with zero usable family names (no literal family, no delivered fallback): `FONT_VAR_UNRESOLVED file=<base> var=<--name>` naming the outermost undeclared property, first occurrence per file per name (file-level dedup already exists via `new Set(lines)`). A `font-family: var(--x), <usable>` declaration never emits this code because a usable family remains.
- D3. Real good cases run `checkDir` directly on the live recordings directories — `recorded-mini-blueprint` → `recordings/variant-count-proofs/cases/mini-blueprint/plan` (3 variants, 2 using `var()` families) and `recorded-one-design` → `.../one-design/plan` (1 variant) — from the repository root. No fixture copies: recordings are the single authority (system rule 4).
- D4. Synthetic variations live in `fixtures/font-delivery/synthetic-<case>/variant-x.html` and are labelled synthetic in `SELF_TEST_CASES`. Cases: `synthetic-var-nested-fallback` (nested `var()` fallback chains + an inline `style=` override family), `synthetic-var-undeclared-fallback` (undeclared property, delivered fallback → pass), `synthetic-var-undeclared-no-fallback` (undeclared property, bare `var()` → `FONT_VAR_UNRESOLVED`), `synthetic-custom-prop-stale-inactive` (`--font-heading` redeclared in a `@media` block to an undelivered family → `FONT_NOTE_STALE` naming it even though the `:root` declaration is in effect), `synthetic-var-generic-only` (all resolved families generic → pass).
- D5. Stale-note comparison is unchanged: after `var()` resolution, each non-generic family name is checked for exact (case-insensitive) membership in the note's families — declared-prop families union across every declaration of the property, regardless of which declaration wins the cascade (criterion 3). Note, local-file, license, provider checks untouched (Taken item 3).
- D6. `whole-skill-mockup-refine.md:174` needs no edit: it names `FONT_NOTE_STALE` only as the stale-note consequence, which is still accurate; it does not enumerate the halt set. The new literal is added to the two owned halt lists: `variant-assembler.md` step 6.6 and `publish.md` step 2.9.
- D7. `akrogon status font-variables` reports `env_names: []` — no credentials involved, nothing to add.

## Read-first

- `.claude/skills/_shared/scripts/check-font-delivery.ts` — the owned check (`FONT_FAMILY_RE` ~:43, `cssFamilies`/`htmlFamilies`, `gateEntry`, `checkDir`, `SELF_TEST_CASES`, `runSelfTest`)
- `.claude/skills/_shared/scripts/fixtures/font-delivery/` — existing self-test fixture dirs
- `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-01-first-batch.html` (:66-68 custom props, :87 `var(--font-body)`)
- `.claude/workflow/scripts/recordings/variant-count-proofs/cases/one-design/plan/variant-01-dark-editorial.html` (:56-58)
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` :188-198 (step 6.6 halt list)
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` :72-82 (step 2.9 halt list)
- `package.json` :198 `test:font-inputs` (self-test runner wired into `framework:verify:rest-a`)

## Interfaces

- Script output contract gains one line form: `FONT_VAR_UNRESOLVED file=<base> var=<--name>`; exit code remains 1 on any finding.
- Instruction contract gains the halt literal `HALT: FONT_VAR_UNRESOLVED` in `variant-assembler.md` step 6.6 and `publish.md` step 2.9.

## Checklist (waves)

### Wave 1 — two units, disjoint owned paths, no shared resource

1. `var-resolver` — owns `.claude/skills/_shared/scripts/check-font-delivery.ts` and `.claude/skills/_shared/scripts/fixtures/font-delivery/**`. Two-pass per-file resolution per D1/D2; union staleness per D5; self-test case table per D3/D4. Lands first: none.
2. `halt-literals` — owns `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` and `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`. Adds `HALT: FONT_VAR_UNRESOLVED` to both finding-code enumerations per D6. Lands first: none.

Doc checklist: `variant-assembler.md` (halt list line), `publish.md` (halt list line). No other agent or human doc is affected (`whole-skill-mockup-refine.md` verified to need no line — D6; `variant-builder.md` names only `FONT_NOTE_STALE` as note-authors' consequence, unchanged).

## Criterion → proof

- C1 (recorded variants using custom properties pass with their notes): `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan` and `--dir .../one-design/plan`, exit 0; plus the `recorded-*` rows inside `bun run test:font-inputs`. Observes the real boundary (checkDir on real files, before `FONT_NOTE_STALE` red after green). Catches: unresolved `var()` families reported stale. Size: seconds. Rerun: on script or recordings change.
- C2 (nested `var()` fallback and inline-override family pass when delivered): `bun run test:font-inputs` → `[PASS] synthetic-var-nested-fallback`. Size: seconds. Rerun: on resolver change.
- C3 (non-generic family in any declaration of a custom property, absent from note, halts `FONT_NOTE_STALE` naming it even when another declaration of the same property is in effect): `bun run test:font-inputs` → `[PASS] synthetic-custom-prop-stale-inactive` expecting `FONT_NOTE_STALE file=variant-x.html family=Sneaky Sans`. Size: seconds. Rerun: on resolver or union logic change.
- C4 (undeclared property with delivered fallback passes; bare reference halts with its own code naming the property; code reaches finalize + publish halt lists): `bun run test:font-inputs` → `[PASS] synthetic-var-undeclared-fallback` and `[FAIL→PASS] synthetic-var-undeclared-no-fallback` expecting `FONT_VAR_UNRESOLVED file=variant-x.html var=--never-declared`; halt-literal reach observed by `grep -n "HALT: FONT_VAR_UNRESOLVED" .claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md .claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (one hit per file). Size: seconds. Rerun: on code or doc change.
- C5 (generic-only or empty font scope passes; missing local file still fails): `bun run test:font-inputs` → `[PASS] empty-fonts`, `[PASS] synthetic-var-generic-only`, `[FAIL→PASS] local-missing-file` expecting `FONT_INPUT_MISSING family=Brand Sans input=files owner=client`. Size: seconds.

All proof commands are one direct invocation of the product or the registered `test:font-inputs` runner at `AKROGON_BASE`; no new proof machinery.

## Synthesis-time test record

Tests added on the leaf branch before product code: five `synthetic-*` fixture dirs plus `SELF_TEST_CASES` entries and the `recording` key support (test harness only; the `var()` resolver itself is implementation). Intended-red output observed under `akrogon run-check`; a planned test's intended red is not compared. Cited: `check font-inputs-synthesis-red3: 1` (7 self-test cases failed) and `check font-var-literal-red: 1` (halt literal absent from both docs).

| Case | Observed state at base |
|---|---|
| recorded-mini-blueprint | FAIL: `FONT_NOTE_STALE file=variant-01-first-batch.html family=var(--font-body)` (+ heading/mono; same trio on variant-03) |
| recorded-one-design | FAIL: `FONT_NOTE_STALE file=variant-01-dark-editorial.html family=var(--font-body)` (+ mono/heading) |
| synthetic-var-nested-fallback | FAIL: `FONT_NOTE_STALE file=variant-x.html family=var(--font-body)` |
| synthetic-var-undeclared-fallback | FAIL: `FONT_NOTE_STALE family=var(--never-declared` + `family=serif)` — the current regex also splits on the fallback comma |
| synthetic-var-undeclared-no-fallback | FAIL: `FONT_NOTE_STALE family=var(--never-declared)` — wrong code; expected `FONT_VAR_UNRESOLVED file=variant-x.html var=--never-declared` |
| synthetic-custom-prop-stale-inactive | FAIL: `FONT_NOTE_STALE family=var(--font-heading)` — expected `family=Sneaky Sans` |
| synthetic-var-generic-only | FAIL: `FONT_NOTE_STALE family=var(--font-body)` — `var(--font-body)` reads as a non-generic literal at base |
| halt-literal grep (C4 propagation) | FAIL: no `HALT: FONT_VAR_UNRESOLVED` line in `variant-assembler.md` or `publish.md` (exit 1) |

Open limitation preserved: the resolver models declarations, not the cascade; a family only present in a losing declaration still counts (intended per criterion 3).

## Implementation notes

2026-10-17, refining D2/D4 (no locked decision changed):
- `synthetic-*` fixture dirs carry no `assets/` subdirectory — Google/system sources read no local files, so `assets_root` is never joined; `empty-fonts` sets the precedent.
- `FONT_VAR_UNRESOLVED` emission detail: within one `font-family` declaration, substitute `var()` recursively; when the evaluated declaration yields zero usable family names, emit one line per first-occurrence outermost dead name (a `var()` that ends with no usable content). A declaration that keeps any usable name (literal, delivered fallback, or generic) emits none.
- `var(--x,)` with an empty fallback is a `var()` with no usable fallback → treated as bare.

2026-10-17, check.fix for B's F1 (review-B.md): `synthetic-var-nested-fallback` exercises nested primary references only — both properties are declared, so no fallback is evaluated and disabling recursive fallback evaluation stays green. Added `synthetic-var-nested-fallback-missing` where both variables are absent so resolution must descend `var(--missing-outer, var(--missing-inner, "Acme Sans", serif))` to reach the delivered family (refines D4 under brief criterion 2).

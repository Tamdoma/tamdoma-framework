# Implementation report: font-variables

Mode: delegated (implement: subagents), one wave of two units. Refresh rebased the lane `916a0e59b` → `96edc7a12` before work (test commit replayed, `a856e4967` → `252be5c3f`); no further drift.

## Changed files and reasons

- `252be5c3f` test(check-font-delivery): red self-test cases (committed at plan.synthesis; 5 synthetic fixtures + `recording` case rows + `recording` key in `SelfTestCase`).
- `c54cadcdf` fix(check-font-delivery): resolve var() families through declared custom properties — worker 1 (`5961eda0f` cherry-picked). Two-pass per-file resolver: `collectProps` unions every `--name: value` across `<style>` bodies and inline `style=` values (`!important` stripped); `resolveValue`/`substitute` recursively evaluate `var(--name[, fallback])` with paren matching, top-level comma split, cycle guard and dead-name tracking; `scanFamilies` feeds surviving non-generic names to `FONT_NOTE_STALE` unchanged and emits `FONT_VAR_UNRESOLVED file=<base> var=<--name>` when a `font-family` declaration resolves to zero usable family names. `gateEntry`, `parseNote`, `_font-delivery.json`, existing line formats untouched.
- `29e133e6d` docs(font-delivery): add FONT_VAR_UNRESOLVED to finalize and publish halt lists — worker 2 (`d7db29cbf` cherry-picked). `variant-assembler.md:195` and `publish.md:79` halt enumerations extended.

## Worker returns

- brief-1 → `implementation/worker-1-report.md`: acceptance 1–4 met, extra edge check on a throwaway dir (cycles, `!important`, CSS-wide keywords, nested missing) behaved to spec.
- brief-2 → `implementation/worker-2-report.md`: acceptance 1–4 met, 2-ins/2-del diff.
- Both worktrees (`font-variables-u1`, `-u2`) removed after cherry-pick.

## Criterion proofs (head `29e133e6d`, base `96edc7a12`)

| Criterion | Command | Result |
|---|---|---|
| C1 recorded variants | `--dir .../mini-blueprint/plan`, `--dir .../one-design/plan` | exit 0 both — `check c1-mini-blueprint: 0`, `check c1-one-design: 0` |
| C2 nested fallback + inline override | `bun run test:font-inputs` | `[PASS] synthetic-var-nested-fallback` — `check c2-c5-selftest: 0` |
| C3 stale family in inactive declaration | same suite | `[PASS] synthetic-custom-prop-stale-inactive` (`FONT_NOTE_STALE ... family=Sneaky Sans`) |
| C4 undeclared+delivered fallback passes; bare ref halts; literal in docs | same suite + grep | `[PASS] synthetic-var-undeclared-fallback`, `[PASS] synthetic-var-undeclared-no-fallback` (`FONT_VAR_UNRESOLVED ... var=--never-declared`); grep hits `variant-assembler.md:195`, `publish.md:79` — `check c4-halt-literals: 0` |
| C5 generic-only/empty pass; missing local fails | same suite | `[PASS] synthetic-var-generic-only`, `[PASS] empty-fonts`, `[PASS] local-missing-file` |
| checks | `akrogon verify` | `verify cheap: 0`, `verify leaf 29e133e6dcffc79b76f7aaf263d7897375794e71: green` |

Earlier red→green history: same suite was 7-rows-red at base (`check font-inputs-synthesis-red3: 1`); green after u1 pick (`check font-inputs-after-u1: 0`).

## Refreshes

- Pre-wave: fetched, rebased `916a0e59b`→`96edc7a12` (prior base/head vs new: `916a0e59b`/`a856e4967` → `96edc7a12`/`252be5c3f`).
- Post-wave: fetched, `origin/main` still `96edc7a12`; no rebase needed.

## Known limitations

- Union semantics by design: a family in a losing declaration still counts (locked decision; criterion 3 depends on it).
- `var()` emission names the outermost dead property per declaration; a `var()` declared but resolving to nothing records the inner missing name (CSS-faithful).
- Selector-less `--name: value` capture also sees such pairs inside the `font-delivery` JSON note, but `font-family`-keyed entries only appear in real declarations — no consumer reads the note's `font-family` keys as CSS.

## Repair — check.fix for review-B F1 (2026-10-17)

- Before: `29e133e6d`. After: `1d7a5006f` (test commit; `Test-Change` trailers for the script row and the new fixture, citing review-B F1 / criterion 2).
- Findings: B's F1 was the only `Handed to A` item — C2's `synthetic-var-nested-fallback` never engages a fallback (both properties declared), so a loss of recursive fallback evaluation stays green (B's mutation probe evidence `check-review-B-nested-fallback-coverage2`). A's review had one Nit, no Fix.
- Repair: added `synthetic-var-nested-fallback-missing` (both variables absent → resolution must descend `var(--missing-outer, var(--missing-inner, "Acme Sans", serif))` to the delivered family) plus its `SELF_TEST_CASES` row. `synthetic-var-nested-fallback` kept intact (its inline-override case is preserved per B's instruction).
- Sensitivity proof: deliberate break `resolveValue(fallback, ...)` → `fallback` made exactly the new case red (`FONT_NOTE_STALE family=var(--missing-inner`, exit 1) — `check fix-f1-deliberate-break: 1`; reverted and verified `check fix-f1-selftest: 0` (19/19 `[PASS]`).
- Rerun proofs on `1d7a5006f`: `check fix-c1-mini-blueprint: 0`, `check fix-c1-one-design: 0`, `check fix-c4-halt-literals: 0` (one literal per doc); `akrogon verify` → `verify cheap: 0`, `verify leaf 1d7a5006fdee0d5c705672515a1295ef2697aed2: green`.
- Refresh: `origin/main` unchanged at `96edc7a12` before and after the repair.

## Unverified criteria

None.

# Review A: hook-tests-typecheck

Base: `7f223c53515b5c6fa9a3f1530c0864e7220264e1`. Reviewed head: `5b43845791` (verify receipt on `904fba2ae3`, trailer-only commit on top). 16 commits, 130 files, +940/−586.

## Evidence checked

- `git diff <base>...HEAD | grep '^+' | grep 'as any|as unknown|@ts-ignore|@ts-expect-error'` → 0 added lines (only removals of two now-unused `@ts-expect-error`, which `allowJs` made TS2578-red — required removals, not violations).
- `tsc --noEmit -p tsconfig.hooks.json` → exit 0 on head (`check-c1-typecheck-newbase`); `--listFilesOnly` → 420 `tests/` files, 34 `*/scripts/` fixture files, 0 in the five data trees.
- `verify-aliases` at `AKROGON_BASE` → 32 pass including the two planned retirement cases and the real `missingNames` acceptance of `hooks:typecheck:state-fixtures`.
- `hooks:selftest` → 5450 pass / 0 fail / 7 pre-existing skips.
- `akrogon verify` on head → `verify leaf 904fba2ae3…: green` (cheap lane covers `hooks:typecheck`, `guard own-modules`).
- Stray `node_modules/@types/@types` present → `hooks:typecheck` still green (`types: ["bun"]`).
- Test-deletion audit: only the two planned removals (`run-with-root-state-guard` pin, `hooks-verify-chain` member) + 2 planned `verify-aliases` additions; net expect calls +8.
- `retiredUnderSurvivingTscProject` logic: refuses when retired config still exists, reads retired config from base, survivor configs from worktree, requires all still-present retired-program files covered by a surviving in-closure `tsc -p` program. Failure direction is conservative (under-coverage names the step). `unwiredNewTests` refactor is a call-hoist, same semantics.
- `satellite-ledger.ts` sites element: three named optional fields (schema-complete), no index signature, no hand-rolled type — matches D4 and the design's no-second-schema rule; call sites uncast.
- `AREA.md` Commands line updated to cover `tests/`; paths it names exist (only the typecheck line changed).
- Lesson retirement: both `LESSONS.md` lines deleted, both history files carry `Applied 2026-11-18 by tsconfig.hooks.json`. The stop is the running `strict` compiler on every `.claude/hooks` test path — a valid Retire exit (running mechanical guard).

## Findings

No Fixes.

Nits (non-blocking):
- N1 `ManifestVariant` lacks `optional` (U5 noted; pre-existing type gap, test reads via parsed data). Out of leaf scope — candidate for a seed-issue filing.
- N2 `ParsedHandoff.work.items` under-declares wire data (U6 noted; production narrows around it at `phase-sequence.ts:34`). Pre-existing.
- N3 `heading-only-ref.test.ts` declares `Record<string, any>` for the untyped `.js` module — the only overlap permitting field access; no `as any` cast. Acceptable boundary typing.
- N4 `merge=union` on `LESSONS.md` may resurrect a deleted lesson line at rebase (design's standing note) — merge seat rechecks, per plan.

Docs: `AREA.md` line 5 updated; no other documented behavior changed — no missing paths.

## Verdict

ready

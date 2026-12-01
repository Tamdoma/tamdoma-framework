# Worker brief fix-6 — U1 null-record Ads guard repair (F10)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix6
Creation commit: 89fda83c84097d5083bdccd536aa9f5e8c67835b

## 1. Goal

Repair review-B round-3 finding F10: when the effective Google Ads record is absent (null — no record in the file, or a `native_tags` record scoped out by blueprint), the apply must reject `dest_aw`/`awct`/`gclidw` in the import file with `ADS_IMPORT_MISMATCH` before any write, exactly as `ga4_import`/`none` already do. Update the two execute-route documents to match.

## 2. Acceptance criteria

1. `adsImportMismatches` (or its call sites) no longer skips the Ads-tag rejection for a null record: null is treated like `ga4_import`/`none` for the stale-Ads-tag arm only — a null record still never requires Ads tags, never checks labels or AW IDs, and still makes no `googleAdsLinks` calls. The same guard covers both call sites (CLI preflight `assertAdsImportMatches` and `runApply`) as one guard path.
2. The two locked reproductions turn green: `runApply with a null effective record halts on Ads tags in the import before any write` and `the CLI halts a stale native import when the record is scoped out, before reaching Google`.
3. All pre-existing tests stay green — in particular the round-2 CLI scope test (clean import on website scope: no mismatch, dies at credentials; landing scope with clean import: mismatch for missing tags) and every `ga4_import`/`none` stale-tag case.
4. `execute-run.md`: the prose (around line 165) and the error-table row (line 225) extend "`ga4_import` or `none`" to cover an absent/null effective record, in the minimum correct diff — read the locked contract pins first and keep every pinned window intact.
5. `declined-import.md`: same minimal consistency pass if it carries the same two-method wording for the API-side guard; read first, edit only what contradicts.
6. All 78 tests in `test/apply-gtm-api.test.ts` and all 12 contract tests pass in single runs. Tests are locked — never edit them; a red or wrong test returns as a mismatch.
7. `bun run lint` exits 0.

## 3. Read-first list

- `scripts/gtm-import-rules.js` — `adsImportMismatches`: the null early-return to repair.
- `scripts/apply-gtm-api.ts` — `assertAdsImportMatches`, the `runApply` Q4 call site, and how null flows today.
- `test/apply-gtm-api.test.ts` — the locked reproductions at the end of the file.
- `subroutines/apply/execute-run.md` lines 155-172, 222-231, validation.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — the pinned windows (read-only).
- review-B F10 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags/review-B.md` (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`, `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` (only if the guard placement requires it), `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md`, `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` (only if contradicting). No other file.

Guidance:

- The minimal correct repair is almost certainly in `adsImportMismatches` alone: read how it early-returns on null and how the non-native arm works, then make null take the non-native stale-tag rejection. The native-arm logic (missing-tag and label checks) must never fire for null.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — reproductions are locked; a red or wrong test returns as a mismatch. Exception: none.
- Do not change any behavior for non-null records — the native arm, `ga4_import`/`none` admission and the duplicate checks are confirmed green. Exception: none.
- Never run any `git stash` subcommand in any form: every worktree of a repo shares one stash, and two prior workers on this leaf already violated this — there is no legitimate stash operation here. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Runtime repair in `gtm-import-rules.js`.
3. Prose alignment in execute-run (and declined-import if needed).
4. Run both test commands in §7; iterate until green.
5. Run `bun run lint`.
6. Commit one commit with all work.

Advisory size: 2-4 files, under 18 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts
```

All tests in both files must pass in single runs. Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags --name fix6-apply-tests -- <cmd>` and `--name fix6-contract-tests` and cite the printed `check ...: <exit> <path>` lines. Run no other suite.

## 8. Done-when, evidence and report

Both suites green, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log paths>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

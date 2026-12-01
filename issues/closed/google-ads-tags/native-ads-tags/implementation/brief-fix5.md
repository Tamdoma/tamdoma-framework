# Worker brief fix-5 — U2 prose repair (F2 CLI invocation, F9 prep boundary)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix5 (filled at wave creation)
Creation commit: 5ac4d89dc02738b42798766eac50c9dda8e51ef0

## 1. Goal

Align the execute-route prose with the repaired runtime for review-B round-2 findings F2 and F9: the documented API apply invocation must hand the CLI the handoff blueprint so builder and CLI consume the same effective record, and the load-handoff validation must restore the legacy admission rule for `ga4_import`/`none` sources.

## 2. Acceptance criteria

1. `execute-run.md`: the documented `apply-gtm-api.ts` invocation gains `--blueprint "<blueprint>"` with one tight explanation — the CLI applies the same Step 2b scoping as the import builder, so the effective record agrees on both arms; omit the flag only outside blueprint mode (where null blueprint means no scope match and native is ignored as absent). Step 3/3b prose, the error table and the validation checklist stay consistent with that.
2. `load-handoff.md` Step 6b: restore the legacy rule — for `ga4_import`/`none`, a missing or empty `source` halts, exactly as before the native repair; the whitespace-only rejection applies to `native_tags` only. Error table and validation lines match.
3. `declined-import.md`: read Step 2b and the error table; only edit if something there contradicts the CLI-side scoping now documented in execute-run (it should not — the CLI mirrors Step 2b). If unchanged, say so in the report.
4. All 12 tests in `.claude/hooks/tests/analytics-config-contracts.test.ts` pass in one run (the F2 prose pins must stay green). Tests are locked — never edit them; a red or wrong test returns as a mismatch.
5. `bun run lint` exits 0.

## 3. Read-first list

- `subroutines/apply/execute-run.md` — Step 3/3b, the documented CLI invocation, error table, validation.
- `subroutines/apply/declined-import.md` Step 2b — the scoping rule (the exact semantics the CLI mirrors).
- `subroutines/prep/load-handoff.md` Step 6b — the current (over-widened) validation block.
- review-B round-2 F2/F9 text in `/home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags/review-B.md` (read-only).
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — the pinned windows (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md`, `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`, and `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` only if a contradiction exists. No other file.

Guidance:

- The CLI invocation documented is currently `bun .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts --deliverable-dir "<dir>" --integrations-path "<record>"`; the repaired CLI accepts an optional `--blueprint` string. Document passing the handoff envelope's `blueprint` value verbatim (basename matching happens inside the CLI, same as the builder).
- F9 prose: the round-1 repair widened load-handoff Step 6b to reject whitespace-only source for all methods. Restore legacy for `ga4_import`/`none`: missing-or-empty halts; whitespace-only is admitted as before. Keep the native-only whitespace rejection. Read the current wording first and make the minimum correct diff.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, any script, `SKILL.md` or templates — tests are locked and the runtime belongs to another worker; exception: a revised brief from A.
- Do not weaken or drop the F2 enforcement rows added in round 1 — they are confirmed green; only extend for the CLI input; exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `execute-run.md` CLI invocation + consistency. Criterion 1.
3. `load-handoff.md` legacy restoration. Criterion 2.
4. `declined-import.md` read and minimal consistency pass. Criterion 3.
5. Run the test command in §7; iterate until green.
6. Run `bun run lint`.
7. Commit one commit with all work.

Advisory size: 2-3 files, under 20 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts
```

All 12 must pass in one run. Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags --name fix5-contract-tests -- <cmd>` and cite the printed `check fix5-contract-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

Contract suite green, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Worker brief fix-3 — U3 execute-route enforcement repair (F2, F8 prep boundary)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix3 (filled at wave creation)
Creation commit: 6c007541cb

## 1. Goal

Repair the execute-route prose for review-B finding F2 (blueprint scope and execute-time prerequisite enforcement) and the load-handoff half of F8 (native record validation aligned with the schema), so the contract test `execute-time native enforcement and blueprint scope are pinned in the apply documents` passes.

## 2. Acceptance criteria

1. `declined-import.md`: the `google_ads` record read in Step 2 gains blueprint scoping and execute-time prerequisite enforcement, documented precisely:
   - `native_tags` applies only when the execution runs for the `advertising-landing-page` blueprint. The blueprint name comes from the handoff envelope passed through `execute-run`; match by basename so both `advertising-landing-page` and `landing-pages/advertising-landing-page` forms work. On any other blueprint (or absent blueprint), a `native_tags` record is ignored exactly as if the record were absent — the execute then behaves as today for `ga4_import`/`none` records, which keep applying unchanged on every blueprint (preserving the fresh record read on both arms).
   - When a native record does apply, before any emission or write: halt `ADS_CONSENT_MISSING` when the privacy record at the fixed path `/.spec/shared/business/legal/privacy-context.yaml` lacks `advertising: on` (same halt shape as analyze-requirements, naming the record and remedy); halt `INVALID_CONFIG` when `container_type != "gtm"` naming the requirement. These checks run before the applicability gate, because a native record makes the execute non-optional.
   - The error table and validation checklist name the scoping and both halts.
2. `execute-run.md`: Step 3/3b prose and the error table name the execute-time `ADS_CONSENT_MISSING` and `INVALID_CONFIG` halts for `native_tags` (propagated from declined-import) and the blueprint scoping rule, and `execute-run` documents passing the handoff's `blueprint` into `apply/declined-import`.
3. The contract test `execute-time native enforcement and blueprint scope are pinned in the apply documents` passes. Contract assertions pin windows: `native_tags` within 6 lines of `advertising-landing-page` in declined-import; `native_tags` within 6 lines of `ADS_CONSENT_MISSING` within 6 lines of `privacy-context` in declined-import; `native_tags`/`INVALID_CONFIG`/`gtm` in declined-import; `native_tags`/`ADS_CONSENT_MISSING`/`advertising` in execute-run. Read the test first and satisfy its exact windows.
4. `load-handoff.md` Step 6b alignment (F8): the `source` validation rejects blank/whitespace-only values, not only missing/empty — word it as missing, empty or whitespace-only; the native validation rejects labels beyond exactly `generate_lead` and `phone_call` (extra keys halt); error table and validation lines match. Note the zod schema change is another worker's; you align the prose boundary only.
5. The two other native contract tests and every pre-existing contract test stay green. Tests are locked — never edit them; a red or wrong test returns as a mismatch.
6. `bun run lint` exits 0.

## 3. Read-first list

- `.claude/hooks/tests/analytics-config-contracts.test.ts` — the exact pinned windows in `execute-time native enforcement and blueprint scope are pinned in the apply documents` (read-only).
- `subroutines/apply/declined-import.md` — Steps 1-4, error table, validation.
- `subroutines/apply/execute-run.md` — Step 3/3b, error table, validation.
- `subroutines/prep/load-handoff.md` Step 6b — the current native validation block.
- `subroutines/prep/analyze-requirements.md` Step 6 — the halt shapes to mirror.
- review-B F2 text in `/home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags/review-B.md` (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md`, `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-run.md`, `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`. No other file.

Guidance:

- The scoping rule in prose form, both documents agreeing: "A `native_tags` record applies only on executions for the advertising-landing-page blueprint; on any other blueprint it is ignored as if absent, and `ga4_import`/`none` records apply unchanged on every blueprint." The execute-time enforcement mirrors analyze-requirements Step 6 exactly but runs against the fresh record at execute time, closing the plan-to-execute window. Keep prose tight; the design reads "preserving the fresh record read on both arms while honoring blueprint scope".
- `execute-run.md` Step 3b already invokes declined-import inline; add `blueprint` to the documented invoke inputs.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, any script, `SKILL.md`, templates or other documents — other workers own them; exception: a revised brief from A.
- Do not change `ga4_import`/`none` behavior or wording beyond what the scoping rule states — they must apply unchanged on every blueprint; exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `declined-import.md` scoping + enforcement + error table + validation. Criterion 1.
3. `execute-run.md` propagation + blueprint input. Criterion 2.
4. `load-handoff.md` Step 6b alignment. Criterion 4.
5. Run the test command in §7; iterate until green.
6. Run `bun run lint`.
7. Commit one commit with all work.

Advisory size: 3 files, under 24 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts
```

All tests must pass in one run. Keep output through `akrogon run-check --name fix3-contract-tests -- <cmd>` and cite the printed `check fix3-contract-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

Contract suite green, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

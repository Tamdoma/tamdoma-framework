# Brief 1: delete `workspaceIsWebsite` from deploy-core.ts (plan D1)

## 1. Goal

Remove the workspace condition from the form-delivery gate in `scripts/deploy-core.ts` so every non-dry-run static deploy through `runBringUp`, `runReviewDeploy` and confirmed `runGoLive` runs `runFormDeliveryGate` (plan D1; design Q1=1a). Dry runs, unconfirmed go-live, join branches and the EmDash runtime stay skipped exactly as today.

## 2. Acceptance criteria

1. `workspaceIsWebsite` no longer exists in `scripts/deploy-core.ts`; the file contains no `workspace` condition on the form check.
2. `runReviewDeploy` gate condition is `!dryRun && (config.worker.runtime ?? "static") === "static"` at its current position (after the config read, before remote resolution).
3. `runBringUp` gate condition is `!dryRun` at its current position (after the join and emdash early returns, before the wrangler assertion).
4. `runGoLive` gate condition is `runtime === "static"` at its current position (after the `!confirmed || dryRun` early return, after the DNS preview read, before kit assertions and review-off).
5. `runFormDeliveryGate` and the `FORM_DELIVERY_*` halt codes are unchanged.

The planned tests in `test/deploy-core.test.ts` are already committed on the branch: three landing halt cases and three landing dry/unconfirmed cases. After this change the halt cases go green; the dry/unconfirmed and emdash cases stay green.

## 3. Read-first list

- `scripts/deploy-core.ts` lines ~448-449 (`workspaceIsWebsite` helper), ~2713 (`runReviewDeploy` call site), ~3239 (`runBringUp` call site), ~4001 (`runGoLive` call site).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` `describe("form delivery gate")` for the expected behavior.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` only. Nothing must land first; no shared test resource; concurrent units touch different files.

- Delete the `workspaceIsWebsite` const (lines ~448-449) and remove it from the three call sites:
  - Line ~2713: `if (!dryRun && workspaceIsWebsite(handoff.inputs.project_config_path) && (config.worker.runtime ?? "static") === "static")` → `if (!dryRun && (config.worker.runtime ?? "static") === "static")`
  - Line ~3239: `if (workspaceIsWebsite(handoff.inputs.project_config_path) && !dryRun)` → `if (!dryRun)`
  - Line ~4001: `if (workspaceIsWebsite(handoff.inputs.project_config_path) && runtime === "static")` → `if (runtime === "static")`

## 5. Do-not, reasons and exceptions

- Do not move the gate blocks or reorder surrounding statements: the go-live ordering (DNS preview first, gate before review-off and DNS mutation) is a locked design decision; a reorder is a mismatch to return with evidence.
- Do not touch `runFormDeliveryGate`, the EmDash branches, the join branches, or any other file: scope is the condition operands only.
- Do not write or edit tests: planned tests are A's; a wrong or still-red planned test after correct code is a mismatch.
- Do not change `setup-core.ts`: its smoke bring-up is a dry run and out of scope.
- Restated: reordering, touching other files/branches, or editing tests returns a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the four sites in `scripts/deploy-core.ts` (criteria 2-4).
2. Delete `workspaceIsWebsite` and drop it from the three conditions (criteria 1-4).
3. `bun install --frozen-lockfile --backend=copyfile` (worktree deps), then run the targeted test command (criterion: gate tests green).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name gate -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate"`
- `akrogon run-check --name c3-code -- sh -c 'if grep -n "workspace" ./.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts; then exit 1; fi'`

## 8. Done-when, evidence and report

Green `form delivery gate` describe (25 tests: landing halts flip from the recorded red, dry/unconfirmed/emdash skips stay green) and a grep finding no `workspace` in `deploy-core.ts`, both kept through `akrogon run-check` with the `check <label>: <exit> <path>` lines cited. Commit only this file with a message naming plan D1; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

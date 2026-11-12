# Brief 1 — U1: deploy-debt marker and predicate in update-cycle.ts

## 1. Goal

Add the deploy-debt marker helper and the `siteOwesDeploy` predicate to `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (plan D1, D2). Consumers land in a later wave.

## 2. Acceptance criteria

1. `deployResetError(attemptId: string): string` returns `"DEPLOY_RESET_SUPERSEDED:" + attemptId` (exact prefix, colon separator).
2. `siteOwesDeploy(ledger, siteId): boolean` is true iff a `phase_log` entry exists with `phase === "09-deploy"`, `site_id === siteId`, `status === "failed"` and `error` starting with `"DEPLOY_RESET_SUPERSEDED:"`, positioned after the last `completed` `09-deploy` entry for that site. When no completed entry exists the marker alone owes. Legacy `DEPLOY_PENDING_RECONCILIATION` entries never count; other failed entries neither create nor clear debt.
3. The planned tests in `.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` (the two `siteOwesDeploy` tests at the file's end) pass; every pre-existing test in that file still passes.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — file to edit; bottom of file holds exported mutators.
- `.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` — the planned cases: `debtLedger` helper, `RESET_MARKER` literal, two tests named "siteOwesDeploy: ...".
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `PhaseLogEntry` type (`phase`, `site_id`, `status`, `error` fields).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` only.
- Add exports:

```ts
export const DEPLOY_RESET_SUPERSEDED_PREFIX = "DEPLOY_RESET_SUPERSEDED:" as const;
export const deployResetError = (attemptId: string): string => DEPLOY_RESET_SUPERSEDED_PREFIX + attemptId;
export const siteOwesDeploy = (ledger: { phase_log: { phase: string; site_id: string | null; status: string; error: string | null }[] }, siteId: string): boolean => ...
```

- Implementation: scan `ledger.phase_log` for `phase === "09-deploy" && site_id === siteId`; track the index of the last `status === "completed"` entry; owe iff any `status === "failed"` entry after that index has `typeof error === "string" && error.startsWith(DEPLOY_RESET_SUPERSEDED_PREFIX)`.
- Needs landed first: nothing. Shared test resource: none.
- One comment naming the rule (marker distinguishes a reset entry from reconcile-halt and deploy-failure records) in the file's existing style.

## 5. Do-not, reasons and exceptions

- Do not edit `run-network.ts`, `deploy-core.ts`, `discard-update.ts` or any test file: their units land separately; a planned test that is wrong or red returns a mismatch, never a test fix.
- Do not add fields to `PhaseLogEntry`, `ledger.schema.json`, or a new event_type: the design locks "no ledger schema change"; the marker lives in the free `error` string.
- Do not add callers here: wave-2 units consume the exports; adding stubs widens scope.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing that change. Reasons restated: schema and test files are locked to other seats; the wave boundary owns consumers.

## 6. Ordered steps

1. Read `update-cycle.ts` and the two planned tests; add the three exports at the end of the file (→ criteria 1–2).
2. `bun install --frozen-lockfile --backend=copyfile` in your worktree (deps not installed there).
3. Run the planned tests (→ criterion 3). Expected green; the same file's other tests must stay green.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-cycle -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts`

## 8. Done-when, evidence and report

Both `siteOwesDeploy` tests pass and the file's other tests pass. Commit the unit's change on the detached HEAD of your worktree (message like `feat(rebuilt-attempt-reset): deploy-debt marker and siteOwesDeploy predicate`) and return the commit id, the check line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

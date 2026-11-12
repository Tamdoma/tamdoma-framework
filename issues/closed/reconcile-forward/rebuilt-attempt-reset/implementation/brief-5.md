# Brief 5 — U5: discard refuses a site that owes a deploy

## 1. Goal

`discard-update.ts` refuses `DEPLOY_PENDING_RECONCILIATION` when the site's ledger holds a reset-marker debt entry after its last completed `09-deploy` (plan D7).

## 2. Acceptance criteria

1. `discardUpdate` halts `DEPLOY_PENDING_RECONCILIATION` (same code, same `HALT: <CODE>: network_id=... site_id=... path=...` shape) when `siteOwesDeploy(ledger, siteId)` is true; deciding path = `ledgerPath`. Nothing is written (the refusal block sits before any restore write).
2. Placement: in the existing refusals block, immediately after the `deploy_pending.json` check, using the ledger already read at the top of `discardUpdate` — no second ledger read.
3. Planned tests pass: `refusals.test.ts` "a site owing a deploy refuses DEPLOY_PENDING_RECONCILIATION" and "a completed deploy after the marker clears the refusal; a legacy reconcile entry never refuses"; the whole file stays green (a completed `09-deploy` after the marker must discard normally).

## 3. Read-first list

- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` — refusals block (:55–70); already imports `openCycleSite`, `cycleBaseline` from `update-cycle`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `siteOwesDeploy` export (landed by U1 on your HEAD).
- `.claude/skills/admin-satellite-discard/test/refusals.test.ts` — the two new tests and `deployEntry` helper (read; never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` only.
- `ledger` is `NetworkLedger` — `siteOwesDeploy(ledger, siteId)` type-checks directly.
- Add to the existing import from `update-cycle`: `siteOwesDeploy`.
- Suggested insertion (shape only — match surrounding style):
  `if (siteOwesDeploy(ledger, siteId)) halt('DEPLOY_PENDING_RECONCILIATION', networkId, siteId, ledgerPath, 'the site owes a deploy; run the network deploy before discarding');`
- Needs landed first: U1 (`siteOwesDeploy` export). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests, fixtures, other skills' files, or the ledger schema — locked to other units; a red planned test once your code is correct is a mismatch returned to A.
- Do not add a second ledger read or refactor the refusals block beyond the one check — minimal diff.
- Do not change the existing `deploy_pending.json` check or its message.
- Return a mismatch with evidence instead of changing scope/interfaces; the exception is a revised brief from A. Reasons restated: tests and schema are locked; the refusal must reuse the existing code and shape.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Extend the `update-cycle` import with `siteOwesDeploy`; add the refusal line (→ criteria 1–2).
3. Run the targeted test file (→ criterion 3).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u5-refusals -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/refusals.test.ts`

## 8. Done-when, evidence and report

The whole file is green. Commit on the detached HEAD (message like `feat(rebuilt-attempt-reset): discard refuses a site owing a deploy`) and return commit id, check line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

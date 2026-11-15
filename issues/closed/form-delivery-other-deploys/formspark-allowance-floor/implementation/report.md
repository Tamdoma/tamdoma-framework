# Implementation report: formspark-allowance-floor

Pass A `implement`, serial-solo (each wave holds one unit). 2026-11-13.

## Changes

- `integrations/formspark/provision-run.ts` — exported `QUOTA_FLOOR = 5000`, `FORM_CEILING = 90` beside `FORM_LIMIT` (D1); after `workspaceProblems`, a non-FREE configured workspace with `0 < submissionsQuota < QUOTA_FLOOR` pushes `info` `workspace-low-quota` naming id, plan and number (D2); in the `missingForms > 0` branch, `FORM_CEILING <= formCount + missing ≤ FORM_LIMIT` pushes `info` `workspace-near-form-cap` independent of `form-cap` (D3).
- `integrations/formspark/commands/doctor.ts` — imports the two constants (D1); after the workspaces step, one `listAll('/forms?workspaceId=<id>')` per non-FREE workspace, guarded by `client && workspacesStepOk`, with or without `FORMSPARK_WORKSPACE_ID` (D4, D6); a failed read on a non-configured workspace becomes `info` `workspace-forms-unread` + `formCount: null`, on the configured workspace it feeds the existing `forms-check-failed` path with the count never fetched twice (D4); `result.workspaces` entries gain `formCount`, `result.info` is always present and carries `workspace-low-quota`/`workspace-near-form-cap` per non-FREE workspace (D5); `ok`/`status` unchanged.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — Step 3 `ok: true` branch prints each `info` entry's `type` and `detail` in the task output and execution log (D7); `ok: false` halt untouched.
- `integrations/formspark/README.md` — doctor line now describes the all-workspace report and the `info` notes (D8).
- `integrations/tests/formspark-provision.test.ts` — one planned-test correction: added `existing=99` to the near-cap `test.each` so the criterion-4 inclusive ceiling (existing + missing = 100 → info, no `form-cap`) is covered; `Test-Change:` trailer on the implementation commit, citing brief criterion 4. This is the only test change during implement; it adds a row, no expectation changed.

## Refresh record

- Start of pass: fetched `origin`, rebased `formspark-allowance-floor` onto `origin/main` `bd0c54cfd7` (prior base `8798ff9aaa`, prior head `1aafcbc8f6` → head `9abf31cfe4`). `AKROGON_BASE` refreshed to `bd0c54cfd7322495f9a1120a475627b9fbccfec8`.
- After last unit: fetched again, `origin/main` unchanged at `bd0c54cfd7`; branch is base + 2 commits.

## Proofs (all on committed head `799b885165`, base `bd0c54cfd7`)

- `akrogon run-check --name criteria-proof-head -- bun test integrations/tests/formspark-doctor.test.ts integrations/tests/formspark-provision.test.ts integrations/tests/formspark-forms-provision-subroutine.test.ts` → exit 0, 65 pass / 0 fail. Kept: `implementation/check-criteria-proof-head-1794604625326-672760.log`. Proves criteria 1–5: per-workspace `formCount` (FREE `null`, no call), `info` low-quota/near-cap at edges, `ok`/`status`/`problems` invariant, failed read → info, no new provision calls, subroutine print instruction.
- Earlier per-file runs on the same content: `check doctor-floor-green: 0` (17/17), `check provision-floor-green: 0` (46/46), `check subroutine-info-green: 0` (2/2) — logs under `implementation/`.
- `akrogon verify` in the worktree on committed head → `verify leaf 799b885165b2cfa17eaca4c2740aaaa38557b7aa: green` (runs `checks: cheap` — install, `akrogon guard own-modules`, `bun run framework:verify:cheap`).

## Grants

`readiness.yaml` grants: none declared; no paid or live operation ran — all tests replay the recorded P1–P3 reply shapes through `globalThis.fetch` mocks. No `.env` touched; `FORMSPARK_TOKEN` never needed.

## check.fix pass, 2026-11-13 (review-B F1, Handed to A)

- Refresh: rebased `formspark-allowance-floor` onto `origin/main` `a39da5a759` (prior base `bd0c54cfd7`, prior head `799b885165` → rebased `9abf31cfe4`/`799b885165` equivalents; head `788993d1f4`).
- Input: newest `review-B.md` entry hands F1 to A — correct the C5 proof command/mapping to observe nonempty provision `info` in the prep consumer's task output and execution log.
- Plan correction: `plan.md` `## Implementation notes` now records the corrected C5 proof (one real prep-agent run asserting each `info` entry's `type`/`detail` in task output and `handoff.outputs.log_path`), the old command, the reason, and the equivalence guard. The design's `no model-facing input changes` interpretation is reconciled there: the API stage is unchanged but the prep-agent instructions changed, so standing-design requires a fresh call.

### Operator decision (2026-11-13, t6)

No paid grant will be added and no paid prep-agent session may be launched. Criterion 5's live proof is deferred: the operator will check it live himself. Criterion 5 is recorded **unverified**: its result — each `info` entry printed by `prep/forms-provision` into task output and `handoff.outputs.log_path` — is observable only by a real prep-agent run (a paid model session over the leaf's changed instructions; no pre-leaf recording can replay them). The corrected proof stays in `plan.md` `## Implementation notes` for the deferred live check. All other criteria (1–4) are proven locally; the F1 gap is now an operator-accepted unverified criterion, not an unlaunched grant.

Prior blocker text is superseded: no grant is requested; the seat proceeds to local proof and `check.review`.

### Proofs on the check.fix head

- Rebase: `788993d1f4` on `origin/main` `a39da5a759` (identical trees to reviewed `799b885165` on `bd0c54cfd7`).
- `akrogon run-check --name criteria-proof-fix -- bun test integrations/tests/formspark-doctor.test.ts integrations/tests/formspark-provision.test.ts integrations/tests/formspark-forms-provision-subroutine.test.ts` → exit 0, 65/65. Kept: `implementation/check-criteria-proof-fix-1794605367745-1045812.log`.
- `akrogon verify` on `788993d1f4` → `verify leaf 788993d1f4a48d89dac1233c96b305b61f5da85f: green` (configured `checks: cheap`).
- No product, test, plan-text (beyond the recorded C5 correction), brief or design change in this pass; no commit needed — `plan.md`/`report.md` live untracked under the leaf folder.

## Criterion → evidence map

1. `reads a form count for every non-FREE workspace…`, `flags a FREE plan…`, `names FORMSPARK_WORKSPACE_ID when it is absent…` — doctor.test.ts, green on head.
2. `info notes every non-FREE workspace below the 5000-submission floor…`, `…5000 remaining…no low-quota info`, `…90 forms or more`, `89 forms…more than 100` — green on head.
3. `a failed forms read on a non-configured workspace…`, `a failed workspaces list read…`, updated `flags a FREE plan…`, `reports an unavailable count…` — green on head.
4. `a non-FREE configured workspace below the 5000-submission floor…`, `exactly 5000 remaining and a FREE workspace…`, `existing %s + 1 missing` test.each (88/89/99/100) — green on head.
5. **UNVERIFIED (operator-accepted, 2026-11-13)** — live proof deferred; the operator will check it live. Corrected proof kept in `plan.md` Implementation notes; text-presence test green (instruction exists) but does not alone prove the printed result.

## Known limitations

- `submissionsQuota` is read as remaining balance from one sample (P2); if Formspark means the total, the floor never fires (design-recorded, unguarded).
- `form-cap` is docs-derived; a `>100` existing workspace still proceeds if `missing` is 0 (unchanged behavior — the room check only runs when missing > 0).
- Plan wave note: W2 (docs) is independent of W1 code; run order was W1 then W2 as planned.

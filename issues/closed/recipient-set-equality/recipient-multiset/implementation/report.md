# Report: recipient-multiset

Mode: serial-solo (plan D4 — one wave, one unit; `implement: subagents` config, every wave holds one unit). No workers, no sub-briefs, no grants, no env values needed; `akrogon status` shows no `Missing:` lines.

## Branch

- Base at implement start: `AKROGON_BASE=d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851` (refresh moved it from `e429308afb`, plan-time base).
- Head: `7584b000eb182ec0b3671036a72924a3cd6d70b7`
- Commits: `174ac39fcf` plan-time criterion tests (rebased); `5c8287e05` product code; `7584b000e` test correction.
- Refresh history: fetch+rebase before implement moved base `e429308afb → d3ea4ee1b0` (head `06b20037e → 174ac39fcf`, tests only); post-implement fetch+rebase was a no-op.

## Changed files

- `integrations/formspark/settings.ts` — added `sameRecipients(intended, actual)` (string array, same length, equal after sorting copies, no mutation); `diffApplied` recipient block routes through it.
- `integrations/formspark/update-run.ts` — `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta` route through `sameRecipients`; `sameStrings` import dropped.
- `integrations/formspark/provision-run.ts` — `sameStrings` deleted; input-versus-applied recipient check routes through `sameRecipients`.
- `integrations/tests/formspark-update.test.ts` — 217 added lines at plan time plus the recorded correction below.
- `integrations/tests/formspark-provision.test.ts`, `formspark-domain.test.ts` — plan-time cases and the inverted `diffApplied` expectation (unchanged since the test commit).

## Commands run

- `check implement-update-tests: 1` — `check-implement-update-tests-1793875925665-492689.log`, 61 pass / 1 fail. One planned-test defect: `a reconciling run reports no drift` seeded a receipt with two recipients but left `makeIntent`'s `prior` at the one-recipient default, so `appliedMatches` correctly returned `unexpected-remote-state`. Correction: `prior.notification_emails` now matches the seeded receipt; committed as `7584b000e` with `Test-Change` trailer citing the observed run.
- `check implement-update-tests-2: 0` — `check-implement-update-tests-2-1793875935334-493184.log`, 62 pass on head.
- `check implement-provision-tests: 0` — `check-implement-provision-tests-1793875935497-493287.log`, 40 pass on head.
- `check implement-domain-tests: 0` — `check-implement-domain-tests-1793875935630-493363.log`, 53 pass on head.
- `akrogon verify` — `verify leaf 7584b000eb182ec0b3671036a72924a3cd6d70b7: green` (receipt written by the command).

## Criteria → evidence

- C1 — `a PATCHed recipient change whose read-back reorders ...`: mock PATCH reverses `notificationEmails` on the form; `ok: true`, one PATCH, receipt holds the requested `['c','d']`, intent removed. (`implement-update-tests-2`)
- C2 — `a pending intent already on the remote in another order reconciles ... %s`: both rows `ok: true`, zero PATCHes, receipt holds the rerun's own order (correction 3a), intent removed. (`implement-update-tests-2`)
- C3 — `a run stopped after the receipt save ... retires the intent with no PATCH and keeps the receipt order`: `ok: true`, zero PATCHes, receipt byte-identical, intent removed. (`implement-update-tests-2`)
- C4 — `a change that only reorders the recorded recipients sends no PATCH and writes no intent`: `already-applied` info only, zero PATCHes, no intent file, receipt byte-identical. (`implement-update-tests-2`)
- C5 — reorder produces no drift in update (`a reordered remote recipient list ...`, `a reconciling run reports no drift`) and no recipient-diff/drift in provision (`input and remote recipients in another order ...`); the inverted `diffApplied` order expectation passes. (`implement-update-tests-2`, `implement-provision-tests`, `implement-domain-tests`)
- C6 — keep rows all green: added/removed/changed/dup-count still PATCH; changed/dup-count rerun still `intent-conflict`; different/dup-count/non-list read-backs still `unexpected-remote-state`; provision dup-count still `recipient-diff`, remote non-list still `settings-drift`; `sameRecipients` inequality rows all false. (`implement-update-tests-2`, `implement-provision-tests`, `implement-domain-tests`)
- C7 — byte-identical receipt in the C3 case, byte-identical intent under refusal, and `sameRecipients never reorders its input lists` all pass. (`implement-update-tests-2`, `implement-domain-tests`)

## Limitations

- None unverified. Live rerun on the client form stays the operator's under design grant 4a, outside this leaf. `run-formspark-build-wiring-proof.ts` is off route per the design.

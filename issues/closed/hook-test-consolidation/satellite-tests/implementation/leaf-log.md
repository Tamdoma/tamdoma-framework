# Leaf log: satellite-tests

## Input→owner mapping (done-criterion 2)

- `satellite-network-paths.test.ts` (1 case) → `network-paths.test.ts` (1 case)
- `satellite-resume-force-reset.test.ts` (4 cases) → `force-reset.test.ts` (4 cases)
- `satellite-approve-trust-boundary.test.ts` (4 cases) → `resolve-gate.test.ts` (4 cases)
- `satellite-network-orchestrator-wrapper.test.ts` (13 cases) → `orchestrator-wrapper.test.ts` (11 cases) + `shared-promotion.test.ts` (2 cases)
- Total: 22 cases before, 22 after — no case lost.

## Notes

- The brief's "7 satellite test files" counted the 3 `test-satellite-token-*.ts` orphans already folded by `test-runner-and-prune` (commit 67477c800); live inputs were 4.
- `resolve-gate.test.ts` covers two same-named modules (`admin-satellite-approve` and `admin-satellite-reject` `scripts/resolve-gate.ts`) — plan D3.
- `rules/checkpoint-gate.ts` has no dedicated `<module>.test.ts`; its 2 rule-level cases ride in `resolve-gate.test.ts` with the gate fixture — plan D5.
- `shared-promotion.test.ts` was created by this leaf (none existed); `shared-promotion-automation.test.ts` untouched — sibling input, second-ships-folds applies at its merge.
- `createTempProjectRoot` from `harness/temp-project-root` is a kept helper, not the deleted harness API — plan D7 reading of done-criterion 5.

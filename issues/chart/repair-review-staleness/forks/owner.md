# Owner of #404

## Question

Q1. Does `issues/open/satellite-generated-design/all-kind-design-review` already deliver #404, or does #404 need its own leaf?

### Carries

- Shared opening map K3 (`issues/chart/satellite-slugs/slots/map-merged.md`): attach #404 to all-kind-design-review criterion 4, no new owner (A,B).
- Old A's split pick (Mode record, handover 2026-10-26T20:02:05Z): #404 closed with `akrogon close` after that leaf merges, no new leaf.
- Operator 2026-10-26: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."

## Findings

- better-than-training · `issues/open/satellite-generated-design/all-kind-design-review/brief.md` criterion 4, read 2026-10-26 · "After a repair or any change to a declared package file, every capture and peer pair involving that site is stale and is reviewed again before the network passes". This is the re-review option #404 lists under Expected behavior.
- better-than-training · same brief criterion 5 · `apply-review-repair.ts` and the `variant-assignment.json` reads for non-pinned sites leave the code. The assignment repair that triggered #404 on `sun-aesthetic-2026-q4` (renderer 1.11.2) is removed by that leaf, so the exact trigger cannot recur after it lands.
- better-than-training · `.claude/skills/_shared/libraries/satellite-review-records.ts` `reviewFreshness` and `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` per-site freshness loop, read 2026-10-26 · freshness already marks every pair with a recaptured peer stale. The defect is that the repair batch re-reviews only repaired units (`.claude/skills/_shared/scripts/batch-lane.ts` repair builds units only from `repairs.json` entries). Relaxing freshness would pass unreviewed pairs, the class #349 closed.
- Gap: criterion 4 can be met literally by today's halt followed by a full re-review round. #404 is not in that leaf's `sources`, so its implementer does not see this report. The close step below removes this: #404 closes only after main shows a repair round re-reviewing dependent peers.
- `grep` over `issues/open`, `issues/closed` and `issues/chart` finds #404 only in this chart, so no ownership conflict. GitHub state OPEN on 2026-10-26.

## Taken

A's pick (autopilot, 2026-10-26): 1a, attach to all-kind-design-review criterion 4 with no new leaf. #404 closes after that leaf lands and main is checked for a repair round that re-reviews every site whose recorded peer comparison names a repaired site. Reason: the leaf already owns the rule and deletes the assignment-repair path that hit the bug, so a separate leaf would fix code that is about to be removed and cost a full lifecycle run (price, removing over adding). Rejected: 1b, a standalone leaf now that adds dependent peers to repair units (fixes a path the epic deletes, overlaps `verify-rendered-review.ts` ownership); 1c, freshness ignores a repaired peer's changed capture (passes unreviewed pairs, contradicts criterion 4). Consultant dissent: none, B not prompted because the shared map already holds B's agreement on K3.

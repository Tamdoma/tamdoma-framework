# log-path-owner, slot D, rebuttal (disagreements only)
Evidence tiers: E1 = pure-function probe 2026-11-12 at HEAD aeb0b7f825 (scratch, deleted). E2 = code read 2026-11-12.

## Correction to a line attributed to D (merged Q1, line 12; Q2, line 23)

"Batch logs in the parent skill's folder" are not blocked by `decideSkillOutputPath`. E1 plus E2: `.spec/writing/logs/write-satellite-content/2026-11-12-x-r1-b3.md` passes, because the judge looks up the folder's own skill and never the handoff's skill (validate-orchestrator-work.ts:258-264). My blind note also cited batch-lane's default `/.spec/orchestrator/logs` as a path the window admits. That is wrong: `decideSpecPath` refuses it (E1, same as A's probe), and the default is used only by `fit` and `reconcile` sizing (batch-lane.ts:397,831, E2), where `fit` writes nothing. Drop both as evidence.

## 1. Judges at dispatch: `validateSpecPath` only (hold)

The reason that survives the correction: for a forked worker's declared log, the window lifts the `decideSkillOutputPath` block (validate-orchestrator-work.ts:369-393, E2), so that judge at dispatch refuses paths the Write allows today. E1: `.spec/testing/logs/admin-add-business-records/2026-11-12-x.md` (registered wrong category) and `.spec/testing/logs/not-a-skill/2026-11-12-x.md` (alias folder) give spec allowed, skill blocked. Alias folders are what about 10 skill docs teach (`logs/design/mockup/`, `logs/testing/technical-seo/`), so real handoffs can carry them. C's "complementary" probe shows the two judges differ. It does not show the second one blocks the forked Write. Adding it is a new block under N4, not an earlier one.

## 2. Date: I withdraw "local", on one condition

UTC is fine. The condition is one basename function, not two. Today the runtime producer is `logBasename` with a local date (batch-size-fit.ts:33-40, E2), with a "replicated verbatim" copy in run-unit-outcome-proof.ts:98-103 and `date +%F` in batch-scripts.test.ts:249. If the builder uses UTC and `logBasename` stays local, the leaf adds a second date rule. So: the builder owns the basename, `batch-size-fit.ts` imports it, the copy and the test follow. That is a small edit and belongs in this leaf.

## 3. Batch producer: leave the folder, share the basename

Disagree with moving `batchHandoffJson`'s folder to the builder (B,C). Callers pass `<log-dir>` on purpose and it names the parent skill, not the handoff's skill (prepare-briefs.ts:1046, E2). A builder keyed on the handoff skill returns a different folder, which changes where existing batch logs land for no reported defect. The dispatch judge already covers these handoffs. Only the basename is shared (point 2).

## 4. One leaf (hold against C)

C's risk is real but a split does not remove it. Write the judge call as its own done-criterion, marked "needs N4". A no or a delay cuts that criterion at the handoff review and the fill ships. Two leaves in the same four files cost a second plan, review and merge for about five lines.

## 5. Q5 scope: accept (ii), with two facts that close A's open items

- Non-canonical `.md` logs of real flows are not newly refused. E1, `decideSpecPath`: `.spec/workspaces/seo/satellite-network/net-1/design-logs/h1.md` (design-prep.ts) allowed with advisory, `.spec/testing/gate-runs/…md` allowed with advisory, `.spec/writing/logs/write-satellite-content/<date>-<id>.md` allowed. Only `.md` paths inside a log lane or the orchestrator-owned tree are refused, and a worker's Write fails on those today.
- batch-lane's `/.spec/orchestrator/logs` default reaches no dispatched handoff (`fit` and `reconcile` only, E2). No real flow breaks.
- One limit to state in the leaf: `.md` stands in for "written by the Write tool". A worker that Writes a `.json` log into a log lane still fails late, as today. No regression, and no report asks for it.
- Against (iii): it would miss `.spec/test/logs/path-policy.md` and the undated case of LESSONS 2026-09-19.

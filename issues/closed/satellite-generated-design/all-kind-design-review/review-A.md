# Review A — all-kind-design-review

Base `3703327f9`, reviewed head `d2f0e4acb` (branch tip after Test-Change trailer commits).

## Evidence

- `check all-kind-review: 0` `implementation/check-all-kind-review-1793070796543-1059689.log`
- `check chain-review-fixture: 0` `implementation/check-chain-review-fixture-1793070798644-1059802.log`
- `check chain-spine: 0` `implementation/check-chain-spine-1793070798849-1059878.log`
- `check spine-review: 0` `implementation/check-spine-review-1793070800315-1059959.log`
- `check audit-network-tests: 0` `implementation/check-audit-network-tests-1793070802860-1060283.log`
- `check run-fixtures: 0` `implementation/check-run-fixtures-1793071540081-1114721.log`
- `check rendered-pairs: 0` `implementation/check-rendered-pairs-1793071547822-1125044.log`
- `check chain-negative: 0` `implementation/check-chain-negative-1793071820108-1132661.log`
- `check hooks-typecheck: 0` `implementation/check-hooks-typecheck-1793071825236-1157899.log`
- `akrogon verify` green `implementation/check-cheap-1793071885524-1163517.log`
- Live greps: no `.p2`/`compared_with`/`homepage-variety` reads remain outside envelope synthesis; `resolve-gate.ts` `REVIEW_REGIONS=['chrome','main']` matches the synthesized coverage rows; `REPAIR_OWNERS` unchanged and unowned consumers adapted (`gather-network-state.ts` p2 leg removed).
- Hooks tests beyond cheap verify: `bun test ./.claude/hooks/tests/{unit-outcome-spine,batch-size-fit,check-satellite-live-replay,satellite-review-spine}.test.ts` — 84 pass / 0 fail on head.

## Findings

### F1 — Fix: blueprint doc claims the variety review step still skips

` .claude/workspaces/seo/blueprints/satellite-network-v2.md` line 131: "…variety review skips until the site-render stage is added." False on this head — `chain-network-variety-review` runs `mode:'fixture'` replaying committed `homepage-chain/review/{negative,accept}` legs, and `chainRecordingsAbsent` no longer gates it. Source: an operator or maintainer reading the chain manifest to learn which legs execute (the blueprint's own verification section cites this text). Consequence today: the recorded stage table misdescribes the chain — the review leg now runs and proves the planted-verdict route, so the doc hides real coverage and misleads anyone diagnosing a fixture failure. Gap: implement-issue doc rule ("update every doc the diff makes stale"); plan D9 doc checklist covers `fixture-network/README.md` (done) but missed this blueprint line.

### F2 — Fix: `chrome` repair units route to the review batch whose subroutine forbids edits

`mergeReviewFindings` emits `{unit_id: '<site>/chrome', kind:'chrome', path:'<site>/04-content/chrome.json'}` lane entries (intended: verify doc line 44 names the `<site>/chrome` lane repair). The diff restored `test-rendered-satellite-batch` `batch.repairs: {chrome: phases/rendered-satellite-review}` so `batch-lane repair` accepts the kind — but `phases/rendered-satellite-review.md` line 29 states "The review never edits an assignment, a page, or a dist", i.e. a review worker dispatched a `repair` unit gets instructions to judge only, not to rewrite `chrome.json`. Meanwhile `write-satellite-batch` already owns chrome repairs via `REPAIR_OWNERS`-shaped precedent: its frontmatter `repairs.chrome -> targeted/repair-chrome` exists on base and targets exactly `04-content/chrome.json` rewrites. Source: a live gate — any network whose review emits a `chrome` finding dispatches through `batch-lane repair` (the fixture case 'seeded chrome fail flows' reproduces the dispatch). Consequence today: the chrome repair lands on a worker whose loaded subroutine forbids the edit, so the repair loop cannot complete and the network blocks until an operator intervenes; and if `REPAIR_OWNERS.chrome -> write-satellite-batch` is later added, `context-build`'s cross-owner-write check would make the same handoff halt `cross-owner-write` outright. Criterion hit: brief 3 (repair routing contract) / verify doc's own `<site>/chrome` repair description — the entry must route to `write-satellite-batch`'s `targeted/repair-chrome` (`REPAIR_OWNERS.chrome` entry + drop `repairs.chrome` from the review batch + fixture's lane skill arg `write-satellite-batch`), or to a purpose-written chrome repair subroutine; the current mapping is the wrong one.

### Nit — recordings pin the pre-leaf rubric

`check-unit-outcome-proof.test.ts` > `recording revisions pin the current rubric` is red: the two committed `rendered-review` recordings (`distinct-15`, `stub`) carry `source_revision` 485b8686d / ad289419 whose rubric bytes differ from the rewritten `rendered-satellite-review.md`. The pin demands a live re-record (`claude -p` lane; leaf `grants: []`), so A could not satisfy it in-seat. Deferred: the test is not in `checks` (cheap/core script lists) so `akrogon verify` stays green; the recordings themselves were re-derived to the P1-only shape and replay correctly (unit-outcome-spine green). Promotion evidence: the pin fails on the merged tree and an operator re-record (`bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review`) is the only sanctioned fix — it is recorded as a report limitation and, since only the operator can run the model lane, under Operator actions below.

### Nit — criterion-2 live gap

The planted same-look verdict is a hand-written fixture per design; a real reviewer catching the look-alike live remains unproven, as the brief itself anticipates. Recorded in `implementation/report.md`.

## Operator actions

- Re-record the two `rendered-review` unit-outcome recordings under the new rubric: run `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` on a model-enabled lane. Tried: none — the lane needs model access A/B lack (`grants: []`); observed: `check-unit-outcome-proof.test.ts` 'recording revisions pin the current rubric' red on head. Does not gate a done-criterion (test sits outside `checks`); verdict decided by F1/F2.

## Verdict

`fix` — F2 is a live routing defect with a realistic source; F1 is a stale doc claim the diff itself made wrong.

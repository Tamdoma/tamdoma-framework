# Slot B independent map: fix rounds and failed leaves

## Recommendation

Start with I1, the conflict between planning's required criterion tests and review's ban on prose tests. Consider I2, letting B finish proof-only repairs using existing tools. Discuss I3, bounded retry grants, with the operator. None currently proves a 20–50% improvement in whole-leaf time or cost. The measured opportunities below concern specific rounds or stops, not total throughput.

Read-only investigation, except this return file. No other leaf-rework seat's map was read. No agents were delegated. Evidence is local primary material, so no outside practitioner claims are needed.

## F1. Population and counting rules

Source: framework `issues/log.jsonl`, timestamps >= `2026-10-14T00:00:00Z`, through its last observed transition, `2026-10-25T21:08:42.000Z`. Counts reproduce the intake:

| Measure | Count |
|---|---:|
| Distinct leaves entering merge | 265 |
| Entries into check.fix | 321, mean 1.211 per merge-cohort leaf |
| Leaves with 0 / 1 / 2+ check.fix entries | 93 / 93 / 79 |
| Entries into merge | 376 |
| Leaves with 1 / 2 / 3 / 4 merge entries | 179 / 65 / 17 / 4 |
| Extra merge entries beyond one per leaf | 111 |
| Leaves with 2+ merge entries | 86 |
| Entries into failed / affected leaves | 78 / 37 |

The 321 check.fix entries have three distinct origins:

| Origin | Entries | Share | Meaning |
|---|---:|---:|---|
| check.repair | 185 | 57.6% | B hands work to A under repair exceptions |
| merge | 106 | 33.0% | Rejected integration or unresolved required verification |
| failed | 30 | 9.3% | Recovery resumes A's repair, not a newly discovered defect |

Do not count all 321 as review bugs or count all 111 extra merge entries as leaf-caused regressions. Eleven recoveries go directly from failed to merge. Transition counts do not identify the cause of each repair.

## F2. Why review sends work back to A

I audited every check.repair -> check.fix transition since October 23: **29 transitions across 22 leaves**. Sources are those leaves' `review-B.md`, specifically `Handed to A` entries and their enclosing dated repair sections. These are exclusive classifications of handoffs, not counts of individual findings:

| Primary reason | Handoffs | Share |
|---|---:|---:|
| Expectation/proof-plan correction, sometimes mixed with missing cases | 13 | 44.8% |
| Missing case, capture, recording, report evidence or equivalent proof command on existing tools, without an expectation correction | 10 | 34.5% |
| Missing clearance of the rejected full merge command | 5 | 17.2% |
| Missing final paid-run/session-root proof | 1 | 3.4% |

The 13 first-row handoffs are: satellite-renderer-1-10-3, design-render-path, topic-facts-research's first handoff, topic-facts-writing, network-variety-review, renderer-pair-release, satellite-renderer-1-11-2's initial handoff, homepage-chain-recording's initial handoff, verify-dedup-guard's prose-test handoff, verify-lanes-rebalance, call-phase-checkpoint, controlled-probe-visibility, playback-pause-wait.

The 10 second-row handoffs are enumerated under I2. The five full-command handoffs are satellite-renderer-1-11-2 twice, undersized-photo-hold twice, verify-dedup-guard once. The last row is homepage-chain-recording's second handoff.

These are mostly the process doing what its rules require. Current akrogon `skills/check-issue/SKILL.md`, `check.repair`, reserves expectation corrections, proof-command corrections and missing criterion cases/recordings for A. It permits B to write a reproduction test for a proven bug. B therefore sometimes finishes the product repair but must dispatch A solely to complete its proof.

Three handoffs in the 13-row group remove newly written prose tests: verify-dedup-guard, call-phase-checkpoint and controlled-probe-visibility. Their implementation reports confirm that the repair deleted substring/token assertions and changed the criterion proof to direct review. No product repair was needed for those findings.

The current planning rule says A writes a test for every criterion lacking existing test/check coverage. Review explicitly rejects prose-wording tests. Planning does not explicitly allow direct semantic review for a documentation-only outcome. That conflict supplies a concrete explanation for these three cases, although the logs cannot establish the planner's internal reasoning.

## F3. Why leaves return from merge

I audited all **24 merge -> check.fix transitions since October 23, across 17 leaves**, using each leaf's dated merge sections in `review-B.md`:

| Leaf | No demonstrated leaf cause; required checks unresolved | Leaf-caused integration/contract failure |
|---|---:|---:|
| satellite-pinned-favicons | 1 | 0 |
| satellite-photo-keep-guard | 1 | 0 |
| pagespeed-rank-preflight | 1 | 0 |
| lighthouse-floor-gate | 0 | 1 |
| home-display-copy | 1 | 1 |
| topic-facts-research | 0 | 1 |
| homepage-design-route | 0 | 1 |
| topic-facts-writing | 0 | 1 |
| cover-image-sizes | 1 | 0 |
| undersized-photo-hold | 2 | 0 |
| audit-ledger-seed | 1 | 2 |
| update-cycle-seed | 1 | 0 |
| satellite-renderer-1-11-2 | 2 | 0 |
| rubric-scrim-pass | 2 | 0 |
| factory-update-one-process | 1 | 0 |
| verify-dedup-guard | 1 | 0 |
| homepage-chain-recording | 0 | 2 |
| **Total** | **15 (62.5%)** | **9 (37.5%)** |

The first group includes unnamed setup/cleanup timeouts, slow git clone/status, browser child status 11, and failing head/base sets that differ. It means reviewers found no plausible causal change. It does not prove a shared environmental root cause or justify accepting a red check.

The second group is mostly stale consumers of a changed contract:

- F3a. lighthouse-floor-gate's historical dispatch transcript predates its new gate. Source: `issues/closed/lighthouse-floor-gate/lighthouse-floor-gate/review-B.md`, `F3: Historic gate-dispatch replay expects the newly registered gate`.
- F3b. home-display-copy exposes an obsolete global gate-count assertion and a reviewed artifact-root binding allowlist. Source: `issues/closed/satellite-homepage-design/home-display-copy/review-B.md`, October 23 first merge handoff. The allowlist was explicitly retained by merge-green-rate, so deleting it is not justified.
- F3c. topic-facts-research and topic-facts-writing expose missing facts seeds, stale edit anchors and historical assembly expectations. Sources: their reviews under `issues/closed/satellite-topic-facts/`, `F5: The real chrome-copy E2E setup does not stage the new facts inputs` and `Merge red handoff`.
- F3d. audit-ledger-seed twice and homepage-chain-recording's second merge expose fixture identity bindings that disagree with the new ledger-seed contract. Sources: `issues/closed/satellite-binding-seed/audit-ledger-seed/review-B.md`, second merge and `Merge pass: repair required`; homepage-chain-recording review, `Merge attempt 52968564 red`.
- F3e. homepage-chain-recording's first merge exposes two old assertions for an operator-removed declared-pair gate. Its review's `Merge attempt red` states the causal change.
- F3f. homepage-design-route exposes source/manifest inventory drift and unrepaired A findings. Its first merge section names M1–M3 and A.F1/F2/F4/F5. This is not just a fixture update.

This is historical concentration, not a current merge-flake proposal. Since `2026-10-24T22:00:00Z`, the observed verify ledger has **15 completed merge verifies, 2 red**, while the phase log has **13 merges and zero merge -> check.fix transitions**. Existing fixture-flakes/check-speedups work has changed the baseline. A red verify can recover within its attempt without becoming another lifecycle round.

## F4. Why leaves stop failed

All 78 failure reasons were read. Below is an exclusive classification by the primary stated blocker. Some reasons include several causes. These are reported causes, not independently reproduced failures.

For reproducibility, N is the one-based chronological ordinal among the 78 `to: failed` rows in F1's log window.

| Primary blocker | Stops | Share | N values |
|---|---:|---:|---|
| Environment, admission, verification machinery, authentication or externally killed run | 23 | 29.5% | 1,2,3,4,6,7,8,9,10,11,12,16,17,19,31,32,44,57,69,71,72,74,75 |
| Missing required proof/capture machinery | 6 | 7.7% | 5,13,14,21,22,23 |
| Unmet or conflicting locked result/proof, including guessed performance caps | 16 | 20.5% | 15,18,20,24,25,26,27,28,30,45,46,47,48,54,55,56 |
| Deterministic product/seed/driver defect, usually requiring another authorized live proof after repair | 14 | 17.9% | 35,42,43,50,58,59,60,61,64,65,66,67,77,78 |
| Upstream contract gaps or authored-output/precondition variance | 5 | 6.4% | 62,63,68,70,73 |
| Missing/exhausted live authority or stop on further spend as the primary blocker | 14 | 17.9% | 29,33,34,36,37,38,39,40,41,49,51,52,53,76 |

Within the first row: 18 environment/command-verification stops, 2 GitHub-auth stops, 3 paid-run external kills. Authority also appears in the defect, variance and kill rows. Do not add a keyword count of “grant” to the 14 authority rows.

Concentration matters: homepage-chain-recording accounts for **19/78 stops (24.4%)**, cache-proof 5, new-rules-pilot 4 and single-visit 4. These four leaves account for **32/78 (41.0%)**. A generic recovery taxonomy would not repair their contracts or prove their criteria.

Specific evidence beyond failure text:

- F4a. `issues/closed/satellite-homepage-design/homepage-chain-recording/implementation/report.md`, G2/G3/G4/G5/G8/G11 sections: paid runs found a wrong palette shape, stale seed bodies, broken fences/hashes, incomplete palette schema, doubled absolute paths and a missing snapshot directory. These six stops represent 31.6% of that leaf's 19 stops, 7.7% of all stops. The reported runs total about 50 minutes. Reported spend/checkpoints total at least $12.92. This is avoidable deterministic work discovered inside paid proof, not evidence that the model was the cause.
- F4b. The same report's `Offline rehearsal (pre-G6, mandated)` found additional deterministic defects and reached a green negative/acceptance rehearsal. Later G8/G11 still found driver defects. Rehearsing a parallel sequence of consumers does not establish that the capture driver's path handling and copy-out work.
- F4c. `issues/closed/capture-visit/single-visit/implementation/report.md`, criterion 3 and final outcome: the leaf ultimately passed under operator-amended W4. Earlier exact/equality requirements on an animated site generated four failed stops, not four ordinary implementation bugs.
- F4d. playback-one-browser, render-fixture-once and selftest-no-copies reports under `issues/closed/test-cpu/` confirm caps whose remaining cost lay outside owned surfaces. Current chart preflight already refuses guessed wall/CPU caps.

## F5. Lost-time ranking and limits

`issues/verify-runs.jsonl`: 509 merge-scope records, 507 completed. Of those, 246 are red, totaling **1,526.8 execution minutes**, versus 261 green totaling 1,984.1 minutes. Medians are 5.18 and 5.85 minutes. This is the largest directly measured repeated check cost. It includes diagnosed leaf defects and environmental failures, and most precedes the recent fixes.

`issues/merge-attempts.jsonl`, attempts starting in F1's window: 260 merged, 176 red and 7 ejected. Red/ejected attempts total 1,877.6 minutes. Attempts and verifies have different denominators and their times overlap. Do not add them.

From consecutive phase transitions per leaf, all 321 check.fix visits total 116.5 elapsed hours, median 6.1 minutes. All 78 failed intervals total 52.0 elapsed hours, median 9.7 minutes. These include scheduling and operator wait, not just agent work. They are not token costs. Plan occupancy cannot be reconstructed adequately from the phase log because most initial plan entries are absent there.

Thus the historical ranking is unresolved merge verification by measured execution, A repair handoffs by round count, and a small number of difficult live/proof contracts by failed-stop concentration. Current whole-leaf savings remain unproven.

## Candidates

### I1. Give documentation criteria a valid planning proof

**Change/location:** akrogon `skills/plan-issue/SKILL.md`, `plan.synthesis`: documentation-only semantic outcomes use direct review with a cited document and the result to judge. They do not require a red-first executable test. Keep executable checks for commands, schemas, numbers or fixed references that are literal interfaces. This resolves the planning/review conflict without inventing another check or broadening the review bar.

**Measured opportunity:** three of 29 recent review-to-A handoffs (10.3%). After the fixture-flakes cutoff, two of five (40%) are these prose-only repairs: call-phase-checkpoint and controlled-probe-visibility. Their check.fix intervals were 1.12 and 1.79 minutes. Including verify-dedup-guard's earlier prose repair gives 4.28 minutes across three A repair visits, before re-check overhead. Do not sell this as a 40% leaf-time saving. Whole-window known lower bound is 3/321 check.fix entries, 0.9%.

**Risk/removal:** a behavioral requirement might be relabeled documentation and escape testing. Limit the exception to a criterion whose outcome is the document's meaning itself. Product behavior keeps its existing proof. A names the semantic observation, B independently judges it. No word matcher.

**Evidence tier:** better-than-training, from the three plans, reviews and repair reports. Operator preference also supports judging meaning rather than wording.

### I2. B finishes missing proof on existing tools

**Change/location:** akrogon `skills/check-issue/SKILL.md`, `check.repair`, with only the matching test-authority sentence adjusted where necessary: B may finish a missing criterion case/capture/report or equivalent proof-command correction when the criterion stays fixed, existing runners/helpers suffice, and no existing expectation, locked decision or live grant changes. Retain A's ownership of expectation corrections and new machinery. B already owns ordinary repairs and proven-bug reproduction tests.

**Measured opportunity:** 10/29 recent review handoffs (34.5%) meet this proposed scope: satellite-upgrade-seed-release, lighthouse-floor-gate, satellite-predeploy-dilutor-swap, home-display-copy's F4 and F5 handoffs, topic-facts-research's F3 recording handoff, update-cycle-seed, rubric-scrim-pass, lighthouse-proof-shrink and fixture-flakes. These are distinct from I1. Their exception descriptions are in the `Handed to A` sections. This is a historical routing counterfactual, not an observed intervention result. It is 10/321 total-window check.fix entries as a known lower bound (3.1%), not a global 34.5% forecast.

**Risk/removal:** B could author weak proof that approves its own work. Keep the already locked criterion and A's independent initial criterion judgment. Require the existing real boundary, unchanged assertions for existing cases and the existing deliberate-break proof. A behavioral repair must still pass a planned proof B did not author. A missing-case-only pass changes no product. Any conflict with the existing outcome or expectations stays with A. This is a deliberate change to the reviewer-repair ownership decision, not enforcement of current policy.

**Evidence tier:** better-than-training for the 10 handoffs; model-knowledge for the predicted net gain. Removing an A dispatch does not remove the proof work or establish total tokens saved.

### I3. Offer an aggregate retry grant for a live-proof leaf

**Change/location:** chart-door contract writing in existing `readiness.yaml` `grants[].bounds` and `stop_line`. Offer an operator-approved total dollar limit and attempt limit for the same disposable operation, with in-scope repairs allowed between attempts. Preserve targets, identities, cleanup, failure records and hard stops on changed scope/locked decisions. No new schema, recovery class, retry daemon or automatic spend approval.

**Measured opportunity:** homepage-chain-recording's 19 stops include two explicit upstream contract decisions (N62/N63). The other **17/78 stops (21.8% of all failed stops)** are a ceiling for stops a sufficiently funded same-operation retry grant could have avoided or kept inside the pass. This does not remove the failed runs, repairs, paid cost or every possible operator intervention. It assumes the granted dollar/attempt limits would cover those attempts. The report/readiness history has G1 through G23, while the phase log records 19 failed stops, so 23 is not the failed-stop count.

**Risk/removal:** spending could rise and bad runs could repeat. Use operator-set aggregate spend plus attempt limits, preserve the reason and cost of every failed attempt, require a causal repair or an identified external interruption before retry, and stop on a repeated unresolved defect. A scope or criterion change still needs its own decision. This candidate changes what is offered for approval, not authority already given. The original operator explicitly asked for one test, so those historical single-run grants were valid constraints, not agent mistakes.

**Evidence tier:** operator for the original one-test limit; better-than-training for the readiness/report/log history; model-knowledge for the counterfactual stop reduction.

## Rejected or already covered

- R1. **Reintroduce host admission limits, redesign core waves, or add CPU priority here.** verify-core-waves already rejected the limit on net benefit and is testing priority. Post-fix evidence does not justify reopening it. No new evidence here.
- R2. **Treat unrelated red merge checks as passing or route around their receipts.** Missing causal attribution is not green proof. The existing narrow retry/known-red rules and recent fixture fixes address this. Recent merge returns are zero.
- R3. **Repeat the full merge suite in check.fix or add a new verification command.** Five recent handoffs explicitly demanded full-command clearance, but current implement/check skills already require the narrowest reproducer and prohibit replaying the whole configured merge command there. Historical contradictory artifacts are not a reason to restore removed work.
- R4. **Delete all duplicated expectations/allowlists or loosen the Fix bar.** merge-green-rate explicitly preserved reviewed semantic allowlists. realistic-fix-bar already requires a real source and consequence. The audit includes genuine consumer-contract failures.
- R5. **Add failure categories, a watchdog, round-limit reset or automatic unblocking.** failed-cause and failed-leaf-routing already decided these surfaces. No recorded misclassification here establishes a new consumer for structured causes. The large failures require proof, repairs or operator choices.
- R6. **Add a generic feasibility, cheapest-proof or rehearsal rule.** leaf-run-stalls, cross-leaf-proof and current chart preflight already cover missing machinery, guessed caps and real consumers. The six deterministic paid-run defects show where the rules failed in execution. Most now have local regression proofs. No missing reusable mechanism was established that warrants another instruction or new harness.
- R7. **Let B freely correct expectations at merge.** Would reduce some dispatches, but this audit does not separate invalid expectations from defects hidden by changing them. It reopens explicit reviewer-repair authority without a sufficiently narrow safeguard. I2 leaves that boundary intact.
- R8. **Claim 20–50% whole-process savings by combining these percentages.** I1/I2 denominators concern selected handoffs; I3 concerns failed stops and overlaps their lifecycle. No additive throughput or cost result follows. The three known prose repairs saved only a few minutes of A occupancy.

## Operator questions

- Q1. Does the 20–50% bar apply to whole-leaf elapsed time/cost, or can a measured reduction in avoidable fix handoffs/failed stops qualify? Under a whole-leaf bar, none of these is proven yet.
- Q2. May B finish fixed-criterion proof on existing tools under I2, while A retains expectation corrections and scope decisions? This deliberately revisits the existing repair split.
- Q3. For live proof, should the door offer an aggregate spend/attempt grant, or keep one-run approval as the default? Any amount and count remain the operator's choice.

## Top three

1. **I1:** smallest defensible edit, supported by two current cases. Low absolute time benefit, clear conflict removed.
2. **I2:** largest measured opportunity in review handoffs, 10/29, but requires an explicit ownership decision. Measure total proof plus repair time, not just phase counts.
3. **I3:** potentially removes many approval stops in difficult live leaves. Requires a chosen budget and preserves every correctness gate. It does not prove cheaper or faster successful runs.

Use existing logs and the next 20 comparable leaves to evaluate any selected change, consistent with realistic-fix-bar's existing measurement decision. Record avoided handoffs, total criterion-proof/repair execution and final required-check results. Do not add instrumentation just to run that comparison. No candidate currently establishes the requested 20–50% gain in whole-leaf throughput.

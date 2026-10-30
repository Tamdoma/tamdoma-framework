# review-A — dilutor-rebalance

Base `841baa1b55`, reviewed head `04e2e657c8`. Verify receipt: `akrogon verify` green on `04e2e657c8` (issues/verify-runs.jsonl). Cheap check green (implementation/check-cheap-*-996604.log). Diff reviewed: dilutor-opener.ts (new), rebalance-dilutors.ts (new), predeploy-dilutor-swap.ts, verify-network.ts, three test files, runbook.md. No AREA.md in the diff.

## Findings

### Fixes

**F1 — `not_covered` omits deployed carriers of over-cap URLs that have no never-deployed non-keepers.**
Source: run `rebalance-dilutors.ts` on a mixed network — e.g. URL A on four deployed sites, URL B on three deployed + two never-deployed. `notCovered` filters `ctx.deployedSites` to carriers of `targets`, and `targets` excludes URL A entirely (no never-deployed non-keeper), so the receipt prints `not_covered: []` (or only B's carriers) even though four deployed carriers of an over-cap URL went uncovered.
Consequence today: the receipt says nothing was uncovered while the run measured and skipped real deployed carriers; an operator cannot distinguish "no over-cap deployed carriers exist" from "they exist but were filtered out of the report", contradicting both the brief's plain line and the runbook's "deployed carriers stay uncovered".
Criterion/gap: brief, "The receipt lists deployed carriers as not covered" — deployed carriers of the measured over-cap set, not only of worked URLs; plan D1 likewise seeds `not_covered` with "deployed ids" unqualified. Fix: seed from carriers of every over-cap URL (`carriersByUrl` filtered to `> cap`), not `targets`.

**F2 — done-criterion 1's "not linked on those pages" leg has no test that would catch its failure.**
Every rebalance fixture body links nothing (`'Intro paragraph, no outbound links.'`), and criterion 7's chain never puts an eligible candidate inside a citing page's link set. Deleting `!linked.has(candidate)` (or the whole `linked` set construction, including the existsSync/missing-page branch) in rebalance-dilutors.ts leaves all eight rebalance tests, the c5 predeploy test, and both verify suites green — confirmed by inspection: no fixture writes a citing page whose `bodyLinks` contains an eligible candidate.
Source: a real citing page that already links another eligible URL (ordinary content on a live network).
Consequence today: if the leg regresses, the opener proposes a URL the page already links; the chosen swap then writes a body that duplicates the link or fails downstream swap-count checks, and nothing in the suite catches the regression before a real network hits it.
Criterion: done-criterion 1 names "not linked on those pages" as a candidate property. The skill's blocking rule applies: a done-criterion leg with no catching test blocks. Repair shape: one case on the existing tmp-repo fixture — a citing page body linking an eligible candidate — asserting that candidate is absent from `candidate_urls` (existing runner and helpers; handed to A under the missing-case exception).

### Nits

- **N1 — a rerun with nothing to do still writes.** With all pairs pending but the last cycle closed, or no never-deployed non-keepers at all (deployed-only over-cap, or zero over-cap URLs), `recordSwapIdeas` creates an empty `update_cycles` entry or appends `baseline:'none'` open rows for every never-deployed site regardless of need, inflating `affectedSites` on the next verify for unrelated sites. Empty entries produce no findings, so the cost is ledger noise plus extra per-site verify scans. Promotes to Fix if it shows a wrong outcome (e.g. an unexpected `affected` site producing findings).
- **N2 — runbook keeper wording compresses ambiguously.** "keeps the URL on deployed carriers then the first three in config order" can read as deployed carriers plus three more; the real rule is deployed-first then config-order capped at three total (e.g. two deployed carriers → only one more keeps it). Minor doc precision.
- **N3 — `suggestionsHash` is a constant** (`sha256('rebalance-dilutors')`) vs predeploy's URL-keyed hash; no consumer reads `suggestions_sha256`, so no consequence today. Promotes if a consumer starts keying on it.
- **N4 — candidates are planned on the unlocked `ctx.ledger`/tally.** The locked `ideasFor` re-checks pending and rejected ideas, but a concurrent ledger write between `loadSwapContext` and `updateNetworkLedger` can leave candidate lists computed on a stale tally. Two operator CLI runs on one network at once is the only realistic source; `updateNetworkLedger`'s lock makes the write itself safe. Promotes if a same-slot overflow is ever observed.

## Verified correct (checked, no finding)

- Keeper order, carriers-from-dilutors.json parity with the verify measure, K7 same-run admits (c2 arm proved), pending dedup (c4, locked re-check inside mutate), SAME_CANDIDATES against all cycles' site ideas, single `updateNetworkLedger` write with byte-identical halts (c3), ledger refreshed post-`applyDilutorResolutions` before the measure (`inputs.ledger = applied`), K8 halt gate (`buckets.size === 0`, after copy verdict), widen-fit remedy text matches K9, `dilutor_overlap:` lines emitted on pass/findings/halt paths, `pairs` pending-beats-rejected precedence.
- Deliberate-break reds: three recorded in the report (predeploy takeable → c5, rebalance takeable → c2, overlap halt → c6); each cites a kept run-check log and was reverted. The plan's fourth named break (a citing-page leg) was not run — consistent with F2: no fixture exercises that leg.

## Verdict

`fix` — F1, F2.

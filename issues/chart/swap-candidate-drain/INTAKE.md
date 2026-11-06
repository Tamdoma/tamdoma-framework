# Intake: swap-candidate-drain

## Scope

#551 (dilutor swap candidate lists offer URLs the network is swapping out as dead, so rebalance and predeploy swaps can put a dead link back or contradict each other).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#551
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#551

# Dilutor swap candidate lists offer a URL the network is already swapping out as dead, so rebalance and predeploy swaps can put a dead link back

Source: Tamdoma/tamdoma-framework#551
URL: https://github.com/Tamdoma/tamdoma-framework/issues/551

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network apollo-house-nyc-2026-q4 (never deployed, framework snapshot 5ff37838c650bed1257a1637a94d8adc407ed889), dilutor swap ideas offered and chose URLs that other swaps in the same network were removing because they failed liveness.

- rebalance-dilutors listed the americanmedspa.org URL that a predeploy swap was removing as dead as a candidate in 6 swap ideas. On site-7, idea `855c183c` picked it.
- On site-10, a rebalance idea (`2d46ac41`) replacing an ACOG link chose the endocrine.org menopause page. That page had returned 503 in October and had been swapped to ACOG by an earlier predeploy swap, so the link went in a full circle. Four site-10 pages took the dead link, and two more could not be assembled because the two swaps now contradicted each other.

## Location

`.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` `selectSwapCandidates`, called by `rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts`.

## Reproduction

1. A predeploy swap opens a dilutor_refresh idea to replace dead URL X on site A.
2. Run `rebalance-dilutors.ts <network>` (or a predeploy swap for another URL) while X is still in the citing pages' dilutor-fit eligibility.
3. Candidate lists for other sites or URLs can include X, and a writer can choose it.

Seen twice on this network (2026-10 and 2026-11).

## Expected behavior

A URL the network is swapping out as dead, or swapped out before, is never offered as a swap candidate.

## Urgency

Reintroduces dead links that fail the deploy liveness check, and can create contradicting swaps that block page assembly. Workaround: ban the host in the batch objective and null the bad dilutor_choice by hand, which also drops the swap record and leaves pages and the planned link set out of sync.

## Suspected cause

Agent view. `selectSwapCandidates` builds each pool as `idea.eligible` minus `idea.replace_url`, URLs already linked on the citing pages, and the same site's pending candidate URLs. Nothing removes URLs that other ideas (other sites, or earlier cycles) are replacing as dead. Eligibility comes from dilutor-fit, which still lists the dead URL. Contributing: both callers share this selector, so the gap shows up in both remedies.

Files read: dilutor-opener.ts (`selectSwapCandidates`), rebalance-dilutors.ts lines 70-125, predeploy-dilutor-swap.ts candidate lines. Not inspected: where liveness failures are recorded, and whether dilutor-eligibility.json carries a liveness field the selector could use.

Related reports: #543 (same remedy, different failure: empty candidate intersection), #523 (closed, PREDEPLOY_NO_CANDIDATES). Searched Tamdoma/tamdoma-framework, all states, "selectSwapCandidates", "predeploy-dilutor-swap", "rebalance-dilutors", "dead dilutor candidate", limit 5.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet

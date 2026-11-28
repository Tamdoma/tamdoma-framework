# Transport failure verdict

## Question

1. After every retry has failed, should a dilutor URL that never completed an HTTP exchange (connection failure or timeout) read `dead` or `unverified`?
   - 1a `unverified`: `dead` keeps only answers that show the page is gone (404, 410, other non-2xx, persistent 5xx, redirect loop, hop limit, bad Location). The row halts `DILUTOR_LIVENESS_UNVERIFIED` and the existing attest route covers it after the operator opens the page.
   - 1b `dead`, as today, with the remedy text reworded to show the socket code and warn that the swap is permanent.

### Carries

- Signposts (A's picks, forks/signposts.md): 1a re-decide an earlier rejection on new evidence; 3a fix the earliest point that makes the bad state impossible and delete the chore it makes redundant; 4a fix once at the shared layer; 6a deterministic proof, no live hosts in tests.
- Original decision being re-decided: issues/closed/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/brief.md done-criterion 4 ("a timeout, a connection failure ... halts as dead"), design (A,B): "timeout or transport failure halts as dead".
- Related: issues/closed/attested-dilutor-sources (attestation never covers a dead URL); fork retry-spacing.md (this chart).

## Findings

Exchange: blind maps slots/map-A.md, map-B.md, map-C.md; merged slots/map-merged.md; rebuttal slots/map-rebuttal-C.md. B dropped before its rebuttal (`started: false`), its map position kept. A's reading: the map exchange covered this exact question blind from every slot, so it stands as the fork's peer notes and rebuttal; no second exchange was run.

- better-than-training · `audit-core.ts` `dilutorOutcome` (main 9fc908d221, read 2026-11-25): 401/403/429 already read `unverified` because an answer that refuses does not show the page is live; every non-response kind reads `dead`. (C found, A confirmed.)
- better-than-training · `predeploy-dilutor-swap.ts` header: "The withdrawal is permanent network-wide"; `attest-dilutor.ts` refuses a withdrawn URL with `DILUTOR_ATTEST_WITHDRAWN`. No unwithdraw path exists in the ledger library (C, `update-cycle.ts` `appendWithdrawal`). (B,C found, A re-read.)
- better-than-training · `audit-core.ts` `dilutorCovered`: an attestation covers any row whose outcome is `challenge` or `unverified`; no change is needed for a reclassified row (A).
- better-than-training · no non-test code reads outcome `dead` or reason `connection_failure` (A, grep 2026-11-25). Docs that state the mapping: `test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` steps 2 and the verdict list, `kit/quickref.md`, `.claude/workspaces/seo/satellite-network/runbook.md`, `dev-render-satellite/SKILL.md`.
- practitioner · UptimeRobot https://uptimerobot.com/false-alerts/ (search summary 2026-11-25): a single vantage point re-checks before calling a site down, and confirms from another location. This probe has one vantage point, so it can never tell a host reset from a path or egress fault (C Q7).
- Positions: 1b (A map, B map: persistent failure across seconds is the gone-host case). 1a (C: the cost is asymmetric, a false dead invites an irreversible withdrawal while a false unverified costs one human look; B's own rewording makes the operator's eyes the decider, which is what the unverified route already is).
- Pitfalls: an operator could attest a page that is really gone. Removed by the attest contract the runbook already states ("after you open the page yourself and see it live") and bounded by `strategy.audit_evidence_ttl_days` (default 14). A host that keeps resetting this probe needs re-attestation every TTL window: correct signal, recorded, not pre-solved.

## Taken

A's pick under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: **1a, unverified.**

Reason: signpost 3a. The bad state is "a page nobody saw answer is called dead and the named fix withdraws it forever". Calling it `unverified` makes that state impossible at its source, uses the attest route that already exists, needs no new outcome, check or script, and deletes the need to reword the dead remedy. Signpost 1a allows the re-decision: #881 is new evidence (two live hosts read dead in five builds) that the original leaf did not have. The cost is one human look for a host that is really gone, which is the only way a single vantage point can confirm that anyway.

Rejected: 1b (keeps a verdict the probe never observed and leaves the irreversible remedy one step away; its reworded warning is the unverified route by another name). Split by socket code (DNS failures and refusals are also transient; a code list is a second rule set to maintain).

Standing dissent: B (map, dropped before rebuttal) and A's own map picked 1b; A changed on C's evidence that the withdrawal is irreversible and blocks attestation.

Binding decisions carried into the leaf:
- After the last attempt, `connection_failure` and `timeout` rows read outcome `unverified`; `reason` keeps the kind. `dead` keeps 404, 410, other non-2xx finals except 401/403/429, persistent 5xx and the three redirect defects.
- The halt is `DILUTOR_LIVENESS_UNVERIFIED` through the existing precedence in `checkDilutorLiveness`; an in-TTL attestation covers such a row with no attest-script change.
- `DILUTOR_LIVENESS_REMEDY` needs no new branch; the docs that state the verdict list are corrected in the same leaf so text and code agree.

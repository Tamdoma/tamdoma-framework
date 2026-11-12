# A notes, fork edges (blind, written before reading B)

Evidence tier is better-than-training (inspected code at d41fd0ce3f, 2026-11-11) unless marked. "Explore" marks a line read by a fact-gathering subagent and not re-read by A.

## Facts

- `deployedSiteIds` counts a site as deployed when the ledger holds a completed `09-deploy` entry for it or a current snapshot exists (`workspaces/seo/satellite-network/lib/deployed-set.ts:9-26`, A read). The plan run does not call it. It reads `currentSnapshot` per site (Explore).
- The pending deploy record is `09-deploy/deploy_pending.json`, written during the network deploy before activation and removed on success or on reset to failed (`deploy-core.ts:424-429, 519-522, 676`, Explore). The next network deploy run reconciles pending records for all config sites first (`run-network.ts:168-180`, Explore). The plan run has no reference to the file (Explore, grep).
- With no cycle and one deployed site, the plan run drift-checks the deployed site and replans the never-deployed one (`network-plan.ts:1243-1262`, Explore, matches A's earlier read).
- Existing tests pin the drift check on a cycle-free run with a snapshot: "changed pools after a published snapshot halt PLAN_DRIFT before renames" and "a PLAN_DRIFT on the second affected site leaves every final path untouched" (`network-plan.test.ts:1261, 1277`, A grep).
- Writes of one plan run, in order: idea decisions to the ledger (update runs), no-write drift check, per-site renames of staged `.plan-tmp` files in config order, one ledger append for the phase entry (`network-plan.ts:1007, 1244, 1255-1262, 616-629`, Explore). A kill leaves some sites renamed and no phase entry. The skill says resume is a rerun (`arch-plan-satellite-network/SKILL.md:80`, Explore).
- Ledger writes are serialized by `withLedgerLock` (`satellite-ledger.ts:249-263`, A read). No lock or marker exists for the plan step (Explore, low confidence).
- B measured in the last fork that a plan rerun on unchanged inputs is byte-identical.
- Build freshness: approval and deploy refuse a build whose recorded inputs no longer match (`build-record.ts` `staleBuildInputs`, `resolve-gate.ts` `assertReviewedBuilds`, deploy preflight `assertRendererBuildFresh`, B read in the address fork).

## Q1. Where the refusal sits

Pick: 1a.

Reason:
- The operator's rule is that a live network's recorded plan is never rewritten, and that live means the whole network. Deployed sites are already protected by the drift check. The gap is a never-deployed site inside a live network: today its plan is rewritten. 1a closes exactly that gap.
- Outcome it prevents: part of a live network's plan changes while its other sites are served. Valid cases it accepts: a network with no deployed site (the route), a fully deployed network rerun that changes nothing (today's drift-checked path), and every update run with an open cycle.
- One test, computed once in the shared calculation, also decides whether early records may be dropped (replan contract 3b). Dropping them on a live network would erase real update history, so the same test must gate both. One predicate, two uses, no second copy.
- The block is inside the operator's scope decision (2a and its binding). It adds nothing beyond it.

Cost: one predicate over `deployedSiteIds` plus the pending deploy record, one named halt before any write, a proof that every byte is unchanged after the halt.

Rejected:
- 1b: stops the drift-checked rerun on a fully deployed network, which existing tests pin. A fragile part may be replaced only when its existing proofs still pass. It blocks more than the operator decided.
- 1c: leaves today's replan of a never-deployed sibling in a live network, against the operator's whole-network answer.

Pitfalls and what removes each:
- A leftover pending record makes a never-deployed network unreplannable: the halt names the record and the existing step that resolves it (the deploy run's reconciliation). No new cleanup command.
- Unreadable deploy evidence is read as "not deployed": the predicate lets a read error stop the run. Proof with a broken snapshot file.
- The preview says "not live" and the run says "live": both use the same calculation (replan contract binding).
- A predeploy repair on a never-deployed sibling of a live network stops working: it is an update run with an open cycle, untouched. Proof keeps one existing test of that path green.

## Q2. An interrupted replan

Pick: 2a.

Reason: the run is already repeatable and the skill already says resume is a rerun. A second run recomputes the proposed state from the same inputs and finishes the renames. An older build cannot be approved or deployed after the plan changed, because build freshness already refuses it. So nothing new guards anything that is not already caught.

One ordering rule keeps it true under 3b: the ledger change that drops early records happens in the same locked ledger write as the phase entry, after the renames. Then a kill at any point leaves either the old ledger (records still there, rerun drops them again in memory) or the finished state.

Cost: one proof. Kill after the first site's renames, run again, compare with an uninterrupted run: equal bytes.

Rejected:
- 2b all or nothing: a switch record and rollback are new machinery for a state a rerun already repairs.
- 2c a run marker: new state that can itself be left behind, and build freshness already stops stale output from moving on.

Pitfalls and what removes each:
- The second run reads a half-written file as input and picks differently: the recorded name is the same in old and new persona files, and the recorded link pair is only compared, never used as a seed (`network-plan.ts:1090-1097`). The kill-and-rerun proof shows equal bytes.
- The walk continues on a half-written plan: the phase has no completed entry, so the walk does not advance.

## Questions the fork does not ask

- None beyond the pitfalls. A config edit before first deploy is ruled out by the earlier config lock and recorded under Off route.

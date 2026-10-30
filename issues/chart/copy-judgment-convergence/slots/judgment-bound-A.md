# judgment-bound, slot A notes (written before reading B or C)

## Q1 · What ends the loop

Pick: (a) fixed finding set. The first judged pass of a verify cycle fixes the blocking findings. Each later pass rechecks only those findings on their repaired pages (resolved or not; the recheck cannot add a finding), and findings still unresolved when the HALT Protocol bound (2 rounds per check per artifact, `_shared/common-boilerplate.md` HALT Protocol) runs out end the gate in an explicit operator decision. Reason: it removes both causes the intake names. Unchanged copy is never read again under a stricter lens, so criteria drift cannot add work, and the count makes the prose bound real. Cost: verdict state that lives across verify runs (finding ids, round, bound pages), a narrower recheck step in verify.md, an operator decision route for residual findings, and one known-acceptable plus one known-unacceptable recorded case for the recheck judge.

Rejected:
- (b) advisory judge, floor alone blocks. Fewest parts and it ends the loop at once, but framing repeats then ship unless the operator reads every finding by hand. That drops the judge's job (cross-site framing is the network footprint the rule exists to prevent) instead of making it converge.
- (c) counted bound over fresh whole-network judgment. Bounds the cost at 2 rounds but keeps drift: each round can still raise new shapes on unrepaired pages, so the bound fires on most networks and the operator inherits a growing list. It also restores a counter without fixing the reason the count rises.

Evidence:
- better-than-training, `write-satellite-content/scripts/verify-network.ts` collectCopyEvidence (2026-10-30): `evidence_sha256` hashes every page's `body_sha256`, so any repair stales the verdict; main gate throws `COPY_VERDICT_STALE`, which verify.md step 1 turns into a fresh judgment.
- better-than-training, `verify-network.ts` loadCopyVerdict/routeCopyVerdict: no round, no finding id, no memory; every finding becomes a blocking `cross_site_copy_review` repair.
- better-than-training, `_shared/common-boilerplate.md` HALT Protocol: "At most 2 repair rounds per check per artifact"; "Exhaustion never counts as acceptance". No code counts it (grep for round counters in `.claude/` found none for verify gates). b6c428d8e6 (2026-10-28) removed the per-page lifetime `COPY_REPAIR_LIMIT` because stale ledger rows blocked unrelated repairs (#465).
- better-than-training, `_shared/scripts/gate-repairs.ts` mapFindings: `operator_dispositions` only for `development-render-verify` `rendered_review` with `producer: operator`; `orchestrator/parallel.md` step 4: dispositions are printed (`OPERATOR_DISPOSITION:`) and never dispatched, so no accept path exists for copy findings.
- practitioner, Shankar et al., "Who Validates the Validators?" (UIST 2024, https://arxiv.org/abs/2404.12272, read 2026-10-30): "criteria drift": graders' criteria change as they see outputs and depend on the outputs observed. A judge re-reading rewritten copy is that pattern; it supports freezing the criteria per cycle rather than re-deriving them.
- secondary (not verified at the primary), summaries of Hamel Husain's judge guidance (2026-10-30 search): one binary failure mode per judge with fixed examples. Supports a recheck that asks one yes/no per recorded finding.
- intake #505 table: floor-only runs fell 49 to 2; judged runs rose 39, 96, 101.

Pitfalls:
- A round count that outlives its cycle blocks unrelated repairs (#465). Removed by keeping the count inside the verdict state that a fresh cycle replaces, never in the ledger; the cycle boundary is my open question below.
- A blocking verdict with no legal recovery (lesson 2026-10-29 veto-recovery). Removed by the exhaustion end naming its recovery: an operator accept with reason, or a stop; tested in the state where the bound fires.
- The recheck quietly adds findings. Removed in code: a recheck verdict that names a finding id not in the recorded set is `COPY_VERDICT_INVALID`.
- Writer and checker drift apart (verify.md restates cross-site-copy-rule.md against that file's "never restate" line, and code exemptions differ from the rule's list). Removed by pointing verify.md at the rule file instead of restating it, inside this leaf's owned surface.

Question the fork does not ask: what marks a new verify cycle, so the fixed set and the round count reset? Candidates: a fresh content-verify phase entry, or a body change on a page that no recorded finding repaired.

## Q2 · Who rewrites one finding's passages

Pick: one owner per finding. The repair unit for a cross-site finding holds every affected page of that finding, across sites, so one writer sees all its own replacements and cannot land them on a new shared shape. Reason: this is the second cause in the intake (parallel per-site writers converge on new shared shapes), and it is a grouping change in what verify-network emits, not new machinery. Cost: a repair unit spanning sites breaks today's "group = site id" rule (`verify-network.ts` header comment; `batch-lane.ts` groupKey) and needs each page's persona voice in one brief; a site's other repairs on the same page must not race the finding owner.

Rejected: per-site writers as today. Cheapest, but it keeps the parallel-convergence cause and leaves Q1's recheck to catch what grouping would prevent.

Evidence: `verify-network.ts` routeCopyVerdict (detail names the colliding peer passage, not peer replacements); header comment "group (site id)"; `batch-lane.ts` repair chunks within each group.

Pitfalls:
- Two units writing one page (a site's floor repair and a finding owner) race. Removed by making a page belong to exactly one unit per round: the finding owner also carries that page's other items.
- One huge unit for a finding spanning all 10 sites overflows a batch. Removed by batch-lane's existing `fit` refusal (`unit-over-limit` goes to the operator); no new size rule.

Question: should a finding owner keep per-site voice from each site's persona, or only the colliding passages plus voice fields? Plan question, not a fork.

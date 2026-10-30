# judgment-bound, merged notes (A, B, C)

Sources beside this file: judgment-bound-A.md, judgment-bound-B.md, judgment-bound-C.md. HEAD be6bb957cf, 2026-10-30.

## Q1 · What ends the copy-judgment repair loop

Options:
- (a) Frozen finding set (A,C). First judged verdict of a cycle is stored by `verify-network.ts`; later judged passes are rechecks of those findings only (resolved or still colliding); the script rejects a recheck verdict naming a finding or page outside the stored set; the count lives in the stored state, capped at the HALT Protocol bound of 2 rounds; at the cap the gate stops with residual findings named and only a recorded operator disposition clears them. Floor stays fresh and blocking every run (C). Cost: stored cycle state, subset validation, a recheck mode in verify.md "Judge", an operator disposition route for this gate (A,C). Product cost: framing repeats the first pass missed, or that a rewrite creates against a page outside the finding, wait for the next cycle (C states it and accepts it).
- (c) Fresh whole-network judgment with a mechanically counted cycle budget (B): one initial judgment plus at most 2 repair/recheck rounds; a new finding, changed hash, new gate handoff or re-dispatch does not refill the budget; on the last judgment, residual findings go to an explicit operator decision. Keeps the full rule each pass and needs no finding identity. Cost: up to 3 whole-network judgments per attempt, stored cycle/round evidence, a working disposition path (B). Rejected by A,C: the list can grow each pass, so at the bound the operator gets the largest and newest list, mostly never repaired once.
- (b) Advisory judge, floor alone blocks: rejected (A,B,C). Drops enforcement of the framing half of the rule, which the floor cannot express. B: the cheapest valid policy if the operator chooses that quality tradeoff.
- Per-page mechanical cap only, or the prose bound only: rejected (B,C). New pages and shapes keep supplying fresh budgets (B,C); old per-page lifetime cap removed in b6c428d8e6 for #465 (A,C).
- Judge once, repair once, no re-judgment: rejected (C). A changed passage can keep the framing with swapped words; HALT Protocol says a producer's assurance is not a recheck.

Agreement across all three: the round bound is counted in code in stored state, never in session memory or the ledger (A,B,C); exhaustion is not acceptance (A,B,C); the operator decision must go through the real gate path so content-verify can close after acceptance and refuses before it (B R1, A pitfall, C pitfall); deterministic floor findings stay blocking (B,C).

Evidence:
- `verify-network.ts` collectCopyEvidence / main copy gate: the evidence hash covers every page body; a stale verdict throws `COPY_VERDICT_STALE` and opens a fresh whole-network judgment (A,B,C).
- loadCopyVerdict / routeCopyVerdict: no round, no prior verdict, no finding identity beyond text and pages (A,B,C).
- `_shared/common-boilerplate.md` HALT Protocol: 2 rounds per check per artifact, shared with orchestrator re-dispatches, identical returning finding ends early, exhaustion never acceptance; no code counts it (A,B,C).
- `gate-repairs.ts` mapFindings: dispositions only for development-render-verify rendered_review; `repairs-envelope.ts` and `batch-lane.ts` already carry the generic `{unit_id, judgment}` disposition shape and print it (A,B,C). `advance-phase.ts` checkGateRule rejects a non-empty repairs list at phase close, so printing a disposition alone does not let content-verify close (B).
- Shankar et al., "Who Validates the Validators?", UIST 2024, https://arxiv.org/abs/2404.12272: criteria drift, criteria depend on the outputs seen (A, practitioner).
- Intake counts 49 to 2 (floor), 39/96/101 (judged), not reproduced here (A,B,C).
- Lessons 2026-10-29 cross-site repeat fix layer and veto recovery (A,C).

Pitfalls and what removes each:
- Counter outlives its cycle and blocks unrelated work (#465): count stored with the cycle state that a new cycle replaces; the cycle boundary is the open question (A,B,C).
- Counter resets on re-dispatch, new handoff id or restart: bind to the logical cycle, not the gate handoff id or evidence hash (B).
- Recheck adds findings: rejected mechanically as invalid (A,C).
- Exhaustion with no legal recovery: the disposition route is proven both ways in the real gate (refusal before answer, legal close after) (A,B,C).
- Acceptance hides other failures or stale content: acceptance scoped to the named residual copy findings and current evidence; floor and other checks still run (B).
- Writer/checker drift: verify.md restates cross-site-copy-rule.md; point it at the rule instead (A).
- Proof: drive verify-network.ts with recorded verdict files (recheck naming a new finding fails, resolving recheck passes, third round yields exhaustion); recorded known-acceptable and known-unacceptable cases for model stages; no live judge call in checks (B,C).

Open questions:
- What marks one content-verify cycle so the stored set and count start fresh, and what operator action starts a new bounded attempt (A,B,C)?
- Should the first pass flag only clear repeats, since it sets the contract (C)?
- The evidence carries headings, opening, client mentions and heading sequence only, not full bodies; should the rule say the judge's scope is those fields (C)?

## Q2 · Who rewrites one finding's passages

Options:
- One page keeps one writer; the verify session, which already sees the whole collision group, decides the differentiation before dispatch and puts it in each page's repair detail (B,C). Differ on form: exact replacement passages that workers apply (B), or a distinct rewrite direction per page naming the structure to use and the shapes to avoid, written by the per-site writer in site voice (C). Cost: verdict/brief contract change and consumer change in the paragraphs repair; B adds a serial authoring step, C adds judge work and only presence is checkable.
- One owner per finding writing every page of the group (A). Rejected by B,C: a page in several findings gets several owners, or findings merge into components that grow toward the whole network and break batch fit; groups are `site_id` and batch-lane enforces unique membership; one writer across sites works against per-site voice and becomes a new similarity source (C).
- Per-site writers unchanged: rejected (A,B,C).
- Sequential writers seeing prior replacements: rejected (C), slow and needs ordering state.

Evidence:
- routeCopyVerdict gives each affected member its own item naming its passage and old peer passages; findings carry `group: bucket.site_id` (A,B,C).
- `batch-lane.ts` validatePartition / repair: unique membership, non-colliding outputs, chunking per group by count and fit (B,C).
- `write-satellite-batch` repair-paragraphs subroutine: workers read only their unit paths and rewrite collisions independently, then regenerate evidence and assemble (B).
- Intake: the consumer's attempted workaround was one coordinated network-wide plan; no outcome recorded, so cause (2) is a supported hypothesis, not a measured one (C).

Pitfalls:
- Conflicting instructions for one page in several findings: one combined plan per page (B), or the one page writer reconciles all items (C).
- Vague directions reproduce today's instruction: direction must name a concrete structure and banned shapes; quality shown by recorded known-acceptable and known-unacceptable cases (C).
- Planned exact wording stale or conflicting: bind to the planned source passage; conflict returns to the owner or operator, worker does not improvise (B).
- Coordination never claims convergence; Q1's bound is the guarantee (B,C).

Open questions:
- Exact replacements or directions (B picks exact; C picks directions)?
- Should floor collision groups get the same coordination, mechanically (C)?
- Is one passage the right unit when the finding is a heading sequence or opening pattern (C)?

## Where slots differ

1. Q1 pick: frozen set (A,C) vs fresh judgment with counted budget (B).
2. Q2 pick: per-finding owner (A) vs per-page writer with judge-side coordination (B,C); within B,C: exact replacements (B) vs directions (C).

# Merged opening map (A, B, C), 2026-11-03

Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the slots whose own file states the point.

## Split

- Charts: stale-dispatch-close (#533, #534); copy-bound-accept (#535); network-spread (#530, #536); about-titles (#537, split out by A); content-unit-change (#516). (A) Split of #537: its title pool changes a recorded research input (pool-observations.json is a live research recording, test/fixture-network/README.md:44-46), so its leaf needs one paid capture under an operator grant; a separate chart lets the other network-spread leaves hand off while it waits.
- Order: stale-dispatch-close, copy-bound-accept, network-spread, about-titles, content-unit-change (A, C on the first two blocking live networks).

## 1. stale-dispatch-close

Mechanisms hold on main (A,B,C).

D1 forked final reply (#533)
- Accept `inspection.terminal` shape `final-reply` on the no-ledger legacy route (A,B,C), only when `resolveHandbackOffer` (effort-evidence.ts:715) resolves not-offered; unknown offer stays unresolved (B); offered-but-silent stays refused (A,B). Pass the final reply text as `lastAssistantMessage` so `buildForkEvidence`'s `lastEntryClosesRun` (effort-evidence.ts:415-435) passes (C). `ended` shape refused (A,B,C). Open launches still refuse first (A,C). Checked bind/claim and the completer stay the judges (B).
- Scope question: forked routes only (A); replayDeferred not changed unless the leaf finds the same refusal there (A).
- Leaf: `forked-final-reply` (A,B,C under different names). No blocked-by.

D2 dead-session close (#534)
- Differences: A process-table proof; B a host-evidence prerequisite leaf first (possibly a paid probe); C operator attestation plus `confirmStill`, rejecting process-table proof because task ids do not map to pids.
- New evidence (A, probe 2026-11-03, recorded in the fork): a Claude Code background shell's output file `/tmp/claude-<uid>/<project-slug>/<session-id>/tasks/<task-id>.output` is held open by the live shell and its children (fuser listed the bash wrapper and `sleep`). The recorded stop holds `background_tasks[].id` and the dispatch holds `session_id` (hook-state-core.ts:453, :546), so the file path is derivable without pids. This answers B's Q2 for the restart case without a paid probe, and C's "nothing to probe".
- A's draft pick: `stop-excluded-worker.ts` gains a session-ended close: for each recorded running shell, the task output file exists and no process holds it open; plus the existing `confirmStill` over write paths; then writes `failure_evidence: 'killed run: session <id> ended'` (advance-phase.ts:378-382 shape) and a termination record (hook-state-tracking.ts:1476). Missing file or a holder refuses naming the exact missing proof (B). Killed attempts stay failed, units stay pending; a later valid completion is still required (B,C). Covers unclaimed and claimed suspended records (C).
- Leaf: `dead-session-close`. No blocked-by.

Off route (A,B,C): lock contention, state-file size, hook retries.

## 2. copy-bound-accept

Mechanism holds on main, RESIDUAL path too (A,B,C).

D3 halted verdict identity
- (A,B): an exact replay of the persisted verdict (findings equal and `bound_evidence_sha256` equal) maps each finding to its own snapshot index before new-finding routing; baseline stays advanced.
- (C): halts keep the prior snapshot and baseline.
- A's draft pick (A,B): awaiting refs are `f<index>` of the halting verdict and an accept stores `snapshot_reference = Number(ref.slice(1))` (verify-network.ts:1984, :1995); with the prior snapshot kept, those indices name different findings, so C's option breaks the decision binding.
- Leaf: `copy-decision-replay` covering BOUND, RESIDUAL and unanswered-RESIDUAL, mixed old/new findings, repeated decisions idempotent (B, C's tests at verify-network.test.ts:2519-2655 extended).

D4 gate close after the decision rerun
- (A,C): designed behaviour: a halted record is failed and is superseded by a later clean completion of the same worker (advance-phase.ts:231-283); the decision rerun runs as a content-verify dispatch. Add the sentence to verify.md section 5 only if absent.
- (B): a second leaf so the formerly halted attempt closes without an extra dispatch.
- A's draft pick: (A,C). B's dissent stands for rebuttal.

## 3. network-spread (#530, #536)

#530 floor miss
- Consumer run records are unreachable: `dr-v-wellness-2026-q4` exists on no branch of MDConsultingNY/dr-v-wellness (A fact read 2026-11-03, GitHub tree of main and master).
- (C, A agrees): a deterministic 10-site test of the real floor path with affected/peer mix, empty affected set and missing bodies; it either names why exact repeats cannot fire (and fixes it) or proves they fire, closing #530's uncovered part. (B) evidence-first leaf depending on consumer artifacts: not available, so B's A6 cannot run.
- No paraphrase detector (A,B,C; sameness-contracts lock).

#536 design convergence
- Lockup and header pinning (A,C): declared per-site fields in homepage-directions.json, writer rule in network-plan.md and the deterministic check in check-homepage-directions.ts share one rule; site-design reads the fields. (B) prose rule plus rendered judge, no quotas or catalogs.
- A's draft rule: for a network of 3 or more sites each axis takes at least two values and no value covers more than two thirds of sites. B's dissent on quotas stands for rebuttal.
- Cost note (A): design-plan and site-packages fixtures are hand-written (fixture README :33-34, :80-88), so no paid re-record.
- Per-kind about-idea formula (A,C): left to rule 4 and the visual variety judge; no structural detector.
- Package stock lines: (C) a deterministic cross-site comparison of package-authored literal text, renderer bindings excluded, at the design-lane gate that holds sibling packages; (A) extend the existing exact-sentence floor; (B) remove the designer's permission to author editorial prose, or route it into the existing floor with a package repair. A's draft pick: (C) at the design lane, because packages do not exist at content-verify (C) and the 2026-10-29 lesson puts the check on the layer receiving the field.
- Leaves: `heading-floor-scale`, `directions-variety-axes`, `package-text-repeat`.

## 4. about-titles (#537)

- Title separate from slug (A,B,C). Source: (A) per-network title pool sized to site count; (B) reuse the acquisition contract; (C) a title field in pool entries or a parallel title pool, enforced by build-pools. Reject wider slug pool, site numbers, `About <name>` (A,B,C).
- A's draft pick: an about-title group in the pool session, need = site count, unique per network, refused by build-pools POOL_COUNT_INSUFFICIENT, drawn by generate-sitemap into display_title; frozen plans keep titles (A,B,C). Needs one fresh pool-research capture for fixture-network under an operator grant (A, B and C flagged the paid capture).

## 5. content-unit-change (#516)

- Mechanism holds (A,B,C); 119-pending anomaly unproven, recorded only (A,B,C).
- Outcome identity: (A) per-unit request identity; (B) explicit inventory transition that carries only unchanged, revision-valid unit records into the successor request with provenance; (C) pin `request_manifest_path` to the create-time manifest.
- A check of (C) on main: `evaluateAttempt` evaluates and records against the request manifest (unit-outcomes.ts:607-631) and `unfinishedUnits` reads only that request id (:685-699), so an added unit absent from the pinned manifest can never become complete under it. A's draft pick: (B), one explicit writer at one boundary with existing revision checks; (A) drops its own pick as a wider migration.
- Route: rewrite mode gains add and retire (C) / a bounded reconciliation route owning add, retire, links, specs, batch rows (B); A agrees with one route in prep, apply-change hands off to it instead of LOG_RESIDUE. Re-entry and return path to the client-review state is a fork (B Q9).
- Leaves: `content-inventory-proof`, `targeted-content-inventory` (blocked-by the first).

## Open questions carried to forks

- Q1 (B): offer unknown vs not offered: what does `resolveHandbackOffer` return for a forked Skill worker with no stop event?
- Q2 (C): does `buildForkEvidence` complete on a final-reply transcript once the reply text is passed?
- Q3 (B): which phase/return path does a post-close unit change take in ecommerce-website (lens-client-review)?
- Q4 (C): does `thank_you` and other singleton kinds share the titleize cap (scope check only).

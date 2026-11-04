# Opening map, slot A (2026-11-03)

Evidence gathered by A with read-only fact agents; every claim cites main at the time of reading.

## 1. stale-dispatch-close (#533, #534)

Destination: recheck-completion closes a forked batch whose receipt and SubagentStop were both lost when the worker's transcript ends on a final reply, and a dispatch whose worker and shells died with a session restart closes as killed through a sanctioned command, so the phase advances or re-enters. One chart, two leaves (independent mechanisms, same file family).

Mechanism check on main:
- #533 holds: `legacyTerminalEvidence` (.claude/hooks/scripts/recheck-completion.ts:432-449) refuses unless `inspection.handbackMessage !== null`; it never reads `inspection.terminal`. Callers: replayDeferred (:471), replayForkAttempt (:642), replayForkCompletion (:707). `inspectWorkerTranscript` (.claude/hooks/infrastructure/effort-evidence.ts:510-636) already returns `terminal` with shapes handback / final-reply / ended; the only reader in recheck is `proveAbsentChildTerminal` (recheck-completion.ts:299-331, pruned-child route, #424). Tests seed a ledger stop (lost-receipt-replay.test.ts); no both-lost forked case found.
- #534 holds: `evaluateAgentStopBefore` (.claude/hooks/infrastructure/hook-state-tracking.ts:1664-1670) marks `shell-running` from the stored `background_tasks` snapshot only; no process or session check. `SuspendedStop` has no session_id (hook-state-core.ts:542-550); SkillDispatch has session_id (:453). No SessionStart/SessionEnd hook records anything (grep empty). stop-excluded-worker exit 3 is keyed on `completed_at === undefined` (stop-excluded-worker.ts:333-338). advance-phase supersedes only failed (closed) records (advance-phase.ts:231-283); `isKilledRecord` (:378-382) reads `failure_evidence` starting `killed run:`.
- Lesson: learnings/history/2026-09-18-forked-receipt-background-optional-taskstop-no-subagentstop.md (TaskStop fires no SubagentStop; dispatch bound but never claimed).

Forks:
F1.1 What proves a forked worker finished when no ledger stop and no handback exist?
- Pick: accept `inspection.terminal` shape `final-reply` (no open launches) on the legacy route for a forked Skill attempt whose caller transcript holds the forked receipt, reusing the judgment `proveAbsentChildTerminal` already applies; the completer still re-verifies effort and the DONE log. Cost: one condition plus one red-first test (both hooks lost).
- Rejected: hand-seed a ledger stop from the transcript (adds a second writer of ledger state); require SubagentHandback for forked workers (#305 says they are never offered one, so it can never pass); accept `ended` shape (no reply, cannot show DONE).
- Evidence: better-than-training, recheck-completion.ts:299-331, :432-449; effort-evidence.ts:477-636; 2026-11-03.
- Pitfalls: a worker offered a handback that ended on a reply without calling it must stay refused (missing-handback). Removed by accepting final-reply only when the attempt is a forked Skill attempt (receipt present), never for agents that were offered a handback. A done-criterion covers the offered-but-silent case refusing.
- Question to add: does replayDeferred (:471) need the same change, or only the forked routes? A says forked routes only; deferred records have their own offer evidence.

F1.2 How does a dispatch from a dead session close?
- Pick: a sanctioned kill close for a dispatch whose recorded session is not the session running the command and whose recorded background shells have no live process: stop-excluded-worker (or recheck-completion) writes the existing killed form (`failure_evidence` `killed run: session <id> ended`), so advance-phase's existing killed and supersede rules take it. Proof of death: the shell ids' output files under the dead session's task directory are not held open by any process, or no process carries the recorded session id. Cost: one new attestation kind.
- Rejected: treat every `running` snapshot as dead after N hours (time guess, can kill a live long build); hand-edit hook state (forbidden); TaskStop attestation (harness cannot give one for a previous session).
- Evidence: hook-state-tracking.ts:1664-1670; stop-excluded-worker.ts:296-354; advance-phase.ts:378-382; 2026-11-03.
- Pitfalls: closing a live dispatch of a still-running parallel session. Removed by requiring the recorded session to differ from the caller's and a process-table absence read for the shells; a done-criterion runs the close against a live shell and expects refusal.
- Question to add: what is the cheapest reliable "session is gone" read on Linux and macOS? Needs a probe at charting (process table read of a real ended session).

Off route: hook-state lock contention (#513, contributing cause, no measured trace); `.hook-state.json` size bound.

Proposed leaves:
- forked-final-reply: both-hooks-lost forked attempt closes through recheck-completion; offered-but-silent worker still refused. blocked-by none.
- dead-session-close: a dispatch from an ended session with dead shells closes as killed through one command, the phase advances or re-enters; the same command refuses a live shell. blocked-by none.
No external operation or paid launch.

## 2. copy-bound-accept (#535)

Destination: an accept or repair_again decision for a VERIFY_COPY_BOUND or VERIFY_COPY_RESIDUAL finding applies on the rerun of the unchanged verdict, without editing the verdict.

Mechanism check on main (verify-network.ts in .claude/skills/write-satellite-content/scripts/): holds. Halt paths call `persist` (:2502, :2510, :2515); `persistedCycle` (:2472-2480) stores this verdict as `verdict_snapshot` and the collected entries as `baseline` on every persist, halts included. On rerun, `copyFindingReferences` (:1916-1924) returns null for a finding without `reference`, so the accept skip (:2046-2049) misses; the new-finding branch (:2058-2069) compares against the advanced baseline and throws `COPY_VERDICT_INVALID: new finding names no changed page`. RESIDUAL path persists the same way, so same defect. verify.md section 3 says changed is measured "against the latest judged pass" (doc and code disagree on halts).

Forks:
F2.1 Where is the fix?
- Pick: when the rerun verdict's findings equal the stored snapshot's findings (the verdict that produced the halt), each finding maps to its own index, so `f<i>` decisions match. No state schema change. Cost: one comparison in copyFindingReferences, red-first test for BOUND and RESIDUAL.
- Rejected: halts stop advancing snapshot and baseline (then awaiting refs f<i> point into a different snapshot; larger change); require the operator to add `reference` (that is the workaround, a hand edit).
- Evidence: verify-network.ts lines above; verify.md sections 3-5; 2026-11-03.
- Pitfalls: a changed verdict (judge re-ran) must not inherit indices: removed by requiring equal findings and equal `bound_evidence_sha256`.
F2.2 The advance-phase refusal after the decision rerun.
- Pick: no change. The halted record is a failed record; advance-phase supersedes it by a later clean completion of the same worker (advance-phase.ts:231-283). A decision rerun typed outside a dispatch leaves no record; the closing verify dispatch is the sanctioned path. Add one line in verify.md section 5 saying the decision rerun runs as a fresh content-verify dispatch, only if it does not already say so.
- Rejected: let a hand rerun accept a failed record (opens a path around dispatch evidence).

Proposed leaf: copy-decision-rerun (blocked-by none). No external operation.

## 3. network-spread (#530, #536, #537)

Destination: sibling satellite sites in one network do not share an about title, and the design lane's network plan asks for per-site variety in brand lockup and header pinning, with package chrome text compared across sites. #530's exact-repeat question answered from run records.

Mechanism check on main:
- #530: the heading floor (`headingRepeatFindings`, verify-network.ts:1441-1476) was in the network's release 521ffe4a (ancestor check 2026-11-03). Template headings like "What we cover" are in no current template; sameness-contracts' writer-part-lists (8d3af2bd2d, 2026-11-03) landed after that release. Why exact repeats did not fire is open; the consumer checkout exists locally (MDConsultingNY/Dr. V Wellness), a fact agent is reading its run records.
- #536: network-plan.md rule 4 (no shared direction or per-kind idea, text only), rule 5 (nav variety). check-homepage-directions.ts compares normalized text only (:49, :107-133). Nothing asks for lockup or header-pinning variety; the variety judge (test-audit-design-impeccable rendered-satellite-variety.md:61-72) compares shells, logos, composition, type, colour, imagery, no footer text; no code compares package-authored chrome text across sites.
- #537: `about` is not a record kind (generate-sitemap.ts:199); display title falls back to `titleize(rawSlug)` (:216-218, :658-666); slug pool per file is deduplicated but no cross-site uniqueness or pool-size-vs-site-count check for about (pool-smell.ts:117-158; build-pools.ts:1079-1083 checks need per site = 1).

Forks:
F3.1 About titles: pick a title that is not the titleized slug. Pick: draw the about display title from a per-network pool sized to the site count, unique across sites, refused at plan time when too small (same rule build-pools uses for counts). Rejected: widen the slug pool only (titles still slug-shaped; slugs like /about are fine to repeat). Pitfall: seeded draws read pool bytes by geography key (LESSONS 2026-10-24); a new pool must not shift sibling draws: removed by adding the pool as a new key read only by the about title step. Re-recording fixtures may be needed: question for the chart.
F3.2 Design convergence: pick: add network-plan rule lines requiring lockup type (integrated vs icon+wordmark) and header pinning (sticky vs static) to vary across the network, checked deterministically in check-homepage-directions.ts as declared fields per site (not prose). Rejected: a model judge only (did not catch it). Pitfall: forcing variety on a 2-site network; rule applies at network size >= 3 with at least two values each.
F3.3 Package chrome text: pick: extend the existing cross-site exact-sentence floor to read package chrome strings (footer lines) as peer text. Rejected: new checker.
F3.4 #530 uncovered part: wait for the run-record read; if the floor ran and found nothing, that is a bug with a red-first case; if the headings arrived after content-verify (design or hand edit), the fix is that later lanes get the same floor.
F3.5 about-idea formula: rule 4 compares ideas as text; pick: leave (sameness-contracts landed per-site section intents); recorded only.

Split: probably two leaves (about-title-pool; directions-variety-fields) plus one depending on F3.4. Chart may split by surface; one destination is fine.

## 4. content-unit-change (#516)

Destination: after content phases close, write-content retires or adds a single unit without making every other unit's outcome stale.

Mechanism check on main: holds. init-manifest.md:67-72 rewrite mode leaves `units[]` unchanged; extract-unit-specs.md:101-107 halts REWRITE_UNIT_UNKNOWN; `requestIdFor` (.claude/skills/_shared/scripts/unit-outcomes.ts:134-152) hashes blueprint, output_dir and units minus status, so any add or retire changes every request id and old records go non-live (:170-185, :656-683). Affects every website blueprint using write-content prep (ecommerce, national, local).

Forks:
F4.1 Outcome identity: pick: key outcome records per unit (request id from blueprint, output_dir and the unit's own entry), so adding or retiring one unit leaves others live. Cost: a store migration; lesson 2026-10-18 lines 20-21 (store never deletes, idempotent per attempt) apply. Rejected: special "add/retire" route that rewrites the store (second writer).
F4.2 Route: pick: rewrite mode accepts `add` and `retire` unit ids (spec, manifest, batch assignment, internal-links cleanup), then a write-batch dispatch for added units only.
Pitfall: the 119 "pending" hashes (review edits after write-batch) are a separate, unverified defect; recorded only until shown.
Size: larger design, real store risk. A's view: chart it, one or two leaves, after the satellite charts.

## Order

stale-dispatch-close, copy-bound-accept (both block live networks with no workaround), network-spread, content-unit-change.

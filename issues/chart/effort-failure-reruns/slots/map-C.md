# Territory map: effort-failure-reruns (slot C)

Date: 2026-10-21. Evidence tiers: operator = intake/operator notes, practitioner = experienced judgment, better-than-training = inspected live code/docs (path:line), model-knowledge = general knowledge not verified in this repo.

## Suspected cause: confirmed

F1. The reporter's cause is correct. Admission filters open failures to `status: mismatch` on pinned skills, then admits only when the set of failures the invocation does **not** rerun is empty, i.e. the spawn must match every open failure (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:99-109`). The per-failure matcher requires the same normalized handoff path when both sides carry one (`verification-gate-failure.ts:126-144`). One rerun carries one handoff, so with 2+ mismatch entries on different handoffs at least one entry is always unmatched and every rerun is blocked. Evidence: better-than-training, paths above, 2026-10-21.

F2. The intake claim "no script clears an entry except a clean rerun" is right for these entries, with one nuance. `effort-evidence-reconcile.ts` can clear a failure, but only its own `dispatch_id` and only for targets with an open pending-inline or deferred-progression entry (`.claude/hooks/scripts/effort-evidence-reconcile.ts:5-15`). A mismatch defers nothing (design: `issues/closed/opus-effort-tiers/effort-dispatch-guard/design.md:89`), so mismatch entries are not reconcile targets. The hand edit was the only recovery. Evidence: better-than-training.

F3. The uninspected `handoff_path: null` case does not deadlock by itself. Both matchers skip the handoff check when the failure stored no path, so any same-skill, same-phase rerun matches it at admission (`verification-gate-failure.ts:137-141`) and clears it when verified (`.claude/hooks/posttool/skill-completion.ts:839`). Side effect, pre-existing: a null-path failure sitting next to a pathed failure for the same skill/phase is also matched and cleared by the pathed rerun, without its own work being rerun. Evidence: better-than-training.

## After admission: does the admitted rerun actually clear, and does the phase then close?

F4. Clearing works for the reported shape, one entry at a time. A guarded `verified` record calls `clearMatchingEffortFailures`, which clears its own dispatch id plus any failure with the same skill, phase, and handoff path (`skill-completion.ts:828-841,917-919`). `clearEffortFailure` also deletes the entry's triage problem and any acceptance (`.claude/hooks/infrastructure/hook-state-tracking.ts:1419-1433`). Existing tests cover clearing only the matched entry and clearing under a new dispatch id (`.claude/hooks/tests/effort-failures.test.ts:571-595`). Evidence: better-than-training.

F5. Phase close then works with no change to `advance-phase.ts`. `pendingRefusals` refuses per remaining `effort_failures` entry in the closing phase (`.claude/workflow/scripts/advance-phase.ts:691-698`, enforced at `:844-847`). It is per-entry, not all-or-nothing beyond emptiness, so clearing the entries serially drains the refusal. The fix does not move the refusal one step later, provided every entry is rerun. Evidence: better-than-training.

F6. One real admission/clearing divergence exists. Admission compares handoff paths after `normalizeRepoRelative` on both sides (`verification-gate-failure.ts:140`); clearing compares raw strings (`skill-completion.ts:839`). A failure stored as `/.spec/h/a.md` whose rerun dispatch stores `.spec/h/a.md` is admitted but not cleared (the rerun has a new dispatch id, so the own-id clear at `skill-completion.ts:830` does not save it). The entry would survive every verified rerun. Path forms reach storage from several writers with different inputs (`dispatch.handoff_path` at `skill-completion.ts:910-913`, raw args path at `.claude/hooks/pretool/pretool-skill.ts:172-178`, persisted record path in reconcile), so mixed forms are plausible. Evidence: better-than-training for the divergence; practitioner for plausibility of mixed forms in live state.

F7. A second, narrower divergence: clearing runs only on `record.status === 'verified'` (`skill-completion.ts:917`), while progression eligibility and the reconcile script both also accept `no-model-request` (`skill-completion.ts:367`; reconcile header and branches). A rerun of a script-lane skill that makes no model request progresses but does not clear the old mismatch through this path. Evidence: better-than-training. Relevance to #324 (forked batch workers) is low.

## Forks

### D1. Admission quantifier: match-all vs match-any vs coarser matcher

- O1. Admit when the invocation reruns **at least one** open pinned mismatch (`entries.some(isEffortFailureRerun)`); all other spawns stay blocked with the full list.
- O2. Keep match-all but coarsen the matcher to skill+phase (drop handoff), mirroring the gate-finding rerun matcher in the same file (`verification-gate-failure.ts:42-52`).
- O3. Add a supported operator clear command for `effort_failures` entries.
- O4. Scope the veto: only block spawns in the same skill/phase as an open failure.

Pick: O1. It is the smallest change (about three lines) and it matches the original design intent, which is per-entry: "blocked while any effort failure exists, unless it is a re-run of the failed dispatch's skill and phase (and handoff path, when present)" and "a verified record for that re-run clears only the failure it retried" (`design.md:102-104`; keyed-per-dispatch clearing at `design.md:171`). Cost: a rerun for failure A is admitted while failure B (even a different skill) is still open. What that could invite later: work from A's verified rerun progresses while B's bad-effort work is still unretried. That is contained, because B's own completion never progressed (`effortEligible` false on mismatch, `skill-completion.ts:367`) and `advance-phase` still refuses to close until B is cleared (F5). Also note the blocked message already lists all entries rather than only unmatched ones (`verification-gate-failure.ts:111-118`); under O1 a blocked spawn by definition matched none, so the message becomes exact with no edit.

Rejected: O2 because a fresh dispatch of the same skill on a brand-new handoff in the same phase would pass the veto and produce new work while failures stand; handoff precision is what stops unrelated same-skill invocations from bypassing. O3 because clearing without verified evidence removes the pin guarantee; an emergency escape hatch, if wanted, is a separate chart. O4 because it weakens the global veto the design chose (`design.md:101-102`) and invites later phases to build on unverified-effort output. Evidence: better-than-training for design intent and code behavior; practitioner for the containment argument.

### D2. Align the clearing matcher with the admission matcher (path normalization)

- O1. Quantifier fix only (D1/O1), leave clearing as raw string equality.
- O2. In `effortFailureRerunMatch`, compare `normalizeRepoRelative` on both paths when both are non-null, keeping the current null behavior in clearing (a null rerun path does not clear a pathed failure).

Pick: O2. Cost: about two lines plus one regression test (failure stored with leading-slash form, dispatch storing the plain form, verified rerun under a new dispatch id must clear). It removes the one known way an admitted, verified rerun silently fails to clear (F6), which is exactly the "refusal moves one step later" failure mode. Keeping clearing's null behavior strict avoids the opposite risk: admission treats a null invocation handoff path as a match (`verification-gate-failure.ts:137-141`), and copying that into clearing would let one path-less verified run clear every same-skill/phase entry at once. Rejected: O1 because it leaves a divergence between two matchers that must agree for recovery to terminate. A single shared predicate for both call sites would remove the class entirely, but the two sites legitimately differ on null handling today, so sharing is a bigger decision than this leaf needs; see Q1. Evidence: better-than-training (F6), practitioner for the null-risk trade-off.

### D3. Slot-rendered reruns (invoked skill is a meta slot, worker named in the handoff)

- O1. Leave the effort matcher keyed on `invocation.skillName` only (`verification-gate-failure.ts:127-130`).
- O2. Add the handoff's declared skill as a candidate, as the gate/checker matcher already does in the same file (`verification-gate-failure.ts:46-50`, added for a prior live deadlock), and align the failure writer/clearer identities accordingly.

Pick: O1 for this leaf, with Q2 asked before implementation. Reason: in the reported run the block message named the worker skill `write-satellite-batch` (INTAKE, operator tier), and that message is built from `failure.skill` (`verification-gate-failure.ts:113-115`), so those failures stored the worker skill and a direct Skill rerun of that skill is the recovery path D1/O1 opens. But the risk is real in general: the completion writer stores `dispatch.skill` (`skill-completion.ts:911`), the test suite shows a slot dispatch storing the slot name (`meta-batch-slot-7`) as the failure skill (`.claude/hooks/tests/effort-failures.test.ts`, "slot dispatch releases the slot on a mismatch branch"), and the effort admission matcher has no declared-skill candidate. A slot-rendered rerun through a different slot number, or a worker-named failure rerun through any slot, would not match even after D1. Fixing that properly means deciding which identity (slot or worker) failures store, which touches the pin filter (`verification-gate-failure.ts:101-102`), block messages, and clearing. That is a separate fork from #324's quantifier bug and should not ride along without evidence of the live dispatch shape. Evidence: better-than-training for code facts; operator (intake message text) for the reported run's stored skill.

### D4. `no-model-request` clearing (F7)

- O1. Leave as is.
- O2. Clear matching failures on `no-model-request` as well as `verified`, aligning `skill-completion.ts:917` with progression eligibility and reconcile.

Pick: O1 for this leaf. It is a genuine inconsistency, but it is not the #324 deadlock (forked workers produce verified/mismatch, and the destination is scoped to mismatch reruns on different handoffs). Changing which statuses clear a hard break deserves its own evidence about script-lane pinned skills. Cost of deferring: a script-lane rerun must be repeated once it makes a model request, or cleared via reconcile. Evidence: better-than-training (F7), practitioner for deferral.

## Pitfalls over the work's lifetime

R1. Regression to coarse admission. A future editor "simplifying" the matcher to skill+phase reopens the bypass O2 creates. Removal: the leaf's tests must include "same skill/phase, third handoff named by no failure, still blocked".

R2. Matcher drift. Admission and clearing are two hand-written predicates that must agree on skill, phase, and path; F6 is one instance of drift. Removal within this leaf: D2/O2 plus a test that exercises admission-then-clear with mismatched path forms. Full removal (one shared predicate) is deferred per Q1.

R3. The gate and checker layers in the same rule still use match-all and return before the effort block is reached (`verification-gate-failure.ts:54-94`). Their matcher is coarse (skill+phase), so the same unsatisfiable shape does not arise there today, but an effort rerun can still be refused earlier by an unrelated open gate finding. Removal: none in this leaf; leaf tests should isolate effort failures, and live recovery order (gate rerun first) is existing behavior. Evidence: better-than-training.

R4. Test blindness. The existing suite covers two concurrent failures only for an unrelated spawn (`.claude/hooks/tests/effort-failures.test.ts:242-255`) and rerun admission only with a single failure (`:264-269`). Without a multi-handoff rerun-admission test, the exact #324 shape can regress silently. Removal: tests listed under Q3's contract below.

R5. Entries whose skill is later unpinned or deleted are ignored at admission (`verification-gate-failure.ts:101-102`; tests at `effort-failures.test.ts:336-360`) but still refuse phase close, since `pendingRefusals` has no pin filter (`advance-phase.ts:691-698`). Pre-existing asymmetry, not #324. A rerun still clears them (`clearMatchingEffortFailures` has no pin filter), so a recovery path exists. No action in this leaf.

## Questions

Q1. Should the two matchers become one shared predicate (for example exported from hook-state, which both files already import), accepting that null-path semantics must then be decided once? My recommendation: not in this leaf. D2/O2 plus tests remove the harmful divergence; merging forces the null decision in Q4 and widens the diff.

Q2. (Not obvious from the intake.) Were the 9 satellite reruns dispatched as direct `Skill(write-satellite-batch)` calls, or through `meta-batch-slot-N` skills rendering that worker? And in current code, does a slot dispatch's failure store the slot name or the worker name in the deployment that produced #324? If reruns ever travel through slots, D3/O1 leaves a live deadlock of the same shape even after this fix. Evidence needed: one live `effort_failures` entry plus the rerun invocation shape. This is the question an experienced practitioner asks first, because the same file already carries a scar from exactly this: the checker-complaint matcher needed the handoff's declared skill after "live-replay run 8 deadlock" (`verification-gate-failure.ts:12-16,46-50`).

Q3. Leaf contract checks I would require: (a) two pinned mismatches, same skill/phase, different handoffs: rerun of each admitted, unrelated spawn blocked listing both, same-skill third handoff blocked, wrong phase blocked; (b) two mismatches on different skills: rerun of one admitted; (c) verified rerun clears only its own of the two entries (extend `effort-failures.test.ts:571-595` shape to same-skill different-handoff, both mismatch); (d) clearing with mismatched path forms per D2; (e) `pendingRefusals` names the remaining entry after one of two clears, and none after both. All are runnable in the existing harness (`rule.run`, `completeDispatch`, exported `pendingRefusals`).

Q4. (Not obvious from the intake.) For a positional (non-handoff) pinned skill, what does the rerun dispatch store as `handoff_path`? Admission admits a path-less rerun against a failure storing raw args (test at `effort-failures.test.ts:278-283`), but clearing needs the dispatch's stored path to string-equal the failure's raw args (`skill-completion.ts:839`). If the dispatch stores empty/null instead, positional mismatches can be rerun forever and never clear. Worth one trace or one test during implementation; if it fails, it is the same deadlock class as #324 and belongs in this leaf.

Q5. Is admitting a rerun for skill A while skill B's failure is open acceptable to the operator, or should admission require matching all failures **of that skill** while ignoring other skills' failures? My pick is plain match-any (D1/O1): the destination says "a rerun named by an open effort failure is admitted", and phase close remains the backstop (F5). A per-skill variant adds a second quantifier with no observed need.

## Bottom line

Suspected cause confirmed (F1). The fix is D1/O1 (match-any admission) plus D2/O2 (normalize paths when clearing), with the Q3 tests. `advance-phase` needs no change (F5). Q2 and Q4 are the two ways the same deadlock could survive this fix; both need one piece of live evidence each, not more design.

# Deliverable excuse (#763)

## Question

1. Where does the accepted-deliverable check go? 1a `evaluateVerificationDisposition` judges the problems `recordDeliverableOutcome` just wrote with `residueDisposition` accepted-current ("at least one, and all"), then falls through to shared promotion and the normal result. 1b a third excuse in `completeDispatchResult`.
2. What does a deliverable acceptance stay tied to? 2a `recordDeliverableOutcome` sets the existing `bindings.artifacts` (sha of a failing file that exists) and `bindings.attempt`; a missing file gets no binding. 2b keep the opaque id only.

### Carries

Signposts Taken 4a, 5a, 6a (forks/signposts.md). Lock decision-792 item 3 (issues/chart/repair-loop-closure/forks/decision-792.md): an operator acceptance still voids when its bound artifact changes.

## Findings

- Merged notes: ../slots/forks-merged.md; rebuttals ../slots/forks-rebuttal-B.md, ../slots/forks-rebuttal-D.md; maps ../slots/map-A.md, map-B.md, map-D.md.
- better-than-training, main 4e5832fe2c, 2026-11-20: `evaluateVerificationDisposition` (`.claude/hooks/posttool/posttool-core.ts`) returns `blocked` on `!passed` with no acceptance read; shared promotion sits after that return, so an excuse in `completeDispatchResult` cannot reach it (A,B,D). `residueExcused` and `gateExcused` in `.claude/hooks/posttool/skill-completion.ts` already use "length > 0 && every accepted-current" (A,D). `openDeliverableProblems` testing `status !== 'accepted'` is not a defect: `residueDisposition` never returns accepted with current false (A,B,D).
- `recordDeliverableOutcome` (`.claude/hooks/infrastructure/deliverable-verification.ts`) sets no `bindings`; `deliverableFindingId` hashes gate, window and path only; `artifactCurrent` returns true for the synthetic `checker:` location, so changed bytes never void an acceptance (B,D). `applyTriageProblems` (`hook-state-core.ts`) replaces the problem with the new one and keeps the answer; `residueDisposition` voids when `problem.bindings` hashes differently from `acceptance.bindings_sha` or `bindingsCurrent` fails (A verified, D P1). A same-window re-admission keeps the id (B F1); `attemptCurrent` compares handoff id and `inputs_sha`, so an identical rerun keeps its answer (D P2).
- `residue-triage.md` "Recording answers": the printed recheck is the close; bare `advance-phase.ts --from` runs no promotion (D F2). B F2: do not assert that advance can never commit; assert the recheck freezes, commits and promotes this dispatch.
- Seed's own failure path `/website//src/pages/thank-you.astro` is the false failure #762/#775 remove in assembly-finalize; no consumed output either way (D R3).

## Taken

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a. Reason: the one reader that never asks; live hook and every recheck replay share it; no new acceptance path (signpost 4a). Rejected 1b: cannot reach promotion. Rejected: the `advance-phase.ts --from` workaround (skips freeze, commit, promotion); recording `failure_evidence` for VERIFICATION_FAILED (wider, still blocks); a shared excuse wrapper (`residueDisposition` is the rule).
- 2a. Reason: once 1a lets an acceptance commit and promote, a rewritten still-failing file must need a fresh answer; the void-on-binding mechanism exists and lock decision-792 item 3 keeps it. Rejected 2b: a changed placeholder file inherits approval and is committed. Rejected hashing reason text: wording changes would void answers. B and D agree (D withdrew 2b).
- Binding avoidance mechanisms: still blocked for a failed verification with zero recorded problems, a mix of accepted and open, a new failing path, an unrun (`unknown`) check, a re-entered phase, and changed bytes of an accepted existing file; an identical rerun of the same attempt keeps its answer; old acceptances on existing files void once (6a, fail loud).

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]1, ../slots/final-check-D.md K1 to K3): every deliverable problem carries `bindings`, with `bindings.attempt` always and `bindings.artifacts` holding the repo-relative path of the regular file the verification scan actually read (under an output root or a promoted root) with its sha, or `{}` when no regular file exists (a directory counts as none); so deleting an accepted file voids the answer (K2, B) and a placeholder found under an output root binds a path that resolves (K1). The binding is computed in one place from the verification result, so the completion and checkpoint Approve (`deliverableRefusal`) store the same object and an excused completion at a checkpoint phase with shared output is approved with no second answer (K3). The avoidance line "old acceptances on existing files void once" becomes "every deliverable acceptance recorded before this leaf voids once" (D K2).

Correction, A's, 2026-11-20, after leaf review (../slots/leaf-review-B.md F1 to F3, ../slots/leaf-review-D.md A1 to A5): cut from the 20:0x correction's K3 line: "an excused completion at a checkpoint phase with shared output is approved with no second answer" now holds only for an accepted missing file; for an accepted existing file that promotion moved to the shared root the binding changes and Approve asks once more. Landing: cost of 2a stated in the leaf's criterion 4; no promoted-path remap in `residue-triage.ts` (removing over adding). `bindings.attempt` is `{ path, id, inputs_sha }` as `attemptCurrent` reads it, without manifest, evaluator or unit artifacts. The excused result carries no `verification`, so `skill-completion.ts` is unchanged. The excuse never overrides a shared-promotion failure. Standing dissent: B (an identical re-admitted handoff in the same phase entry inherits the answer).

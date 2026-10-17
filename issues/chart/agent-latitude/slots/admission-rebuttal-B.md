# Admission rebuttal B

2026-10-16. Disagreements and changed positions only. Evidence below is inspected repository code, not a runtime proof.

## F1. Difference 1: keep B's receiving-contract boundary

I keep presence, types, enums and action selectors at the receiving argument boundary, with file existence/content checked by the reader before the first real change. I reject both a runtime union of internal subroutine inputs and C's removal of all argument checks from admission. The action selector can determine the authorized operation, so parsing JSON and checking identity alone is insufficient. Current enum validation is `.claude/hooks/validation/validate-handoff-schema.ts:972`; the runtime union is `:1319`.

A's existence check does not remove the need to inspect write order. `validatePathInput` at `:858-879` checks path existence and, when declared, readability/nonempty bytes. It does not establish that the file's contents satisfy the owning parser. A file can exist at admission and still fail a later load after an earlier write. The pre-mutation ordering requirement applies under A's option too.

**Change wanted:** retain B's option. Replace “Not needed for existence if A's option holds” with “All options require outside-input parsing before the first real change. A additionally checks path existence at admission.” Scope deletion of availability checks to migrated boundaries. If a receiver cannot yet establish that ordering, retain the old check there until it can. Do not describe admission existence as a substitute for that proof.

## F2. Difference 2: keep the completion script gate

I keep A/B's completion-run check on saved bytes. A fixed success line is another worker claim. It neither proves the command ran nor binds its result to the saved file. The next reader's parser protects consumption, but does not make prep's completion claim true when prep finishes with invalid chrome.

The existing completion path already executes route-bound gates before verified progression (`.claude/hooks/posttool/skill-completion.ts:278,302`). Its runner binds input arguments at `:1030`, executes the script at `:1455`, and fails nonzero results at `:1462`. Reuse that runner and the shared parser. No fixed success token is needed.

**Change wanted:** reject C's fixed-line completion criterion. Also remove “so the agent fixes it in its own session” from the A/B option. My proposal runs the writing check before finishing, but a loader rejection must follow the settled failure/repair-owner rule. Same-session execution does not grant a new automatic repair allowance. The current hook records failure rather than repairing the file (`skill-completion.ts:288-293`).

## F3. Difference 3: withdraw the new clear command and prefer removal

I change my position to A's removal of the duplicate `pending-halt` gate, subject to functional proof of the remaining failure-state protection. The new evidence answers the condition in my original retirement path: missing-input HALT already becomes failure evidence (`.claude/hooks/posttool/skill-completion.ts:271-293`), and ordinary phase closure refuses an unexcused failed record (`.claude/workflow/scripts/advance-phase.ts:758-761`). Adding another scoped resolution command would retain a second state mechanism for the same failed attempt.

C's success-clears-halt proposal cannot resolve the live block: `.claude/hooks/infrastructure/enforcement/rules/pending-halt.ts:24-38` blocks the retry before it starts. Expiry only changes `getPendingHalt` (`hook-state-gates.ts:63-67`), while `advance-phase.ts:600` reads the stored halt directly. Time is not resolution evidence.

**Change wanted:** mark B as joining A on removing the gate, its duplicate advance refusal and obsolete clearing instructions. Keep missing-input diagnosis and its failed attempt record. Before deleting the gate, require execution cases proving that:

- A missing-input failure prevents completion and phase advance, including automatic completion, explicit advance, batch closure and repairs-gate closure where applicable.
- A different skill's success cannot supersede the failed attempt or satisfy its missing output. A legitimate matching successful attempt can resolve it through existing checked state transitions.
- An authorized input-gathering dispatch can run without erasing the failed attempt. Approval, target and active-phase protections still apply.

The cited ordinary-phase refusal is inside `if (!needsGate && !needsManifest)` (`advance-phase.ts:749`). It is evidence for removal, not proof that every closing path already provides equivalent protection. The candidate must prove the batch/gate paths separately. Removal must not introduce automatic redispatch or turn “a retry can fail again” into permission to retry indefinitely.

## F4. Correct the attribution and scope of retry claims

The merge attributes “no numeric cap exists” to A/B. My notes identified that the inspected declaration did not prove enforcement and asked the leaf to locate the owner. A supplies the additional source inspection. Attribute that finding to A, with B accepting that the cited sources do not establish a cap. Do not reopen the value as an unconstrained question: the carried file-shapes decision already says one retry. The remaining question is where that requirement is enforced and how the same budget survives gate/dispatch IDs.

Also narrow “There is no automatic retry anywhere.” The cited completion hook does not schedule a generic retry, but `.claude/workflow/orchestrator/parallel.md:118-119` explicitly directs unfinished units into another round and failed units into the repair lane. That is distinct from prohibited generic loader recovery.

**Change wanted:** say “Completion does not schedule generic loader recovery. Existing continuation and findings-driven repair lanes remain, with one shared retry budget for the carried repair case.” Remove or constrain C's “ordinary judgment” redispatch exception: it cannot authorize automatic producer replay after a loader stop. Diagnosis and a deliberately authorized repair are separate from automatic recovery.

## F5. Correct report acceptance and the action-pin citation

PARTIAL with residue is a valid failure report, not an accepted result permitting progression. The merged open question should not leave this undecided: `.claude/hooks/posttool/skill-completion.ts:253-258` treats residue as failure evidence and `:302` requires no failure evidence to proceed. Record it as a completed attempt with unresolved work, not successful acceptance. Its cause remains a reviewer judgment.

The merged `deploy_action` citation at `validate-handoff-schema.ts:1321-1336` currently points to manifest selection/flattening, not the enum check. Use `:972-975` for enum enforcement and retain the route-specific declaration/test references for the actual pin. Removing the flatten must preserve the receiving route's pin rather than accidentally broadening it to the skill-wide action set.

## F6. Missing argument contracts must not silently bypass checks

I support A's refusal when a required receiving contract cannot load. “Manifest-definition integrity moves to repository verification” does not mean runtime may silently proceed without the parser it needs. Today `validateManifestInputs` returns on a missing manifest at `.claude/hooks/validation/validate-handoff-schema.ts:1752` and catches validation errors with a warning at `:1764-1765`.

**Change wanted:** remove “A only” from Difference 6. Record A/B agreement that inability to load or run a required receiving contract is a named ordinary failure. Static checks can validate code-owned declarations, but cannot turn an unavailable runtime parser into permission to proceed.

# Slot B leaf contract review

Reviewed 2026-10-28 against HEAD `40c05265913148e5ca1def5cd860993eb31f0d47`. References to brief/design below mean the draft files under the scratchpad directory named in `leaf-review-brief-B.md`. These are contract corrections, not renewed dissent on Taken picks. Evidence is current source inspection.

## draft-handoff-identity

### DHI1 · The assumed existing refusal does not cover the affected input

**Line:** `brief.md:14`, criterion 2; `design.md:32`, state relied on.

**Why:** `resolveImmediateEntry` accepts a nonempty phase-input path and records it RESOLVED even with `[project]` embedded in it. The validator's `validateNoFillInputValue` does not reject embedded project tokens either. Its subroutine-output placeholder check concerns declared outputs, not `inputs.analytics_config_path`. The strategy-path refusal exists, but this analytics input does not get that protection. Leaving a token alone therefore does not deliver the required refusal. This must be an explicit resolver-owned change rather than an assumed existing guarantee.

**Evidence:** `.claude/hooks/infrastructure/handoff-resolver.ts`, `resolveImmediateEntry`, `hasValue`, `interpolateStrategyPathValue`; `.claude/hooks/validation/validate-handoff-schema.ts`, `validateNoFillInputValue`, `validateManifestInput`, `validateSubroutineOutputParity`. Inspected 2026-10-28.

**Exact replacement for criterion 2:**

> With no project source, `[project]` remains in the dependent path and the resolver reports that input unresolved, naming the input and missing project placeholder. The draft is not reported RESOLVED and contains no scope- or blueprint-derived project segment.

**Exact replacement for the first two sentences of design line 32:**

> State relied on: `resolveImmediateEntry` currently accepts nonempty phase-input paths without checking embedded project placeholders. This leaf adds unresolved-project reporting inside the resolver, using its existing report structure, so a dependent path cannot be marked RESOLVED while its project placeholder remains. The validator's declared-output placeholder check is unchanged and is not relied on to reject a templated analytics input.

### DHI2 · Omitting the workspace flag must not imply deleting an existing input

**Line:** `brief.md:17`, criterion 5.

**Why:** “writes no inputs.workspace” conflicts with the producer's existing merge behavior when the supplied handoff already contains that field. Taken rejects synthesizing a workspace without the flag. It does not instruct the resolver to remove an existing true value.

**Evidence:** `.claude/hooks/infrastructure/handoff-resolver.ts`, `createDraftHandoff`, which preserves existing inputs. Inspected 2026-10-28.

**Exact replacement:**

> A draft whose existing handoff carries a different `inputs.workspace` than `--workspace` is refused with both values named. Without `--workspace`, the resolver does not synthesize `inputs.workspace` and preserves an existing supplied value.

## forms-empty-map

No disagreement.

## context-page-cut

No disagreement. The draft now states Taken's accepted fit-time refusal explicitly.

## blueprint-identity-progression

### BIP1 · The helper's stated guarantees are false, and absence needs consumer-specific handling

**Line:** `design.md:29`, state relied on.

**Why:** `sameBlueprintIdentity` takes strings and immediately returns true for equal strings, including equal unresolvable names. It does not take null refs and reject them. Also, residue replacement currently compares optional blueprint fields with strict equality, so two absent fields compare equal. Blanket missing-blueprint rejection would change that existing behavior outside the requested identity equivalence fix.

**Evidence:** `.claude/hooks/infrastructure/blueprint-resolution.ts`, `sameBlueprintIdentity`; `.claude/hooks/infrastructure/residue-triage.ts`, `hardBreakReplaced`'s cross-window comparison; `.claude/workflow/scripts/advance-phase.ts`, `blueprintPhaseRecords`. Inspected 2026-10-28.

**Exact replacement for design line 29:**

> State relied on: `sameBlueprintIdentity` accepts equal string refs directly; otherwise it resolves both refs and compares their file paths. Its parameters are strings. Blueprint-mode phase selection must not match a missing blueprint. In residue replacement, preserve existing equality when both blueprint fields are absent, reject a one-sided absence, and use the shared helper when both are strings. Bare-name resolution uses the active workspace already established by the caller or fixture.

**Exact additional done-criterion:**

> Residue replacement preserves its existing behavior when both handoffs omit blueprint, and a defined blueprint does not match an absent one.

## ended-child-terminal

### ECT1 · The required failed-terminal proof cannot be represented on the owned surfaces

**Line:** `design.md:28`, owned surfaces; `design.md:30`, recovered-child proof requirement.

**Why:** The design requires a recovered-child proof naming the new ended shape. `RecoveredChildProof.terminal` permits only `handback` or `final-reply` and is declared in a file the leaf does not own. Changing only transcript inspection and the replay judge cannot produce the required typed proof.

**Evidence:** `.claude/hooks/infrastructure/hook-state-core.ts`, `RecoveredChildProof`; `.claude/hooks/infrastructure/effort-evidence.ts`, `EffortEvidenceRecord.recovered_children`; `.claude/hooks/scripts/recheck-completion.ts`, `proveAbsentChildTerminal`. Inspected 2026-10-28.

**Exact addition to owned surfaces:**

> `.claude/hooks/infrastructure/hook-state-core.ts`, limited to extending `RecoveredChildProof.terminal` with a distinct failed-terminal child value. Existing successful worker-terminal evidence remains unchanged.

### ECT2 · A retained child's earlier transcript ending must not supersede a newer start

**Line:** `design.md:30`, retained-child recovery behavior; `brief.md:15`, blocking cases.

**Why:** The new fallback applies to retained entries whose latest ledger event is a start. A transcript ending before that start can otherwise satisfy the proposed timestamp rule merely because both timestamps precede the worker stop. Today that retained child blocks. The draft must distinguish a recoverable missing terminal event from a later execution that has not ended. This does not challenge Taken's stop-reason set.

**Evidence:** `.claude/hooks/infrastructure/hook-state-tracking.ts`, `evaluateAgentStopBefore`, which examines the child's latest event before the worker stop; `noStartAfterStop`, which establishes the existing restart protection for recorded worker stops. `.claude/hooks/scripts/recheck-completion.ts`, `proveAbsentChildTerminal`, currently has only the upper timestamp bound because it handles absent children. Inspected 2026-10-28.

**Exact additional done-criterion:**

> A retained child remains blocking when a recorded start before the worker stop follows the transcript ending offered as terminal proof. Recovery must not use an ending from the child's earlier execution.

**Exact addition to design line 30:**

> For retained children, reconcile the candidate transcript ending with the recorded child event order. A subsequent start invalidates an earlier ending as recovery proof. Preserve the existing open-descendant and strictly-before-worker-stop checks.

## slot-claim-liveness

### SCL1 · The owned completion helper is not the posttool entry point

**Line:** `design.md:27`, owned surfaces; `brief.md:15`, criterion 3.

**Why:** `posttool-skill.main` performs capture, skill lookup, receipt binding and held-stop handling before calling `completeDispatch`. It also has forked-receipt and inline-deferral paths that exit without calling that helper. Moving release to the beginning of `skill-completion.ts` cannot make it happen before those paths or their failures.

**Evidence:** `.claude/hooks/posttool/posttool-skill.ts`, `main`; `.claude/hooks/posttool/skill-completion.ts`, `completeDispatchResult`, `finalizeDispatchRecord`. Inspected 2026-10-28.

**Exact replacement for the posttool portion of owned surfaces:**

> `.claude/hooks/posttool/posttool-skill.ts`, to release an attributed slot call before receipt binding, inline deferral or completion processing; `.claude/hooks/posttool/skill-completion.ts`, to remove or identity-check its later release. The early release uses the hook's session, invoked slot and tool-use identity, not successful dispatch lookup or completion verification.

**Exact replacement for criterion 3:**

> A PostToolUse run for an attributed slot call releases that call's claim before receipt binding, inline deferral or completion processing, including when those later steps fail or return without completing the dispatch.

### SCL2 · A claim-only collision lacks the original caller's transcript location

**Line:** `design.md:29`, state relied on and transcript scan; `design.md:27`, owned surfaces.

**Why:** Claims store session, slot, handoff, tool-use ID and time, but no caller transcript or agent attribution. The existing denied-dispatch reader derives the correct transcript from the original dispatch's caller fields. Interrupted admission can leave no dispatch. The incoming claimant may be a different caller within the session, so its transcript is not necessarily where the old call's result lives. The implementer needs a specified source for that location.

**Evidence:** `.claude/hooks/infrastructure/hook-state-core.ts`, `SlotDispatch`; `.claude/hooks/infrastructure/hook-state-tracking.ts`, `claimSlotDispatch`, `callingTranscriptPath`; `.claude/hooks/pretool/pretool-skill.ts`, `runAdmission`'s caller attribution and claim call. Inspected 2026-10-28.

**Exact addition to owned surfaces:**

> `.claude/hooks/infrastructure/hook-state-core.ts`, limited to the claim's original caller-transcript attribution.

**Exact addition to design line 29:**

> Persist the original caller's transcript attribution with the claim at admission, including before a dispatch record exists. Collision lookup uses that original caller's transcript and matches the claim's session and tool-use ID. Do not assume the new claimant's transcript contains the old result. Existing claims for which the original result cannot be located retain today's held/TTL behavior.

### SCL3 · Proof collected outside the lock must be tied to the claim replaced inside it

**Line:** `design.md:29`, “the transcript read happens ... never inside the strict hook-state lock.”

**Why:** Between reading a collision and acquiring the mutation lock, another hook can replace that claim. Result evidence for the old call must not authorize deleting the newer call. Identity-checking release alone does not protect this separate replacement path.

**Evidence:** `.claude/hooks/infrastructure/hook-state-tracking.ts`, `claimSlotDispatch`; `.claude/hooks/infrastructure/hook-state-core.ts`, `mutateHookStateStrict`, which rereads state after lock acquisition. Inspected 2026-10-28.

**Exact addition to design line 29:**

> After scanning outside the lock, the strict claim mutation revalidates that the current collision is the same claim for which result evidence was collected. If it changed, that evidence cannot authorize replacement. Result lookup and release both retain exact call attribution.

**Exact additional done-criterion:**

> When a claim is replaced between collision inspection and the claim mutation, evidence collected for the older call cannot remove the newer claim.

# Territory map: seo-fix-call (slot C)

Destination: `seo-fix-call` in the three website callers invokes `website/technical-seo-fix` in the caller's own workspace. Either the callee runs and the caller returns to its call phase, or the protocol states how a same-workspace callee is handled. [E1]

Core fact: the call frame was never the thing keeping the caller alive. Cross-workspace calls work because the caller and callee have separate per-workspace state files, and activation only flips which one is live. Same-workspace, both sides share one state file and one hook-state file, so entering the callee destroys the caller in place. [E3, E4, E6]

## Material forks

### D1: Real same-workspace call, or refuse and redirect

- **O1 Real call (park and restore caller state).** Keeps one copy of the callee, keeps it standalone-runnable, matches how workflow engines treat a call: the child is its own execution instance, the parent waits, then continues. [E10, E11] Cost: new save/restore machinery in the most sensitive state code, for exactly one callee today. Invites: pressure for a call stack later, which the protocol currently forbids. [E3]
- **O2 Refuse same-package calls, inline the callee phases into the three callers.** Removes the problem class with zero new runtime state. Cost: the callee has 5 phases plus its own phase contracts and an extension point [E2]; inlining makes 3 caller copies plus the standalone blueprint, four homes that drift separately. Callers are already 1,600+ line files with duplicated tails, so drift risk is real, not theoretical.
- **O3 Refuse, move `technical-seo-fix` to the `seo` package.** Reuses existing cross-workspace machinery unchanged. Breaks domain fit: the callee is explicitly a website-side consumer workflow, writes website deliverables, records consumption as `workspace: website`, and states it does not modify the SEO workspace. [E2] The `seo` audit blueprint states it keeps diagnosis separate from code changes. [E9] Moving also changes the qualified name every reference and consumer copy uses.
- **O4 Replace the call phase with a non-call phase** (one skill phase, or an extension that inserts the 5 phases once). One phase loses the callee's operator checkpoints at discovery, plan, and finalize. [E2] That is the Direct-mode workaround the operator already used, which lost phase tracking. [E1] Extension-carried phases keep one home, but selection timing is unproven: extensions are selected around blueprint entry, and this need is only known after the audit excursion returns. Not inspected: the extension attach-point boundary predicate. (model-knowledge, flagged as Q6.)
- **Tuple-only restore is not a fifth option.** Declaring `entry_phases: [seo-fix-call]` on the callers and re-entering with `--at` looks cheap, but entry deletes the caller walk's dispatch records, clears its armed gate, resets extension selections, and writes a leaving-walk receipt that marks the caller walk superseded and unfinished. [E6, E7] The receipt does not carry the gate, selections, or full records needed to rebuild the caller. [E7] It only works if a probe proves nothing after the call phase needs those records. Nobody has run that probe.

Pick: O1 if same-package reuse is a capability the framework wants to keep; O2 if the rule becomes "calls are cross-workspace only." Both are defensible. O3 and tuple-only are not.

### D2: Which surface owns the return path

- `hook-state-checkpoint.ts` is the only surface that can move workspace state and hook-state together under the progression lock. [E6] Mechanics belong there, beside `enterBlueprintChecked` and `reconcileChecked`.
- `enter-blueprint.ts` is a thin CLI over that function. [E5] A call/return CLI (flags on it, or a sibling script) should stay equally thin.
- Workspace activation cannot own it. The activation skill only sets the root `workspace:` field, preserves `blueprint_call:`, and must not write blueprint execution state. [E8] Same-workspace, activation is a no-op anyway.
- The blueprints cannot own it. `entry_phases` only changes the start index; it does not stop entry from deleting records. [E6, E12]
- `blueprint-call.md` owns the words: when a frame opens, what step 8 does same-workspace, what abort means. It is orchestrator discipline, not hook enforcement, and D1/O1 should keep it that way unless a leaf decides otherwise. [E3]

### D3: What gets saved for the caller

Tuple (blueprint, phase, index) is what the root frame holds today. [E3] It is not enough same-workspace, because entry also deletes dispatch records and the checkpoint gate and rewrites bindings, selections, and artifact fields in the same operation. [E6] O1 needs the whole workspace orchestrator state parked: `state.md` plus `.hook-state.json`. Open sub-decision: pending handoffs in the shared handoffs folder. Activation already requires no pending handoffs before a workspace switch [E4]; the same-workspace entry should either refuse while caller handoffs are pending or park them too. Refusing is simpler and matches the existing rule.

### D4: Callee state after return or abort

Cross-workspace, abort leaves the callee parked in its own workspace, resumable later. [E3] Same-workspace there is nowhere to park it unless the swap saves the callee side too. Either O1 saves both sides (parity, more machinery) or the protocol states a same-workspace abort discards the callee walk after its receipt (simpler, behavior differs by package layout, which operators will not expect). This must be decided before L1 is planned, not during it.

### D5: Guardrail shape

- Authoring check: `blueprint-call-refs.test.ts` already enumerates every production blueprint and flags unresolved, nested, parallel, and non-manual calls, but has no same-package rule. [E13] The schema cannot express it; it only checks the `package/blueprint` pattern. [E14]
- Runtime check: entry or frame-open refuses when caller package equals callee package (under O2/O3) or when a frame is already open (under any option).
- Gap either way: the refs test enumerates baseline blueprints only. The `journey-strategy-buildout` extension inserts a call phase [E15] that this enumeration does not see. A guardrail leaf must include extension-inserted phases or state why not.
- Under O1 the guardrail flips: same-package calls are allowed only through the supported park/restore path, and hand entries skip it at their own risk. Under O2/O3 the guardrail is what makes the rule stick after the three callers are fixed.

### D6: Restore by phase name, not saved index

The frame stores `caller_phase_index` [E3], but effective phase lists change when extensions insert phases, and entry itself resets selections. [E6] `reconcileChecked` already sets the precedent: remap by phase name, leave history untouched. [E16] Restore should resolve the caller phase by name in the effective list and refuse if the name is gone, which also covers a framework sync landing mid-excursion in a consumer project.

## Practitioner questions

- Q1: Is `technical-seo-fix` needed as a standalone blueprint forever, entered directly on website projects? If yes, O2 keeps two homes for the same work and they will drift. If no, O2 gets cheaper.
- Q2: Must an aborted same-workspace callee be resumable, the way a cross-workspace one is? [E3] This is D4 and it sets L1's size.
- Q3: Does anything after `seo-fix-call` read the caller walk's earlier dispatch records (final receipt, the `seo-fix-call` to `url-indexing` handoff, skipped-phase recording)? A yes kills tuple-only restore for good; a proven no is the only way it survives.
- Q4: Can blueprint files change while an excursion is open (framework sync into a consumer repo)? D6 assumes yes and restores by name.
- Q5: Is any live consumer walk parked at `seo-fix-call` now? The reported walk never started the excursion, so its caller state is intact. [E1] Other projects are unknown; if one exists, it needs an operator step, not a code leaf.
- Q6: If O4's extension variant is picked, can an extension be selected that late in a walk, after the audit excursion returns? Uninspected surface; needs a probe against the attach-point predicate before it is a real option.

## Pitfalls

- R1: Tuple-only restore silently loses dispatch records, the armed return gate, and extension selections. [E6] Removed by whole-state parking (D3) or by the Q3 probe as a done-criterion.
- R2: Saved index points at the wrong phase after extension insertion. Removed by restore-by-name (D6), tested with an extension selected.
- R3: Caller and callee share the handoffs folder, so a pending caller handoff can be seen by callee validation. Removed by refusing callee entry while caller handoffs are pending. [E4] Deliverables sharing is intended; the callee's outputs are website paths by design. [E2]
- R4: Crash or compaction mid-swap leaves one state file unsure which blueprint is live. Startup already halts when an open frame does not match the active callee [E17], but same-workspace the workspace check passes trivially. Removed by doing the swap in one locked operation and recording which side is live in the frame.
- R5: Entry writes a leaving-walk receipt marking the caller superseded. [E6, E7] Anything reading receipts may treat the caller walk as ended. Probe before handoff: who consumes walk receipts, and does an unfinished one matter? Not inspected.
- R6: Nested calls sneak in through the new path. The protocol forbids them and the refs test flags them. [E3, E13] Same-workspace support must refuse to open a second frame, keeping one nullable frame total.
- R7: Fixing one caller and missing the other two. All three website callers carry the identical pair of call phases. [E18] Done-criterion: enumerate every `invokes_blueprint` in shipped blueprints and extensions and account for each. Today that is 6 blueprint phases (3 cross-workspace to `seo/technical-seo-audit`, 3 same-package to `website/technical-seo-fix`) plus 1 extension phase, cross-workspace to `strategy/journey-strategy-audit`. [E15, E18] No other same-package pair exists in the repo.
- R8: The reported failure came from an installed consumer snapshot. [E1] The fix lands in framework source; consumer projects only get it on sync. Operator step, outside the leaves.
- R9: `seo-fix-call` is immediately before `url-indexing`, with a handoff contract between them in each caller. [E18] A wrong return surfaces as a blocked final phase, one step from done. The scenario test in L2 must drive return, approve the return gate, and land on `url-indexing`.

## Recommended leaves

Primary split, for O1 (real call):

- L1: Checked same-workspace park/restore in `hook-state-checkpoint.ts` with a thin CLI. Opening a frame with caller package equal to callee package parks the whole caller workspace state, enters the callee fresh, and return restores the caller by phase name with its gate re-armed as parked. Refusals: frame already open, frame mismatch, pending caller handoffs, unfinished records, caller phase missing. D4 decides whether the callee side is also parked on abort. Checkable alone with synthetic same-package blueprints, no shipped blueprint changes.
- L2: Protocol and shipped-content alignment. `blueprint-call.md` gains the same-workspace drive and abort steps, startup wording matches, and a scenario test drives the real `local-business-website` into `technical-seo-fix` and back to `url-indexing` (R9), with the other two callers covered by the enumeration in R7. Depends on L1.

Alternative split, for O2 (refuse and inline):

- L1': Inline the 5 callee phases and their contracts into all three callers, remove the `website/technical-seo-fix` call phases, keep the standalone blueprint. Checkable by phase-list and refs tests.
- L2': Guardrail and protocol: the refs test flags same-package `invokes_blueprint` in blueprints and extension phases, and `blueprint-call.md` states calls are cross-workspace only. Must land after L1' or in the same leaf, since the production enumeration test [E13] would otherwise fail on the shipped callers.

## Evidence

All read 2026-10-21.

- E1 [operator] `issues/chart/seo-fix-call/INTAKE.md`, Observation and Urgency sections. Index 48, excursion not started, Direct-mode workaround lost callee phase tracking, installed-snapshot provenance.
- E2 [better-than-training] `.claude/workspaces/website/blueprints/technical-seo-fix.md:6` `workspace_package: website`; phases at lines 11-35 (checkpoints on discovery, review-and-plan, consumption-finalize); extension point lines 36-39; "Website-side consumer workflow" and consumer record `workspace: website` in body sections Phase Intent and consumption-finalize; Constraints section, "does not modify the SEO workspace".
- E3 [better-than-training] `.claude/workflow/orchestrator/blueprint-call.md`, Scope ("orchestrator discipline, not a hook-enforced runtime mode"), Non-Goals (no call stack, no nested calls), Frame Shape (root sentinel frame fields), Drive Rule steps 5-8, Abort Rule ("Leave the callee workspace parked where it stopped").
- E4 [better-than-training] `.claude/workflow/orchestrator/workspace-activation.md`, Switching Expectations (no pending handoffs), Expected Workspace State Structure (one state root per workspace), Blueprint-Agnostic State ("Runtime state belongs to the workspace, not to a blueprint partition").
- E5 [better-than-training] `.claude/workflow/scripts/enter-blueprint.ts`, `main`. Thin wrapper: `withLeaseLock` plus `withProgression` around `enterBlueprintChecked`.
- E6 [better-than-training] `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `enterBlueprintChecked` (from line 763). Refuses unfinished records, writes the leaving receipt, deletes prior blueprint records, deletes `checkpoint_gate`, rewrites tuple plus bindings, `selected_extension_ids: []`, and artifact fields in one write.
- E7 [better-than-training] `.claude/hooks/infrastructure/walk-receipt.ts`, `WalkReceipt` interface and `buildWalkReceipt`. Carries blueprint, bindings, phase, dispatch summaries, step commits. No gate, selections, or full hook-state. `finished` true only at phase `completed`.
- E8 [better-than-training] `.claude/skills/admin-activate-workspace/SKILL.md`, Ownership and Must Not sections. Sets root `workspace:` only, preserves `blueprint_call:`, does not write blueprint execution state, does not run the blueprint. No same-package branch exists.
- E9 [better-than-training] `.claude/workspaces/seo/blueprints/technical-seo-audit.md:5` `workspace_package: seo`; body intro, "without mixing diagnosis and code changes".
- E10 [practitioner] Camunda BPMN call activity docs, https://docs.camunda.org/manual/latest/reference/bpmn20/subprocesses/call-activity/ . A call activity creates a new process instance for the subprocess; the main instance waits until it ends, then continues. Read 2026-10-21.
- E11 [practitioner] Temporal Child Workflows, https://docs.temporal.io/child-workflows . A child is a separate Workflow Execution spawned from the parent; the parent can await its result. Read 2026-10-21.
- E12 [better-than-training] `.claude/hooks/infrastructure/phase-actor.ts`, `resolveBlueprintEntryIndex`. `--at` resolves only declared `entry_phases`; the three callers declare none (no `entry_phases` in their frontmatter [E18]).
- E13 [better-than-training] `.claude/hooks/tests/blueprint-call-refs.test.ts`, `collectBlueprintCallRefErrors` and the production enumeration test. Flags `bad_pattern`, `not_found`, `parse_failed`, `nested_call`, `parallel_mix`, `non_manual`. No same-package reason exists.
- E14 [better-than-training] `.claude/schemas/blueprint.schema.yaml:87-91` and `.claude/schemas/extension.schema.yaml:93-97`. `invokes_blueprint` is pattern-only.
- E15 [better-than-training] `.claude/extensions/journey-strategy-buildout/extension.yaml:11`, inserted phase `journey-strategy-audit-call` invoking `strategy/journey-strategy-audit` (cross-workspace). Not reached by the baseline enumeration in E13.
- E16 [better-than-training] `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `reconcileChecked` doc comment (from line 907). Remaps live references by phase name; history and dispatch records untouched.
- E17 [better-than-training] `.claude/workflow/orchestrator/startup.md:143`. Non-null frame must match active callee workspace and blueprint, and caller fields must resolve, or halt.
- E18 [better-than-training] `.claude/workspaces/website/blueprints/local-business-website.md:270,275`, `ecommerce-website.md:252,257`, `national-brand-website.md:254,259`. Each carries `seo-audit-call` to `seo/technical-seo-audit` and `seo-fix-call` to `website/technical-seo-fix`, then `url-indexing`, with `seo-fix-call` to `url-indexing` handoff contracts in each Phase Contracts table. Full-repo grep for `invokes_blueprint:` over `.claude/workspaces` and `.claude/extensions` returned only these plus E15.

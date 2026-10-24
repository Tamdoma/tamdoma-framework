# Rebuttal C: merged opening map, business-write-orchestrator

Disagreement only. Evidence read 2026-10-21, tier better-than-training unless marked operator.

## Shared facts

1. M3 overstates the production proof. `write-research-voc` runs at `info-gathering-research`, the phase immediately after info-gathering, not at a late content phase (`.claude/workspaces/website/blueprints/ecommerce-website.md`, Phase 1r and phase index). What proves the lane at a denied phase is a test fixture skill dispatched at `information-architecture` (`.claude/hooks/tests/business-write-process.test.ts`, `withDeclaredWindow` and the declared business output tests). The mechanism claim is right. The implied "already exercised late in real runs" is not.
2. M5 understates the team rule. `write-content` makes `team` mandatory for eight in-scope types (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page), not only homepage and about (`.claude/skills/write-content/SKILL.md`, Step 0.5). This changes the size of A's "team optional for ecommerce" sub-option in F3.
3. M9 is incomplete and reads as more settled than it is. `resolveDraftIdentity` returns the input unchanged only when no phase and no scope are given. With an explicit phase, `resolveExplicitPhaseIdentity` throws when the phase's skill differs from the dispatched skill. With a scope and a skill that is not the active phase skill, it also throws (`.claude/hooks/infrastructure/handoff-resolver.ts`, `resolveDraftIdentity` and `resolveExplicitPhaseIdentity`). Blueprint-mode handoffs require a phase field (`.claude/hooks/validation/validate-handoff-schema.ts`, mode checks next to `validateUserConfirmation`), so the off-phase route exists only for a direct-mode handoff drafted without phase or scope. A also missed the stronger support: `validatePhaseSequence` explicitly allows a skill in no blueprint phase as `outside-blueprint` (`.claude/hooks/validation/validate-phase-sequence.ts`, `validatePhaseSequence`). Still unexamined by any slot: what completion of an off-phase dispatch does to the active phase's records and close. Q5 stays open, and the probe must run a full dispatch at `content-writing-prep` and then close that phase normally, not only check admission.
4. M10's code fact is right, its scope conclusion is too quick. Verified: the only Bash pretool hook blocks `select-mockup.ts` for subagents and nothing else (`.claude/hooks/pretool/pretool-bash-lease.ts`), and no Bash path calls `decideBusinessWrite`. But the operator's `!` shell and agent Bash are not the same thing. The operator writing operator-owned files is not a bypass. Agent Bash writing business records is, and the destination says "without bypassing the business-write hook" (operator tier, INTAKE.md Expected behavior). Closing the general Bash hole is out of scope. Naming it a non-goal and keeping Bash out of the L2 procedure and the F4 acceptance replay is in scope, because a replay done through Bash would prove nothing about the lane.
5. No disagreement: M1, M2, M4, M6, M7, M8.

## F1 Where the fix lives

Disagreement with the cost line on the late lane: "reopens the 'every other phase denies' line of #109 (A,B,C)". That misstates my position and conflates two separate #109 decisions. The no-grant decision (operator tier, `business-write-grant/forks/grant.md` Taken) is what I said must not be reopened silently. The declared-output branch already sits in `decideBusinessWrite` ahead of the phase check today, so the current code already has a sanctioned non-phase exception. Extending that exception to one named skill does not reopen the grant decision. If the chart instead built an arming record, that would. The fork question Q3 should ask only about the grant, not about the lane.

No disagreement on the rest of F1, including the combination.

## F2 Shape of the late lane

1. Approval field. The merged map says the handoff carries "the facts' source and the operator's approval, copied to the skill log (A per `no_customer_words_approval`, C option 2)". My option 2 proposed operator-supplied facts plus a logged dispatch, not an approval field. An agent-written approval string is self-attestation, which is B's own objection to `user_confirmation.proceed` (`.claude/hooks/validation/validate-handoff-schema.ts`, `validateUserConfirmation`: a boolean and an optional timestamp string, bound to nothing). `no_customer_words_approval` is a write-content input excusing drafting without customer words, not a consent-to-write-paths precedent. Facts with sources are the substance. Adding an approval field adds ceremony with no verification and invites treating it as proof later.
2. Create-only scope. The merged map states create-only flatly. It must apply only to the new collection lane. Applied to all declared business paths it would break existing declared producers that legitimately rewrite their own file, for example `write-research-voc` refresh (`ecommerce-website.md` Phase 1r, optional `refresh: true`). L1's test set needs one case proving an existing produces skill can still overwrite its declared file.
3. Window binding, P6. The fact is right: `matchDeclaredBusinessOutput` matches any live window and the gate checks only a non-empty `agentId` (M1, M2). I disagree with treating caller binding as a decision this chart should make. The identity model is shared by every declared-output window, the existing tests exercise it with an agent id that the window never recorded, and legitimate writers can be nested workers under the dispatched skill, whose ids the window does not know. Binding the window to one dispatch agent would need its own fork across all declared lanes. Keep P6 as a recorded pre-existing risk, not an L1 requirement.

No disagreement on writer, admission exemption, or the `PURCHASE_FACT_MISSING` boundary.

## F3 Team and products

No disagreement beyond the M5 correction above.

## F4 Reaching korvat

No disagreement, with the M10 condition that the acceptance replay must use the Write lane, not Bash.

## Pitfalls

No disagreement except P6, covered under F2.

## Split

No disagreement. The merged map states my L1 to L2 dependency correctly: L2 needs L1's skill name and handoff shape, L3 is independent.

Sharpest disagreement: M9. Off-phase dispatch is conditionally possible, not generally available, and its completion effects on the active phase are still unprobed. F2 and L2 both rest on that probe.

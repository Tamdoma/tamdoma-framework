# Call sites

## Question

Q2. Which sites that match a named phase against a skill take the admission predicate, and does posttool progression attribute a repair completion to the gate phase?

### Carries

- [admission-rule](admission-rule.md) Taken.

## Findings

- Name+skill matching sites (A): `phase-sequence.ts:56`; `validate-phase-sequence.ts` `resolveNamedPhase`; `validate-handoff-schema.ts:245` (already admits); `.claude/hooks/infrastructure/handoff-route.ts` `resolveHandoffPhaseDetailed` (header says it mirrors the schema validator, yet matches primary only); `.claude/hooks/infrastructure/handoff-resolver.ts` `resolveExplicitPhaseIdentity`; `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` priority-1 match; `.claude/hooks/posttool/posttool-core.ts` `getMatchedPhaseIndex`.
- checkpoint-gate today: priority 1 misses a repair, priority 3 matches the batch skill's own earlier phase (`content-writing`). Both that and the gate phase sit at or before a pending checkpoint, so today's answer allows; the predicate makes it judge the correct phase. (A)
- handoff-route callers: context-embed, shared-promotion, deliverable-verification, log-facts, parallel-execution. Non-batch context resolves the phase (`.claude/skills/_shared/scripts/context-build.ts:157`), batch context does not (`:189`); route-bound completion resolves it (`.claude/hooks/posttool/skill-completion.ts:1199`, `:1359`). A direct repair owner (`dev-build-astro`, route `apply-change`, `.claude/workflow/orchestrator/parallel.md` Repair Lane) carries an explicit route override, which `resolveHandoffRouteEntries` honours. (B; A)
- handoff-resolver: drafter path, not on the batch-lane path; C's pick resolves to include once the shared predicate exists (C rebuttal RB3).
- posttool: attribution is a different question ("did the phase's own skill complete"). Checkpoint handling precedes the repairs branch (`posttool-core.ts:410` before `:440`), and `site-client-review` (local-business-website.md:251-256) is `checkpoint: true` with `repairs_with: dev-assemble-batch`, so attributing a repair completion there would arm the client-review checkpoint. Today a repair completion yields no progression record and no state change. (C RB1, B F4, A grep)
- Full notes: slots/map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.

## Taken

A's pick under autopilot, 2026-10-21: 2a. Admission sites take the predicate: `skillPhaseDeclarationError`, `resolveNamedPhase`, the schema check at `validate-handoff-schema.ts:245`, `resolveHandoffPhaseDetailed`, `resolveExplicitPhaseIdentity`, and checkpoint-gate's priority-1 phase match. Posttool `getMatchedPhaseIndex` stays primary-only: a repair completion produces no progression record and changes no phase or checkpoint state.

Reason: the guards, route lookup, drafter and checkpoint gate all answer "may this skill act in this named phase"; posttool answers "did the phase's own skill complete". Keeping attribution primary-only is the smallest change and keeps the one live checkpoint+repairs_with phase correct without a new checkpoint decision.

Rejected: 2b every name+skill site including posttool (B's pick: needs a checkpoint+repairs_with decision this destination does not need); guards plus schema only (C's opening scope: leaves handoff-route's documented mirror drifted and the drafter refusing the same handoff).

Standing dissent: B (rebuttal 2) prefers correcting posttool attribution so a repair reaches the existing `status: 'repairs'` branch; A keeps it out because of the checkpoint ordering at `posttool-core.ts:410`, and B's own rebuttal 4 says the normal-gate proof does not cover actor/checkpoint combinations.

### Correction 2026-10-21 (A's pick under autopilot, after leaf review B F1-F2, C LR1-LR4)

- Checkpoint gate (B F1, C LR4): its priorities are branches of one in-order loop, and priority 3 stops at the batch skill's own earlier phase before priority 1 can see the gate phase (`checkpoint-gate.ts:119-144`). When the handoff names a phase, the gate first looks up that named phase across the whole list with the predicate (and scope when given); the existing loop runs only when no phase is named or none matches.
- Phase route ownership (C LR2): a phase's `route:` names its own skill's routes entry (satellite-network-v2.md "Dispatch"). Once a repair handoff resolves the gate phase, the gate's route must not become the repair skill's route, or repair completions change verification-gate disposition in `skill-completion.ts` `resolveDispatchRoute`. One helper in `phase-actor.ts` returns a phase's route only for the phase's own skill; every phase-route reader uses it: `subroutine-registry.ts` `resolveRouteEntries`, `skill-completion.ts` `resolveDispatchRoute`, `context-build.ts` phase route resolution, `validate-handoff-schema.ts` route contract check, and the drafter's route copy in `handoff-resolver.ts` (added after final check B F3, C FC1). A repair dispatch's route is its handoff's explicit `route` or none, the same result as before the change.
- Refusal message (B F2, C LR3): the declaration guard refuses first (`phase-sequence.ts:76-85`) and the schema check has its own mismatch message (`validate-handoff-schema.ts:247`). One formatter in `phase-actor.ts` names a phase's admitted skills, used by all three refusal sites.
- Direct repair owner (C LR1): the live lane writes `mode: 'direct'` handoffs (`.claude/hooks/tests/foundation-split-acceptance.test.ts:180-196`), which these guards skip, so it is not affected and gets no criterion.

Reason: each correction keeps the settled rule (admission sites take the predicate, posttool behaviour for repair completions unchanged) true at the sites the first draft missed. Simplest change that keeps it true.

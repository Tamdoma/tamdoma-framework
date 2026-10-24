# Design: repair-skill-admission

## Binding decisions, verbatim

### Admission rule (issues/chart/repair-batch-phase/forks/admission-rule.md)

A's pick under autopilot, 2026-10-21: 1a. One exported predicate in `.claude/hooks/infrastructure/phase-actor.ts`: a named phase admits a skill when it is the phase's `skill` or its `repairs_with`. `normalizePhase` lowercases `repairs_with` as it does `skill`. A named-phase skill refusal names both admitted skills when `repairs_with` is set (e.g. `uses write-satellite-content (repairs_with write-satellite-batch), not X`). Skill-only and scope-only inference stay primary-only. A repair worker is admitted to the gate phase but never accepts it: acceptance stays the gate's own rerun with its own empty bound envelope.

Reason: #317 is a drift bug between copies of one rule; one definition removes the class instead of patching one copy. Matches the blueprint as the single source and the schema check already in force.

Rejected: two-guard patch (keeps the drift); repairs_with in skill-only inference (ambiguity); rewrite repair handoffs to the producer's phase or direct mode (misattributes, breaks gate close); admit only handoffs whose items carry `repair` (schema check does not distinguish); admit any envelope `producer` (no failing case, hot guard reads workspace files).

Carried recorded decision (issues/closed/batch-and-bash-lane/gate-repairs/design.md, operator 2026-09-26): the gate's own rerun is the only acceptance authority for its repairs.

### Call sites (issues/chart/repair-batch-phase/forks/call-sites.md)

A's pick under autopilot, 2026-10-21: 2a. Admission sites take the predicate: `skillPhaseDeclarationError`, `resolveNamedPhase`, the schema check at `validate-handoff-schema.ts` (`skillMatches`), `resolveHandoffPhaseDetailed`, `resolveExplicitPhaseIdentity`, and checkpoint-gate's priority-1 phase match. Posttool `getMatchedPhaseIndex` stays primary-only: a repair completion produces no progression record and changes no phase or checkpoint state.

Reason: the guards, route lookup, drafter and checkpoint gate all answer "may this skill act in this named phase"; posttool answers "did the phase's own skill complete". Keeping attribution primary-only keeps the one live checkpoint+repairs_with phase (`site-client-review`) correct without a new checkpoint decision.

Rejected: every name+skill site including posttool (needs a checkpoint+repairs_with decision this destination does not need); guards plus schema only (leaves handoff-route's documented mirror drifted and the drafter refusing the same handoff).

Standing dissent (B): prefers correcting posttool attribution so a repair reaches the existing `status: 'repairs'` branch. Not taken.

Correction 2026-10-21 (A's pick under autopilot, after leaf review B F1-F2, C LR1-LR4):
- Checkpoint gate: its priorities are branches of one in-order loop, and priority 3 stops at the batch skill's own earlier phase before priority 1 can see the gate phase (`checkpoint-gate.ts:119-144`). When the handoff names a phase, the gate first looks up that named phase across the whole list with the predicate (and scope when given); the existing loop runs only when no phase is named or none matches.
- Phase route ownership: a phase's `route:` names its own skill's routes entry (satellite-network-v2.md "Dispatch"). Once a repair handoff resolves the gate phase, the gate's route must not become the repair skill's route, or repair completions change verification-gate disposition in `skill-completion.ts` `resolveDispatchRoute`. One helper in `phase-actor.ts` returns a phase's route only for the phase's own skill; every phase-route reader uses it: `subroutine-registry.ts` `resolveRouteEntries`, `skill-completion.ts` `resolveDispatchRoute`, `context-build.ts` phase route resolution, `validate-handoff-schema.ts` route contract check, and the drafter's route copy in `handoff-resolver.ts`. A repair dispatch's route is its handoff's explicit `route` or none, the same result as before the change.
- Refusal message: one formatter in `phase-actor.ts` names a phase's admitted skills, used by all three refusal sites.
- Direct repair owner: the live lane writes `mode: 'direct'` handoffs, which these guards skip, so it is not affected and gets no criterion.

### Proof (issues/chart/repair-batch-phase/forks/proof.md)

A's pick under autopilot, 2026-10-21: 3a. Proof is the leaf's own tests through the real hook entry points over a temporary workspace state with the real blueprints, no live model run, no new machinery.

Excluded from this leaf: the direct-mode repair owner lane (guard-exempt); Repair Lane step 4 per-producer dispatch; blueprint lint for `repairs_with` with `checkpoint` or `parallel-with`; close-message wording when the latest record is a repair; the declaration-vs-sequence phase-set asymmetry; posttool attribution changes; any change to `advance-phase.ts` close rules.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: a bug fix, so criterion 1 is shown red before the change and green after; criteria 2-9 are consequential edges decided at charting. Proof is the leaf's own tests beside the existing suites (`.claude/hooks/tests/validate-phase-sequence.test.ts`, `slot-dispatch.test.ts`, `posttool-progression.test.ts`, `phase-advance-decisions.test.ts`, `handoff-route.test.ts`, `handoff-resolver.test.ts`, `phase-actor.test.ts`), driving the real rules, the real `batch-lane.ts repair` output shape and the real `advance-phase.ts` decision over temporary workspace state, reading phases from the real blueprint files rather than hand-copied phase lists. No browser, model call, outside call or new machinery. The destination's `checks` (`framework:verify:cheap`) do not run hooks tests, so no criterion cites them.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/phase-actor.ts`: new exported predicate (named phase admits a skill: its `skill` or its `repairs_with`); new exported helper returning a phase's `route` only for the phase's own skill; new exported formatter naming a phase's admitted skills; `normalizePhase` lowercases `repairs_with`. (A,B,C)
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` `skillPhaseDeclarationError`: uses the predicate; when the named phase exists but the skill is not admitted, its refusal names the admitted skills through the formatter. (A,B,C)
- `.claude/hooks/validation/validate-phase-sequence.ts` `resolveNamedPhase`: uses the predicate and the formatter. `resolveScopedPhase` and `resolveSkillPhase` unchanged. (A,B,C)
- `.claude/hooks/validation/validate-handoff-schema.ts`: the `skillMatches` filter uses the predicate (admission unchanged) and the `skill-not-allowed-in-phase` message uses the formatter; the route contract check (`phase-route-required` / `phase-route-unknown`) reads the phase route through the helper. (A,B,C)
- `.claude/hooks/infrastructure/handoff-route.ts` `resolveHandoffPhaseDetailed`: uses the predicate. (A,B)
- `.claude/hooks/infrastructure/handoff-resolver.ts` `resolveExplicitPhaseIdentity`: uses the predicate; the drafter's copy of the phase route into a draft handoff with no `route` reads it through the route helper, so only the phase's own skill inherits it. (A,B,C)
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`: a named-phase lookup with the predicate (and scope when given) across the whole phase list runs before the existing priority loop; the loop, its duplicate-skill count and skill-only matching stay `phase.skill` and run only when no phase is named or none matches. (A,B,C)
- `.claude/hooks/infrastructure/subroutine-registry.ts` `resolveRouteEntries`, `.claude/hooks/posttool/skill-completion.ts` `resolveDispatchRoute`, `.claude/skills/_shared/scripts/context-build.ts` phase route resolution: read the phase route through the helper. (A,C)

Unchanged by decision: `.claude/hooks/posttool/posttool-core.ts` `getMatchedPhaseIndex`; `.claude/workflow/scripts/advance-phase.ts`.

States and consumers:
- Resolved canonical target for a repair dispatch is now the gate phase. Consumer: `validate-phase-sequence.ts` slot-position and resolved-target checks; the gate phase is current during repairs, so it passes. Open for the plan: confirm no other consumer of the resolved target assumes `phase.skill === requestedSkill`.
- Handoff phase resolution for a repair handoff now resolves the gate phase. Consumers: `resolveHandoffRouteEntries` callers (`context-embed.ts`, `shared-promotion.ts`, `deliverable-verification.ts`, `log-facts.ts`, `parallel-execution.ts`) and `skill-completion.ts` `resolveDispatchRoute` (verification-gate binding through `gateBindingMatches`). With the route helper each gets the handoff's explicit route or none, as before. Open for the plan: any of these callers that uses the resolved phase for something other than its route (name, scope, actor) and whether that use is correct for a repair skill. (C)
- Checkpoint gate judges the named gate phase's slot instead of the batch skill's own earlier phase. Consumer: the later-slot block in `checkpoint-gate.ts`. (A,B,C)
- Schema route check for a routed repair skill without an explicit `route`: today it validates the gate's route against the repair skill's routes; with the helper the phase gives it no route. Open for the plan: the resulting error (`phase-route-required`) for a blueprint-mode routed repair handoff with no `route`, and confirm no current blueprint-mode repair lane produces that shape (batch skills declare no `routes:`). (A)

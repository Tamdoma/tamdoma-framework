# Manual call phase close

## Question

- Q1: How is `journey-strategy-audit-call` given a close path, and what stops the next `skill: manual` + `checkpoint: false` phase in any shipped phase source?
- Q2: What happens to consumer walks already stranded on the call phase after the callee returned?

### Carries

- Intake #393 (INTAKE.md). Local workaround that worked: flip to `checkpoint: true`, run `reconcile-phase.ts` ("realigned armed manual checkpoint gate for phase journey-strategy-audit-call at index 3"), approve, re-dispatch `journey-strategy-distill`.
- Standing operator values: simplicity, function over form, removing over adding, systems thinking, speed and price. Prefer the option that removes the whole problem class.
- Blind notes: ../mockup-lane-false-stops/slots/map-A.md, map-B.md, map-C.md, section G2. Merged: slots/g2-merged.md.

## Findings

Merged notes and corrections: [g2-merged.md](../slots/g2-merged.md). Rebuttals: [B](../slots/g2-rebuttal-B.md), [C](../slots/g2-rebuttal-C.md).

- better-than-training, main 472a63edb, 2026-10-25: `extension-registry.ts` `validateExtensionManifest` returns findings; `readExtensionRegistry` drops a manifest with findings from `extensions`; `phase-actor.ts` invalid-selection path refuses selecting it as `invalid-manifest` with those findings. Every extension phase crosses this validator before a walk can select it. Changed Q1 recommendation from 1a to 1b (A).
- better-than-training, `.claude/docs/extensions.md` "Authoring Shape" and `meta-create-extension`: hand-authored and generated manifests are supported, so a scan of shipped files misses reachable manifests (C rebuttal).
- better-than-training, `blueprint-checkpoint-cadence.test.ts` "every shipped manual phase carries checkpoint: true": shipped-blueprint guard stays; scans `.claude/workspaces` only (A).
- better-than-training, `phase-actor.ts` `normalizePhase` / `composeEffectivePhases`: single composition point, but returns `ParsedPhase | null` with no finding channel, so a refusal there needs new error machinery (A, against C's placement).
- better-than-training, `.claude/hooks/tests`: no test arms a gate for `journey-strategy-audit-call` through the composed extension path (C rebuttal). A state-level entry and reconcile assert on the composed sequence is the red-first reproduction of #393.
- operator, #393 intake: reconcile after the flip printed "realigned armed manual checkpoint gate for phase journey-strategy-audit-call at index 3" (A,C).

## Taken

A's pick under autopilot, 2026-10-25 (not operator words).

- Q1: 1b. Flip `journey-strategy-audit-call` to `checkpoint: true`, and `validateExtensionManifest` reports a finding naming extension and phase for any phase with `skill: manual` and `checkpoint` not `true`, so selection of such an extension is refused through the existing `invalid-manifest` path. Reason: the validator is the one boundary every extension phase crosses, shipped or hand-authored, and it refuses before the callee walk; it adds no new channel. Rejected: 1a widened shipped-file scan (misses hand-authored and generated manifests, catches only at framework merge verify); 1c arm every manual phase regardless of flag (changes hook and actor semantics, manifests would misstate behaviour); C's composition-point predicate (no finding channel there, would need new error machinery); B's automatic return advancement or dispatched-skill call (changes the approval contract). Standing dissent: B holds 1a, judging the shipped-source scan sufficient (g2-rebuttal-B.md F3). Blueprints keep the existing cadence guard; a blueprint load-time refusal is Off route.
- Q2: 2a. Nothing new: after the framework update a stranded walk runs `reconcile-phase.ts`, approves, and dispatches `journey-strategy-distill` again; `checkedProgression` stays unchanged. Reason: reconcile already arms a missing manual gate and was observed doing so on this phase. Rejected: 2b re-arm in the blueprint-call return path (a fourth arming site). No dissent.
- Proof (binding): red-first state-level reproduction on the composed sequence for `website/national-brand-website` with `journey-strategy-buildout` selected: entry to `journey-strategy-audit-call` arms its manual checkpoint gate, and reconcile on a state at that phase with `blueprint_call: null` and no gate arms it; both fail before the flip. Deliberate break: a planted manifest with a manual non-checkpoint phase yields the finding and selection is refused. The low-level `manual-gate-entry.test.ts` case and `resolvePhaseActor` inference stay untouched (B). No excursion-survival test is added; `manual-phase-close.test.ts` already covers return (B,C).

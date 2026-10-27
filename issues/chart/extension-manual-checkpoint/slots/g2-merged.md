# G2 merged notes: manual call phase close (#393)

Sources: blind maps ../../mockup-lane-false-stops/slots/map-A.md, map-B.md, map-C.md (section G2), plus A's follow-up reads on main 472a63edb (2026-10-25).

## Evidence

- E1 (A,B,C) `.claude/extensions/journey-strategy-buildout/extension.yaml` phase `journey-strategy-audit-call` is `skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint: strategy/journey-strategy-audit`. `armManualCheckpointGateForPhase` (`hook-state-checkpoint.ts`) arms only for manual + checkpoint true, so no gate exists after return. `blueprint-call.md` step 8 expects an armed caller gate. Suspected cause confirmed.
- E2 (A,B,C) It is the only shipped `skill: manual` phase without `checkpoint: true`. Commit f468d9f98 touched seven blueprint files and no extension manifest.
- E3 (B,C) No load-time rule ties manual to checkpoint true: `extension.schema.yaml` types the fields independently, `extension-registry.ts` `coercePhase` keeps `Boolean(raw.checkpoint)`.
- E4 (A) A guard already owns this rule: `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`, test "every shipped manual phase carries checkpoint: true", via `manualCheckpointViolations`, plus a planted-phase break test. Its `blueprintSources` scans only `.claude/workspaces/**/blueprints/*.md`. It runs in `hooks:selftest` inside `merge_checks` `framework:verify`, not in `checks`.
- E5 (A) Both phase sources are framework-shipped directories: blueprints under `.claude/workspaces`, extensions under `.claude/extensions` (`extension-registry.ts` `extensionRoot`). Intake: a framework update reverts consumer edits to them.
- E6 (A) Every `invokes_blueprint` phase on main is `skill: manual` (three blueprint `seo-audit-call` phases with true, this one with false). So a manual rule already covers C's Q3 about call phases.
- E7 (A,B) `phase-actor.ts` `resolvePhaseActor` infers actor `system` from manual + false, and `manual-gate-entry.test.ts` asserts a manual non-checkpoint entry arms no gate. The low-level combination stays representable.
- E8 (B,C) `posttool-core.ts` `checkedProgression` refusing the early distill completion is correct restart protection. Not to be weakened.
- E9 (A,B,C) Reconcile arms a missing manual gate; the reporter's run proved it on this exact phase after the flip (operator tier).

## Q1 options

- 1a (A,B,C as minimum) Flip the phase to `checkpoint: true` and widen the existing guard's source scan to every extension manifest, with its planted-break case covering an extension manifest. Reason: one rule definition that already exists, reading directories rather than a list, so a future extension or blueprint is seen (C's R1). Cost: catches at merge verify of the framework, not at consumer load.
- 1b (C; B only if the phase contract confirms every manual phase closes by approval) 1a's flip plus a load-time refusal of manual + false in the extension registry and the blueprint parse path. Reason: refuses at authoring and load time for any source. Cost: second copy of the rule in two loaders (C names the drift risk); A's view: E5 means no unshipped source exists to protect.
- 1c (rejected A,B,C) Arm on every manual phase regardless of `checkpoint`. Changes hook semantics and actor inference (E7) for no remaining legitimate phase; manifests would say false while acting true (C).
- Rejected (B): automatic return advancement or turning the call into a dispatched skill; both change the approval contract `seo-audit-call` already uses.

## Q2 options

- 2a (A,B,C) Nothing new: after the update, `reconcile-phase.ts` arms the gate (E9), the operator approves, and the distill phase is dispatched again (E8). Cost: the operator must run reconcile once on a walk already stuck.
- 2b (C, not preferred) The blueprint-call return path re-arms the caller gate when it clears `blueprint_call`. Cost: a fourth arming site to keep consistent.

## Proof

- (A,B,C) No key, account, paid run or live call. Bug-fix proof: the widened guard reports `journey-strategy-audit-call` before the flip and passes after.
- (B) Wants functional coverage that the gate survives the excursion and advances once (manual-phase-close.test.ts). A's view: the arming and return code is unchanged and already covered for `seo-audit-call`; E9 is a real run on this phase. Open point.

## Points where slots differ

- D-a: 1a vs 1b (A vs C, B conditional).
- D-b: whether an extra functional test for this extension is a done-criterion (B yes, A no, C names it as one option).

## Corrections after rebuttal (B, C, 2026-10-25)

- E9 is (A,C) operator-tier intake evidence; B asked to confirm recovery and did not inspect the run (B F1).
- 1a's widened-scan mechanism is (A); B accepted it in rebuttal (B F3); C held only the flip (C).
- E6: call phases are also covered by `blueprint-call-refs.test.ts` `collectBlueprintCallRefErrors` flagging non-manual `invokes_blueprint` phases (C).
- E5's inference is refuted for extensions: `listExtensionDirectories` reads any root's `.claude/extensions`, `docs/extensions.md` "Authoring Shape" keeps hand-authoring valid, and `meta-create-extension` generates manifests, so unshipped manifests are reachable (C).

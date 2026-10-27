# G2 rebuttal, slot C

All inspection on main 472a63edb, practitioner tier, 2026-10-25, unless stated.

## Evidence

- E5, disagree with the inference A draws from it (used in 1b). The facts hold, but "no unshipped source exists to protect" does not. `listExtensionDirectories` (`extension-registry.ts`) reads whatever directories exist under `<root>/.claude/extensions` at runtime, for any root. `.claude/docs/extensions.md` (Authoring Shape) says hand-authoring extensions stays valid, and the `meta-create-extension` skill generates new extensions. So manifests authored after shipping, in a consumer repo or locally before a framework merge, load without ever passing the framework's `merge_checks`. The widened guard never sees them. A load-time refusal is the only point that does.
- E6, disagree as written. A manual rule alone does not cover my Q3. It covers the shipped tree only together with a second, separate test rule the merged notes do not cite: `collectBlueprintCallRefErrors` (`blueprint-call-refs.test.ts`) flags `invokes_blueprint` phases `non_manual`. Both rules are test-only and run at framework merge verify. At load time, Q3 stays open for either rule.

No disagreement with E1, E2, E3, E4, E7, E8, E9.

## Q1 options

- 1a tag `(A,B,C as minimum)`, misattributed for C. My map (G2 Fork 1) put the bare flip as O1 and preferred O2, the flip plus load-time refusal (merged 1b). The widened cadence guard is A's addition from E4, correctly tagged A alone there. The flip is the only part of 1a I held. 1a is not my minimum for removing the class.
- 1a reason, disagree that it settles recurrence. "One rule definition that already exists" is a test-local text scanner (`manualCheckpointViolations` in the cadence test), reading manifest text, not a shared rule over parsed phases. It catches a future shipped extension only when framework `framework:verify` runs, and never catches the authored-after-ship case above. The failure it prevents is discovered after a full callee walk. Merge-verify timing is the most expensive discovery point short of runtime (my R2).
- 1b cost, disagree that a second copy in two loaders is forced. Both sources pass through one function: `normalizePhase` (`phase-actor.ts`) is used by the blueprint parse and by `composeEffectivePhases` (`phase-actor.ts`) for extension-inserted phases, and that composition is where both become one `ParsedPhase` list. `blueprint-call-refs.test.ts` already enumerates phases this way via `parseAllSelectablePhases`. One predicate over the composed list covers both sources, which is what my Q2 asked for. Drift between two copies is a placement choice, not a cost of 1b.
- 1b tag for B, stale as recorded. B's condition was that the phase contract confirms every manual phase closes by approval. The merged notes' own E4 source states it: the cadence test's header comment says manual phases close only through a checkpoint gate and a manual phase without `checkpoint: true` has no close path. The condition is met by evidence already in the notes, so B's position should not stay an open conditional.
- D-a: I hold 1b.

No disagreement with 1c and the other rejected options.

## Q2 options

No disagreement.

## Proof

- Disagree with A's view that E9 and existing `seo-audit-call` coverage make a functional test for this extension unnecessary. E9 is one operator-tier consumer run after a local flip. It is not repeatable and does not run on the shipped manifest. No test arms a gate for `journey-strategy-audit-call`: search of `.claude/hooks/tests` finds it only resolved in `hook-state.test.ts` (parse of effective phases) and in registry lookups in `strategy-output-relocation.test.ts`. The gap is specific to the extension path: the phase reaches arming through registry `coercePhase` (`Boolean(raw.checkpoint)`) and then `normalizePhase` (`phase.checkpoint === true`), a path blueprint phases and the 1a text scan do not exercise. A text scan can pass while the composed phase still arms nothing.
- D-b, my position as recorded is weaker than I wrote. My map named the state-level arming assert (entry and reconcile) as the proof for this phase, not as one option. I do not need B's full excursion-survival redo. Gate armed for the composed extension phase, on entry and on reconcile, covers the part no existing test covers. Excursion return behaviour stays covered by `manual-phase-close.test.ts` (accept A there).

## Points where slots differ

- D-a: I hold 1b. E5 does not remove the unshipped-source case, and one shared predicate at composition removes the two-loader cost.
- D-b: Yes to a done-criterion, in the narrow form above: composed extension phase arms on entry and reconcile.

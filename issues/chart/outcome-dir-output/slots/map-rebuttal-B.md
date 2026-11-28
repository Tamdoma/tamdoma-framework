# Map rebuttal B: outcome-dir-output

## Where slots differ

1. K2 location: evaluator (K2a) stands. Two further reasons against log parse (K2b).
   - A parse reject is whole-log. `evaluateUnits` (`unit-outcomes.ts`) catches `UnresolvedLogFacts` into `factsError` and leaves `units` null, so every dispatched unit gets `facts === null` and reads `unresolved`. `completeDispatchResult` turns the same raise into `LOG_FACTS_UNRESOLVED`. Consequence: one directory line in an 8-page batch log discards the 7 good units and forces their rerun. K2a marks one unit.
   - The parser cannot resolve the path. `evaluateUnits` rebases an output under `manifest.output_dir` when the written form does not exist. `parseLogFacts(content, context)` holds no manifest. Consequence: a parse-time directory test misreads rebased paths. It also reopens `issues/closed/log-contract/log-facts-reader/plan.md` ("declared, never disk-verified here") with no new evidence.

2. K1' machine errors: B withdraws the break and joins A and C on non-break. Evidence: `coverageMissingUnits` (`advance-phase.ts`) already catches an evaluator raise and refuses the close, so the break protects nothing. With it, `carriesBreak` forces a rerun after the operator fixes a permission or a store.

## Missing

- M1 A's line "the break adds only never clear after replay" is incomplete. A hard-break problem is never acceptable (`recordAnswer`, `residue-triage.ts`). Non-break makes `recordUnattributedFailureProblem` (`skill-completion.ts`) file an acceptable problem with no `bindings.evaluator`, so `acceptedCoverageUnits` never covers its units. Consequence: the operator answers "good enough" and `checkManifestRule` still prints "manifest coverage incomplete". B's pick: offer no acceptance for this class, because a unit with no fingerprint must not close.

- M2 K1a must say where the class enters `completeDispatchResult`. `completion` is computed when `failureEvidence === null || gateExcused`. The block after the verdict runs `stampVerifiedUnits`, `commitVerifiedStepOutputs` and `processProgression` whenever `completion !== null`, without reading `verdict.outcome`. Consequence if K1a is added only to the verdict ternary: the notice reads blocked while the step commit and progression can still run. The class belongs in `failureEvidence`, and `gateExcused` must not reopen it.

- M3 K3b as written prints lines "from `declaredFiles`". `declaredFiles` (`_shared/libraries/site-design.ts`) returns package-relative paths and omits `manifest.json`. Consequence: pasted as printed, no line resolves, each lands in `missing`, and under K1a every site design blocks. The gate must print each path joined to the design directory, in a form `resolveDeclaredPath` accepts, plus `manifest.json`.

- M4 `check-site-design.ts` is also the build-side check (`dev-render-satellite/SKILL.md`, K6). A rejected the log-writing variant as a second job for that gate. Consequence of K3b: the same second job, smaller, with log lines printed on every build run.

# Planning Brief - render-behavior-unverified

## User Intent Snapshot

- **Requested change:** Stop the built-site review deploy pipeline from being able to emit a Wrangler configuration that cannot produce the runtime behaviour review mode exists to produce, and stop discovering that class of defect only after commit, push, cloud build, and full deployment.
- **Outcome sought:** A rendered configuration destined for an external runtime is asserted against the consuming runtime's semantics, statically, on the in-memory value, before any file write or outward-facing action; a phase's declared success gate is reachable by the artifact that phase itself generates.
- **Why this matters now:** A live client-review round enabled review mode, passed wrapper byte-equality, exact-file commit scope, remote branch equality, build success, and full-rollout deployment, then failed its final live widget probe with zero injected scripts. The wrapper was correct and deployed; it was simply never invoked, because the generated configuration named the worker entrypoint and asset binding but omitted the key that places the worker ahead of asset resolution. Every reviewable page is an asset-manifest hit, so review mode could never pass its own acceptance check on any real page, deterministically, for every project on this install.
- **Constraints and exclusions:**
  - Do not remove the live widget probe. Deployment-time verification stays; it stops being the first detector of statically determinable defects.
  - Do not weaken commit-scope, byte-equality, or remote-equality gates; they were correct and are not implicated.
  - Do not apply the behaviour-bearing key outside the mode that requires it. The non-review (`go_live` / static) rendering must remain unchanged, and downstream proofs that depend on the review-off shape must keep working — specifically the `staticReviewOffConfig` guard at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and the forbidden-routing-key evidence field in `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`.
  - The seed declares the specific missing key "already fixed and regression-tested" as local remediation. That claim does not hold against this repository; see `## Doc/Code Tensions` T1. Whether the framework-side renderer fix belongs to this issue is an open scope question, not a settled exclusion.
  - The evidence-identifier gap is recorded here because it obstructed diagnosis of this same failure; if planned separately it must not be dropped.
- **Decision trigger:** Planning is decided when the brief names (a) which surface owns the static behavioural assertion and what it asserts, (b) whether the assertion is local to `dev-cf-workers-deploy` or a shared primitive coordinated with the sibling artifact-generation issues, (c) whether the review renderer's missing precedence key is repaired inside this issue, (d) where in `runReviewDeploy` the assertion runs so a failure leaves the working tree unmodified, and (e) the disposition of the halt-evidence identifier gap.

## Scope

1. **Review configuration rendering.** `wranglerReviewConfigFromProject` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` spreads the static config and adds `main` plus `assets.binding`. Nothing compares the rendered object against Cloudflare's handler-versus-asset precedence semantics.
2. **Static behavioural assertion.** Introduce verification that the rendered review configuration actually expresses "the worker handles requests for asset-backed paths", executed on the in-memory value before any write.
3. **Pipeline ordering inside `runReviewDeploy`.** Today the project config is written to review-on, then the Wrangler config is written, then commit, push, build trigger, poll, and only then the live probe. Statically determinable preconditions must precede the first write.
4. **Gate-to-generator binding.** `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` declares exactly-once runtime/widget probes as blocking. Nothing binds that declared gate to the generator expected to satisfy it, so a generator change can render the gate unsatisfiable with no test failing.
5. **Regression coverage.** `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` currently pins the review key set as exactly `["assets", "compatibility_date", "main", "name"]` — a test that actively locks the defective shape. Coverage must lock both directions: precedence expressed where required, absent where it must not appear.
6. **Halt evidence identifier.** `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` is `additionalProperties: false` at the top level and declares a build identifier only as `recovery.first_build_uuid`, an object reached by a different action's recovery path. The `BUILD_POLL_FAILED` halt raised in `runReviewDeploy` passes `build_uuid` as a detail that the persisted error artifact cannot carry.
7. **Blast radius and vocabulary.** Whether the repair stays inside `dev-cf-workers-deploy` or becomes a reusable "validate a generated artifact against the consuming system's semantics" primitive shared with the sibling issues `csp-contract-drift` and `export-schema-unvalidated`, which describe the same defect class against different consumers.

## Non-Goals

- No change to the live probe's existence, its exactly-once semantics, or `probeReviewWidget`.
- No change to `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`; the wrapper matches its documented contract and is correct once invoked.
- No change to the `go_live` or `prep` rendered configuration shape.
- No change to commit-scope, push, or remote-commit-equality behaviour in `expectedReviewCommit`.
- No remediation of the specific consuming project that hit this failure.

## Inputs Reviewed

- Imported seed report: `issues/open/render-behavior-unverified.md`.
- `.claude/docs/reference-index.md` rows for `dev-cf-workers-deploy` and its kit, data, scripts, and subroutine surfaces.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `wranglerReviewConfigFromProject`, `staticReviewOffConfig`, `runReviewDeploy`, `expectedReviewCommit`, `writeFailure`.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — `renderWorkersStaticAssetsConfig`.
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`, `data/project-deploy.schema.json`, `data/deploy-log.schema.json`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` review-config and prep assertions.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` and its fixture script, the only surface in the repository that names the precedence key.
- Sibling planning briefs `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md` for vocabulary coordination.

## Deliverables

- A static behavioural assertion over the rendered review configuration, with a named owner surface.
- A repositioned precondition boundary in `runReviewDeploy` such that a precondition failure leaves the working tree unmodified.
- A binding between the review phase's declared success gate and the generator expected to satisfy it.
- Bidirectional regression coverage replacing the current key-set lock.
- A disposition for the halt-evidence identifier gap.
- A vocabulary decision coordinated with the two sibling artifact-generation issues.

## Dependencies

- `csp-contract-drift` and `export-schema-unvalidated` are both at `P-draft` and describe the same defect class. `export-schema-unvalidated` has already declared its blast radius unresolved and explicitly named this issue as a sibling it must not silently absorb. A blast-radius answer here that introduces a shared primitive creates a coupling that must be recorded in all three.
- Any framework-wide rule about the precedence key must coexist with `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, which treats `assets.run_worker_first === true` as an error for satellite redirect continuity. The same key is required in one context and forbidden in another.

## Decision Gates And Open Questions

- **G1 - Renderer repair in or out.** Does this issue repair `wranglerReviewConfigFromProject` itself, or only add the verification machinery? A new hard precondition without the renderer repair halts review deploy for every project.
- **G2 - Blast radius.** Local assertion inside `dev-cf-workers-deploy`, or a shared consumer-semantics validation primitive coordinated across the three sibling issues.
- **G3 - Authority surface.** Where the required runtime behaviour is declared: inline in the renderer's caller, as a declarative expectation attached to the phase contract, or as a schema constraint over the rendered Wrangler config.
- **G4 - Halt-evidence gap.** In scope here, or split to its own issue with an explicit non-drop record.

## Detailed Checklist

### W1 - Behavioural assertion

- [ ] Name the exact predicate the rendered review configuration must satisfy and the Cloudflare semantics it encodes.
- [ ] Name the surface that owns the predicate and justify it against existing primitives before adding a new one.
- [ ] State how the predicate reads for the non-review renderings so they remain unchanged.

### W2 - Pipeline ordering

- [ ] Identify every write in `runReviewDeploy` that precedes the first outward-facing action: the review-on project-config write and the Wrangler config write.
- [ ] Place the precondition boundary ahead of both.
- [ ] State the observable guarantee: a precondition failure leaves the working tree byte-identical to its pre-run state.

### W3 - Gate-to-generator binding

- [ ] State what binds the declared blocking probe in `subroutines/phases/review-deploy.md` to the generator.
- [ ] State the failing condition: a generator change that makes the declared gate unsatisfiable fails a test.

### W4 - Regression coverage

- [ ] Replace or extend the review key-set assertion in `test/deploy-core.test.ts` so it no longer pins the defective shape.
- [ ] Lock the positive direction: precedence expressed in review rendering. This test must fail against the current renderer.
- [ ] Lock the negative direction: precedence absent from `prep`, `go_live`, and review-off renderings.

### W5 - Halt evidence

- [ ] Decide G4.
- [ ] If in scope: extend `deploy-error.schema.json` so the failing operation's identifier is representable for this action, respecting `additionalProperties: false`.
- [ ] If split: record the non-drop obligation explicitly.

### W6 - Vocabulary coordination

- [ ] Agree one term set for consumer-contract validation, producer-side reconciliation, and runtime-behaviour verification across this issue and the two siblings.
- [ ] Record the agreed terms and the coupling in this brief.

## Acceptance Criteria

- A rendered review configuration that cannot produce the phase's required runtime behaviour is rejected before any file write, commit, push, build, or deployment.
- The behavioural precondition is asserted statically over the rendered value, not only through a live probe of a deployed site.
- Regression coverage locks both directions, and the presence test fails against the unfixed renderer.
- A generator change that makes the review phase's declared success gate unsatisfiable fails a test.
- The live probe remains in place and is not the sole guard for statically determinable defects.
- Halt evidence records the identifier of the failing operation, or the gap is explicitly split with a recorded non-drop obligation.
- A statically determinable precondition failure leaves the working tree unmodified.

## Done Means

Both consultant positions and every owed rebuttal round exist, G1 through G4 are resolved with named surfaces and named tests, and the synthesized decision is approvable into implementation planning without reopening blast radius.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup index; rows for `dev-cf-workers-deploy` scripts, kit, data, and subroutines.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live contract for review/go-live/prep config rendering, review pipeline ordering, and halt-failure persistence.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - shared static-assets config renderer the deploy skill spreads from.
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the wrapper whose invocation the missing precedence key suppresses.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` - phase contract declaring the blocking exactly-once probe.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - halt-evidence shape; closed at the top level.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - closed `review` object; today it cannot declare required routing behaviour.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - `forbidden_routing_keys_present` evidence field, the existing routing-key vocabulary.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the assertion that currently pins the defective review key set.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` - the only surface naming the precedence key, and it forbids it.

## Doc/Code Tensions

- **T1 (diverged, material).** The seed's `## Constraints And Exclusions` states the specific missing key "has already been fixed and regression-tested" and places it out of scope. Against this repository that is false: `wranglerReviewConfigFromProject` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` still returns only `name`, `compatibility_date`, `assets`, and `main`, and `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` asserts the review key set is exactly `["assets", "compatibility_date", "main", "name"]`. The fix, if it exists, landed in a consuming project, not in the framework renderer. This directly contradicts the seed's own acceptance criterion that the presence test "must fail against the unfixed renderer" — which presumes the renderer is unfixed. G1 exists because of this.
- **T2 (diverged).** `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` declares exactly-once runtime and widget probes blocking, while the renderer it depends on emits a configuration under which the wrapper is never invoked for asset-backed routes. The documented acceptance condition is unreachable through the skill's own rendering.
- **T3 (diverged).** The precedence-controlling keys appear nowhere in `dev-cf-workers-deploy`. The framework has no surface on which their absence could be detected; the behaviour is unrepresented rather than defaulted. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` closes the `review` object with `additionalProperties: false`, so today there is no declared place for it either.
- **T4 (diverged, cross-skill).** The precedence key is named exactly once in the repository, in `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, where `assets.run_worker_first === true` is an error. The same key is required by review mode and forbidden by satellite redirect continuity. Any framework-wide encoding must be context-scoped, not global.
- **T5 (confirmed).** Halt evidence cannot carry the failing build identifier for this action. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` is `additionalProperties: false` at the top level and declares `first_build_uuid` only inside `recovery`, which `runReviewDeploy` never populates. `writeFailure` in `deploy-core.ts` builds its payload from the halt's code, message, phase, run id, and timestamp, discarding the `build_uuid` detail passed at the `BUILD_POLL_FAILED` halt.
- **T6 (confirmed).** The wrapper matches its documented contract: it fetches through the `ASSETS` binding, returns non-HTML responses untouched, and removes prior runtime/widget tags before appending, which is what makes exactly-once injection hold once it is actually invoked.
- **T7 (confirmed).** Index rows for `.claude/skills/dev-cf-workers-deploy/` and its listed children match live reality; no index drift observed for the surfaces this pass relied on.

## Addendum Log

- 2026-08-07 - Operator scope lock (G1): the framework-side renderer repair IS in scope. This issue repairs `wranglerReviewConfigFromProject` to express handler precedence and ships the static assertion already satisfied. The seed's "already fixed, out of scope" exclusion is overridden for the framework renderer; the consuming project's local remediation remains out of scope.
- 2026-08-07 - Operator scope lock (G2): blast radius stays local to `dev-cf-workers-deploy`. No shared consumer-semantics validation primitive is built in this issue. The sibling issues `csp-contract-drift` and `export-schema-unvalidated` share vocabulary only; no code coupling is created and no extraction trigger is recorded.
- 2026-08-07 - Operator scope lock (G3): the required runtime behaviour is declared as a typed check in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` beside the renderer. No new JSON Schema file for the rendered Wrangler config and no new phase-frontmatter declaration format.
- 2026-08-07 - Operator scope lock (G4): the halt-evidence identifier gap is repaired inside this issue. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` gains the failing operation's identifier; no separate issue is split off.
- 2026-08-07 - Imported from `issues/open/render-behavior-unverified.md` through the portable seed report import flow. Inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Seed anchor `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` and `SKILL.md` were not opened in this pass and carry no re-resolution verdict.

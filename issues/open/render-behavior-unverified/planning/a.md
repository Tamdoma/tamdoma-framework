# Position

Interview scan:

- **Scope** - asked (batch 1, Q1); answered 1-A. The framework-side renderer repair is in scope. Recorded as a scope lock in `../planning/plan.md` `## Addendum Log`.
- **Decision triggers** - asked (batch 1, Q2 and Q3); answered 2-A and 3-A. Blast radius stays local to `dev-cf-workers-deploy`; the required behaviour is declared as a typed check beside the renderer.
- **Acceptance criteria** - no material fuzz beyond Q1. The seed's criteria are concrete and testable; the "presence test must fail against the unfixed renderer" clause resolves cleanly under 1-A: the test is authored first against today's renderer, fails, and passes after the repair.
- **Non-goals** - asked (batch 1, Q4); answered 4-A. The halt-evidence identifier gap is repaired inside this issue.
- **Risk/rollout posture** - asked (folded into Q1); resolved by 1-A. Because the renderer repair ships with the assertion, no review deploy is bricked. The residual cross-skill boundary with `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` is carried as R2 below.

## The defect is a type that describes an inert shape

The seed frames this as a missing key. That framing understates it. `WranglerReviewConfig` is a type that *declares* the review rendering complete — `WranglerStaticAssetsConfig` intersected with `main` and `assets.binding: "ASSETS"` — and the renderer satisfies that type exactly (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The type is the framework's written statement of what a review config is, and that statement is wrong. Nothing was forgotten against a correct specification; the specification itself omits the behaviour.

That matters because it tells you where the repair belongs. A runtime guard bolted beside a type that still describes the inert shape leaves the wrong specification in place and adds a second, redundant source of truth. Correcting the type first makes the omission uncompilable, and the runtime guard then becomes a narrow defence against inputs that bypass the type rather than the primary detector.

## The skill already owns both primitives this needs

No new abstraction, file, or convention is required. Two existing primitives in the same file cover the whole repair:

1. **Literal-typed required field.** `WranglerReviewConfig` already forces a specific literal value into the rendered object through `assets: WranglerStaticAssetsConfig["assets"] & { binding: "ASSETS" }` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The precedence key is the same kind of requirement and takes the same form.
2. **Named-key predicate over a rendered config.** `forbiddenRoutingKeys` filters a hardcoded key list against a rendered object and its result is persisted as `forbidden_routing_keys_present` in prep evidence (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`). The behavioural precondition is that predicate's positive counterpart and belongs beside it, with the same signature shape.

I searched for any existing consumer-semantics validation surface before concluding absence: the configured index rows for `dev-cf-workers-deploy` and its `scripts/`, `data/`, `kit/`, and `subroutines/` children (`.claude/docs/reference-index.md`), the shared renderer `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`, the skill's schema directory `.claude/skills/dev-cf-workers-deploy/data/`, and the only repository surface that names the precedence key at all, `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`. There is no existing "assert a rendered artifact against a consuming runtime's semantics" primitive; there is an existing negative-key predicate, which is what the repair should mirror rather than replace.

## The precondition boundary already exists and is one line too low

`runReviewDeploy` already runs a precondition above every write: `assertReviewWrapperMatchesKit` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The first mutation is the review-on project-config write, and the Wrangler config write follows it. The rendered value the assertion needs does not exist yet at that point only because the render is inlined into the second write's argument, and because the renderer halts unless `config.review.mode === "on"`, which is true only after the first write (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

That is an ordering accident, not a constraint. Building `reviewOnConfig` in memory, rendering from it into a local, asserting, and only then performing both writes satisfies "a precondition failure leaves the working tree unmodified" with no restructuring of the phase.

## The gate-to-generator binding is the corrected type plus one test

The seed asks that a generator change which makes the declared success gate unsatisfiable fail a test. Under 3-A the honest binding is: the corrected `WranglerReviewConfig` type makes the omission fail typecheck, and one test asserts the rendered review config satisfies the same predicate the live widget probe depends on. Parsing `subroutines/phases/review-deploy.md` to derive expectations would introduce a declaration format no surface in this skill reads today and is overreach under 2-A and 3-A. The phase contract should still gain one sentence naming the static precondition as blocking, which closes T2 in the brief.

# Recommended Direction

Four workstreams, all inside `dev-cf-workers-deploy`, no new files except tests.

**A. Correct the review type, then the renderer.**
Intersect the precedence requirement into `WranglerReviewConfig`'s `assets` member alongside the existing `binding: "ASSETS"` literal, then satisfy it in `wranglerReviewConfigFromProject` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Order matters for evidence: the type change alone should break the build, demonstrating that the framework's own specification now rejects the shipped shape.

**B. Add the positive predicate and raise the precondition boundary.**
Add a `missingBehaviorKeys`-shaped predicate beside `forbiddenRoutingKeys`, same file, same `(value: object) => string[]` shape. In `runReviewDeploy`, hoist `reviewOnConfig` construction and the review render above the first write, assert the predicate returns empty immediately after `assertReviewWrapperMatchesKit`, and write both artifacts from the already-validated rendered value.

**C. Lock the negative direction where the skill already locks it.**
`staticReviewOffConfig` already halts with `REVIEW_MODE_ACTIVE` when a review-off rendering still carries `main` or `assets.binding` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Extend that same check to the precedence key. Prep and go-live renderings need no change: they never intersect the review type, so the key cannot appear there by construction.

**D. Make the failing operation representable in halt evidence.**
`DeployHalt` already carries a `context` record and the `BUILD_POLL_FAILED` halt in `runReviewDeploy` already passes `build_uuid` into it (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The value is discarded only because `writeFailure` builds its payload from code, message, phase, run id, and timestamp, and because the error schema is closed at the top level (`.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`). Add one optional top-level `build_uuid` string property to the schema and emit it from `writeFailure` when the halt context carries one. No call site changes.

Declare the static precondition as blocking in `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md`, one sentence, alongside the existing blocking list.

# Risks

**R1 - The literal shape must be verified against the pinned wrangler version. Highest risk in the issue.**
Cloudflare has expressed handler-versus-asset precedence in more than one form across wrangler releases, and the framework pins a version at `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`. Committing a literal type before confirming the exact key name, placement, and value type against that pinned version would encode a second wrong specification with more confidence than the first. Implementation planning must resolve this against the pinned version's actual schema, not from memory. If the pinned version expects a non-boolean form, the type intersection changes shape but the workstream structure does not.

**R2 - The same key is required here and forbidden elsewhere.**
`.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` treats the precedence key as an error for satellite redirect continuity. 2-A keeps this issue local, so no framework-wide rule is introduced and no conflict is created. The boundary must be recorded and the disjointness of the two skills' project sets confirmed, or a built-site review project run through that verifier would fail on a config this issue requires.

**R3 - The halt-code list is duplicated.**
`HALT_CODES` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and the `error_code` enum in `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` are hand-maintained copies. A new code added to one and not the other type-checks and then fails at write time inside `writeJsonAtomic`, in the error path, where it is least likely to be exercised. If a distinct halt code is introduced for the new precondition, both must change and a test must cover the error artifact write. Reusing `INVALID_CONFIG` avoids this entirely at the cost of diagnosability; given that this whole issue is about diagnosable failure, I favour the distinct code and paying the duplication cost. Repairing the duplication itself is out of scope.

**R4 - The error schema version bump has a five-literal blast radius.**
`_schema_version` is pinned as a const in the schema, assigned in `writeFailure`, declared in the `DeployError` type at `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, and asserted twice in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Widening the schema without bumping would let a stale reader reject valid new artifacts.

**R5 - Review mode's serving cost changes.**
With precedence expressed, every request in the review window runs the worker, including non-HTML assets. The wrapper returns non-HTML responses untouched (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`), so correctness holds, but per-request latency and Workers invocation count rise for the duration of review. This is inherent to the feature working at all and is review-scoped, not a regression.

**R6 - A test currently pins the defect.**
`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` asserts the review key set is exactly `["assets", "compatibility_date", "main", "name"]`. Any implementation that does not update this test fails, and any implementation that updates it carelessly can weaken the assertion into meaninglessness. It must stay an exact-shape assertion, with the key added, not relaxed into a subset check.

# Simpler Alternative

Drop workstream B's runtime predicate and rely on the corrected type plus tests alone.

This is genuinely cheaper and covers the reproduced failure completely: the defect originated in the framework's renderer, and a corrected type makes that origin uncompilable. It fails the seed's acceptance criterion that a rendered configuration which cannot produce the required behaviour is *rejected before any write*, because a type is erased at runtime and cannot see a config that reaches the write path by any route other than the renderer.

I do not recommend it as the primary path, but it is the correct fallback if implementation planning finds that the predicate can only ever observe values the type already guarantees. In that case the predicate is dead code and the honest answer is the type plus the test, not a ceremonial runtime check. The precondition-boundary hoist in workstream B should happen regardless, since the working-tree-unmodified criterion depends on it and not on the predicate.

# Checklist

### A - Type and renderer

- [ ] Confirm the exact precedence key name, placement, and value type against the version pinned in `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`. Record the source. Nothing below is safe until this is settled.
- [ ] Intersect the confirmed requirement into `WranglerReviewConfig`'s `assets` member in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, mirroring the existing `binding: "ASSETS"` literal form.
- [ ] Verify the type change alone fails the build before touching the renderer; capture that failure as evidence.
- [ ] Satisfy the requirement in `wranglerReviewConfigFromProject`.
- [ ] Confirm `wranglerConfigFromProject` and `wranglerGoLiveConfigFromProject` are unchanged.

### B - Predicate and precondition boundary

- [ ] Add the positive-key predicate beside `forbiddenRoutingKeys`, same file, same `(value: object) => string[]` shape.
- [ ] Decide the halt code: distinct new code (both `HALT_CODES` and the error-schema enum) or reuse of `INVALID_CONFIG`. Record the choice and its diagnosability tradeoff.
- [ ] In `runReviewDeploy`, hoist `reviewOnConfig` construction and the review render above the `writeYamlAtomic` project-config write.
- [ ] Assert the predicate immediately after `assertReviewWrapperMatchesKit`, before any write.
- [ ] Write both the project config and the Wrangler config from the already-validated rendered value; do not re-render.

### C - Negative direction

- [ ] Extend the `staticReviewOffConfig` guard so a review-off rendering carrying the precedence key halts with `REVIEW_MODE_ACTIVE`, alongside its existing `main` and `assets.binding` checks.
- [ ] Confirm no change is needed for prep and go-live renderings, and state why in the implementation brief.

### D - Halt evidence

- [ ] Add an optional top-level `build_uuid` string property to `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`, preserving `additionalProperties: false`.
- [ ] Emit it from `writeFailure` when the halt context carries a string `build_uuid`; no call-site changes.
- [ ] Bump `_schema_version` in all five locations: the schema const, the `writeFailure` payload, the `DeployError` type in `scripts/libraries/contracts.ts`, and both test literals.

### E - Phase contract

- [ ] Add one sentence to `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` naming the static behavioural precondition as blocking, alongside exact-file commit scope, remote-commit equality, build success, and the exactly-once probes.

### F - Regression coverage

- [ ] Update the review-config assertions in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` to the new exact shape and exact key set. Author this first and record that it fails against the pre-repair renderer.
- [ ] Unit-test the predicate over a review-shaped object with the key absent and with it present.
- [ ] Test that `runReviewDeploy` halting on the precondition leaves the project config and `wrangler.jsonc` byte-identical to their pre-run contents, with no commit, push, build trigger, or probe attempted.
- [ ] Extend the existing `REVIEW_MODE_ACTIVE` test to cover the precedence key in a review-off rendering.
- [ ] Assert prep and go-live rendered configs do not carry the precedence key, in the style of the existing prep forbidden-key assertions.
- [ ] Test that a `BUILD_POLL_FAILED` halt in review deploy writes an error artifact carrying the failing build identifier.
- [ ] Run the skill's full test suite and typecheck; confirm which command actually covers `.claude/skills/dev-cf-workers-deploy/` rather than assuming `bun run hooks:typecheck` does.

### G - Boundaries

- [ ] Record in the implementation brief that `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` forbids the same key for satellite redirect continuity, and confirm the two skills' project sets are disjoint.
- [ ] Confirm no change to `kit/lens-review-worker.mjs`, `probeReviewWidget`, `expectedReviewCommit`, or the shared renderer in `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`.

## Rebuttal Addendum

Pending rebuttal round 1 from slot A.

## Fidelity Audit

Not applicable until the implementation phase reaches the fidelity audit.

## Addendum Log

- 2026-08-07 - Placeholder file created during portable seed import.
- 2026-08-07 - Position-interview lane fired; five-surface scan recorded, batch 1 delivered, awaiting operator answers.
- 2026-08-07 - Operator answered 1-A, 2-A, 3-A, 4-A. Scope locks appended to the shared brief; independent slot A planning position written against the locked scope.

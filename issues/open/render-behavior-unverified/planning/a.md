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

### Rebuttal Round 1

Slot B and I agree on the shape of the repair: local to `dev-cf-workers-deploy`, review-only key, render-and-assert before both writes, phase contract updated, narrow optional `build_uuid` on the error contract. Six things separate us. I concede two, and four are defects in slot B's plan that would either fail to deliver its own evidence or leave the issue's defect standing in a second place.

**1. Slot B's verification commands cannot type-check the file it proposes to change. Highest severity, and it invalidates its own central evidence step.**

Slot B's checklist closes with `bun run hooks:typecheck` and `bun run hooks:verify`. Neither reaches `deploy-core.ts`. `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`; `hooks:verify` resolves to `hooks:verify:core`, which is that same typecheck plus hook self-tests. The one script whose file list names this skill, `test:migrate-deploy-workers:typecheck`, covers `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` and nothing else. `skills:typecheck` is an explicit file list that names no `dev-cf-workers-deploy` file at all. `tsconfig.skills.json` would cover the whole skill tree via `.claude/skills/**/*.ts`, but no package script invokes it. The string `dev-cf-workers-deploy/scripts/deploy-core.ts` does not occur anywhere in `package.json`.

The consequence is not cosmetic. Slot B's direction item 1 extends the review assets type and relies on the type to hold the requirement; my workstream A relies on the type change breaking the build as evidence. Neither is observable today: `bun test` strips types without checking them, so a wrong or dropped literal in `WranglerReviewConfig` produces no failure anywhere in this repository. The acceptance criterion "a generator change that makes the review phase's declared success gate unsatisfiable fails a test" is not satisfiable through the type on the current wiring.

This is a gap in both positions, not only slot B's. The fix is one addition: add `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to the existing `test:migrate-deploy-workers:typecheck` file list in `package.json`. That reuses a script that already exists for exactly this skill family rather than adding a new one, and it turns the typed requirement into a real gate. Synthesis must decide this explicitly; without it the type carries no enforcement and the runtime assertion becomes the only detector, which changes how much weight the assertion has to bear.

**2. Slot B's assertion placement is tautological, and its stated mitigation is a self-comparison.**

Slot B proposes the renderer "assert its completed object before returning it," and answers the tautology objection by comparing `main` to the configured review wrapper path. In `wranglerReviewConfigFromProject` the rendered `main` is assigned as `config.review.wrapper_path` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Comparing the rendered value back to the same expression is `x === x`. The other two members of the triple are worse: `assets.binding` is already forced to the literal `"ASSETS"` by `WranglerReviewConfig`, and under slot B's own item 1 `run_worker_first` becomes a rendered literal too. An assertion over an object literal the same function just built, whose every asserted member is a literal the type already fixes, cannot fail on any input. It is dead code, and slot B's own "tautological check risk" bullet is the correct diagnosis of it.

My placement in `runReviewDeploy` is only marginally better on this axis and I will not pretend otherwise — there is one render site, so the assertion mostly observes values the type guarantees. What actually makes the check non-tautological is available and neither of us named it: `runReviewDeploy` already computes `wrapperPath` through `reviewWrapperPath(handoff.inputs.project_root, config)` and passes it to `assertReviewWrapperMatchesKit`, which verifies that file against the kit before anything is written (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The rendered `main` and that kit-verified wrapper come from two different derivations of the project root and config. Asserting the rendered `main` resolves to the wrapper that was just proved kit-identical is a real cross-source check: it fails if the handoff's project root and the config's `wrapper_path` disagree, which is precisely the class of thing a `main` value can get wrong once it is not a literal.

Merged position: assert at the `runReviewDeploy` boundary, immediately after `assertReviewWrapperMatchesKit`, over the rendered value about to be written, cross-checking `main` against the kit-verified wrapper rather than against `config.review.wrapper_path`.

**3. Slot B leaves the runtime negative guard untouched and covers the negative direction with tests only. That contradicts its own mode-leakage risk.**

Slot B's item 4 adds negative assertions "across prep, review-off, and go-live outputs" but explicitly preserves "the current review-off guards for `main` and `assets.binding`" — that is, the runtime guard is not extended, only the test suite is. `staticReviewOffConfig` is not a test; it is the guard on the `go_live` path that halts with `REVIEW_MODE_ACTIVE` when the review-off rendering still carries a Worker main module or assets binding (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). It is the last check between a review-mode config and a production cutover.

Slot B names mode leakage from the shared renderer as a risk and then defends against it only in CI. If `renderWorkersStaticAssetsConfig` ever emits worker-first routing — the exact leak slot B fears — `staticReviewOffConfig` passes it through and `go_live` ships a production config that routes every asset request through Worker code. Extending the existing `hasOwnProperty` condition in that same function to the precedence key is one clause in a guard that already exists. I concede the guard is defensive today, since `staticReviewOffConfig` renders through `wranglerConfigFromProject`, which structurally cannot emit the key. That is an argument for the cost being near zero, not for omitting it.

**4. Slot B's halt-evidence projection rule re-creates this issue's defect one function away.**

Slot B would "project only the build-poll identifier from halt context" and assert that "unrelated failure artifacts do not invent a build identifier." Gating on the halt code misses a real case: the review-off path halts `REVIEW_MODE_ACTIVE` with `"review-off Workers Build did not succeed"` and already puts `build_uuid` and `status` into the halt context (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). That is a failed Workers Build whose identifier is available and discarded, which is the same gap the seed raised, in a different phase. Slot B's rule would ship the repair and leave that one standing.

The structural rule answers slot B's "do not invent" concern without a code allowlist: `writeFailure` emits `build_uuid` when, and only when, the halt's `context` carries a string under that key. `DeployHalt.context` is typed `Record<string, string | number | boolean | null>` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`), so the narrowing is a type guard, not a heuristic, and no halt that does not already carry an identifier can produce one. No call sites change. Slot B's code gate is strictly more code and strictly less coverage.

**5. Slot B's test change weakens the assertion that catches the leak it worries about.**

Slot B would "replace the old exact four-key review assertion with checks for the full behavioral triple." The current test is not only a key-set check: it asserts the whole rendered object with `toEqual` and then separately asserts the sorted key set (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `review config adds only main and the named assets binding to the static shape`). Those two assertions are the only thing in the suite that fails when an unexpected key appears in the review rendering. Replacing them with three field checks would let any extra key through silently — the mode-leakage class slot B lists as a risk, now undetectable in the direction it can actually arrive from.

Correct move: keep both assertions and update their expected values, then add the triple check as additional coverage. Exact-shape assertions get updated, never relaxed into subset checks. This is my R6 and it survives contact with slot B's plan unchanged.

**6. Concessions.**

*Halt code.* I favoured a distinct halt code for the behavioural precondition and paying the `HALT_CODES`-versus-schema-enum duplication cost. Slot B's argument is better on this repository's evidence. `wranglerReviewConfigFromProject` already halts `INVALID_CONFIG` at `validation/preflight` for the adjacent "review mode is not on" failure (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`), so reuse is the local idiom rather than a compromise, and the duplication is real: `HALT_CODES` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and the `error_code` enum in `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` are hand-maintained copies whose divergence fails only at error-write time. I withdraw the distinct code. The diagnosability I was buying is recoverable at zero cost by naming the specific unsatisfied requirement in the halt message and putting it in the halt `context`, which the same structural rule in point 4 then persists.

*Precedence key identity.* My R1 held the exact key name, placement, and value form as the highest risk in the issue and slot B asserted `assets.run_worker_first === true` without naming how it was verified. The repository does corroborate the key: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` models it as `assets?: { directory?: string; run_worker_first?: boolean }` and errors on `=== true`, and the pinned version is `4.54.0` (`.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`). So the key name and the boolean form are consistent with the only surface in this repository that models them, and slot B's naming is right even though its position did not ground it. I am downgrading R1 from blocking to an implementation-phase confirmation against the 4.54.0 schema, with one open point that matters for R5: if that version also accepts a route-pattern list for this key, scoping review routing to HTML paths instead of all requests is available and would remove the "every asset request runs the worker" cost. Record it as an option to evaluate, not a decision to take now.

**7. Adopted from slot B without change.**

Slot B's vocabulary set — **consumer contract**, **producer-side behavioural assertion**, **runtime probe** — is clean, maps onto the three surfaces this issue actually has, and creates no shared code, which is what G2 requires. I adopt it. Neither of our checklists carries W6's second half: the agreed terms must be recorded in `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md`, not only here, or the coordination is asserted and never performed.

Slot B's error-contract drift risk is also correctly stated and slightly under-specified. "Advance the schema version consistently" is five literals: the schema `const`, the `writeFailure` payload, the `DeployError` type in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, and two assertions in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. All five carry `1.1.0` today.

## Fidelity Audit

Not applicable until the implementation phase reaches the fidelity audit.

## Addendum Log

- 2026-08-07 - Placeholder file created during portable seed import.
- 2026-08-07 - Position-interview lane fired; five-surface scan recorded, batch 1 delivered, awaiting operator answers.
- 2026-08-07 - Operator answered 1-A, 2-A, 3-A, 4-A. Scope locks appended to the shared brief; independent slot A planning position written against the locked scope.
- 2026-08-07 - Slot A planning rebuttal round 1 written against slot B's independent position. Conceded the halt code to `INVALID_CONFIG` and downgraded R1; raised the missing typecheck coverage for `deploy-core.ts`, the tautological in-renderer assertion, the untouched `staticReviewOffConfig` guard, the code-gated halt-evidence projection, and the weakened review-config test.

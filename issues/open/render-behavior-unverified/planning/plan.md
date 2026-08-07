# Planning Brief - render-behavior-unverified

## User Intent Snapshot

- **Requested change:** Stop the built-site review deploy pipeline from being able to emit a Wrangler configuration that cannot produce the runtime behaviour review mode exists to produce, and stop discovering that class of defect only after commit, push, cloud build, and full deployment.
- **Outcome sought:** A rendered configuration destined for an external runtime is asserted against the consuming runtime's semantics, statically, on the in-memory value, before any file write or outward-facing action; a phase's declared success gate is reachable by the artifact that phase itself generates.
- **Why this matters now:** A live client-review round enabled review mode, passed wrapper byte-equality, exact-file commit scope, remote branch equality, build success, and full-rollout deployment, then failed its final live widget probe with zero injected scripts. The wrapper was correct and deployed; it was simply never invoked, because the generated configuration named the worker entrypoint and asset binding but omitted the key that places the worker ahead of asset resolution. Every reviewable page is an asset-manifest hit, so review mode could never pass its own acceptance check on any real page, deterministically, for every project on this install.
- **Constraints and exclusions:**
  - Do not remove the live widget probe. Deployment-time verification stays; it stops being the first detector of statically determinable defects.
  - Do not weaken commit-scope, byte-equality, or remote-equality gates; they were correct and are not implicated.
  - Do not apply the behaviour-bearing key outside the mode that requires it. The non-review (`go_live` / static) rendering must remain unchanged, and downstream proofs that depend on the review-off shape must keep working — specifically the `staticReviewOffConfig` guard at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and the forbidden-routing-key evidence field in `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`.
  - The seed declares the specific missing key "already fixed and regression-tested" as local remediation. That claim does not hold against this repository; see `## Doc/Code Tensions` T1. The operator has since overridden it: the framework-side renderer repair is in scope.
  - The evidence-identifier gap is repaired inside this issue.
- **Decision trigger:** Planning is decided. `## Decision` records D1 through D10 with named surfaces, named halt behaviour, and named tests; no blast-radius question remains open.

## Scope

1. **Review configuration rendering.** `wranglerReviewConfigFromProject` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` spreads the static config and adds `main` plus `assets.binding`. The review-only type `WranglerReviewConfig` declares that shape complete, so the framework's own written specification omits the behaviour.
2. **Producer-side behavioural assertion.** Verification that the rendered review configuration actually expresses "the worker handles requests for asset-backed paths", executed on the in-memory value before any write.
3. **Pipeline ordering inside `runReviewDeploy`.** Statically determinable preconditions precede the first write, so a precondition failure leaves the working tree unmodified.
4. **Gate-to-generator binding.** `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` declares exactly-once runtime/widget probes as blocking. The phase contract must name the producer-side prerequisite that makes those probes reachable, and a test must fail when the generator stops satisfying it.
5. **Regression coverage.** `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` currently pins the review key set as exactly `["assets", "compatibility_date", "main", "name"]` — a test that actively locks the defective shape. Coverage must lock both directions without weakening the existing exact-shape assertions.
6. **Type enforcement wiring.** `deploy-core.ts` is not covered by any type-check target in `package.json`, so a typed requirement is not currently an enforced requirement.
7. **Halt evidence identifier.** `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` is `additionalProperties: false` at the top level and declares a build identifier only as `recovery.first_build_uuid`. Halts that already carry `build_uuid` in their context discard it at `writeFailure`.
8. **Boundary and vocabulary.** The same precedence key is required by review mode and rejected by redirect-continuity verification. The boundary is recorded as mode-scoped, and one vocabulary set is shared with the sibling issues `csp-contract-drift` and `export-schema-unvalidated` without shared code.

## Non-Goals

- No change to the live probe's existence, its exactly-once semantics, or `probeReviewWidget`.
- No change to `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`; the wrapper matches its documented contract and is correct once invoked.
- No change to the `go_live` or `prep` rendered configuration shape, and no change to `renderWorkersStaticAssetsConfig` in `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`.
- No change to commit-scope, push, or remote-commit-equality behaviour in `expectedReviewCommit`.
- No shared consumer-semantics validation primitive, no new JSON Schema file for the rendered Wrangler config, no new phase-frontmatter declaration format, no new halt code.
- No repair of the `HALT_CODES`-versus-error-schema-enum duplication itself.
- No change to `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`.
- No remediation of the specific consuming project that hit this failure.

## Inputs Reviewed

- Imported seed report: `issues/open/render-behavior-unverified.md`.
- `.claude/docs/reference-index.md` rows for `dev-cf-workers-deploy` and its kit, data, scripts, and subroutine surfaces.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `WranglerReviewConfig`, `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `wranglerReviewConfigFromProject`, `forbiddenRoutingKeys`, `staticReviewOffConfig`, `runPrep`, `runReviewDeploy`, `assertReviewWrapperMatchesKit`, `expectedReviewCommit`, `writeFailure`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES`, `DeployHalt`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DeployError`.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — `renderWorkersStaticAssetsConfig`.
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`, `kit/quickref.md`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`, `data/deploy-log.schema.json`, `data/project-deploy.schema.json`, `data/wrangler-version.txt`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — review-config, prep, review build-failure, and halt-enum parity assertions.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` and `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`.
- `package.json`, `tsconfig.hooks.json`, `tsconfig.skills.json` — type-check target coverage.
- Sibling planning briefs `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md`.

## Deliverables

- A corrected review-only type plus a repaired renderer that expresses handler-versus-asset precedence.
- A producer-side behavioural assertion over the exact rendered values, executed before any write.
- A repositioned precondition boundary in `runReviewDeploy` such that a precondition failure leaves the working tree unmodified.
- A type-check target that actually covers the file carrying the corrected type.
- A phase-contract sentence binding the declared blocking probe to its producer-side prerequisite.
- Bidirectional regression coverage that strengthens rather than replaces the existing exact-shape assertions.
- A representable failing-operation identifier in halt evidence.
- A mode-scoped boundary record and a shared vocabulary recorded across three briefs.

## Vocabulary

Agreed across this issue and the two siblings, as naming only — no shared code, no extraction trigger:

- **Consumer contract** — the runtime semantics the generated artifact must satisfy in the system that consumes it (here, Cloudflare's handler-versus-asset precedence).
- **Producer-side behavioural assertion** — the static check the generator runs over its own rendered in-memory value before emitting it.
- **Runtime probe** — the post-deployment observation that remains the final external proof (here, the exactly-once widget probe).

## Judge Synthesis

Both slots converged on the same repair shape and diverged on six points of execution precision. Five resolved on evidence; one is a gap neither position originally carried.

**Where the two positions already agreed.** Local blast radius, a review-only key, one rendered value hoisted above both writes, the live probe retained, review-off protection extended, a narrow optional `build_uuid`, and no shared cross-issue code. None of this needed adjudication.

**Resolved for slot B — exact-value assertion over presence checking.** Slot A proposed a `missingBehaviorKeys(value: object): string[]` predicate mirroring the existing `forbiddenRoutingKeys` signature. Slot B showed that signature is wrong for the job: presence checking accepts `run_worker_first: false`, accepts a route-pattern array covering only some paths, and cannot express a cross-value equality between `main` and the wrapper path. Reusing `forbiddenRoutingKeys`' placement is right; copying its generic shape is not, because that helper checks top-level key presence for evidence purposes while this assertion validates nested values. Slot B's exact behavioural triple is adopted.

**Resolved for slot B — `INVALID_CONFIG` reuse.** Slot A initially favoured a distinct halt code for diagnosability. Slot B's cost accounting is correct and slot A conceded it in round 1: a new code requires synchronized edits to `HALT_CODES`, the closed `error_code` enum, `kit/quickref.md`, and the parity test `deploy error schema halt enum matches runtime halt codes`, and buys no distinct recovery action. `wranglerReviewConfigFromProject` already halts `INVALID_CONFIG` at `validation/preflight` for the adjacent "review mode is not on" failure, so reuse is the local idiom. Diagnosability is recovered at zero cost through the halt message and `DeployHalt.context`.

**Resolved for slot B — mode-scoped boundary, not project-set disjointness.** Slot A's checklist asked implementation to prove the two skills' project sets are disjoint. Slot B showed that is unprovable and the wrong frame: `verify-redirect-continuity` is a generic `test-verify` subroutine over a supplied `dist` and optional Wrangler config, not a satellite-only discriminator. The durable rule is mode-scoped — worker-first routing is required while review is on and must be absent from review-off, prep, and go-live static proofs — which lets one project pass through both contexts at different times.

**Resolved for slot A — the runtime review-off guard, not tests alone.** Slot B's independent position covered the negative direction with tests and explicitly preserved the existing `staticReviewOffConfig` guard unchanged. Slot A argued that guard is the last runtime check before a production cutover and must reject the precedence key too, or the mode leakage slot B itself flagged would ship. Slot B adopted this in round 1. Slot A's concession stands on the record: the guard renders through `wranglerConfigFromProject`, which cannot emit the key today, so this is defensive depth at one clause of cost — an argument for its cheapness, not for omitting it.

**Resolved for slot A — the assertion's call site and its cross-source check.** Slot B's independent position had the renderer assert its own completed object before returning it. Slot A showed that is dead code: every asserted member is a literal the type fixes, and slot B's anti-tautology mitigation — comparing rendered `main` to the configured wrapper path — is a self-comparison, since `main` is assigned from that same expression. Slot B's own direction already placed the render-and-assert at the `runReviewDeploy` boundary, so this resolves to one call site rather than two. Slot A's cross-source strengthening is adopted: compare the rendered `main` against the wrapper path that `assertReviewWrapperMatchesKit` just proved kit-identical, which fails when the handoff's project root and the config's `wrapper_path` disagree.

**Resolved on evidence — the key identity.** Slot A held the exact key name, placement, and value form as the highest risk in the issue. Slot B resolved it against the pinned toolchain: wrangler `4.54.0` accepts `assets.run_worker_first` as `boolean | string[]`, and literal `true` routes every request to the User Worker. The repository corroborates the shape independently — `verify-redirect-continuity.ts` models it as `assets?: { ...; run_worker_first?: boolean }`. The literal `true` form is adopted. The array form remains a recorded option for the serving-cost concern, not a decision taken now.

**Resolved on evidence — the type-first evidence step.** Slot A wanted the type change alone to break the build as evidence; slot B called that transient ceremony that leaves no durable coverage and preferred authoring the renderer test first so it fails against today's object. Slot B is right about the durable artifact. Slot A's round-1 finding then makes the point moot in the other direction as well: no type-check target covers `deploy-core.ts`, so the compiler failure is not observable at all. The test-first proof is adopted and the ceremony step is dropped.

**The gap neither position carried — type enforcement wiring.** `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`; `skills:typecheck` is an explicit file list naming no `dev-cf-workers-deploy` file; the only script that names this skill, `test:migrate-deploy-workers:typecheck`, covers `scripts/libraries/cf-rest.ts` alone; `tsconfig.skills.json` would cover the tree but no script invokes it. The string `dev-cf-workers-deploy/scripts/deploy-core.ts` does not occur in `package.json`. Both positions rely on the corrected type carrying the requirement, and slot B's round 1 states the final literal type "supplies compile-time protection" — which is false on the current wiring. Without this, the type is documentation and the runtime assertion is the only detector. Adding the one file path to the existing `test:migrate-deploy-workers:typecheck` list reuses a script that exists for exactly this skill family. It touches `package.json`, one line outside the skill folder; that is verification wiring for this skill, not the shared validation primitive G2 excluded, and it is flagged here so approval is informed rather than implied.

## Decision

- **D1 — Correct the review-only type, then the renderer.** Intersect `run_worker_first: true` into `WranglerReviewConfig`'s `assets` member alongside the existing `binding: "ASSETS"` literal, and satisfy it in `wranglerReviewConfigFromProject`. Review-only: the shared renderer and the prep/go-live renderers are untouched.
- **D2 — Assert the exact behavioural triple, not key presence.** The producer-side behavioural assertion takes the typed rendered review config plus the kit-verified wrapper path and requires all three: `main` equals that wrapper path, `assets.binding === "ASSETS"`, and `assets.run_worker_first === true`. No generic `(value: object) => string[]` predicate. Placement beside `forbiddenRoutingKeys` in `deploy-core.ts`; signature is its own.
- **D3 — One call site, above both writes.** `runReviewDeploy` builds `reviewOnConfig` in memory, renders the review Wrangler value into a local, and runs the assertion immediately after `assertReviewWrapperMatchesKit` — before the project-config write and before the `wrangler.jsonc` write. Both artifacts are written from that single already-asserted value; the renderer is not invoked again inside a write expression, and the renderer does not assert its own output.
- **D4 — Reuse `INVALID_CONFIG` at `validation/preflight`.** No new halt code. The halt message names the failed member of the triple and `DeployHalt.context` carries the observed values.
- **D5 — Extend the runtime review-off guard.** `staticReviewOffConfig` halts `REVIEW_MODE_ACTIVE` when the review-off rendering carries `assets.run_worker_first`, alongside its existing `main` and `assets.binding` clauses.
- **D6 — Code-agnostic halt-evidence projection.** Add an optional top-level `build_uuid` string to `deploy-error.schema.json`, preserving `additionalProperties: false`, and mirror it on `DeployError`. `writeFailure` emits it whenever the halt's `context` carries a string under that key — not gated on `BUILD_POLL_FAILED`, so the review-off `REVIEW_MODE_ACTIVE` build failure that already carries an identifier stops discarding it. No call-site changes. `_schema_version` advances in all five literals that carry `1.1.0` today.
- **D7 — Strengthen tests; never relax them.** The existing whole-object `toEqual` and sorted key-set assertions on the review rendering are kept and updated to the new expected values; they are not replaced by field checks. The renderer test is authored before the repair and recorded as failing against the current renderer. No transient type-change-alone evidence step.
- **D8 — Make the type an enforced requirement.** Add `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to the `test:migrate-deploy-workers:typecheck` file list in `package.json`. This is the only change outside the skill folder and exists solely so D1's typed requirement is checked by something.
- **D9 — Bind the phase gate to its generator in prose.** One sentence in `subroutines/phases/review-deploy.md` names worker-first review routing as the pre-write producer-side precondition of the blocking exactly-once probe.
- **D10 — Record the boundary as mode-scoped and share the vocabulary.** The brief records that worker-first routing is required while review is on and must be absent from review-off, prep, go-live, and redirect-continuity inputs — a mode boundary, not a claim about which projects exist. The `## Vocabulary` terms are recorded in `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md` with no code coupling.

## Dependencies

- `csp-contract-drift` and `export-schema-unvalidated` are both at `P-draft` and describe the same defect class. D10 creates a vocabulary dependency only; no shared code, no extraction trigger.
- D8 touches `package.json`, which is shared repository infrastructure. It adds one path to an existing script's file list and changes no other script.
- D1 depends on the pinned `4.54.0` toolchain in `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt`. A future pin bump must re-confirm the key's accepted forms.

## Detailed Checklist

### W1 — Type and renderer

- [ ] Re-confirm `assets.run_worker_first` accepts `boolean | string[]` against the pinned version and record the source in the implementation brief. Basis: D1. Verify: `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` reads `4.54.0` and the implementation brief cites the schema entry consulted.
- [ ] Intersect `run_worker_first: true` into `WranglerReviewConfig`'s `assets` member in `deploy-core.ts`, mirroring the existing `binding: "ASSETS"` literal form. Basis: D1. Verify: `bun run test:migrate-deploy-workers:typecheck` passes only after the renderer also satisfies it.
- [ ] Satisfy the requirement in `wranglerReviewConfigFromProject`. Basis: D1. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` review-config test passes.
- [ ] Confirm `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, and `renderWorkersStaticAssetsConfig` are byte-unchanged. Basis: D1. Verify: `git --no-pager diff -- .claude/skills/_shared/libraries/cf-workers-deploy/index.ts` is empty and the diff of `deploy-core.ts` touches neither static renderer.

### W2 — Producer-side behavioural assertion

- [ ] Add the assertion beside `forbiddenRoutingKeys` in `deploy-core.ts`, taking the typed rendered review config plus the kit-verified wrapper path and checking all three members. Basis: D2, D4. Verify: unit test accepts the complete triple and rejects each of `run_worker_first: false`, `run_worker_first` absent, a wrong `assets.binding`, and a `main` that does not match the wrapper path.
- [ ] Halt with `INVALID_CONFIG` at `validation/preflight`, message naming the failed member, context carrying the observed values. Basis: D4. Verify: the rejection test asserts `error.code === "INVALID_CONFIG"` and that `context` contains the observed value for the failed member.
- [ ] Confirm no new entry is added to `HALT_CODES` or the `error_code` enum. Basis: D4. Verify: `bun test` passes `deploy error schema halt enum matches runtime halt codes` with both lists unchanged in the diff.

### W3 — Precondition boundary in `runReviewDeploy`

- [ ] Hoist `reviewOnConfig` construction and the review render above the `writeYamlAtomic` project-config write. Basis: D3. Verify: the diff shows `wranglerReviewConfigFromProject` no longer called inside the `writeFile` argument.
- [ ] Run the assertion immediately after `assertReviewWrapperMatchesKit` and before both writes; compare `main` against the wrapper path that call verified, not against `config.review.wrapper_path`. Basis: D2, D3. Verify: the assertion call site precedes both write calls in source order and receives the same wrapper-path value passed to `assertReviewWrapperMatchesKit`.
- [ ] Write the project config and `wrangler.jsonc` from the single already-asserted value; do not re-render. Basis: D3. Verify: exactly one `wranglerReviewConfigFromProject` call remains in `runReviewDeploy`.
- [ ] Confirm the renderer does not assert its own returned object. Basis: D3. Verify: `wranglerReviewConfigFromProject`'s body contains no call to the behavioural assertion.

### W4 — Negative direction

- [ ] Extend `staticReviewOffConfig`'s existing condition to reject `assets.run_worker_first`, keeping the `REVIEW_MODE_ACTIVE` halt and `validation/review-off` phase. Basis: D5. Verify: a test feeding a review-off rendering carrying the key halts `REVIEW_MODE_ACTIVE`.
- [ ] Add test-level negative assertions that `assets.run_worker_first` is absent from prep, go-live, and review-off rendered outputs, since `runPrep` and `wranglerGoLiveConfigFromProject` bypass the review-off helper. Basis: D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes with the three new absence assertions.

### W5 — Halt evidence

- [ ] Add optional top-level `build_uuid` (string) to `deploy-error.schema.json`, preserving `additionalProperties: false`. Basis: D6. Verify: the schema still rejects an unknown top-level property in the existing schema fixture test.
- [ ] Mirror the optional property on `DeployError` in `scripts/libraries/contracts.ts`. Basis: D6. Verify: `bun run test:migrate-deploy-workers:typecheck` passes.
- [ ] Emit it from `writeFailure` when `error.context.build_uuid` is a string; no call-site changes. Basis: D6. Verify: the diff touches no `halt(` call site.
- [ ] Advance `_schema_version` in all five literals: the schema `const`, the `writeFailure` payload, the `DeployError` type, and both test assertions. Basis: D6. Verify: `grep -rn '1\.1\.0' .claude/skills/dev-cf-workers-deploy/` returns nothing.
- [ ] Test that a `BUILD_POLL_FAILED` halt in review deploy writes an error artifact carrying the failing build identifier, validated against the schema. Basis: D6. Verify: the existing review build-failure test asserts `build_uuid === "review-build-1"` and schema validity.
- [ ] Test that the review-off `REVIEW_MODE_ACTIVE` build failure also persists its identifier, and that a halt whose context carries none produces an artifact without the property. Basis: D6. Verify: both assertions pass in `bun test`.

### W6 — Type enforcement wiring

- [ ] Add `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to the `test:migrate-deploy-workers:typecheck` file list in `package.json`. Basis: D8. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and the command's argument list contains the path.
- [ ] Confirm no other `package.json` script is modified. Basis: D8. Verify: `git --no-pager diff -- package.json` shows one changed line.

### W7 — Phase contract

- [ ] Add one sentence to `subroutines/phases/review-deploy.md` naming worker-first review routing as the pre-write producer-side precondition of the blocking exactly-once probe. Basis: D9. Verify: the phase file's blocking list names the precondition alongside exact-file commit scope, remote-commit equality, build success, and the probes.

### W8 — Regression coverage

- [ ] Author the updated review-config renderer test before the repair and record that it fails against the current renderer. Basis: D7. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` fails on that test at the pre-repair commit; the implementation brief records the observed failure.
- [ ] Keep both existing assertions in `review config adds only main and the named assets binding to the static shape` — the whole-object `toEqual` and the sorted key-set check — updating expected values only. Basis: D7. Verify: the test body still contains both assertion forms and the key set reads `["assets", "compatibility_date", "main", "name"]` with the triple asserted inside the object literal.
- [ ] Test that an assertion failure in `runReviewDeploy` leaves the project config and `wrangler.jsonc` byte-identical to their pre-run contents, with no commit, push, build trigger, or probe attempted. Basis: D3. Verify: the test compares pre- and post-run file bytes and asserts an empty recorded-event list.
- [ ] Run the skill's suite and the type-check: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck`. Basis: D1, D7, D8. Verify: both exit zero. Note that `bun run hooks:typecheck` and `bun run hooks:verify` do not cover this file and are not sufficient evidence.

### W9 — Boundary and vocabulary

- [ ] Record the mode-scoped boundary in the implementation brief: worker-first routing required while review is on, absent from review-off, prep, go-live, and any config supplied to redirect-continuity verification. Do not assert project-set disjointness. Basis: D10. Verify: the implementation brief contains the mode statement and no disjointness claim.
- [ ] Record the `## Vocabulary` terms in `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md`, noting vocabulary-only coupling. Basis: D10. Verify: both sibling briefs contain the three terms and an explicit no-shared-code note.
- [ ] Confirm no change to `kit/lens-review-worker.mjs`, `probeReviewWidget`, `expectedReviewCommit`, or `verify-redirect-continuity.ts`. Basis: D1, D10. Verify: `git --no-pager diff --name-only` lists none of those paths.

## Acceptance Criteria

- A rendered review configuration that cannot produce the phase's required runtime behaviour is rejected before any file write, commit, push, build, or deployment.
- The rejection is driven by exact expected values, not key presence: a rendering carrying `run_worker_first: false` is rejected.
- The behavioural precondition is asserted statically over the rendered value, not only through a live probe of a deployed site.
- The renderer test fails against the pre-repair renderer and passes after it, and the review-config test still asserts the whole rendered object and its exact key set.
- A review-off rendering carrying the precedence key halts `REVIEW_MODE_ACTIVE` at runtime, not only in tests.
- The corrected review type is covered by a type-check command that runs in this repository.
- The live probe remains in place and is not the sole guard for statically determinable defects.
- Halt evidence records the failing operation's identifier for every halt whose context already carries one, including the review-off build failure.
- A statically determinable precondition failure leaves the working tree unmodified and performs no outward-facing action.

## Done Means

D1 through D10 are implemented on the named surfaces with the named tests passing, `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck` both exit zero, and the mode boundary and vocabulary are recorded in this brief and the two sibling briefs.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup index; rows for `dev-cf-workers-deploy` scripts, kit, data, and subroutines.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live contract for review/go-live/prep config rendering, review pipeline ordering, review-off guarding, and halt-failure persistence.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - `HALT_CODES` list and `DeployHalt.context` typing that the evidence projection relies on.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `DeployError` shape and its `_schema_version` literal.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - shared static-assets config renderer the deploy skill spreads from; must stay unchanged.
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the wrapper whose invocation the missing precedence key suppresses.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - operator-facing halt-code surface a new code would have to be added to.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` - phase contract declaring the blocking exactly-once probe.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - halt-evidence shape; closed at the top level.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - `forbidden_routing_keys_present` evidence field, the existing routing-key vocabulary.
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` - pinned `4.54.0`, the toolchain the key's accepted forms are resolved against.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the assertions that currently pin the defective review key set, plus the halt-enum parity test.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` - models the precedence key as a boolean and rejects `true`.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` - shows the verifier is a generic subroutine over supplied inputs, not a satellite-only discriminator.
- `package.json`, `tsconfig.hooks.json`, `tsconfig.skills.json` - type-check target coverage for `deploy-core.ts`.

## Doc/Code Tensions

- **T1 (diverged, material, resolved by operator lock).** The seed's `## Constraints And Exclusions` states the specific missing key "has already been fixed and regression-tested" and places it out of scope. Against this repository that is false: `wranglerReviewConfigFromProject` still returns only `name`, `compatibility_date`, `assets`, and `main`, and `test/deploy-core.test.ts` asserts the review key set is exactly `["assets", "compatibility_date", "main", "name"]`. The fix, if it exists, landed in a consuming project. The operator override in `## Addendum Log` puts the framework renderer repair in scope; D1 carries it.
- **T2 (diverged, addressed by D9).** `subroutines/phases/review-deploy.md` declares exactly-once runtime and widget probes blocking, while the renderer it depends on emits a configuration under which the wrapper is never invoked for asset-backed routes. The documented acceptance condition is unreachable through the skill's own rendering.
- **T3 (diverged, addressed by D1 and D2).** The precedence-controlling keys appear nowhere in `dev-cf-workers-deploy`. The framework has no surface on which their absence could be detected; the behaviour is unrepresented rather than defaulted.
- **T4 (diverged, cross-skill, resolved as a mode boundary by D10).** The precedence key is named in `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, where `assets.run_worker_first === true` is an error. Its own subroutine contract shows it is a generic verifier over a supplied config, not a satellite-only path, so the conflict is between modes of the same project rather than between two disjoint project sets. Review-on requires the key; review-off, prep, go-live, and redirect-continuity inputs must not carry it.
- **T5 (confirmed, addressed by D6).** Halt evidence cannot carry the failing build identifier. `deploy-error.schema.json` is `additionalProperties: false` at the top level and declares `first_build_uuid` only inside `recovery`, which `runReviewDeploy` never populates. `writeFailure` builds its payload from code, message, phase, run id, and timestamp, discarding the `build_uuid` in the halt context. The same discard affects the review-off `REVIEW_MODE_ACTIVE` build failure, which also carries an identifier.
- **T6 (confirmed).** The wrapper matches its documented contract: it fetches through the `ASSETS` binding, returns non-HTML responses untouched, and removes prior runtime/widget tags before appending, which is what makes exactly-once injection hold once it is actually invoked.
- **T7 (confirmed).** Index rows for `.claude/skills/dev-cf-workers-deploy/` and its listed children match live reality; no index drift observed for the surfaces this planning phase relied on.
- **T8 (diverged, new in synthesis, addressed by D8).** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` is covered by no type-check target: `tsconfig.hooks.json` includes only `.claude/hooks/**` and `.claude/workflow/**`; `skills:typecheck` is an explicit file list naming no file from this skill; `test:migrate-deploy-workers:typecheck` covers `scripts/libraries/cf-rest.ts` alone; `tsconfig.skills.json` would cover the tree but no script invokes it. A typed requirement on this file is currently unenforced.

## Residual Risks

- **RR1 — Review-window serving cost.** With `run_worker_first: true`, every request during the review window runs the worker, including non-HTML assets. The wrapper returns non-HTML responses untouched so correctness holds, but per-request latency and invocation count rise for the review duration. Inherent to the feature working at all, and review-scoped. The pinned version also accepts a route-pattern array, which would scope worker-first routing to HTML paths; recorded as an option to evaluate later, not adopted here.
- **RR2 — Halt-code list duplication.** `HALT_CODES` and the `error_code` enum remain hand-maintained copies. D4 avoids paying the cost this time; the duplication itself is out of scope and the parity test remains the only guard.
- **RR3 — Assertion residual tautology.** With one render site and a literal-typed requirement, the assertion mostly observes values the type fixes. The `main`-versus-kit-verified-wrapper comparison is the genuinely cross-source member; the other two are defence against inputs reaching the write path by a future second route.

## Addendum Log

- 2026-08-07 - Operator scope lock (G1): the framework-side renderer repair IS in scope. This issue repairs `wranglerReviewConfigFromProject` to express handler precedence and ships the static assertion already satisfied. The seed's "already fixed, out of scope" exclusion is overridden for the framework renderer; the consuming project's local remediation remains out of scope.
- 2026-08-07 - Operator scope lock (G2): blast radius stays local to `dev-cf-workers-deploy`. No shared consumer-semantics validation primitive is built in this issue. The sibling issues `csp-contract-drift` and `export-schema-unvalidated` share vocabulary only; no code coupling is created and no extraction trigger is recorded.
- 2026-08-07 - Operator scope lock (G3): the required runtime behaviour is declared as a typed check in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` beside the renderer. No new JSON Schema file for the rendered Wrangler config and no new phase-frontmatter declaration format.
- 2026-08-07 - Operator scope lock (G4): the halt-evidence identifier gap is repaired inside this issue. `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` gains the failing operation's identifier; no separate issue is split off.
- 2026-08-07 - Imported from `issues/open/render-behavior-unverified.md` through the portable seed report import flow. Inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Seed anchor `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` and `SKILL.md` were not opened in that pass and carried no re-resolution verdict; `contracts.ts` has since been opened and confirmed.
- 2026-08-07 - Round-2 classification under `orchestrator.rebuttal_rounds: auto`: not required. Every round-1 disagreement resolved or was conceded by its author; no remaining choice changes observable behaviour or policy in a way the two positions still dispute. Synthesis proceeded in the same invocation.
- 2026-08-07 - Planning synthesis. D1-D10 assigned. Slot B's exact-value assertion, `INVALID_CONFIG` reuse, mode-scoped boundary, and test-first proof adopted over slot A's presence predicate, distinct halt code, project-set disjointness claim, and type-change-alone evidence step. Slot A's runtime review-off guard extension, single asserted call site above both writes, cross-source `main` check, and code-agnostic `build_uuid` projection adopted over slot B's tests-only negative coverage, in-renderer self-assertion, and `BUILD_POLL_FAILED`-gated projection. D8 (type-check wiring for `deploy-core.ts`) is new in synthesis, arose from a round-1 finding neither position originally carried, and is the only change outside the skill folder.

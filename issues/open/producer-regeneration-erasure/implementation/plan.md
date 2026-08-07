# Implementation Brief: producer-regeneration-erasure

## Contents

- Inherited Intent Snapshot
- Scope, Non-Goals, and Deliverables
- Findings and Judge Synthesis
- Decision and Decision-to-Execution Join
- Detailed Checklist
- Rollout, Acceptance Criteria, and Done Means
- Grounding Anchors, Doc/Code Tensions, and Addendum Log

## Inherited Intent Snapshot

- **Requested change:** Make the sole sanctioned producer of the Workers project deploy config safe to rerun after later lifecycle actions have enriched that config.
- **Execution outcome sought:** `prep` preserves trustworthy downstream-owned state, rejects unreadable or malformed owned regions before output mutation, and leaves fresh projects genuinely empty.
- **Why this implementation matters now:** The documented stale-schema remedy currently replaces the whole config and can erase provider identifiers or active review state, causing duplicate infrastructure or loss of review continuity.
- **Constraints and exclusions:** Preserve sole-producer exclusivity; support earlier-schema artifacts without full current-schema validation; fail closed instead of repairing corrupt state; do not migrate a specific consumer workspace; leave the dependency registry, its generator, and reference-index maintenance out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse the existing schema validator, atomic YAML writer, action vocabulary, fixture harness, and root test-script convention instead of adding parallel infrastructure.
- **Execution trigger:** Planning decisions D1-D14 are approved and implementation synthesis is complete. Execution begins only after slot A records a faithful implementation-plan audit and lifecycle advances the issue to `I-ready`.

## Scope

1. Add the typed owned-region and provisioned-build contracts in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`.
2. Add region-scoped preservation, immutable merge, prep ordering, structured config validation, and provisioning-marker persistence in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`.
3. Add the `builds.provisioned` schema rule in `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` without changing `_schema_version`.
4. Extend `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` using its existing fixtures.
5. Amend the approved contract and documentation surfaces: `.claude/workflow/skill-shape-contract.md`, `.claude/docs/concepts.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`, and `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`.
6. Register the deploy-core suite through one `package.json` test script and one `framework:verify:core` chain entry.

## Non-Goals

- No hand-edit path for the generated deploy config.
- No general Cloudflare provisioning redesign, remote identifier reconciliation, DNS behavior change, or review-mode redesign.
- No change to `.claude/workflow/skill-dependencies.yaml` or `.claude/workflow/scripts/generate-skill-deps.ts`.
- No reference-index repair for the missing direct deploy rows.
- No broad correction of `readYaml`, registry validation, halt narrowing, failure logging, or the pre-existing project-wide TypeScript diagnostics.
- No new halt code, dependency, generic merge library, or schema-version bump.
- No mutable source-line citations in runtime comments.

## Deliverables

- A typed exported manifest for `builds`, `go_live.config_sync_smoke`, and `review`, including path, lifecycle owner, sanctioned writers, and explicit existing-artifact presence policy.
- A narrow preserved-state projection read from an earlier- or current-version YAML artifact, with `ENOENT` as the only greenfield case.
- A pure `projectConfigFromPrep` overlay and a prep flow that preserves current eligibility-check precedence while validating preservation before the first mutation.
- Atomic full-config replacement through `writeYamlAtomic`, with the local `writeYaml` and orphaned `dump` import removed.
- A `builds.provisioned: true` completion fact enforced by JSON Schema and a TypeScript discriminated union.
- Structured `INVALID_CONFIG` halts for current-config validation failures.
- Red-first and regression coverage for preservation, corruption, provisioning consistency, crash recovery, idempotence, and no-write behavior.
- Framework and skill prose that defines the regeneration invariant without implying unsupported scanner coverage.
- An automated root test entry for the deploy-core suite.
- A measured advisory quality self-check over changed TypeScript, JSON, package-script, and agent-Markdown surfaces.

## Inputs Reviewed

- `issues/open/producer-regeneration-erasure/planning/plan.md`, decisions D1-D14 and workstreams W1-W8.
- Both implementation consultant positions and both rebuttal rounds.
- `.claude/docs/reference-index.md` deploy, atomic-write, documentation, and workflow rows.
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` and `halt-codes.ts`.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`.
- `.claude/skills/_shared/libraries/atomic-write/index.ts`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- `.claude/workflow/skill-shape-contract.md`, `.claude/docs/concepts.md`, the deploy `SKILL.md`, and `subroutines/prep/emit-deploy-config.md`.
- `package.json`, `tsconfig.skills.json`, `tsconfig.hooks.json`, and the unchanged lifecycle-script diagnostics reached by `hooks:typecheck`.
- Consult-issue `advisory-quality-standards.md`.

## Findings

**I1 - The existing constructor and writer erase downstream state.** `projectConfigFromPrep` accepts only the prep handoff, hardcodes `builds: {}`, omits `review` and `go_live.config_sync_smoke`, and `runPrep` replaces the artifact through a non-validating local `writeYaml`.

**I2 - Prep has an earlier mutation than planning D7 names.** `installReviewWrapper` calls `mkdir` and `copyFile` before `wrangler.jsonc` is written. Preservation validation must therefore run after the existing read-only `assertArtifactAuthority` gate but before `installReviewWrapper`.

**I3 - The owner table is counterintuitive and must be verified by stable symbols.**

| Owned region | Primary owner | Sanctioned writers | Live assignment symbols |
| --- | --- | --- | --- |
| `builds` | `bring_up` | `bring_up` | `persistBuildResource` from `runBringUp` |
| `go_live.config_sync_smoke` | `bring_up` | `bring_up` | `persistConfigSyncSmoke` from `runBringUp` |
| `review` | `review_deploy` | `review_deploy`, `go_live` | `runReviewDeploy` and `turnReviewModeOff` |

**I4 - Presence must be explicit at the ownership boundary.** A missing config file is greenfield. An existing config with no `builds` cannot safely be turned into `builds: {}` because that treats unobservable prior state as genuine emptiness. Presence policy belongs in the ownership manifest so a later schema `required` edit cannot silently change migration behavior.

**I5 - Provisioning completion needs a separate typed write.** Adding `provisioned` to `keyof ProjectDeployConfig["builds"]` would allow the string-valued `persistBuildResource` lane to accept the marker key. Legacy complete configs also skip every existing identifier-persist guard, so the marker must be written by a dedicated operation after all four local identifiers resolve and before the first build trigger.

**I6 - The planning verification commands require correction.** The direct command with a `./` prefix currently runs 91 tests with 91 passing. The isolated strict `contracts.ts` command passes. The broad `tsconfig.skills.json` command currently exits nonzero with 157 diagnostics, 31 under `dev-cf-workers-deploy`, so it can only be a normalized no-new-diagnostics comparison, not an absolute pass gate.

**I7 - The root gate currently omits the deploy-core suite.** `package.json` already uses `bun test ./...` scripts inside `framework:verify:core` for comparable test files. The deploy suite measured 1.284 seconds in this synthesis pass, so registering it follows an existing pattern with a measured bounded cost.

**I8 - Two planning checks are internally inconsistent.** Deleting `writeYaml` removes the only `dump` use, so `dump` must be removed while `load` remains. A manifest-to-fragment key-set equality check is tautological when fragments are derived from the manifest; the useful test is that every manifest path resolves to a real schema fragment and a bad path fails.

**I9 - The registered root suite is unreachable behind unchanged prerequisites.** `framework:verify:core` begins with `hooks:verify:core`, whose first command is `hooks:typecheck`, while `test:cf-workers-deploy` is the final chain entry. Current `hooks:typecheck` exits 2 before that entry: the main checkout reproduces three diagnostics in unchanged lifecycle scripts, and the issue worktree reproduces those three plus one dependency-stamping diagnostic in the same unchanged lifecycle area. Repairing those prerequisites is excluded by this plan; verification must therefore distinguish the issue's passing registered suite from an unchanged earlier root-gate obstruction.

## Judge Synthesis

The consultants converged on the core repair: one typed manifest, region-scoped preservation, a pure overlay, atomic writing, a provisioned-state discriminator, structured halts, and focused documentation. Synthesis resolves the remaining execution choices as follows.

1. **Prep order uses existing precondition precedence.** `assertArtifactAuthority` remains first because it is read-only, actionable, and already defines prep eligibility. Preservation read and validation follow immediately and complete before `installReviewWrapper`, the first mutation. Both round-2 positions now agree.
2. **Presence policy is manifest-owned.** The final rule adopts slot B's fail-closed behavior and slot A's single-authority mechanism: each manifest entry carries `presence: "required" | "optional"`. `builds` is required in any existing artifact; smoke and review are optional. This avoids both silent repair and migration behavior that changes indirectly when the current JSON Schema changes.
3. **The suite joins the root verification graph.** Slot A's measured evidence wins F3. The repository already registers direct Bun test files in `framework:verify:core`, the added cost is about 1.3 seconds, and a standing regression lock is stronger when the normal root gate executes it. The change is exactly one script plus one chain entry.
4. **Red-first proof is limited to the preservation regressions D14 names.** Add current-version preservation, earlier-version preservation, malformed YAML, and malformed-region cases before source changes and record their expected failures. Greenfield and existing idempotence cases are controls; marker tests land with the type and schema work.
5. **Verification uses runnable gates.** Every test path gets `./`. `contracts.ts` receives an isolated strict pass gate. The broad project typecheck is baselined before edits and compared after edits using normalized `path + TS code + message` diagnostics; pre-existing failures are not repaired.
6. **Stable symbols replace mutable line comments.** The manifest comment records only the semantic exclusion of `worker.workers_dev_post_go_live` and `go_live.durability_model`. Owner evidence stays in this plan and in tests keyed to symbol behavior.
7. **Region validation remains separate from final full-config validation.** The preservation reader validates carried state against manifest-selected fragments. `runPrep` retains the full current-schema check before output-file writes, and `writeYamlAtomic` validates again at the atomic deploy-config commit.
8. **Applicable advisory standards are execution constraints, not scope expansion.** Changed TypeScript functions are measured for cyclomatic complexity, nesting, size, parameters, duplication, dead code, and qualitative hot-loop risk. Changed agent Markdown preserves heading structure, canonical anchors, machine-parsed text, and line limits. Advisory exceedances receive `AQ-*` IDs and do not become blocking unless the same evidence proves a plan defect or regression.
9. **Root verification is bounded by unchanged prerequisites.** `bun run framework:verify` remains mandatory and the deploy suite remains registered. A zero exit is required when its prerequisites are green. For this revision, the accepted evidence is the root command stopping only in `hooks:typecheck`, an exact normalized comparison showing no issue-attributable prerequisite diagnostic, and a separate zero-exit `bun run test:cf-workers-deploy`. Any new prerequisite diagnostic, any failure in the registered deploy suite, or any root failure after the deploy suite becomes reachable remains blocking.

No user decision remains.

## Decision

Execute planning decisions D1-D14 as one boundary-first repair. The implementation uses a typed path-and-presence ownership manifest, region-scoped migration reads, immutable carry-forward, artifact-authority-first prep ordering with a pre-mutation preservation barrier, schema-enforced provisioning completion, a dedicated marker write, structured config halts, focused contract prose, and registered deploy-core regression coverage. Verification uses red-first preservation proof, corrected direct test paths, isolated strict contract checking, normalized no-new broad diagnostics, a mandatory root-gate attempt with unchanged-prerequisite comparison, a separate zero-exit execution of the registered deploy suite when the root chain cannot reach it, and the advisory quality constraints below.

## Decision-to-Execution Join

| Planning decision | Implementation work | Verification |
| --- | --- | --- |
| D1 | Local deploy repair, four approved documentation surfaces, and root test registration | Targeted diff review, direct suite, `skills:scan`, root-gate attempt plus unchanged-prerequisite comparison |
| D2 | `ENOENT`-only greenfield read; preserve-or-halt projection | Fresh, current, legacy, parse-failure, malformed-region, and missing-required-region tests |
| D3 | Typed exported manifest beside `ProjectDeployConfig` using `DeployAction` | Isolated strict typecheck and manifest contract tests |
| D4 | Exactly three manifest entries; producer-owned constants excluded | Manifest table assertion and legacy prep-default test |
| D5 | Manifest-driven path resolution, presence policy, and fragment validation | Bad-path resolution test and region-specific halt assertions |
| D6 | Explicit projection parameter, immutable nested overlay, atomic YAML write | Preservation equality tests, no local `writeYaml` or `dump` reference |
| D7 | Preservation validation after authority proof and before wrapper installation | Dual-invalid precedence test and byte-identical no-write assertions |
| D8 | Optional `provisioned: true` marker, no version bump | Schema/type tests and diff check for every `_schema_version` literal |
| D9 | `dependentRequired` plus discriminated union; no runtime duplicate rule | Invalid marker test fails before remote mutation and names all missing identifiers |
| D10 | `readProjectConfig` uses `validateForHalt` plus `INVALID_CONFIG` | Structured halt payload test; `readYaml` and registry lane unchanged |
| D11 | Partial resume, legacy complete stamping, and idempotent reuse | Three focused bring-up tests with remote-call counts |
| D12 | Skill-shape requirement, glossary row, deploy invariant, prep procedure | Anchor and table inspection, `skills:scan`, Markdown quality checks |
| D13 | Owner/writer audit against live assignment symbols | Manifest values asserted against the I3 table and no unlisted downstream region |
| D14 | Red-first preservation tests and durable root registration | Recorded pre-fix failures, direct suite, registered-script zero exit, and root-chain placement inspection |

## Dependencies

- No blocking code dependency. Ajv 2020, `validateForHalt`, `writeYamlAtomic`, `DeployAction`, and the existing test harness are already present.
- No sibling-issue dependency. `export-schema-unvalidated` and `output-declaration-unrepresentable` may adopt the vocabulary independently.
- Lifecycle dependency: slot A must complete the fidelity audit before the configured automatic gate may advance this issue from `I-synth` to `I-ready`.

## Detailed Checklist

### E0 - Capture honest baselines and red proof

- [x] Before source edits, run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and record the test count and wall time in implementation completion evidence. Current synthesis baseline is 91 pass, 0 fail. **Basis: D14.** **Verify:** the command exits 0 and reports a nonzero test count.
- [x] Before source edits, run the isolated strict contracts command: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`. **Basis: D3, D8, D9.** **Verify:** command exits 0.
- [x] Before source edits, capture `bunx tsc --noEmit -p tsconfig.skills.json --pretty false` output, normalize away only `(line,column)` locations, sort unique `path + TS code + message` diagnostics, and retain the baseline outside tracked files. **Basis: D3, D6, D8, D9.** **Verify:** the capture records the expected nonzero exit and a reproducible normalized file.
- [x] Add only the four preservation regressions first: current enriched rerun, synthetic earlier-version enriched rerun, malformed YAML, and valid YAML with a malformed owned region. Run them against untouched source and record each expected failure; keep the existing greenfield prep test green. **Basis: D2, D5, D14.** **Verify:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` reports the four named red cases before source repair and the greenfield control remains passing.

### E1 - Declare ownership and provisioned state

- [x] In `contracts.ts`, replace the all-optional `builds` shape with a union: the incomplete arm has `provisioned?: never` and optional identifiers; the complete arm has `provisioned: true` and all four identifiers required. **Basis: D8, D9, D11.** **Verify:** the isolated strict contracts command passes, and a compile fixture with `provisioned: true` plus one missing identifier fails.
- [x] Export one `PROJECT_DEPLOY_OWNED_REGIONS` manifest and derive its region-key type from the object. Each entry carries a readonly path tuple, `presence: "required" | "optional"`, `owner: DeployAction`, and readonly `writers`. **Basis: D3, D5.** **Verify:** isolated strict contracts command passes and no parallel owner enum or hand-maintained region union exists.
- [x] Declare exactly: `builds` → path `["builds"]`, required, owner/writer `bring_up`; `go_live.config_sync_smoke` → path `["go_live", "config_sync_smoke"]`, optional, owner/writer `bring_up`; `review` → path `["review"]`, optional, owner `review_deploy`, writers `review_deploy` and `go_live`. **Basis: D3, D4, D13.** **Verify:** a manifest test compares these values to the I3 table and fails on any owner, writer, path, presence, extra, or missing entry.
- [x] Put one semantic comment beside the manifest stating that `worker.workers_dev_post_go_live` and `go_live.durability_model` are prep-owned constants with no downstream writer; add no mutable line citation. **Basis: D4, D13.** **Verify:** inspect the comment and `git --no-pager diff`.

### E2 - Build the region-scoped preservation boundary

- [x] Add a narrow parsed-YAML reader shared by the preservation lane and `readProjectConfig` without changing `readYaml` or the registry reader. Catch YAML parse failures specifically; do not add a broad catch or convert non-`ENOENT` filesystem errors into absence. **Basis: D2, D5, D10.** **Verify:** malformed YAML maps to `INVALID_CONFIG`, `EACCES`/other read failures propagate, and existing registry tests remain green.
- [x] Implement `ENOENT`-only greenfield handling. A missing file returns no projection; an existing file proceeds through manifest traversal. **Basis: D2, D5.** **Verify:** fresh-file and non-`ENOENT` filesystem tests pass in the direct suite.
- [x] Resolve each manifest path through `projectDeploySchema.properties` and through the parsed artifact. A missing schema fragment is a contract failure, not `undefined`; do not maintain a second region list. **Basis: D3, D5.** **Verify:** a bad manifest-path fixture fails resolution while every live path resolves.
- [x] For an existing artifact, halt when a `presence: "required"` region is absent; omit an absent optional region; validate every present region with `validateForHalt` against its resolved fragment. Include `config_path`, dotted region, and validation errors in the `INVALID_CONFIG` halt context. **Basis: D2, D5.** **Verify:** separate tests cover missing `builds`, absent smoke/review, malformed `builds`, malformed smoke, and malformed review.
- [x] Return an immutable narrow projection containing only the three manifest-owned regions; ignore `_schema_version` and all producer-owned fields. **Basis: D4, D5.** **Verify:** the synthetic `1.0.0` fixture lacking current producer fields preserves owned regions and succeeds.

### E3 - Repair prep without torn preservation writes

- [x] Change `projectConfigFromPrep` to accept the preserved projection explicitly and return a fresh current baseline overlaid with it. Overlay `builds` and `review` as whole regions and merge `go_live.config_sync_smoke` into the baseline `go_live` object so `durability_model` remains producer-owned. **Basis: D2, D4, D6.** **Verify:** current and legacy rerun tests assert exact owned-region equality and restored producer defaults.
- [x] In `runPrep`, preserve this order: `assertArtifactAuthority` → preservation read/validation → pure config construction → `installReviewWrapper` → Wrangler derivation/full-schema precheck → `wrangler.jsonc` write → `writeYamlAtomic` deploy-config commit. **Basis: D2, D6, D7.** **Verify:** a dual-invalid fixture reports the artifact-authority halt; malformed existing config leaves wrapper, Wrangler config, and deploy config byte-identical.
- [x] Keep the existing full current-schema `assertValidSchema` before the two target-file writes, even though `writeYamlAtomic` validates again before replacement. **Basis: D6, D7.** **Verify:** a forced invalid merged config leaves `wrangler.jsonc` unchanged and the atomic-write fixture remains green.
- [x] Replace the local `writeYaml` call with `writeYamlAtomic`, delete local `writeYaml`, remove `dump` from the `js-yaml` import, and retain `load` and `readYaml`. **Basis: D6.** **Verify:** `grep -n "writeYaml\\|dump" .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` shows only `writeYamlAtomic` references and no `dump`; direct suite passes.
- [x] Preserve Wrangler shape, artifact-authority proof, review-wrapper behavior, evidence emission, and sole-producer exclusivity. **Basis: D2, D6, D7.** **Verify:** existing prep, wrapper, custom-build-script, stale-finalizer, and preview-safe Wrangler tests remain green.

### E4 - Enforce and persist provisioning completion

- [x] In `project-deploy.schema.json`, add `provisioned: { "const": true }` and `dependentRequired.provisioned` listing `repo_connection_uuid`, `production_trigger_uuid`, `preview_trigger_uuid`, and `build_token_uuid`. Keep `_schema_version` at `2.0.0`. **Basis: D8, D9.** **Verify:** schema tests name every missing dependent key and `git --no-pager diff` shows no version-value change.
- [x] Narrow `BuildResourceKey` to the four identifier literals so `persistBuildResource` cannot accept `provisioned` with a string. **Basis: D8, D9.** **Verify:** a compile fixture passing `"provisioned"` to `persistBuildResource` fails; broad typecheck adds no normalized diagnostic.
- [x] Add a dedicated atomic provisioned-state writer that constructs the complete union arm from the four resolved local identifiers. Invoke it after preview-trigger persistence and before `triggerBuild` whenever `provisioned` is absent, including legacy complete configs where no identifier changed. **Basis: D8, D11.** **Verify:** partial, legacy-complete, and already-marked tests assert the marker timing and write counts.
- [x] Add no runtime `provisioned`-versus-identifiers consistency branch. Let schema validation remain the single authority. **Basis: D9.** **Verify:** marker-present incomplete input halts in config validation before Wrangler, Cloudflare, or GitHub mutation.
- [x] Convert `readProjectConfig` alone to parse once, use `validateForHalt`, and call `halt("INVALID_CONFIG", ...)` with schema errors and `config_path`. Leave `readYaml` and registry validation unchanged. **Basis: D10.** **Verify:** invalid current config yields a `DeployHalt` payload rather than a plain `Error`; registry tests remain unchanged.
- [x] Preserve marker-absent crash recovery and idempotence: reuse recorded identifiers, create only missing identifiers, stamp after completion, and never duplicate already-recorded resources. **Basis: D11.** **Verify:** direct suite asserts remote-call counts for partial resume, complete legacy stamping, and already-provisioned rerun.

### E5 - Lock ownership and lifecycle regression behavior

- [x] Extend the existing fixture harness rather than creating a second harness or generic test utility. **Basis: D2, D5, D9, D11, D14.** **Verify:** new cases use `createFixture` and existing handoff/client seams in `deploy-core.test.ts`.
- [x] Cover all three preserved regions on a current fully enriched fixture, including `builds.provisioned`, smoke evidence, and review mode/evidence paths. **Basis: D2, D4, D14.** **Verify:** exact deep equality before and after prep rerun.
- [x] Cover fresh output, earlier-version migration, malformed YAML, each malformed owned region, missing required `builds`, and absent optional smoke/review. **Basis: D2, D5, D14.** **Verify:** direct suite reports each named case.
- [x] Cover provisioned-with-missing-identifiers refusal with zero remote mutation, marker-absent partial resume, complete legacy stamping, and normal provisioned idempotence. **Basis: D9, D11, D14.** **Verify:** direct suite asserts halt type, missing-key diagnostics, persisted marker, and client call counts.
- [x] Cover no-write behavior for malformed preservation input across wrapper, `wrangler.jsonc`, and deploy config, plus dual-invalid halt precedence. **Basis: D7, D14.** **Verify:** byte snapshots and expected halt code/message match.
- [x] Keep the manifest path-resolution failure test and owner/writer table assertion; do not add the tautological key-set-equality test from planning W6. **Basis: D5, D13.** **Verify:** each test fails under a deliberately wrong path or owner fixture.

### E6 - State the framework and skill contracts

- [x] Under existing anchor `#skill-md-allowed-content` in `skill-shape-contract.md` `## SKILL.md Ownership`, require a skill that declares an exclusive baseline producer to state whether reruns preserve downstream-owned regions or halt. Add no anchor and rename none. **Basis: D1, D12.** **Verify:** `## Citation Anchors` is byte-identical and the new rule sits under the existing anchor.
- [x] Add one two-column concept-table row defining baseline producer, downstream enricher, owned region, and regeneration invariant. Leave `## Phase-Boundary Contract Coverage` unchanged. **Basis: D1, D12.** **Verify:** inspect the table shape and `git --no-pager diff -- .claude/docs/concepts.md`.
- [x] Beside the deploy `SKILL.md` sole-producer invariant, state that prep reruns preserve manifest-owned downstream regions and halt before mutation when required state is absent or malformed. **Basis: D12.** **Verify:** `bun run skills:scan` passes and the skill stays under the 500-line hard band.
- [x] Expand `subroutines/prep/emit-deploy-config.md` with the exact read-validate-merge-write order, `ENOENT` greenfield rule, manifest presence behavior, and halt-before-wrapper boundary. **Basis: D12.** **Verify:** inspect the rendered Markdown for one H1, unskipped heading levels, and no contradiction with the skill invariant.
- [x] Do not touch the dependency registry, its generator, reference-index rows, or `## Phase-Boundary Contract Coverage`. **Basis: D1, D12.** **Verify:** `git --no-pager diff --name-only` excludes those surfaces.

### E7 - Register and run the regression lock

- [x] Add `"test:cf-workers-deploy": "bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts"` to `package.json` beside comparable direct Bun test scripts. **Basis: D1, D14.** **Verify:** `bun run test:cf-workers-deploy` exits 0 with a nonzero test count.
- [x] Add `bun run test:cf-workers-deploy` once to `framework:verify:core` near the existing direct test scripts; add no alternate runner. **Basis: D1, D14.** **Verify:** `grep -n "test:cf-workers-deploy" package.json` reports exactly the script and one chain reference.
- [x] Run the direct suite and record final test count and wall time. **Basis: D14.** **Verify:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` exits 0.
- [x] Re-run the isolated strict contracts typecheck and broad typecheck. Normalize the broad output exactly as at baseline and require `comm -13 <before-normalized> <after-normalized>` to be empty; removed diagnostics are allowed, new diagnostics are not. **Basis: D3, D6, D8, D9.** **Verify:** isolated command exits 0 and the `comm` command prints nothing.
- [x] Run `bun run skills:scan` and require exit 0. **Basis: D1, D12.** **Verify:** the command reports 68 compliant skills and no failure.
- [x] Run `bun run framework:verify`. When unchanged prerequisites are green, require exit 0 and visible execution of `test:cf-workers-deploy`; for the current revision, retain the exit-2 `hooks:typecheck` evidence, normalize it against the main-checkout/base result, and require no diagnostic attributable to the issue diff. **Basis: D1, D12, D14.** **Verify:** main reproduces the three unchanged lifecycle diagnostics, the worktree adds only the unchanged dependency-stamping `maxAliases` diagnostic, and `package.json` places `test:cf-workers-deploy` exactly once at the end of `framework:verify:core`.

### E8 - Apply the advisory quality constraints

- [x] Inventory every changed file and new/modified TypeScript symbol. Manually count cyclomatic decisions, maximum nesting, physical function lines, and declared parameters for each changed/new function. Target cyclomatic complexity at most 10, nesting at most 4, function body at most 50 lines, and at most 3 parameters; justify 11-15 cyclomatic complexity and flag above 15. **Basis: D2, D3, D6, D8, D9.** **Verify:** implementation completion evidence contains reproducible counts and counted constructs.
- [x] Report Sonar cognitive complexity and Maintainability Index as `not measured` unless a compatible already-installed analyzer produces the required algorithm and inputs; install no dependency for this pass. **Basis: D1, D14.** **Verify:** quality evidence names the unmeasured dimension, reason, and optional analyzer.
- [x] Check changed lines for duplicate region lists, re-inlined constants, dead exports, unused schema members, single-call-site abstractions without justification, and information-free comments. Keep the manifest as the only region/presence authority and the schema as the only provisioned-consistency authority. **Basis: D3, D5, D9, D13.** **Verify:** reference searches cover every new export/member and quality evidence records zero findings or `AQ-*` items.
- [x] Measure direct-suite wall time and scan manifest traversal for repeated parsing, I/O, allocation, or unbounded nested work. No hard timing budget is declared; report that as a low advisory and do not fabricate a performance pass. **Basis: D5, D14.** **Verify:** quality evidence records workload, command, wall time, and qualitative hot-loop result.
- [x] For changed agent Markdown, preserve one H1, heading order, locked paths/identifiers/lifecycle text, canonical anchors, and non-duplicated authoritative detail. Keep `SKILL.md` under 500 lines and give references over about 100 lines a contents list when applicable. **Basis: D1, D12.** **Verify:** `bun run skills:scan` and manual heading/duplication inspection pass.
- [x] Assign artifact-local `AQ-<DIMENSION>-<NN>` IDs to advisory threshold exceedances. Do not treat an advisory exceedance as blocking unless the same evidence proves a regression, missed requirement, or unjustified net-complexity increase. **Basis: D1-D14.** **Verify:** implementation completion evidence follows the advisory report format.

### Quality Self-Check

The assessed inventory is `.claude/docs/concepts.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/workflow/skill-shape-contract.md`, and `package.json`. TypeScript, JSON Schema, and package-script changes use Tier 1 because no narrower Tier-2 band applies; the four Markdown files use the Agent Markdown band. The change creates no file or dependency clone and adds no dependency. Its direct dependency relationships are the owned-region manifest consumed by preservation/schema-path traversal, the provisioned build union and resource-key contract consumed by bring-up persistence, the committed regression test's temporary strict TypeScript fixture consuming those contracts, and the root package script consuming the deploy-core suite.

Production TypeScript was remeasured by manual decision-point, lexical-nesting, physical-body-line, and declared-parameter counts using the advisory counting rules: `resolveProjectDeploySchemaFragment` 1/0/5/2, its reduce callback 2/1/5/2, `valueAtPath` 5/1/7/2, `parseProjectConfigYaml` 3/2/13/1, `readProjectDeployOwnedProjection` 3/2/40/1, its `flatMap` callback 4/2/25/1, `projectConfigFromPrep` 5/0/36/2, `readProjectConfig` 2/1/11/1, `persistBuildResource` 1/0/6/4, `persistProvisionedBuilds` 1/0/8/3, `runPrep` 3/2/34/1, and unchanged `runBringUp` 14/2/106/1, where each tuple is cyclomatic complexity / maximum nesting / physical body lines / parameters. The C-fix repair adds type-only `ProjectDeployBuildResourceKey` and `PersistProjectDeployBuildResource` contracts and does not add a runtime production function. Repair test symbols measure `compileStrictTypeScriptFixture` 1/0/36/1, the negative-contract test callback 1/0/21/0, the malformed-optional-region callback 2/1/41/0, and the invalid-marker callback 2/1/33/0; their nested spawn/fetch/error callbacks are complexity 1, nesting 0, and one to four body lines. All other changed test callbacks remain complexity 1-2, nesting 0-1, body length 1-46, and parameters 0-2. Sonar cognitive complexity is not measured because no compatible configured analyzer is present; the smallest optional analyzer is `eslint-plugin-sonarjs`. Maintainability Index is not measured because no configured analyzer produced Halstead Volume; a compatible MI analyzer providing the Visual Studio rebased inputs is the smallest optional tool.

An exact lexical-token scan of the full current diff found 34 contiguous added blocks, of which six met both qualifying bounds of at least 10 lines and 100 tokens; those six contain zero exact clone families, zero duplicated qualifying lines, and 0% qualifying duplicate-line density across 690 added lines. Reference searches found no unused new export, schema member, dependency, or dead representable state: the resource-key and persistence-function types bind `persistBuildResource` to the committed negative fixture, while the fixture compiler helper has one current test consumer. No new single-call-site abstraction lacks a current contract role. The three-entry manifest traversal parses and reads once, has paths of at most two segments, and introduces no unbounded or nested hot loop. The focused C-fix group completed 3 tests / 21 expects in 0.976 seconds, and `bun run test:cf-workers-deploy` completed 108 tests / 450 expects in 2.13 seconds; no timing budget exists, as recorded below.

Agent Markdown inspection found one H1 per changed file, no skipped heading level, no changed citation anchor, no Phase-Boundary Contract Coverage edit, no duplicated authoritative detail, and a 250-line deploy `SKILL.md`; `bun run skills:scan` reported 68 compliant skills and no failure. JSON Schema and package-script changes have no distinct Tier-2 dimensions applicable to this diff beyond Tier 1 contract, duplication, dead-code, and execution checks. HTML/accessibility, CSS, Python, and web-performance Tier-2 bands are not applicable because the diff contains no rendered, styled, Python, or browser-performance surface.

- AQ-COMPLEXITY-01 — medium — Complexity — unchanged `runBringUp` measures 14 versus the advisory target of 10 and remains below the above-15 flag band (manual McCabe/NIST decision count); extracting the provisioning sequence would materially conflict with this plan's explicit minimal-regression posture and non-goals by refactoring substantial pre-existing orchestration solely for an advisory threshold.
- AQ-SIZE-01 — medium — Function size — unchanged `runBringUp` measures 106 physical body lines versus the 50-line advisory threshold; the smallest remedy is the same extraction, with the same material conflict against the bounded repair plan.
- AQ-PARAMS-01 — low — Signature width — pre-existing `persistBuildResource`, touched only to bind its narrowed key contract, has four declared parameters versus the advisory threshold of three; the smallest remedy is a typed persistence-input object, which is not promoted by this plan.
- AQ-PERFORMANCE-01 — low — Execution speed — the post-repair 108-test suite measured 2.13 seconds, but no hard timing budget is declared; the bounded traversal contains no qualitative hot-loop risk, and the smallest remedy is a future declared suite budget rather than a code change.

### E9 - Final scope and regression review

- [x] Inspect `git --no-pager diff` for immutable input mutation, broad error catches, fallback behavior, duplicate validators, unrelated refactors, or edits outside the listed scope. **Basis: D1-D14.** **Verify:** diff contains only the approved code, schema, test, documentation, and `package.json` surfaces.
- [x] Confirm `_schema_version` remains `2.0.0` in `contracts.ts`, `deploy-core.ts`, and `project-deploy.schema.json`. **Basis: D8.** **Verify:** `grep -n -E '_schema_version.*2\\.0\\.0' .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` shows the expected literals and `git --no-pager diff` shows no version-value change.
- [x] Confirm no hand-edit path or additional deploy-config writer was introduced. **Basis: D2.** **Verify:** writer search matches prep plus the existing bring-up, review-deploy, and go-live persistence symbols only.
- [x] Confirm every active D1-D14 row above has changed work and issue-attributable passing verification evidence; do not report the obstructed root command as a zero-exit pass. **Basis: D1-D14.** **Verify:** compare final diff, focused command evidence, registered-chain placement, and normalized prerequisite diagnostics against `## Decision-to-Execution Join` with no empty row and no new failure.

## Rollout and Compatibility Notes

- The optional marker and `dependentRequired` rule are additive; `_schema_version` remains `2.0.0`.
- Earlier-version artifacts remain migratable because only manifest-owned regions are read and validated.
- Existing files missing required manifest-owned `builds` now halt rather than being silently repaired.
- Marker-absent partial and complete configs remain supported; complete configs gain the marker on the next bring-up.
- Root verification gains one measured direct test suite. No external deployment or workspace migration occurs during implementation.
- Future owned-region additions must update the manifest path, presence, owner/writers, schema fragment, and tests in one change.

## Acceptance Criteria

- Rerunning prep preserves `builds`, `go_live.config_sync_smoke`, and `review` exactly on current and earlier-version enriched artifacts.
- A missing artifact produces genuine fresh state; an existing artifact missing required `builds` halts naming the path and region.
- Malformed YAML or any malformed present owned region halts before wrapper, Wrangler config, or deploy-config replacement.
- Artifact-authority validation remains the first prep precondition and wins the dual-invalid case.
- Prep commits the full config through `writeYamlAtomic`; local `writeYaml` and `dump` are gone while `readYaml` remains.
- `provisioned: true` cannot exist without all four identifiers in TypeScript or JSON Schema.
- Marker-present inconsistency halts before external mutation; marker-absent partial, legacy-complete, and already-provisioned paths retain correct resume/idempotent behavior.
- `readProjectConfig` produces a structured `INVALID_CONFIG` halt with schema errors and config path.
- Manifest owner/writer/presence values match live assignment symbols and every manifest path resolves to a schema fragment.
- The four preservation regressions are proven red against pre-fix source and all final deploy tests pass.
- `test:cf-workers-deploy` is registered exactly once in `framework:verify:core` and exits zero directly; the mandatory root attempt either reaches and passes it or stops only on an exact unchanged-prerequisite diagnostic set with no issue-attributable addition.
- The skill-shape requirement, glossary row, deploy invariant, and prep procedure state one consistent regeneration contract.
- No dependency-registry, generator, reference-index, schema-version, remote-preflight, or unrelated error-path change lands.
- Advisory quality evidence inventories changed surfaces, reports measured dimensions honestly, and does not silently promote advisory findings.

## Done Means

The implementation plan is complete, all active planning decisions D1-D14 have a bidirectional work-and-verification join, and no user-choice fork remains. The issue stays in `I-synth` until slot A records a faithful fidelity audit. A faithful audit allows the configured automatic implementation-synthesis gate to advance the issue to `I-ready` for `implement-issue`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured first lookup surface; deploy and atomic-write rows are present, but direct producer/config/contract rows are absent.
- `.claude/docs/llm-context.md` - framework vocabulary for skills, artifacts, issue lifecycle, and grounding.
- `.claude/docs/framework-overview.md` - phase-to-skill deliverable flow and root verification context.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live producer, first mutation, downstream writers, config reader, and bring-up behavior.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `DeployAction` and `ProjectDeployConfig` contract home.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` - Ajv 2020 validation and `validateForHalt`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - existing `INVALID_CONFIG` authority.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - owned-region shapes and provisioned-state enforcement target.
- `.claude/skills/_shared/libraries/atomic-write/index.ts` - schema-validating atomic YAML replacement.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - existing fixture and regression surface.
- `.claude/workflow/skill-shape-contract.md` - D12 authoring-requirement target and frozen anchors.
- `.claude/docs/concepts.md` - glossary target; phase-boundary section intentionally unchanged.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - sole-producer invariant.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` - concrete prep procedure.
- `package.json` - test-script convention and `framework:verify:core` registration target.
- `tsconfig.skills.json` - broad pre-existing diagnostic surface.
- `tsconfig.hooks.json` - first root-gate prerequisite configuration and the scope that reaches lifecycle scripts.
- `issues/.scripts/lifecycle/artifact-registry-codec.ts`, `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts`, `issues/.scripts/lifecycle/run-status-boundaries.ts`, and `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts` - unchanged prerequisite diagnostics that prevent the root chain from reaching the registered deploy suite.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - configured lifecycle authority and `I-synth` routing.

## Doc/Code Tensions

- **Index coverage is partial:** the configured index points to the deploy skill and several peripheral files but has no direct row for `deploy-core.ts`, `contracts.ts`, or `project-deploy.schema.json`. This remains out of scope.
- **Planning D6 correction:** deleting local `writeYaml` removes the only `dump` use, so implementation removes `dump` and retains `load`.
- **Planning D7 correction:** `installReviewWrapper` mutates before `wrangler.jsonc`; the preservation barrier is therefore stated against the wrapper, not only the Wrangler write.
- **Planning W6 correction:** a key-set equality test is tautological when fragments derive from the manifest; synthesis requires live path resolution and a bad-path failure test.
- **Verification-command divergence:** the bare Bun test path is not runnable as intended, while the `./` form runs 91 tests. The broad TypeScript project currently has 157 pre-existing diagnostics, 31 in this skill, so synthesis replaces an impossible pass claim with isolated strict checking plus normalized no-new diagnostics.
- **Root verification gap resolved:** `framework:verify:core` currently omits the deploy suite; this plan adds the existing-convention registration.
- **Presence-policy fork resolved:** the live schema requires root `builds`, but preservation behavior will not derive from the current schema's root `required` list. The manifest explicitly owns required versus optional presence.
- **Review verification divergence resolved by bounded evidence:** the suite is registered, but `bun run framework:verify` exits in `hooks:typecheck` before reaching `test:cf-workers-deploy`; three diagnostics reproduce in the main checkout and the worktree-only `maxAliases` diagnostic comes from unstamped worktree dependency resolution. E7 and acceptance now require the mandatory root attempt, exact no-new prerequisite comparison, registered-chain inspection, and a separate zero-exit deploy-suite run instead of falsely claiming the obstructed root command passed.
- **Review evidence divergence resolved:** the registered deploy-core suite now compiles a temporary strict fixture carrying both `@ts-expect-error` boundaries, malformed optional smoke/review cases assert `validation_errors` plus byte-identical wrapper/Wrangler/deploy config, and marker-present incomplete builds assert zero spawn and fetch calls before `INVALID_CONFIG`.

## Review Addendum

### Review - QA

Independent QA after the C-fix repair found no remaining blocking implementation defect. The repair durably proves both negative TypeScript boundaries, closes the optional-region byte/no-write assertions, and proves marker-present invalid config reaches `INVALID_CONFIG` before either spawn or fetch. The full framework command remains obstructed only by the amended plan's accepted unchanged prerequisites.

- [x] Review the full canonical plan, current Quality Self-Check, live worktree diff, configured grounding rows, and relevant producer/writer/schema/atomic-write surfaces.
- [x] Verify preservation, presence policy, mutation ordering, immutable overlay, atomic deploy YAML, provisioned discriminator/timing, structured `INVALID_CONFIG`, idempotence, documentation, scope exclusions, and single suite registration.
- [x] Add and verify remote-call-count assertions for partial and complete-legacy provisioning; focused provisioning tests pass 4/4 and the repaired full direct suite passes 108/108.
- [x] Reproduce the 91-test baseline and reconstructed red-first result (greenfield 1 pass; four preservation regressions fail), isolated strict contracts pass, registered script pass, skills scan pass, and normalized broad comparison with zero new diagnostics.
- [x] Reproduce all four advisory items, inspect unmeasured/non-applicable bases, measure the repair symbols, and refresh the clone scan over the 690-line current addition set in the single Quality Self-Check.
- [x] Apply the amended root-gate evidence standard: `bun run framework:verify` remains exit 2 at unchanged `hooks:typecheck` prerequisites, while the registered suite passes directly at 108/108 and the broad skills typecheck remains exactly 157 diagnostics with no diagnostic at a new repair symbol.

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (Claude Code session)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Re-check after the C-fix regression-proof repair finds no required fix in any present reviewer subsection; slot A independently reproduced the repaired suite at 108/108 and the amended root-gate evidence standard, so slot A records merge-ready.

#### Fix Checklist

No required fixes.

- [x] Verified preservation, presence policy, prep mutation ordering, immutable overlay, atomic deploy YAML commit, provisioned discriminator and marker timing, structured `INVALID_CONFIG`, resume idempotence, documentation surfaces, scope exclusions, and single suite registration against the live worktree diff.
- [x] Independently reproduced verification: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` 107 pass / 0 fail / 438 expects in 1.63 s; `bun run test:cf-workers-deploy` 107 pass in 1.97 s; isolated strict `contracts.ts` typecheck exits 0; `bun run skills:scan` reports compliant=68 failures=0.
- [x] Adjudicated the open QA gate item: it is not an open required fix. `bun run hooks:typecheck` fails identically in the **main checkout at `8bfec8dd`** (3 diagnostics in `issues/.scripts/lifecycle/`), so `framework:verify` is broken repo-wide independent of this diff, and the plan's `## Non-Goals` forbids repairing pre-existing project-wide TypeScript diagnostics.
- [x] Corrected the QA characterization of the fourth worktree diagnostic: `run-status-boundaries.ts(275,42) TS2353 'maxAliases'` is **not** pre-existing repo-wide but a worktree environment artifact — the worktree has no stamped `issues/.scripts/node_modules` (js-yaml 5.2.2) and resolves the root js-yaml 4.1.1, whose `LoadOptions` lacks `maxAliases`. Both categories are outside the diff.
- [x] Confirmed no regression from newly preserved `review` state: `wranglerConfigFromProject` ignores `config.review`, so prep's Phase A `wrangler.jsonc` stays preview-safe; `reviewWrapperPath` derives from `worker.root_directory` and the kit constant, not `review.wrapper_path`; and `runReviewDeploy` recomputes `wrapper_path` before use, so a preserved earlier-version value is never consumed.
- [x] Confirmed scope: `git --no-pager diff main...HEAD --stat` touches exactly the nine planned surfaces; `skill-dependencies.yaml`, its generator, `reference-index.md`, and `## Phase-Boundary Contract Coverage` are untouched, and no `_schema_version` value changed.
- [x] Confirmed every owned-region schema fragment is self-contained (no `$ref`/`$defs` in `project-deploy.schema.json`), so per-region `validateForHalt` against a resolved fragment is sound.
- [x] Re-check after slot B's plan amendment: worktree `HEAD` is unchanged at `c222b871` with a clean tree, so no implementation surface moved. Re-ran `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (107 pass / 0 fail / 438 expects in 1.54 s) and re-confirmed `test:cf-workers-deploy` appears exactly twice in `package.json` — once as the script (line 35) and once as the final `framework:verify:core` chain entry (line 76). The amended E7/E9/acceptance evidence standard is met by the recorded evidence; main-checkout `hooks:typecheck` reproduces the same 3 pre-existing `issues/.scripts/lifecycle/` diagnostics at `5513ee0c`.
- [x] Recorded fidelity gap (not a required fix, per `check-issue` Start Gate 4): `run-status.yaml` still carries `fidelity.audit: faithful` from before slot B's `implementation-plan-amended` block resolution, whose `resume_step` is `fidelity.audit`. The `faithful` verdict therefore predates the current `implementation/plan.md` revision.
- [x] Re-check after the C-fix repair commit `f9f93178` (worktree tree clean). Verified the repair diff `c222b871..f9f93178`: the type-only `ProjectDeployBuildResourceKey` / `PersistProjectDeployBuildResource` contracts move the writer-key boundary into `contracts.ts` with no runtime change; the strict fixture exercises both `@ts-expect-error` boundaries against the real production signature; the malformed-optional-region loop now seeds a valid prep run first and asserts `validation_errors` plus byte-identical wrapper, `wrangler.jsonc`, and deploy config; and the marker-present incomplete case asserts zero `Bun.spawn` and zero `fetch` calls. Confirmed `Bun.spawn`/`fetch` stubs are restored by the existing `afterEach`, and the temporary fixture file leaves no working-tree residue.
- [x] Independently reproduced the repaired verification set: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` 108 pass / 0 fail / 450 expects in 2.03 s; isolated strict `contracts.ts` typecheck exits 0; `bun run skills:scan` reports compliant=68 failures=0; `test:cf-workers-deploy` appears exactly twice in `package.json` (script line 35, final `framework:verify:core` chain entry line 76).
- [x] Applied the amended E7 no-new-diagnostic standard myself: normalized `bunx tsc --noEmit -p tsconfig.skills.json --pretty false` output (locations stripped, sorted unique) is 186 lines in both the main checkout and the worktree, and the single `comm` difference is one `TS7016` line whose only variance is the embedded absolute checkout path — zero issue-attributable diagnostics. Main-checkout `bun run hooks:typecheck` reproduces the same three pre-existing `issues/.scripts/lifecycle/` diagnostics, so the `framework:verify` obstruction remains repo-wide and excluded by `## Non-Goals`.
- [x] Verified the smoke-region `validationToken` choice is sound rather than a resolution bug: `go_live.config_sync_smoke` requires `durability_model`, `workers_dev_post_go_live`, `smoke_target`, and `observed_at`, so the `{ observed_at: 7 }` fixture legitimately reports a missing `durability_model` under the correctly resolved child fragment.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `runBringUp` measured 14 by manual McCabe decision count versus the advisory threshold of 10 (McCabe/NIST), reproduced from the implementer's count; this change worsens pre-existing debt by exactly one decision (the `config.builds.provisioned !== true` guard), so it qualifies under the applicability rule rather than being pure context. Smallest remedy is extracting the provisioning sequence, which would refactor substantial pre-existing control flow outside this repair.
- AQ-SIZE-01 — medium — Function size — `runBringUp` measured 106 physical body lines versus the 50-line advisory threshold (ESLint `max-lines-per-function`), of which 8 are added by this change; smallest remedy is the same out-of-scope provisioning-sequence extraction.
- AQ-PARAMS-01 — low — Signature width — `persistBuildResource` declares 4 parameters versus the advisory threshold of 3 (ESLint `max-params`); pre-existing and touched only to narrow `BuildResourceKey`, so the change does not worsen it. Smallest remedy is a typed persistence-input object, not promoted by this plan.
- AQ-PERFORMANCE-01 — low — Execution speed — no declared timing budget exists for the deploy-core suite; measured workload `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, wall time 2.03 s over 108 tests after the C-fix repair (up from 1.63 s over 107, because the added contract test spawns a real `bunx tsc` pass). The three-entry manifest traversal parses and reads once with paths of at most two segments and shows no hot-loop risk. Smallest remedy is declaring a suite budget, not a code change.
- AQ-TESTING-01 — low — Test hermeticity — the added `compileStrictTypeScriptFixture` helper writes a temporary `.contracts-negative-<pid>-<timestamp>.ts` file into the tracked `test/` directory and shells out to `bunx tsc`, so the negative-contract proof depends on an out-of-process compiler and leaves residue if the runner is killed mid-test. Measured: the fixture path is dot-prefixed (excluded from the Bun test and `tsconfig.skills.json` globs) and `git status --short` was clean after the run, so no residue was observed. Smallest remedy is writing the fixture under an OS temp directory instead of the repository tree; not promoted by this plan.
- Readability (Sonar cognitive complexity) and Maintainability Index are `not measured`: no compatible analyzer is configured in this repository and none was installed for this pass, so neither the published cognitive-complexity algorithm nor Halstead Volume was computed. Smallest optional analyzers are `eslint-plugin-sonarjs` and an MI analyzer supplying the Visual Studio rebased inputs.
- No other advisory threshold was exceeded. Independently re-measured new production symbols (cyclomatic / max nesting / body lines / parameters): `resolveProjectDeploySchemaFragment` 1/0/5/2 with its reduce callback 2/1/4/2, `valueAtPath` 5/1/7/2, `parseProjectConfigYaml` 3/2/13/1, `readProjectDeployOwnedProjection` 3/2/40/1 with its `flatMap` callback 4/2/25/1, `readProjectConfig` 2/1/11/1, and `persistProvisionedBuilds` 1/0/8/3 — all within thresholds. The C-fix repair adds no production function; `ProjectDeployBuildResourceKey` and `PersistProjectDeployBuildResource` are type-only, and the repair's test symbols measure `compileStrictTypeScriptFixture` 1/0/36/1, the negative-contract callback 1/0/21/0, the malformed-optional-region callback 2/1/41/0, and the invalid-marker callback 2/1/33/0 — all within thresholds. The three `persist*` write-through helpers are each under both clone bounds (10 lines and 100 tokens) and `persistProvisionedBuilds` follows the module's established sibling pattern, so it is not a duplication or single-use-abstraction finding. `resolveProjectDeploySchemaFragment` is exported with one production call site plus the plan-required bad-path test, matching the module's existing test-export convention (`assertReviewWrapperMatchesKit`, `wranglerReviewConfigFromProject`); it is not an unused export. Web performance, HTML/accessibility, CSS, and Python Tier-2 bands are `not applicable to this diff` — it contains no rendered, styled, or Python surface.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: Pi slot-B session (model label unavailable)
- Addendum authored by: B
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Formal slot-B re-review verified every previously required repair against the current full diff and found no remaining required fix; slot B records merge-ready.

#### Fix Checklist

- [x] Resolve the canonical root-gate contradiction through the routed implementation-plan amendment, or rerun `bun run framework:verify` after its unchanged prerequisites pass and retain evidence that `test:cf-workers-deploy` executed successfully.
  - [x] Reconcile the unchecked E7 item, E9's all-rows-complete claim, and the root-gate acceptance criterion against the chosen resolution. The amended plan now requires the root attempt, exact no-new prerequisite comparison, chain inspection, and a separate zero-exit registered suite; fidelity-audit attempt 2 is `faithful`.
- [x] Retain automated negative TypeScript coverage for the provisioned-build discriminator and writer-key boundary in the committed regression graph through the registered deploy-core suite.
  - [x] Prove `provisioned: true` with one missing identifier is rejected by TypeScript through an exercised `@ts-expect-error` fixture.
  - [x] Prove `"provisioned"` cannot enter the string-valued `persistBuildResource` key lane through the same strict fixture and the production function's shared contract type.
- [x] Complete the explicit pre-mutation boundary regressions in the existing deploy-core harness.
  - [x] For malformed optional smoke and review regions, assert `validation_errors` and byte-identical wrapper, Wrangler config, and deploy config.
  - [x] For marker-present incomplete builds, instrument the Wrangler spawn seam and fetch and assert zero calls before the `INVALID_CONFIG` halt.
- [x] Independently reproduced the repaired verification set: focused deploy-core tests 108 pass / 0 fail / 450 expects, the registered deploy-core suite 108 pass / 0 fail / 450 expects, isolated strict contracts typecheck exits 0, `skills:scan` reports compliant=68 failures=0, and the root TypeScript comparison attributes no diagnostic to this issue.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `runBringUp` measures 14 by the prescribed manual McCabe count versus the advisory target of 10; this issue adds one decision through the `config.builds.provisioned !== true` guard. Extracting the provisioning sequence would materially conflict with the plan's bounded scope by refactoring substantial pre-existing orchestration solely for an advisory threshold.
- AQ-SIZE-01 — medium — Function size — `runBringUp` measures 106 physical body lines versus the 50-line advisory threshold, with 8 lines added by this issue; the smallest remedy is the same out-of-scope provisioning-sequence extraction.
- AQ-PARAMS-01 — low — Signature width — `persistBuildResource` has four declared parameters versus the advisory threshold of three, although the width predates this diff; use a typed persistence-input object if promoted.
- AQ-PERFORMANCE-01 — low — Execution speed — the independently rerun 108-test suite completed in 2.02 seconds with no declared timing budget; the three-entry, depth-two traversal has no hot-loop risk, and the smallest remedy is declaring a future budget.
- AQ-TESTING-01 — low — Test hermeticity — the added `compileStrictTypeScriptFixture` helper writes a temporary `.contracts-negative-<pid>-<timestamp>.ts` file into the tracked `test/` directory and removes it only after the compiler process and output streams complete, so an exceptional spawn or stream failure can leave repository residue. No residue was observed after the verification run. The smallest remedy is guaranteed cleanup with `try`/`finally`; not promoted by this plan.
- Sonar cognitive complexity and Maintainability Index are `not measured` because no compatible configured analyzer supplies the published cognitive algorithm or Halstead Volume; the smallest optional analyzers are `eslint-plugin-sonarjs` and a Visual Studio-rebased MI analyzer. HTML/accessibility, CSS, Python, and web-performance Tier-2 bands are not applicable to this diff.

## Addendum Log

- 2026-08-07: Implementation scaffold created during seed import.
- 2026-08-07: Round-2 classification froze prep precedence, missing-region policy, and root suite registration.
- 2026-08-07: **implementation-round-2/F1.** Quoted claims: “read and validate the projection first thing inside the `try`” versus “preserve current precondition precedence.” Consequence: dual-invalid halt priority. Disposition: keep `assertArtifactAuthority` first, then validate preservation before `installReviewWrapper`; slot A conceded after verifying both safety properties.
- 2026-08-07: **implementation-round-2/F2.** Quoted claims: “derive required-versus-optional presence from the parent schema” versus “absent region → omit from the projection.” Consequence: either schema-coupled migration or silent repair of missing `builds`. Disposition: merged rule—manifest-owned `presence`; required `builds` halts, optional smoke/review omit.
- 2026-08-07: **implementation-round-2/F3.** Quoted claims: “one `test:cf-workers-deploy` script chained into `framework:verify:core`” versus “do not add `test:cf-workers-deploy`.” Consequence: standing automated regression coverage versus root-gate scope/runtime. Disposition: register the suite because the root already uses the same pattern and the measured cost is about 1.3 seconds.
- 2026-08-07: Slot B synthesized both positions and both rebuttal rounds into this execution brief, incorporated applicable advisory quality constraints, removed the temporary frozen fork brief, and left fidelity audit as the next gate.
- 2026-08-07: Implementation pass completed the approved code, schema, test, documentation, and root-script surfaces; focused verification passed with no new normalized TypeScript diagnostics, while full `framework:verify` stopped on four pre-existing out-of-scope issue-script diagnostics before reaching the registered deploy suite.
- 2026-08-07: QA pass verified the contract, added resource-reuse assertions, corrected clone-scan evidence, checked all proven bookkeeping, and left only the pre-existing full-framework gate unchecked.
- 2026-08-07: Independent QA completion pass: no implementation correction required; requested gates passed, normalized diagnostics remained unchanged, and the known full-framework prerequisite failure remains unrelated.
- 2026-08-07: Contract review by slot A (checker LLM `claude-opus-5[1m]`, Claude Code session): no required fixes; verdict merge-ready, awaiting peer verdict. Reproduced 4 advisory items (2 medium, 2 low) and added no new ones; measurement gaps are Sonar cognitive complexity and Maintainability Index, both `not measured` for want of a configured analyzer. Adjudicated the open QA `framework:verify` item as an out-of-scope repo-wide prerequisite failure and corrected its fourth-diagnostic characterization to a worktree dependency-stamping artifact.
- 2026-08-07: Contract review by slot B (checker LLM `Pi slot-B session`, model label unavailable): three required verification/regression gaps route the issue to C-fix; reproduced 4 advisory items (2 medium, 2 low), with Sonar cognitive complexity and Maintainability Index not measured.
- 2026-08-07: Re-check by slot A (checker LLM `claude-opus-5[1m]`, Claude Code session): no required fixes in slot A's subsection; composed state holds at `C-fix` on slot B's three open items; no merge verdict written. Fidelity gap recorded — `fidelity.audit: faithful` predates slot B's plan amendment, whose block resolution names `fidelity.audit` as the resume step. Advisory pass re-measured the same 4 items (2 medium, 2 low) with no new item; Sonar cognitive complexity and Maintainability Index remain `not measured`.
- 2026-08-07: Slot B amended the implementation plan to resolve block `3072b8a2-8924-4ee7-b163-fadd45740ecd`: the root attempt remains mandatory, unchanged pre-suite `hooks:typecheck` failures require exact no-new comparison, the registered deploy suite must pass directly when unreachable in the root chain, and E7, E9, the execution join, acceptance, anchors, and tension record now state that evidence consistently. A fresh fidelity audit is required before review resumes.
- 2026-08-07: Contract re-review by slot B (checker LLM `Pi slot-B session (model label unavailable)`): the amended root-gate contract and faithful audit attempt 2 close the first prior item; two required committed regression-proof groups remain, so the verdict is not yet merge-ready. Reproduced 4 advisory items (2 medium, 2 low); Sonar cognitive complexity and Maintainability Index remain not measured.
- 2026-08-07: Independent C-fix QA by slot B (checker LLM `Pi slot-B session (model label unavailable)`): all Review B repair items verified; no slot verdict written; 4 advisories reproduced with cognitive complexity and Maintainability Index not measured.
- 2026-08-07: Re-check by slot A (checker LLM `claude-opus-5[1m]`, Claude Code session): no required fixes in any present reviewer subsection after repair commit `f9f93178`; verdict merge-ready, awaiting peer verdict. Advisory pass carries 5 items (2 medium, 3 low) with one new `AQ-TESTING-01`; measurement gaps remain Sonar cognitive complexity and Maintainability Index, both `not measured` for want of a configured analyzer. Fidelity gap persists unchanged — `fidelity.audit: faithful` is byte-identical to its value at `8bfec8dd`, before the `implementation-plan-amended` resolution named `fidelity.audit` as the resume step, so no post-amendment audit is recorded.
- 2026-08-07: Formal contract re-review by slot B (checker LLM `Pi slot-B session (model label unavailable)`): no required findings; verdict merge-ready, awaiting peer verdict. Reproduced 5 advisory items (2 medium, 3 low), with Sonar cognitive complexity and Maintainability Index not measured.

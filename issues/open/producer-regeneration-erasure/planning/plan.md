# Planning Brief - producer-regeneration-erasure

## User Intent Snapshot

- **Requested change:** Make a step that is documented as the only sanctioned producer of an artifact safe to re-run against an artifact that a *later* lifecycle step has already enriched, instead of silently erasing the regions the producer cannot derive from its own inputs.
- **Outcome sought:** Re-running the producer carries the downstream-owned state forward unchanged, and halts naming the offending region when that state cannot be trusted. Empty must mean "this project has none," never "this run could not see it."
- **Why this matters now:** A live workspace could not enter its built-site client-review phase because its deployment config carried the previous major schema version. The skill's own guidance names its `prep` action as the only sanctioned producer, so re-running `prep` is the documented remedy — and that remedy would have silently blanked the Cloudflare repo-connection and build-trigger identifiers, causing the next bring-up to re-provision the pipeline and orphan the live one. It would also have blanked `review.mode: on` mid-review. The run survived only because it halted earlier on an unrelated missing precondition.
- **Constraints and exclusions:** Do not relax sole-producer exclusivity; hand-editing the artifact is not the remedy. Do not make preservation conditional on the existing artifact validating against the *current* schema — that would exclude the migration case that motivates the work. Preservation must not silently repair a corrupt artifact; fail-closed for unreadable files is retained. The specific project's version migration and the local patch already applied to unblock it are out of scope. The three adjacent findings named in `## Non-Goals` each warrant their own seed and are excluded.
- **Decision trigger:** Resolved. G1-G5 are settled by operator lock and consultant synthesis; D1-D14 below are the execution contract.

## Scope

1. The producer path: `projectConfigFromPrep` and `runPrep` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, which construct the project deploy config as a pure function of the prep handoff and commit it with a whole-file non-merging write.
2. The downstream-owned regions of `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `builds.*`, `go_live.config_sync_smoke`, and `review.*` — including the typed manifest that declares their ownership so preservation becomes checkable rather than remembered.
3. The consumer path: `runBringUp` in the same module, whose idempotence rests on `config.builds.<uuid> ?? create...` coalescing, so absent state provisions duplicate remote resources instead of halting.
4. The framework-level statement that re-run safety is an obligation of sole-producer status: one authoring requirement in the skill-shape contract, one glossary row for shared vocabulary, and the concrete rule in the deploy skill's own documentation.
5. Regression coverage in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` locking preservation on a provisioned artifact and genuine emptiness on a fresh one.
6. Shared vocabulary that the two sibling issues may adopt at their own synthesis.

## Non-Goals

- Migrating the specific consumer workspace's deploy config, or generalizing the local patch already applied to unblock it.
- Permitting hand-edits of the deploy config as an alternative remedy.
- Redesigning the Workers deploy pipeline's provisioning sequence, DNS cutover, or review-mode behavior beyond what preservation requires.
- Remote preflight reconciliation of recorded identifiers against the Cloudflare API.
- Any change to `.claude/workflow/skill-dependencies.yaml` or `.claude/workflow/scripts/generate-skill-deps.ts`.
- The three adjacent findings surfaced in the same investigation, each deliberately left to its own seed: an untyped error escaping the failure-logging path so a halt leaves no log on disk; a mismatch between the log file extension skills lead orchestrators to declare and the extension the logging lane admits; and a build-command form requirement that drops an explicit dependency-install step with the platform's implicit-install behavior unverified.
- Adding `.claude/docs/reference-index.md` rows for the three deploy surfaces this repair touches. The drift is real and stays recorded in `## Doc/Code Tensions`; it is unrelated documentation maintenance and both consultants agreed it does not belong in this repair.
- Absorbing the sibling issues' own scopes; only shared vocabulary is in play here.

## Deliverables

- A typed, exported ownership manifest declaring which lifecycle action owns each downstream-enriched region of the deploy config.
- A preservation reader that tolerates an artifact written by an earlier schema version, validates only the manifest-named regions, and halts naming the offending region otherwise.
- A producer whose constructor signature makes preservation visible, and whose write goes through the shared atomic primitive like every sibling writer.
- A durable provisioning fact plus a schema constraint that makes "provisioned but identifiers missing" unrepresentable.
- Regression tests that fail against the unfixed behavior.
- One authoring requirement in the skill-shape contract, one framework glossary row, and the concrete rule in the deploy skill's `SKILL.md` and prep subroutine.

## Inputs Reviewed

- Imported seed report: `issues/open/producer-regeneration-erasure.md`.
- `.claude/docs/reference-index.md` rows for `.claude/skills/dev-cf-workers-deploy/`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` operating rules, `## Invariants`, and action table.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`, `runPrep`, `readYaml`, `writeYaml`, `readProjectConfig`, `persistBuildResource`, `persistConfigSyncSmoke`, `assertConfigSyncSmokeSettled`, `runBringUp`, `runReviewDeploy`, `turnReviewModeOff`, `runGoLive`, `parseHandoff`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig`, `DeployAction`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` (`assertValidSchema`, `validateForHalt`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` (`HALT_CODES`).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` and `data/deploy-handoff.schema.json`.
- `.claude/skills/_shared/libraries/atomic-write/index.ts` (`writeYamlAtomic`).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- `.claude/workflow/skill-shape-contract.md` (`## Purpose and Scope`, `## SKILL.md Ownership`, `## What This Contract Does Not Govern`, `## Citation Anchors`).
- `.claude/docs/concepts.md` (concept table, `## Phase-Boundary Contract Coverage`).
- `.claude/workflow/skill-dependencies.yaml` header and `input_producers` shape.
- Sibling issue briefs: `issues/open/export-schema-unvalidated/planning/plan.md`, `issues/open/output-declaration-unrepresentable.md`.

## Findings

**F1 - The producer's signature makes preservation unrepresentable.**
`projectConfigFromPrep(handoff: PrepHandoff): ProjectDeployConfig` takes the handoff as its only argument and returns a fresh object literal. It hardcodes `builds: {}`. Preservation is not merely unimplemented; there is no parameter through which the existing artifact could reach the construction site.

**F2 - The write is a non-merging whole-file replacement, and it is also the odd one out.**
`runPrep` commits through the module-local `writeYaml`, a bare `writeFile` of a YAML dump with no schema argument. Every other writer of the same file — `persistBuildResource`, `persistConfigSyncSmoke`, `runReviewDeploy`, `runGoLive` — uses the shared `writeYamlAtomic`, which validates against the schema before replacing the file. The sole-producer path is the only one that bypasses the shared atomic primitive.

**F3 - Three regions are downstream-owned and erased.**
`builds.{repo_connection_uuid, production_trigger_uuid, preview_trigger_uuid, build_token_uuid}` written by `runBringUp` via `persistBuildResource`; `go_live.config_sync_smoke` written by `runBringUp` via `persistConfigSyncSmoke` inside the liveness block; and `review.{mode, wrapper_path, build_evidence_path, probe_evidence_path}` written by both `runReviewDeploy` and `turnReviewModeOff`. The `review` erasure is the case the blocked workspace was actually in.

**F4 - The consumer converts silent absence into duplicate infrastructure.**
`runBringUp` reads each identifier as `config.builds.<key> ?? await client.create...`. Emptied, the repository connection and both build triggers fall through to creation. The build token resolves through account configuration or `listBuildTokens` rather than creating a fourth remote resource. There is no branch that distinguishes an artifact that never had the field from one that had it erased.

**F5 - The schema can already carry the state; only the writer disagrees.**
`project-deploy.schema.json` declares every `builds` UUID, the full `go_live.config_sync_smoke` record, and the `review` object as legal properties. `builds` is required at the root but carries no `required` member list and sets `additionalProperties: false`; `review` is optional. No schema widening is required to preserve — only to declare ownership and to forbid the inconsistent provisioning state.

**F6 - The dependency registry cannot express the boundary.**
`.claude/workflow/skill-dependencies.yaml` is a generated file whose `input_producers` map keys an input to a single `producer_skill` and `output_path_pattern`. It has no field for an artifact that one step creates and a later step enriches. Excluded by operator lock.

**F7 - The sole-producer claim is one prose line with no obligation attached.**
`SKILL.md` line 212, inside `## Invariants`, states "`prep` is the only project-config producer". Nothing in that line, the action table, or `subroutines/prep/emit-deploy-config.md` states a re-run obligation.

**F8 - The migration case and the validating reader collide.**
Every existing reader validates the config against the current schema before use, and `_schema_version` is a `const "2.0.0"`. A preservation read that reused `readProjectConfig` would refuse the exact 1.x artifact it exists to migrate. Preservation needs a deliberately laxer read than the pipeline's normal one, while still failing closed on an unparseable file or a malformed owned region.

**F9 - Two prep-hardcoded policy fields have no writer anywhere, and no input either.**
`worker.workers_dev_post_go_live` and `go_live.durability_model` are assigned only as literals inside `projectConfigFromPrep`; every other appearance in the module is a read. `deploy-handoff.schema.json` declares no input for either, while every other `worker.*` value prep writes is copied from `handoff.inputs`. No sanctioned path at any lifecycle stage can produce a value other than `disable_after_config_sync` and `config_declared`. Both consultants initially misclassified these as downstream-owned; both independently withdrew that classification.

**F10 - Owner attribution is exactly the failure mode this issue is about.**
Two independent consultants reading the same module in the same pass produced two different, both-incorrect owner attributions for the same regions. Neither a key-set equality test nor an enrich-every-region fixture catches a region listed with the wrong owner. The manifest's owner column is a claim to be verified against the set of fields actually written outside prep, not a declaration to be trusted.

**F11 - Schema-level enforcement currently surfaces as an untyped throw.**
`readProjectConfig` validates through `assertValidSchema`, which throws a plain `Error` rather than calling `halt()`. The module already carries the correct pattern: `validateForHalt` is imported into `deploy-core.ts` and used twice as validate-then-`halt` with a code, a message carrying `validation.errors`, and a context payload (`parseHandoff`, the `packageScriptsSchema` check).

## Decisions

**D1 - Blast radius: full local repair plus a narrow framework obligation.**
Repair `dev-cf-workers-deploy` completely. State the re-run obligation in the framework's skill-shape contract and give the shared vocabulary one framework glossary row. Leave `.claude/workflow/skill-dependencies.yaml` and its generator untouched. (Operator lock G1; both consultants concur.)

**D2 - Producer posture: carry-forward, fail-closed.**
`prep` reads the existing artifact, merges the downstream-owned regions into the newly constructed config, then writes. It halts when the existing file is unparseable or an owned region fails its own shape. Refuse-and-halt as the primary posture is rejected: hand-editing is excluded, so re-run must remain a supported migration path. (Operator lock G2.)

**D3 - Ownership is declared by one typed, exported manifest beside `ProjectDeployConfig`.**
The manifest lives in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` and is consumed by the preservation reader and the merge. Its entry shape distinguishes a primary lifecycle owner from the set of sanctioned writers, because `review` is written by both `runReviewDeploy` and `turnReviewModeOff`. Owner values reuse the existing `DeployAction` union rather than inventing a parallel enum. Schema annotations are rejected as inert — Ajv runs `strictSchema: false`, so custom keywords are ignored. Prose-only is rejected as the author-recall state the acceptance criteria forbid. (Operator lock G3.)

**D4 - The preserved region set is exactly `builds`, `go_live.config_sync_smoke`, and `review`.**
`worker.workers_dev_post_go_live` and `go_live.durability_model` are producer-owned constants and are deliberately excluded, per F9. A prep re-run restores both defaults. If a preserved smoke record then disagrees with the restored policy, `assertConfigSyncSmokeSettled` halts before external mutation until bring-up records fresh smoke — safe invalidation, not silent erasure. The exclusion must be recorded in the manifest's own comment so a later reader can distinguish "considered and excluded" from "missed."

**D5 - The preservation read is region-scoped and shares one source with the manifest.**
Absent file returns no projection and means a genuinely fresh project. The reader parses the YAML, then validates only the manifest-named regions against schema fragments selected from `project-deploy.schema.json`, ignoring `_schema_version` and every producer-owned field. Unparseable YAML or an owned region that fails its own shape halts with the artifact path and the offending region. The fragment selection is derived from the manifest, not maintained as a second hand-written list — a manifest that can silently disagree with its own validator would rebuild this defect one level up. (Operator lock: preservation-read laxity.)

**D6 - Preservation is visible in the constructor signature, and the write joins the shared primitive.**
`projectConfigFromPrep` takes the preserved projection as a second parameter and returns the new baseline overlaid with it, replacing the hardcoded `builds: {}`. The merge is an immutable overlay, not write-side mutation. `runPrep` switches from the module-local `writeYaml` to `writeYamlAtomic`. `writeYaml` has exactly one caller and is deleted; `readYaml` has two callers and stays, so the `load`/`dump` imports remain.

**D7 - The preservation read and every halt it can raise are hoisted above the `wrangler.jsonc` write.**
`runPrep` currently writes `wrangler.jsonc` immediately before the deploy config. A preservation failure after that write would leave a rewritten `wrangler.jsonc` beside an un-rewritten deploy config — a torn state worse than the one being fixed. Prep halts without replacing either file.

**D8 - The provisioning fact is `builds.provisioned?: true`, with no `_schema_version` bump.**
It is stamped immediately after the final identifier is durably persisted and before the first build trigger, so it means "all provider identifiers are recorded," not "bring-up succeeded." It is listed in the D3 manifest so preservation carries it. `_schema_version` stays at `2.0.0`: the field is optional and purely additive, the repository's own convention added optional `worker.liveness_routes`, `builds.repo_connection_uuid`, and `review` without a bump, and only the required `worker.artifact_authority` addition moved it to `2.0.0`. A bump would invalidate every deploy config already on disk at the first read of the next non-prep action — this issue's own failure mode, delivered fleet-wide.

**D9 - The schema is the single enforcement authority for provisioning consistency.**
`dependentRequired` on the `builds` object lists the four identifiers as dependents of `provisioned`. `builds` has no `required` list and `additionalProperties: false`, so this adds a constraint without touching any existing shape. Ajv2020 supports the keyword and is configured with `allErrors: true`, so a failure names every missing identifier at once — the diagnostic a runtime check was wanted for. Because `writeYamlAtomic` validates before replacing the file and `readProjectConfig` validates on entry to bring-up, review-deploy, and go-live, the constraint guards every write site and every read site. No separate consistency branch is added to `runBringUp`: once the state is schema-invalid, such a branch is unreachable through any sanctioned path, and two authorities for one rule is the ambiguity this issue exists to remove. The TypeScript contract mirrors the boundary as a discriminated union — marker absent permits partial identifiers for crash recovery; `provisioned: true` requires all four.

**D10 - `readProjectConfig` alone becomes a structured halt.**
It switches to the module's existing `validateForHalt` + `halt("INVALID_CONFIG", ...)` pattern, carrying `validation.errors` and the config path in the context payload. Without this, the fix's headline safety property is delivered through a path this issue itself documents as defective. The change is bounded to that one function: `readYaml`, the registry read, and the general failure-logging defect are untouched and remain the adjacent seed's territory.

**D11 - Marker-absent partial progress keeps today's resume behavior.**
With no fact recorded, recorded identifiers are reused, missing identifiers may be created, and the fact is stamped once the set is complete. Legacy projects provisioned before this change hold complete identifiers with no marker; bring-up reuses them and stamps the fact. Getting this branch wrong converts a silent-erasure bug into a universal false halt, so it is stated here rather than left to implementation.

**D12 - Documentation placement is a three-way split.**
The authoring requirement — a skill declaring an exclusive baseline producer must state that producer's regeneration obligation in `SKILL.md` — goes under the existing `#skill-md-allowed-content` anchor in `.claude/workflow/skill-shape-contract.md` `## SKILL.md Ownership`, which already names "skill-wide invariants" as required `SKILL.md` content. Adding prose beneath an existing anchor renames nothing, so the frozen-anchor amendment discipline is not triggered. The shared vocabulary — baseline producer, downstream enricher, owned region, regeneration invariant — goes in the `.claude/docs/concepts.md` concept table as one row, the framework's general glossary, which already carries cross-cutting entries outside blueprint scope. The `## Phase-Boundary Contract Coverage` section is **not** extended: its scope is blueprint-authored `## Phase Contracts` tables with `enforced_by` rows scanned by `framework:verify`, and a skill-artifact rule placed there would imply scanner coverage that does not exist. The concrete preserve-or-halt rule goes beside the sole-producer line in the deploy skill's `SKILL.md` `## Invariants` and in `subroutines/prep/emit-deploy-config.md`. (Satisfies operator lock G1, since the skill-shape contract is amended, and operator lock G5, since the siblings get a vocabulary source not scoped to skill-file structure.)

**D13 - The manifest's owner column is verified, not authored.**
Implementation checks each manifest entry against the set of config fields actually assigned outside `projectConfigFromPrep`, and records the check. A key-set equality test between the manifest and the derived region schema is necessary but not sufficient: it cannot catch a wrong owner or an entry with no writer at all, which is exactly the error both consultants made (F10).

**D14 - Regression coverage locks both directions and every listed region.**
Preservation tests must be confirmed failing against the pre-fix code before the fix lands, or they are not regression locks.

## Dependencies

- None blocking. Sibling issues `export-schema-unvalidated` and `output-declaration-unrepresentable` adopt this issue's vocabulary at their own synthesis; this issue does not wait on either (operator lock G5).
- D9's `dependentRequired` requires the Ajv 2020 dialect already in use in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` and `.claude/skills/_shared/libraries/atomic-write/index.ts`.

## Detailed Checklist

**W1 - Ownership declaration**
- [ ] Add the region-ownership manifest and its region-key type to `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, beside `ProjectDeployConfig`, with an entry shape carrying a primary lifecycle owner plus the set of sanctioned writers. `Basis: D3` `Verify: bunx tsc --noEmit -p tsconfig.skills.json` passes, and removing an owner entry for a declared region produces a compile error.
- [ ] Cover exactly `builds`, `go_live.config_sync_smoke`, and `review`; `review` lists both `review_deploy` and `go_live` as writers. `Basis: D3, D4` `Verify:` the manifest's key set equals the set in D4 and no other region appears.
- [ ] Record the deliberate exclusion of `worker.workers_dev_post_go_live` and `go_live.durability_model` as producer-owned constants in a comment on the manifest. `Basis: D4` `Verify:` the comment names both fields and states they have no downstream writer.
- [ ] Reuse the existing `DeployAction` union for owner and writer values; introduce no parallel owner enum. `Basis: D3` `Verify:` same typecheck command as above.
- [ ] Add `builds.provisioned?: true` to `ProjectDeployConfig` as a discriminated union — marker absent permits partial identifiers, `provisioned: true` requires all four. `Basis: D8, D9, D11` `Verify:` same typecheck command; a literal with `provisioned: true` and a missing identifier fails to compile.

**W2 - Preservation read**
- [ ] Add a preservation reader in `deploy-core.ts`: absent file yields no projection; parse failure halts; manifest-named regions validated against schema fragments selected from `project-deploy.schema.json`; `_schema_version` and producer-owned fields ignored. `Basis: D2, D5` `Verify: bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covering the fresh, current-enriched, legacy-enriched, malformed-YAML, and malformed-region cases.
- [ ] Derive the region fragments from the manifest rather than maintaining a parallel list. `Basis: D5` `Verify:` a test asserting the manifest key set equals the derived fragment property set.
- [ ] Halt messages carry the artifact path and the offending region path plus its schema errors. `Basis: D2, D5` `Verify:` the malformed-region test asserts both the region name and the config path appear in the halt payload.
- [ ] Add any new halt code to `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` `HALT_CODES`; reuse `INVALID_CONFIG` where it already fits. `Basis: D2, D10` `Verify:` same typecheck command; every halt call site references a listed code.

**W3 - Producer repair**
- [ ] Add the preserved-projection parameter to `projectConfigFromPrep` and overlay it immutably over the constructed baseline, replacing the hardcoded `builds: {}`. `Basis: D2, D6` `Verify:` the current-enriched re-run test asserts exact carry-forward of all three regions.
- [ ] Leave `worker.workers_dev_post_go_live` and `go_live.durability_model` written as prep constants. `Basis: D4` `Verify:` the legacy-enriched test asserts both restore to the prep defaults.
- [ ] Switch `runPrep` to `writeYamlAtomic` and delete the module-local `writeYaml`; keep `readYaml`, which has two callers. `Basis: D6` `Verify:` no reference to `writeYaml` remains in `deploy-core.ts` and `test("prep writes preview-safe wrangler config and project deploy config")` still passes unchanged.
- [ ] Hoist the preservation read and every halt it can raise above the `wrangler.jsonc` write in `runPrep`. `Basis: D7` `Verify:` a test asserting that on a malformed existing deploy config, neither `wrangler.jsonc` nor the deploy config is modified.
- [ ] Validate the merged config against the full current schema before writing. `Basis: D6` `Verify:` `writeYamlAtomic`'s own pre-write validation covers this; `test("writeYamlAtomic validates before replacing YAML")` remains green.

**W4 - Consumer hardening**
- [ ] Add `provisioned` to `builds` in `project-deploy.schema.json` with `dependentRequired` listing the four identifiers; keep `_schema_version` at `2.0.0`. `Basis: D8, D9` `Verify:` a test asserting a config with `provisioned: true` and one identifier removed fails schema validation and names the missing key.
- [ ] Stamp the fact in `runBringUp` immediately after the final identifier is persisted and before the first build trigger. `Basis: D8` `Verify:` a test asserting the fact is absent after an interrupted partial identifier run and present once all four exist.
- [ ] Add no separate provisioning-consistency branch to `runBringUp`. `Basis: D9` `Verify:` `runBringUp` contains no `provisioned`-versus-identifier comparison; the erased-with-marker test asserts the halt originates from config validation with zero remote mutations.
- [ ] Preserve marker-absent partial-progress resume: reuse recorded identifiers, create only missing ones. `Basis: D11` `Verify:` a test asserting a marker-absent partial record resumes without creating duplicates of the recorded resources.
- [ ] Treat legacy complete identifiers with no marker as provisioned; reuse and stamp. `Basis: D11` `Verify:` a test asserting a legacy fixture with all four identifiers and no marker proceeds and gains the marker.
- [ ] Switch `readProjectConfig` to `validateForHalt` + `halt("INVALID_CONFIG", ...)` with `validation.errors` and the config path in the context payload; leave `readYaml` and the registry read unchanged. `Basis: D10` `Verify:` the erased-with-marker test asserts a structured halt payload, not a thrown `Error`.

**W5 - Contract and documentation**
- [ ] Add the authoring requirement under `.claude/workflow/skill-shape-contract.md` `## SKILL.md Ownership`, beneath the existing `#skill-md-allowed-content` anchor; add no new anchor and rename none. `Basis: D1, D12` `Verify:` the `## Citation Anchors` list is byte-identical and the new prose sits under the existing anchor.
- [ ] Add one row to the `.claude/docs/concepts.md` concept table defining the baseline-producer / downstream-enricher / owned-region / regeneration-invariant relationship, following the existing row style. `Basis: D1, D12` `Verify:` `## Phase-Boundary Contract Coverage` is unchanged and the new row matches the table's two-column shape.
- [ ] Add the concrete preserve-or-halt rule beside the sole-producer line in `.claude/skills/dev-cf-workers-deploy/SKILL.md` `## Invariants`. `Basis: D12` `Verify: bun run skills:scan` passes, including the skill's line budget.
- [ ] Add the regeneration behavior to `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`. `Basis: D12` `Verify:` the subroutine states the read-merge-write order and the halt conditions from D2 and D7.
- [ ] Make no change to `.claude/workflow/skill-dependencies.yaml` or `.claude/workflow/scripts/generate-skill-deps.ts`. `Basis: D1` `Verify: git --no-pager diff --stat` lists neither path.
- [ ] Run the framework gate. `Basis: D1, D12` `Verify: bun run framework:verify` passes.

**W6 - Manifest verification**
- [ ] Check each manifest entry's owner and writer set against the config fields actually assigned outside `projectConfigFromPrep`, and record the result in the implementation notes. `Basis: D13` `Verify:` every listed writer has an assignment site named by symbol; every region assigned outside prep appears in the manifest.
- [ ] Add the manifest-to-fragment key-set equality test. `Basis: D5, D13` `Verify:` the test fails when a region is added to the manifest without a fragment.

**W7 - Regression lock**
- [ ] Preservation of all three regions across a prep re-run on a fully-provisioned current-version fixture. `Basis: D2, D14`
- [ ] Genuine emptiness on a fresh fixture with no existing config. `Basis: D2, D14`
- [ ] Preservation across a synthetic `1.0.0` fixture lacking `worker.artifact_authority`. `Basis: D5, D14`
- [ ] Halt on unparseable YAML, tested separately from a valid file with a malformed owned region. `Basis: D2, D5, D14`
- [ ] Erased-with-marker config refused with zero remote mutations. `Basis: D9, D14`
- [ ] Marker-absent partial record resumes; legacy complete-without-marker record proceeds and stamps. `Basis: D11, D14`
- [ ] Normal idempotent bring-up on an already-provisioned project is unchanged. `Basis: D11, D14`
- [ ] Each preservation test confirmed failing against pre-fix code before the fix lands. `Basis: D14` `Verify:` stash the source change, run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, and record which tests fail.

**W8 - Preservation constraints (must not regress)**
- [ ] Sole-producer exclusivity unchanged; no hand-edit path introduced. `Basis: D2` `Verify:` no new writer of the deploy config outside the four existing actions.
- [ ] Prep on a greenfield project produces output byte-equivalent to today. `Basis: D2` `Verify:` the fresh-project test compares against the current expected config.
- [ ] `wrangler.jsonc` emission, artifact-authority proof, and review-wrapper install behavior untouched. `Basis: D6, D7` `Verify: bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the existing prep, artifact-authority, and review-wrapper tests pass unchanged.
- [ ] `_schema_version` remains `2.0.0` in the schema `const`, `ProjectDeployConfig`, and every literal in `deploy-core.ts`. `Basis: D8` `Verify: git --no-pager diff` shows no `_schema_version` value change.

## Acceptance Criteria

- Re-running the sole producer against an artifact enriched by a later lifecycle step preserves `builds`, `go_live.config_sync_smoke`, and `review` unchanged.
- A producer re-run on a fresh project still yields genuinely empty state, so preservation does not fabricate provisioning that never happened.
- Preservation succeeds against an artifact written by an earlier schema version.
- Unparseable YAML or a malformed owned region halts naming the artifact path and the region, without replacing the deploy config or `wrangler.jsonc`.
- Regression coverage locks both directions, and each preservation test is confirmed to fail against the unfixed behavior.
- A consuming step reading absent provider-issued identifiers alongside a recorded provisioning fact refuses before any remote mutation, and the refusal is a structured halt naming the missing identifiers.
- Crash-recovery resume for partially provisioned projects, and normal operation for legacy projects provisioned before this change, are both unchanged.
- Sole-producer documentation states the re-run obligation at the skill-shape contract, framework glossary, and deploy-skill levels.
- Downstream-owned regions are declared in a typed manifest whose owner column has been verified against live assignment sites.

## Done Means

Planning is done. D1-D14 are the decision contract; W1-W8 are the execution checklist. The issue is ready for the planning approval gate.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured index; first lookup surface for the deploy skill's file inventory. Coverage for this issue is `partial` (see `## Doc/Code Tensions`).
- `.claude/docs/concepts.md` - configured vocabulary entry point; concept table is the D12 glossary target, `## Phase-Boundary Contract Coverage` is the section D12 deliberately leaves alone.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - carries the sole-producer invariant the D12 rule attaches to.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live producer, consumer, and persistence behavior for the deploy config.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `ProjectDeployConfig` and `DeployAction`; home of the D3 manifest.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` - Ajv configuration behind D9, and the `validateForHalt` pattern behind D10.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - the halt-code registry any new code must join.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - the artifact contract carrying the D9 constraint.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` - evidence for F9: no input exists for either policy field.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` - the prep procedure D12 amends.
- `.claude/skills/_shared/libraries/atomic-write/index.ts` - `writeYamlAtomic`, the shared primitive D6 adopts and D9 relies on for write-side enforcement.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the existing regression surface W7 extends.
- `.claude/workflow/skill-shape-contract.md` - the D12 authoring-requirement target; its `## SKILL.md Ownership` and `## Citation Anchors` govern how.
- `.claude/workflow/skill-dependencies.yaml` - producer-modelling vocabulary examined and excluded by D1.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - lifecycle surfaces listed in configured `grounding.surfaces`.

## Doc/Code Tensions

- **Diverged (the defect):** `SKILL.md` `## Invariants` states "`prep` is the only project-config producer" while `projectConfigFromPrep` constructs the config purely from the prep handoff and `runPrep` commits it with a non-merging whole-file write. The documented remedy for a stale config is destructive.
- **Diverged:** `project-deploy.schema.json` declares all four `builds` UUIDs, `go_live.config_sync_smoke`, and the `review` object as legal properties, while the producer that writes the file populates none of them.
- **Diverged:** `.claude/workflow/skill-dependencies.yaml` models producers as a single `producer_skill` per input and has no field expressing a downstream-enriched region.
- **Diverged:** `runBringUp` implements idempotence as `config.builds.<key> ?? await client.create...`, so absent state is read as un-provisioned rather than as a recoverable inconsistency.
- **Diverged - producer bypasses the shared atomic primitive:** `runPrep` writes through a module-local `writeYaml` (bare `writeFile`, no schema argument) while every other writer of the same file uses `writeYamlAtomic`. Not raised in the seed.
- **Diverged - schema failures escape as untyped throws:** `readProjectConfig` validates through `assertValidSchema`, which throws a plain `Error`, while the same module uses `validateForHalt` + `halt` elsewhere. D10 repairs this for `readProjectConfig` only; the general case belongs to the adjacent failure-logging seed.
- **Seed correction (narrowed):** the seed and both first-round positions treated `worker.workers_dev_post_go_live` (and slot B's position, `go_live.durability_model`) as downstream-settled. Live code shows both are prep-only constants with no writer and no handoff input. Withdrawn from the preserved set by D4.
- **Seed correction (widened):** the seed names only the provider-issued identifiers and the durability record. `review.*` is equally downstream-settled and equally erased, and was the state the blocked workspace was actually in.
- **Diverged - `concepts.md` section scope:** `## Phase-Boundary Contract Coverage` reads as general producer/consumer artifact vocabulary but is scoped to blueprint-authored `## Phase Contracts` tables with `enforced_by` rows scanned by `framework:verify`. Its producer/consumer sentence does not cover a later step writing back into an earlier step's artifact. D12 therefore uses the general concept table, not this section.
- **Index drift:** `.claude/docs/reference-index.md` carries rows for peripheral deploy surfaces (`run-review-deploy.ts`, `domain-readiness.ts`, `github-rest.ts`, `repo-provision.ts`, `deploy-handoff.schema.json`, `precutover-snapshot.schema.json`) but no row for `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, or `data/project-deploy.schema.json` — the three surfaces this defect lives in. Index coverage for this issue is `partial`. Excluded from this repair by `## Non-Goals`; recorded here as the durable capture.
- **Diverged - no wired typecheck for this skill:** `tsconfig.skills.json` includes `.claude/skills/**/*.ts` but is referenced by no `package.json` script; `skills:typecheck` covers only two admin skills and `test:migrate-deploy-workers:typecheck` covers `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` but not `deploy-core.ts` or `contracts.ts`. The checklist therefore names `bunx tsc --noEmit -p tsconfig.skills.json` directly. Wiring a script is out of scope here.
- **Not re-checked:** the routing-owner claim inherited from the seed (`.claude/workflow/orchestrator/domain-routing.md` has no owner for defect repair inside an existing skill's script library) was not re-resolved in any planning pass and remains unverified.

## Addendum Log

- 2026-08-07: Imported from portable seed `issues/open/producer-regeneration-erasure.md`. Scaffold created; `state.yaml` at `P-draft`. Grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07: Slot A position interview opened on blast radius, producer posture, ownership-declaration mechanism, and sibling-vocabulary coordination.
- 2026-08-07: Operator scope lock (G1, blast radius): repair `dev-cf-workers-deploy` fully and add a stated re-run-safety obligation to the framework's sole-producer documentation and skill-shape contract; do **not** add vocabulary to the generated `.claude/workflow/skill-dependencies.yaml`.
- 2026-08-07: Operator scope lock (G2, producer posture): carry-forward. `prep` reads the existing artifact, merges the downstream-owned regions into the newly constructed config, then writes; it halts only when the existing file is unparseable.
- 2026-08-07: Operator scope lock (G3, ownership-declaration mechanism): a typed, exported ownership manifest beside `ProjectDeployConfig` in `contracts.ts`, consumed by the preservation merge itself. Schema annotations rejected as inert under `strictSchema: false`; prose-only rejected as the author-recall state the acceptance criteria forbid.
- 2026-08-07: Operator scope lock (G5, sibling vocabulary): define the shared terms in this issue and let `export-schema-unvalidated` and `output-declaration-unrepresentable` adopt them at their own synthesis. This issue does not block on either sibling.
- 2026-08-07: Operator scope lock (preservation-read laxity): region-scoped validation ignoring `_schema_version` and every producer-owned field; halt on unparseable YAML or a region that fails its own shape. No historical-schema archive, no version table.
- 2026-08-07: Operator scope lock (G4, consumer hardening): bring-up gains an explicit provisioning fact that survives preservation and refuses to create remote resources when that fact is present but the identifiers are absent. Remote preflight reconciliation against the Cloudflare API is out of scope.
- 2026-08-07: Planning round-2 classification `required`; three forks frozen and answered by both slots.
- 2026-08-07: **Fork F1 — disposition of prep-hardcoded policy fields.** Slot B round 1: "The preservation key set should be `builds`, `go_live.durability_model`, `go_live.config_sync_smoke`, `review`, and `worker.workers_dev_post_go_live`." Slot A round 1: "I do not think it belongs in the ownership manifest... my position's table row for it should be treated as withdrawn." Consequence: including the fields makes the manifest's owner column name a step that writes nothing; excluding them lets a re-run reset a value a smoke record may still hold. **Disposition: excluded (D4), both slots converged in round 2.** Decisive evidence found in round 2: `deploy-handoff.schema.json` exposes no input for either field, so no sanctioned path can produce a non-default value and the reset is a no-op on every reachable state. Slot B's round-2 framing adopted: a stale smoke record halts go-live before external mutation, which is safe invalidation rather than silent erasure.
- 2026-08-07: **Fork F2 — enforcement authority for the provisioning inconsistency.** Slot B round 1: "`runBringUp` must halt with the missing key names when `provisioned` is true but any identifier is absent." Slot A round 1: "Make it invalid, in the schema, via `dependentRequired`... that makes the erased-with-marker state unrepresentable rather than merely detected." Consequence: a schema constraint guards all read and write sites but yields a generic validation error; a runtime check yields a named diagnostic at one site and leaves the state legal on disk. **Disposition: schema is the sole authority (D9), both slots converged in round 2.** `allErrors: true` makes `dependentRequired` name every missing identifier, delivering the diagnostic the runtime check was wanted for. Slot B's discriminated-union contract shape adopted. Slot B additionally argued that repairing the untyped-throw path is an adjacent non-goal; synthesis accepted the boundary but kept the one-function change in D10, because the fix's headline safety property would otherwise surface only through a path this issue documents as defective.
- 2026-08-07: **Fork F3 — home for the framework regeneration vocabulary.** Slot A round 1: "the obligation and the four terms land in `concepts.md`; a one-line authoring requirement lands in `skill-shape-contract.md`." Slot B round 1: "`skill-shape-contract.md` explicitly owns what universal, skill-wide invariants belong in `SKILL.md`... adding it [to `concepts.md`] cannot replace the explicit operator lock." Consequence: both paths amend the skill-shape contract and satisfy G1; the delta is whether `concepts.md` also changes, and whether the siblings get a vocabulary source outside skill-file structure. **Disposition: merged (D12).** Both slots reversed toward each other in round 2 — slot A withdrew the `concepts.md` section addition after finding that section is blueprint- and scanner-scoped and struck its claim that the citation-anchor discipline blocks the contract edit; slot B adopted the split. Synthesis takes the authoring requirement to the skill-shape contract as slot B originally argued, and the shared vocabulary to the `concepts.md` **concept table** rather than the `## Phase-Boundary Contract Coverage` section, which resolves slot B's G5 concern without implying scanner coverage that does not exist.
- 2026-08-07: Reference-index rows withdrawn from implementation scope by agreement of both slots; drift retained in `## Doc/Code Tensions` and recorded in `## Non-Goals`.
- 2026-08-07: Planning synthesis written by slot A. Decisions D1-D14 assigned; `## Frozen Fork Brief - PRE-R2` replaced by the three fork records above. Residual risks carried into implementation: `additionalProperties: false` on every object means a preservation read of a file written by a *future* schema silently drops any new downstream-owned field — the same bug class one version forward, named here so the next schema bump does not rediscover it; and region-scoped validation is deliberately laxer than the pipeline's normal read, so prep silently rebuilds producer-owned corruption while refusing downstream-owned corruption.

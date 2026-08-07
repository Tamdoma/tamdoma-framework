# Planning Brief - producer-regeneration-erasure

## User Intent Snapshot

- **Requested change:** Make a step that is documented as the only sanctioned producer of an artifact safe to re-run against an artifact that a *later* lifecycle step has already enriched, instead of silently erasing the regions the producer cannot derive from its own inputs.
- **Outcome sought:** Re-running the producer either carries the downstream-owned state forward unchanged, or refuses and halts naming exactly what it would destroy. Empty must mean "this project has none," never "this run could not see it."
- **Why this matters now:** A live workspace could not enter its built-site client-review phase because its deployment config carried the previous major schema version. The skill's own guidance names its `prep` action as the only sanctioned producer, so re-running `prep` is the documented remedy — and that remedy would have silently blanked the Cloudflare repo-connection and build-trigger identifiers, causing the next bring-up to re-provision the pipeline and orphan the live one. The run survived only because it halted earlier on an unrelated missing precondition.
- **Constraints and exclusions:** Do not relax sole-producer exclusivity; hand-editing the artifact is not the remedy. Do not make preservation conditional on the existing artifact validating against the *current* schema — that would exclude the migration case that motivates the work. Preservation must not silently repair a corrupt artifact; fail-closed for unreadable files is retained. The specific project's version migration and the local patch already applied to unblock it are out of scope. The three adjacent findings named in `## Non-Goals` each warrant their own seed and are excluded.
- **Decision trigger:** Blast radius is unresolved. The seed's recommended direction spans a local repair inside `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and a framework-wide obligation covering every sole-producer step, the producer-modelling vocabulary in `.claude/workflow/skill-dependencies.yaml`, and sole-producer documentation generally. Planning must settle blast radius, the ownership-declaration mechanism, and the sibling-vocabulary dependency before an implementation contract can be written.

## Scope

1. The producer path: `projectConfigFromPrep` and `runPrep` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, which construct the project deploy config as a pure function of the prep handoff and commit it with a whole-file non-merging write.
2. The downstream-owned regions of `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `builds.*`, `go_live.config_sync_smoke`, `review.*`, and any prep-hardcoded field a later step re-settles — including how ownership is declared so preservation becomes checkable rather than remembered.
3. The consumer path: `runBringUp` in the same module, whose idempotence rests on `config.builds.<uuid> ?? create...` coalescing, so absent state provisions duplicate remote resources instead of halting.
4. Whether re-run safety becomes a stated obligation of sole-producer status across the framework (documentation, skill-shape contract, dependency registry vocabulary), or the repair stays inside `dev-cf-workers-deploy`.
5. Regression coverage in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` locking preservation on a provisioned artifact and genuine emptiness on a fresh one.
6. Vocabulary coordination with the two sibling issues already recorded against adjacent artifact contracts.

## Non-Goals

- Migrating the specific consumer workspace's deploy config, or generalizing the local patch already applied to unblock it.
- Permitting hand-edits of the deploy config as an alternative remedy.
- Redesigning the Workers deploy pipeline's provisioning sequence, DNS cutover, or review-mode behavior beyond what preservation requires.
- The three adjacent findings surfaced in the same investigation, each deliberately left to its own seed: an untyped error escaping the failure-logging path so a halt leaves no log on disk; a mismatch between the log file extension skills lead orchestrators to declare and the extension the logging lane admits; and a build-command form requirement that drops an explicit dependency-install step with the platform's implicit-install behavior unverified.
- Absorbing the sibling issues' own scopes; only shared vocabulary is in play here.

## Deliverables

- A producer with a defined posture toward regions it cannot derive: read-and-carry-forward, or refuse-and-halt naming the at-risk state.
- A preservation read that tolerates an artifact written by an earlier schema version, since migrating exactly that artifact is the motivating case.
- A declared ownership boundary for the produced artifact, attributing each region to the lifecycle step that owns it.
- Consumer-side hardening that distinguishes "recorded absent" from "never provisioned" before creating remote resources.
- Regression tests that fail against the unfixed behavior.
- Whatever documentation or contract text the settled blast radius requires.

## Inputs Reviewed

- Imported seed report: `issues/open/producer-regeneration-erasure.md`.
- `.claude/docs/reference-index.md` rows for `.claude/skills/dev-cf-workers-deploy/`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` operating rules and action table.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`, `runPrep`, `persistBuildResource`, `persistConfigSyncSmoke`, `runBringUp`, `runReviewDeploy`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig`).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md`.
- `.claude/workflow/skill-dependencies.yaml` header and `input_producers` shape.
- Sibling issue briefs: `issues/open/export-schema-unvalidated/planning/plan.md`, `issues/open/output-declaration-unrepresentable.md`.

## Findings

**F1 - The producer's signature makes preservation unrepresentable.**
`projectConfigFromPrep(handoff: PrepHandoff): ProjectDeployConfig` takes the handoff as its only argument and returns a fresh object literal. It hardcodes `builds: {}` and `go_live: { durability_model: "config_declared" }`. Preservation is not merely unimplemented; there is no parameter through which the existing artifact could reach the construction site.

**F2 - The write is a non-merging whole-file replacement, and it is also the odd one out.**
`runPrep` commits through the module-local `writeYaml` helper, which is a bare `writeFile` of a YAML dump with no schema argument. Every other writer of the same file — `persistBuildResource`, `persistConfigSyncSmoke`, `runReviewDeploy`, `runGoLive` — uses the shared `writeYamlAtomic` from `.claude/skills/_shared/libraries/atomic-write/`. The sole-producer path is the only one that bypasses the shared atomic primitive.

**F3 - The erased surface is wider than the seed states.**
The seed names the provider-issued identifiers and the durability record. The live artifact carries four downstream-owned regions: `builds.{repo_connection_uuid, production_trigger_uuid, preview_trigger_uuid, build_token_uuid}` written by bring-up; `go_live.config_sync_smoke` written by go-live; `review.{mode, wrapper_path, build_evidence_path, probe_evidence_path}` written by review-deploy; and `worker.workers_dev_post_go_live`, which prep hardcodes to `disable_after_config_sync` regardless of the settled value. A prep re-run on a review-enabled project also blanks `review`, which is what the blocked workspace was mid-way through.

**F4 - The consumer converts silent absence into duplicate infrastructure.**
`runBringUp` reads each identifier as `config.builds.<key> ?? await client.create...`. Emptied, all four fall through to creation: a new repository connection and two new build triggers. There is no branch that distinguishes an artifact that never had the field from one that had it erased.

**F5 - The schema can already carry the state; only the writer disagrees.**
`project-deploy.schema.json` declares every `builds` UUID, the full `go_live.config_sync_smoke` record, and the `review` object as legal properties, with `builds` and `review` optional. The format is not the obstacle, so no schema widening is required to preserve — only to *declare ownership*, which the schema currently has no vocabulary for.

**F6 - The dependency registry cannot express the boundary.**
`.claude/workflow/skill-dependencies.yaml` is a generated file whose `input_producers` map keys an input to a single `producer_skill` and `output_path_pattern`. Its stated purpose is "maps handoff.inputs keys to their producer skills." It has no field for an artifact that one step creates and a later step enriches, so no registry-level check can currently express "this producer must not drop downstream-owned regions." Any such vocabulary would also have to survive regeneration by `.claude/workflow/scripts/generate-skill-deps.ts`.

**F7 - The sole-producer claim is one prose line with no obligation attached.**
`SKILL.md` line 212 states "`prep` is the only project-config producer" inside the operating-rules list. Nothing in that line, the action table, or `subroutines/prep/emit-deploy-config` states a re-run obligation. The phrase "only sanctioned producer" does not appear anywhere in the skill tree, so any general rule would key on the *pattern*, not on a searchable phrase.

**F8 - The migration case and the validating reader collide.**
Every existing reader of the config validates it against the current schema before use, and `_schema_version` is a `const "2.0.0"`. A preservation read that reuses that path would refuse the exact 1.x artifact it exists to migrate, reproducing the deadlock. Preservation therefore needs a deliberately laxer read than the pipeline's normal one, while still failing closed on an unparseable file.

## Dependencies

- Sibling issues `export-schema-unvalidated` (consumer-side validation of a generated artifact) and `output-declaration-unrepresentable` (a legal state with no representable form) are both in `P-draft`. This issue is their write-side counterpart. Any shared vocabulary decision is a three-way coordination, and the other two are not yet settled.
- Any change to the generated `skill-dependencies.yaml` shape depends on `.claude/workflow/scripts/generate-skill-deps.ts` and its manual-field preservation list.

## Decision Gates / Open Questions

- **G1 - Blast radius.** Local repair inside `dev-cf-workers-deploy`, versus a framework-wide sole-producer re-run obligation touching documentation, the skill-shape contract, and the dependency registry. Unresolved.
- **G2 - Producer posture.** Carry-forward (read the existing artifact and merge downstream-owned regions) versus refuse-and-halt (detect enriched state and stop, naming it), versus both with a mode selector. Unresolved.
- **G3 - Ownership-declaration mechanism.** Where a region's owning step is declared: annotations inside `project-deploy.schema.json`, a typed manifest beside the contracts module, a field in the dependency registry, or prose only. Unresolved.
- **G4 - Consumer-side hardening shape.** Whether bring-up gains an explicit "provisioned before" signal, or refuses on a partially-populated `builds` record, or something narrower. Unresolved.
- **G5 - Sibling vocabulary coordination.** Whether this issue defines the shared terms first, adopts terms from a sibling, or defers coordination to a later pass. Unresolved.

## Acceptance Criteria

- Re-running the sole producer against an artifact enriched by a later lifecycle step preserves that step's state, or halts naming what it would destroy.
- A producer re-run on a fresh project still yields genuinely empty state, so preservation does not fabricate provisioning that never happened.
- Preservation succeeds against an artifact written by an earlier schema version.
- Regression coverage locks both directions, and the preservation test fails against the unfixed behavior.
- A consuming step reading absent provider-issued identifiers does not silently create duplicate remote resources.
- Sole-producer documentation states the re-run obligation wherever it names an exclusive writer, at whatever breadth G1 settles.
- Downstream-owned regions of the produced artifact are declared, not left to author recall.

## Done Means

Planning is done when G1-G5 are resolved into numbered decisions with an execution-grade checklist, and both consultant positions plus all owed rebuttal rounds have been synthesized into this brief.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured index; first lookup surface for the deploy skill's file inventory.
- `.claude/docs/llm-context.md` / `.claude/docs/framework-overview.md` - configured vocabulary entry points for framework terms (not yet opened this pass).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - carries the sole-producer claim and the prep action contract.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live producer, consumer, and persistence behavior for the deploy config.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `ProjectDeployConfig` type; authority on which regions are optional.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - the artifact contract whose representable surface the producer under-populates.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` - the phase that was blocked, and a downstream writer of the artifact.
- `.claude/workflow/skill-dependencies.yaml` - producer-modelling vocabulary under test.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - lifecycle surfaces listed in configured `grounding.surfaces`.

## Doc/Code Tensions

- **Confirmed (diverged from safety, as seeded):** `SKILL.md` states "`prep` is the only project-config producer" while `projectConfigFromPrep` in `deploy-core.ts` constructs the config purely from the prep handoff and `runPrep` commits it with a non-merging whole-file write. The documented remedy for a stale config is destructive. (diverged)
- **Confirmed:** `project-deploy.schema.json` declares all four `builds` UUIDs, `go_live.config_sync_smoke`, and the `review` object as legal properties, while the producer that writes the file populates none of them. Format and writer disagree about what the artifact can hold. (diverged)
- **Confirmed:** `.claude/workflow/skill-dependencies.yaml` models producers strictly as "maps handoff.inputs keys to their producer skills" with a single `producer_skill` per input, and has no field expressing a downstream-enriched region. (diverged)
- **Confirmed:** `runBringUp` implements idempotence as `config.builds.<key> ?? await client.create...` for all four identifiers, so absent state is read as un-provisioned rather than as a recoverable inconsistency. (diverged)
- **Seed correction (widened):** the seed names only the provider-issued identifiers and the durability record. `review.*` and the hardcoded `worker.workers_dev_post_go_live` are equally downstream-settled and equally erased. The seed's scope statement is narrower than the live defect.
- **New - producer bypasses the shared atomic primitive:** `runPrep` writes through a module-local `writeYaml` (bare `writeFile`, no schema argument) while every other writer of the same file uses `writeYamlAtomic` from `.claude/skills/_shared/libraries/atomic-write/`. Not raised in the seed. (diverged)
- **Index drift:** `.claude/docs/reference-index.md` carries rows for peripheral deploy surfaces (`run-review-deploy.ts`, `domain-readiness.ts`, `github-rest.ts`, `repo-provision.ts`, `deploy-handoff.schema.json`, `precutover-snapshot.schema.json`) but no row for `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, or `data/project-deploy.schema.json` — the three surfaces this defect actually lives in. Index coverage for this issue is `partial`. (diverged)
- **Not yet checked:** the routing-owner claim inherited from the seed (`.claude/workflow/orchestrator/domain-routing.md` has no owner for defect repair inside an existing skill's script library) has not been re-resolved in this pass and remains unverified.

## Addendum Log

- 2026-08-07: Imported from portable seed `issues/open/producer-regeneration-erasure.md`. Scaffold created; `state.yaml` at `P-draft`. Grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07: Slot A position interview opened on blast radius, producer posture, ownership-declaration mechanism, and sibling-vocabulary coordination. Awaiting operator answers.

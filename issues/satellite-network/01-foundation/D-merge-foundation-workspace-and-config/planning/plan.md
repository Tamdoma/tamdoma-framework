# Planning - Foundation Workspace And Config

## User Intent Snapshot

- **Requested change**: Lay the foundation for the `satellite-network` blueprint under the existing `seo` workspace package by freezing the master config schema, ledger schema, per-site filesystem convention, network-instance control-state path, project-root SEO artifact path, operator-intent vocabulary, and `network_id` slug rule before the downstream leaves open in parallel.
- **Outcome sought**: Downstream leaves can bind to stable schema, path, slug, and folder-ownership contracts on day one. The foundation ships exactly what is load-bearing for that goal: two JSON Schemas, two reference examples, the per-site directory template, and one README that documents conventions, slug rule, runtime roots, ledger state vocabulary, folder ownership, and operator-intent vocabulary as prose.
- **Why this matters now**: Leaves 02-17 read and write these contracts. If field names, state enums, path layouts, or folder-ownership rules drift after parallel worktrees open, the series pays for avoidable cross-leaf rework.
- **Constraints and exclusions**: No downstream leaf skills are implemented here. No final runnable orchestrator manifest is authored here. No bootstrap initialization skill is generated here (init responsibility moves to Leaf 17 phase 1, matching the existing `backlink-preflight` precedent). No JSON-contract files for folder ownership or operator intents (those become README prose). No project-local schema-validator dependency (Ajv) is added. No committed validator wrapper, no blueprint-local verifier, no smoke test. No Cloudflare API, Wrangler, domain purchase, deploy, content, audit, status HTML, drip cadence, tear-down, design-system bootstrap, or DS pool work is in scope.
- **Decision trigger**: Planning is ready to advance when the synthesized brief resolves schema placement, init ownership, loop contract, slug strictness, operator command surface, per-site ownership documentation, and artifact-root placement with enough precision that downstream leaves can implement against them without inventing local variants.

## Scope

In scope:

- Confirm that `seo` already exists as a workspace package and that this issue adds satellite-network contract artifacts as a sibling to the `blueprints/` directory.
- Define the foundation contract package under `.claude/workspaces/seo/satellite-network/` (umbrella folder, sibling to `.claude/workspaces/seo/blueprints/`). The blueprint manifest itself stays a future `.claude/workspaces/seo/blueprints/satellite-network.md` produced by `meta-create-blueprint` at Leaf 17, matching the framework's "blueprint = one markdown file" pattern.
- Direct-author blueprint-specific schemas, reference examples, the per-site template, and a README. No meta-skill applies to JSON files, directory templates, or prose docs.
- Define network and per-site state semantics in `ledger.schema.json`, including halt/resume, human-gate, lifecycle, and idempotency fields needed by later leaves.
- Document per-site folder ownership and operator-intent vocabulary as README prose, with stable identifiers downstream leaves can reference.
- Define the actual generated site files as first-class project-root SEO artifacts under `seo/satellite-network/<network_id>/`, separate from satellite-network control state under `.spec/workspaces/seo/satellite-network/<network_id>/`.
- Record the loop primitive as ledger/schema/README prose, not as unsupported custom blueprint frontmatter.

Out of scope:

- No final `.claude/workspaces/seo/blueprints/satellite-network.md` manifest. Leaf 17 generates the only blueprint file via `meta-create-blueprint`.
- No bootstrap `admin-init-seo-network` skill. Per-network initialization (validate config, create the two runtime roots, copy the per-site template into each `site_id` folder, write the initial ledger) is absorbed into Leaf 17 phase 1, matching the framework precedent where `backlink-preflight` is the first phase of `backlink-portfolio-audit`, not a separate admin skill.
- No JSON-contract files (`operator-intents.json`, `site-folder-ownership.json`). Their semantics live in the README and Leaf 17's generated manifest body.
- No Ajv dependency added to `package.json`. No committed `.claude/workflow/scripts/validate-json-schema.ts` wrapper. No blueprint-local verifier or smoke-test script.
- No optional resolver stub at `.claude/workspaces/seo/blueprints/satellite-network.md`.
- No final `.claude/commands/pbn/` slash-command files. Leaf 17 owns final command surface.
- No downstream content, schema-discovery, IA, persona, design-system picker, image bootstrap, content weaver, build, anonymizer, audit, deploy, status, drip, or tear-down skill behavior.
- No runtime write-boundary validator in this leaf.
- No global framework schema migration outside what is needed to validate this issue's local artifacts.

## Deliverables

The foundation ships exactly six artifacts under `.claude/workspaces/seo/satellite-network/`:

1. `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`
2. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
3. `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json`
4. `.claude/workspaces/seo/satellite-network/examples/ledger.example.json`
5. `.claude/workspaces/seo/satellite-network/per-site-template/` with `.gitkeep` markers in every required folder.
6. `.claude/workspaces/seo/satellite-network/README.md` documenting:
   - the schemas and `_schema_version` policy
   - the slug rule
   - the two runtime roots (`.spec/workspaces/seo/satellite-network/<network_id>/` for control state; `seo/satellite-network/<network_id>/<site_id>/` for SEO artifacts)
   - the ledger network and per-site state vocabulary
   - the per-site folder convention and ownership table (which downstream leaf owns each numbered phase folder)
   - the operator-intent vocabulary (stable `intent_id` strings: `init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`)
   - the rule that downstream leaves reference these conventions and `intent_id` strings, never embed slash-command filenames

## Inputs Reviewed

- Original planning brief in this phase.
- `planning/codex.md`, including independent position, rebuttal addendum, and second-round rebuttal addendum.
- `planning/claude.md`, including independent position, rebuttal addendum, and second-round rebuttal addendum.
- `issues/satellite-network/SERIES.md`, especially the Skill Creation Standard.
- `issue-series-structure.md`.
- `.claude/skills/meta-create-blueprint/SKILL.md` (the canonical reference: blueprint manifests are one markdown file, 50-200 lines, frontmatter + prose only).
- `.claude/skills/meta-create-skill/SKILL.md`.
- `.claude/skills/admin-project-init/SKILL.md`.
- `.claude/skills/admin-activate-workspace/SKILL.md`.
- Existing `seo` workspace blueprints: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` and `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (concrete precedent: each is one markdown file; init lives in the first phase, not a separate admin skill).
- Workspace/runtime docs and behavior referenced by the consultants: workspace activation, blueprint resolution, phase parsing, and active phase skill resolution.

## Findings

1. The `seo` workspace package already exists. Foundation does not create it.
2. The seed's `.claude/blueprints/satellite-network/blueprint.md` path is wrong for this framework. Workspace blueprints live under `.claude/workspaces/<package>/blueprints/`.
3. The seed's `.spec/workspaces/seo/orchestrator/pbn-network-config.json` state path would collide with other `seo` blueprints. Satellite-network instance state must be namespaced by blueprint and `network_id` at `.spec/workspaces/seo/satellite-network/<network_id>/`.
4. Workspace activation is not network-instance initialization. `admin-activate-workspace` creates/reuses `.spec/workspaces/seo/` state; it does not create `.spec/workspaces/seo/satellite-network/<network_id>/`. Per-network init has to live somewhere; the framework precedent (`backlink-preflight`) is "first blueprint phase," not "separate admin skill."
5. The framework's blueprint shape (per `meta-create-blueprint` and both existing seo blueprints) is **one markdown file, 50-200 lines, frontmatter + prose only**. Foundation must not bury blueprint-local domain artifacts inside `.claude/workspaces/seo/blueprints/satellite-network/`; that path is reserved for the eventual one-file manifest. Domain artifacts live in a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`.
6. The final runnable manifest belongs to Leaf 17 because that leaf has the complete phase list, handoffs, checkpoints, prerequisites, and command surface. Leaf 17 also owns per-network init as its phase 1 (validate config, create runtime roots, copy template, write initial ledger), matching the `backlink-preflight` precedent.
7. The loop primitive should be frozen as data contracts and prose now, then implemented by Leaf 17 using existing parallel/handoff mechanics. The current blueprint frontmatter parser does not support custom loop keys.
8. The ledger schema must include the full network state machine now. A narrow 3-state or 6-state v1 ledger would force schema churn after downstream leaves bind to it.
9. Per-site folder ownership is documented as a README ownership table. A separate machine-readable JSON contract was originally synthesized but had zero downstream consumers in any of leaves 02-17, and adding one would have been speculative tooling. Downstream leaves consume the README convention and reference folder paths directly.
10. Operator-intent vocabulary is documented as README prose with stable `intent_id` strings. Downstream leaves reference `intent_id` rather than slash-command filenames. A separate machine-readable JSON contract was originally synthesized but, like the ownership map, had zero downstream consumers; the prose convention plus stable identifiers is sufficient for the contract-freeze purpose.
11. Actual generated sites and site files are hard SEO artifacts. The `seo` workspace's `default_artifact_root` is the project-root `seo/` folder, so site folders must live under `seo/satellite-network/<network_id>/<site_id>/`, not under `.spec/workspaces/seo/deliverables/...`.

## Judge Synthesis

Both consultants originally agreed on the main architectural correction: foundation is a contract-freezing issue, not a place to build the final satellite-network workflow. They diverged and rebutted across schema placement, init ownership, ledger breadth, and the operator command surface. After two rebuttal rounds the synthesis closed seven decisions and produced a 14-deliverable foundation package: schemas, examples, per-site template, two JSON contract files (`site-folder-ownership.json`, `operator-intents.json`), `admin-init-seo-network` generated via `meta-create-skill`, an Ajv dependency, a project-local validator wrapper, a blueprint-local verifier script, a smoke-test script, and an optional resolver stub.

The user then surfaced the framework-pattern mismatch: the existing seo blueprints (`backlink-portfolio-audit.md`, `technical-seo-audit.md`) are each just one markdown file, and `meta-create-blueprint`'s contract says blueprint manifests are 50-200 lines of frontmatter + prose. The 14-deliverable design inherited its framing from the parent seed (which used PBN-specific language about schemas, ledgers, contracts, and bootstrap skills), not from any framework convention. A series-wide cross-reference audit confirmed:

- The schemas and per-site template have load-bearing references in 6+ downstream leaves.
- The two JSON contract files (`operator-intents.json`, `site-folder-ownership.json`), the bootstrap skill `admin-init-seo-network`, the Ajv dependency, the validator wrapper, and the blueprint-local verifier/smoke scripts have **zero references** in any of leaves 02-17.

This is the cue to revise the synthesis. The judge's resolution is **Option A (pure-blueprint)**: the eventual blueprint manifest is one markdown file at `.claude/workspaces/seo/blueprints/satellite-network.md` (Leaf 17's output), and the foundation contract artifacts move to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. The dropped artifacts have no downstream consumers; their semantics fold into the README (folder ownership, operator-intent vocabulary) or move to Leaf 17 phase 1 (per-network init, matching `backlink-preflight`).

Decisions 1, 3, 4, 6, 7 stand unchanged. Decisions 2 and 5 reverse. The optional stub clause is dropped (Decision 7 already said no stub; the reversal removes any remaining "if shipped" branch).

There is no remaining user-choice fork. The plan below is ready for implementation planning approval.

## Decision

Planning synthesis resolves the foundation decisions as follows:

1. **Schema placement**: Under the umbrella folder at `.claude/workspaces/seo/satellite-network/schemas/`, with examples under `.claude/workspaces/seo/satellite-network/examples/`. The umbrella folder is a sibling to `.claude/workspaces/seo/blueprints/`, not nested inside it. The eventual blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md` (Leaf 17 output) is one markdown file, frontmatter + prose only, matching the framework pattern.
2. **Init flow**: No separate bootstrap skill. Per-network initialization (validate config, create `.spec/workspaces/seo/satellite-network/<network_id>/`, create `seo/satellite-network/<network_id>/<site_id>/` per configured site, copy the per-site template into each, write and validate the initial ledger, refuse divergent re-initialization) is absorbed into Leaf 17 phase 1 of the final blueprint, matching the framework precedent where `backlink-preflight` is the first phase of `backlink-portfolio-audit`.
3. **Loop contract**: Define the per-network and per-site loop semantics in `ledger.schema.json` and the README. Do not invent custom blueprint frontmatter. Leaf 17 implements fan-out/fan-in in the final manifest using existing parallel/handoff mechanics.
4. **Slug rule**: Enforce a lexical slug rule and hard terminal time token. Preferred semantic pattern is documented but not machine-validated.
5. **Operator command surface**: Document the operator-intent vocabulary as README prose with stable `intent_id` strings. Downstream leaves reference `intent_id`. No machine-readable JSON contract is shipped; the audit found zero downstream consumers, and Leaf 17's generated manifest body is the canonical place to embed the vocabulary alongside the final command files.
6. **Per-site contract documentation**: Document folder ownership as a README table mapping each numbered phase folder to its owning leaf and the artifacts it produces. No machine-readable JSON contract is shipped (zero downstream consumers in the audit). Defer any runtime write-boundary enforcement to a downstream/integration leaf.
7. **Artifact placement**: Keep ledger and orchestration control state under `.spec/workspaces/seo/satellite-network/<network_id>/`. Place actual generated site folders under the project-root artifact path `seo/satellite-network/<network_id>/<site_id>/`.

## Creation Path

### Direct-authored artifacts

All six deliverables are direct-authored. No meta-skill applies to JSON schemas, JSON examples, directory templates, or README prose. The list:

- `schemas/pbn-network-config.schema.json`
- `schemas/ledger.schema.json`
- `examples/pbn-network-config.example.json`
- `examples/ledger.example.json`
- `per-site-template/**/.gitkeep`
- `README.md`

### What does NOT happen here

- No `meta-create-skill` invocation (no bootstrap skill is generated).
- No `meta-create-blueprint` invocation (Leaf 17 owns that).
- No `package.json` edit to add Ajv. Schema/example validation during this issue is a one-off check (manual review or a transient `bun -e` script that imports Ajv from a temporary install or uses `ajv` if it lands in the project later); no validator is committed.
- No new files under `.claude/workflow/scripts/`.
- No blueprint-local verifier or smoke-test script under `.claude/workspaces/seo/satellite-network/scripts/`.

## Contract Details

### Config Schema

`pbn-network-config.schema.json` must use JSON Schema draft 2020-12 and strict object closure with `additionalProperties: false` at every object level.

Required high-level fields:

- `_schema_version`: `"0.1.0"`
- `network_id`
- `package`
- `client`
- `niche`
- `geography`
- `site_type_mix`
- `sites`
- `page_anatomy`
- `link_payload`
- `infra`
- `deployment`
- `operational_toggles`
- `per_site_overrides`

Required integrity rules expressible in JSON Schema:

- `network_id` follows the slug rule below.
- `package.size` is one of `5`, `10`, `15`.
- `sites[]` contains one object per site.
- `sites[].site_id` follows `site-<n>`.
- `site_type` uses the closed enum needed by downstream leaves: `fake_business`, `info_or_blog`, `review_or_comparison`.
- Closed-set fields use enums, including `client.source`, package size, infra rotation strategy, registrar, image strategy, indexing provider, and any seed-defined deployment/hosting strategy fields.
- Defaults from the parent seed are represented in-schema where JSON Schema defaults are appropriate and also documented in README.

Cross-field invariants not cleanly expressible in JSON Schema (validated by Leaf 17 phase 1 at init time, not enforced in this leaf):

- `sites[]` length equals `package.size`.
- `site_id` values are exactly `site-1` through `site-N`.
- Each `per_site_overrides[]` reference points to an existing `site_id`.

The README documents these init-time invariants so Leaf 17's planning brief inherits them.

### Ledger Schema

`ledger.schema.json` must use JSON Schema draft 2020-12 and strict object closure with `additionalProperties: false` at every object level.

Required high-level fields:

- `_schema_version`: `"0.1.0"`
- `network_id`
- `config_path`
- `created_at`
- `updated_at`
- `current_state`
- `halt_reason`
- `current_phase`
- `failed_phase`
- `resume_target`
- `approved_at`
- `sites`
- `phase_log`
- `operator_intents`
- `drip_history`
- `teardown`
- `indexing`

Network state enum:

- `pending`
- `planning`
- `building`
- `audited`
- `awaiting_approval`
- `approved`
- `deploying`
- `live`
- `halted`
- `tearing_down`
- `cooldown`
- `archived`
- `aborted`

Per-site state enum must cover initial build, deploy, lifecycle, and halt states without later schema migration. Implementation can choose the final exact enum names, but it must include the concepts:

- planned
- building
- built
- audited
- approved or awaiting approval
- domain ready
- deploying
- deployed/live
- handed off
- halted
- tearing down
- archived
- aborted

`phase_log[]` entries must include:

- `phase`
- `site_id` nullable for network-level phases
- `started_at`
- `completed_at`
- `status`
- `input_hash`
- `output_hash`
- `deliverables`
- `error` nullable

Late-lifecycle fields for domain, deploy, indexing, drip, handoff, tear-down, archive, and status-report integration should exist now as nullable objects or empty arrays so downstream leaves can populate them without changing the top-level shape.

### Slug Rule

`network_id` is valid only when all are true:

- Matches `^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$`.
- Contains at least one hyphen.
- Contains no `--`.
- Ends with a terminal time token:
  - `YYYY-q1`, `YYYY-q2`, `YYYY-q3`, or `YYYY-q4`; or
  - `YYYY-MM`.

Document the preferred semantic pattern as `<city>-<niche>-<YYYY-qN>`, for example `chicago-hvac-2026-q2`, but do not machine-validate city or niche segments.

`site_id` is `site-<n>` where `n` is in `1..package.size`.

### Per-Site Template

`per-site-template/` must ship this structure:

```text
01-persona/
02-schema/
03-ia/
04-content/pages/
05-design-system/
06-images/pages/
07-build/
08-audit/
```

Every folder needs a `.gitkeep` marker so the template survives in git.

The template under `.claude/workspaces/seo/satellite-network/per-site-template/` is read-only source material. Runtime writes go to:

```text
seo/satellite-network/<network_id>/<site_id>/
```

### Folder Ownership (README prose)

The README ships a table mapping each numbered phase folder to the downstream leaf that owns writes to it and the primary artifacts that leaf produces. Example shape (final wording in implementation):

| Folder | Owner Leaf | Primary Artifacts |
|---|---|---|
| `01-persona/` | Leaf 02 (persona generation) | persona.md, persona.json |
| `02-schema/` | Leaf 03 (schema discovery) | schema-mapping.json |
| `03-ia/` | Leaf 04 (IA) | ia.json, sitemap.json |
| `04-content/pages/` | Leaf 06 (content weaver) | one .md per page |
| `05-design-system/` | Leaf 05 (DS picker) | ds.json |
| `06-images/pages/` | Leaf 07 (image bootstrap) | per-page image manifests |
| `07-build/` | Leaf 09 (build) | static site bundle |
| `08-audit/` | Leaf 11 (audit) | audit report |

(Exact owner-leaf numbers track the SERIES.md mapping; final ownership table is settled in implementation when SERIES.md is the source of truth.)

The README also names this convention as the contract: each downstream leaf writes only into its owned folder under `seo/satellite-network/<network_id>/<site_id>/`. Reads across folders are explicit. Foundation does not ship a runtime write validator.

### Operator-Intent Vocabulary (README prose)

The README documents the stable operator-intent identifiers downstream leaves and Leaf 17 reference. Required `intent_id` strings:

- `init`
- `status`
- `resume`
- `approve`
- `reject_or_halt`
- `mark_handoff`
- `drip`
- `teardown`

For each intent, the README documents:

- `description` (one-line semantic)
- `ledger_reads` (which ledger fields the intent reads)
- `ledger_writes` (which ledger fields the intent mutates)
- `state_transitions` (network and per-site `from -> to` pairs the intent triggers)
- `preconditions` (required ledger conditions before the intent is valid)

Downstream leaves reference `intent_id` strings. They never embed slash-command filenames. Leaf 17 owns `.claude/commands/pbn/`, picks final filenames, and writes command-level state precondition checks against the intent vocabulary documented here.

## Detailed Checklist

### Workstream A - Foundation Package Layout

- [ ] Create `.claude/workspaces/seo/satellite-network/` (sibling to `.claude/workspaces/seo/blueprints/`).
- [ ] Create `schemas/`, `examples/`, and `per-site-template/` under that umbrella folder.
- [ ] Add the README at `.claude/workspaces/seo/satellite-network/README.md`.
- [ ] Confirm no files are placed under `.claude/workspaces/seo/blueprints/satellite-network/` (that path is reserved for the eventual one-file manifest from Leaf 17).
- [ ] Confirm no files are placed under the seed's invalid `.claude/blueprints/satellite-network/` path.
- [ ] Confirm no instance state is placed under `.spec/workspaces/seo/orchestrator/`.

### Workstream B - Config Schema And Example

- [ ] Author `schemas/pbn-network-config.schema.json` as draft 2020-12.
- [ ] Add `_schema_version: "0.1.0"` to the schema and example.
- [ ] Close every object with `additionalProperties: false`.
- [ ] Model `package.size` as `5 | 10 | 15`.
- [ ] Model `sites[]` with `site_id`, `site_type`, and required per-site seed/config fields.
- [ ] Model `client`, `niche`, `geography`, `site_type_mix`, `page_anatomy`, `link_payload`, `infra`, `deployment`, `operational_toggles`, and `per_site_overrides`.
- [ ] Encode closed-set fields as enums.
- [ ] Include defaults where the parent seed defines defaults.
- [ ] Author `examples/pbn-network-config.example.json` as a fully populated 5-site fake-business HVAC network in Chicago.
- [ ] Validate the example against the schema (one-off; no committed validator).
- [ ] Document init-time cross-field invariants (sites length equals package.size, site_id values exactly `site-1..N`, per_site_overrides references valid) in the README so Leaf 17 phase 1 inherits them.

### Workstream C - Ledger Schema And Example

- [ ] Author `schemas/ledger.schema.json` as draft 2020-12.
- [ ] Add `_schema_version: "0.1.0"` to the schema and example.
- [ ] Close every object with `additionalProperties: false`.
- [ ] Include the full network state enum listed in this synthesis.
- [ ] Include per-site state values covering build, approval, deploy, handoff, halt, and lifecycle states.
- [ ] Include network-level `halt_reason`, `current_phase`, `failed_phase`, `resume_target`, and `approved_at`.
- [ ] Include per-site `halt_reason`, current phase/progress fields, deploy/domain/indexing fields, and handoff state.
- [ ] Include `phase_log[]` with input and output hashes.
- [ ] Include nullable or empty late-lifecycle fields for drip, tear-down, archive, and status integration.
- [ ] Author `examples/ledger.example.json` as the initialized ledger for the config example.
- [ ] Validate the example against the schema (one-off; no committed validator).

### Workstream D - Per-Site Template

- [ ] Author `per-site-template/01-persona/.gitkeep`.
- [ ] Author `per-site-template/02-schema/.gitkeep`.
- [ ] Author `per-site-template/03-ia/.gitkeep`.
- [ ] Author `per-site-template/04-content/pages/.gitkeep`.
- [ ] Author `per-site-template/05-design-system/.gitkeep`.
- [ ] Author `per-site-template/06-images/pages/.gitkeep`.
- [ ] Author `per-site-template/07-build/.gitkeep`.
- [ ] Author `per-site-template/08-audit/.gitkeep`.

### Workstream E - README

- [ ] Author `README.md` covering: schemas + `_schema_version` policy; slug rule; the two runtime roots; ledger network and per-site state vocabulary; per-site folder ownership table; operator-intent vocabulary with `intent_id`, description, ledger reads/writes, state transitions, preconditions for each intent; the rule that downstream leaves reference these conventions and `intent_id` strings, never embed slash-command filenames; pointer that Leaf 17 generates the runnable blueprint manifest via `meta-create-blueprint` and absorbs per-network init as its phase 1.

### Workstream F - Verification

- [ ] One-off validation: `examples/pbn-network-config.example.json` validates against `schemas/pbn-network-config.schema.json`.
- [ ] One-off validation: `examples/ledger.example.json` validates against `schemas/ledger.schema.json`.
- [ ] Confirm `bun run hooks:typecheck` still passes (this issue adds no new TS modules; this is a regression check, not a new gate).
- [ ] Confirm `bun run framework:verify` still passes.
- [ ] Confirm no downstream leaf artifacts were created.
- [ ] Confirm no files were placed under `.claude/workspaces/seo/blueprints/satellite-network/` or `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Confirm `package.json` is unchanged (no Ajv added).
- [ ] Confirm no new files under `.claude/workflow/scripts/`.

## Acceptance Criteria

- The foundation umbrella folder exists at `.claude/workspaces/seo/satellite-network/`.
- Config and ledger schemas validate their reference examples (one-off validation; no committed validator required).
- Schemas reject extra keys, missing required keys, malformed slugs, and wrong enum values (verified by reading the schema, not by an automated negative-test script).
- The README documents the slug rule, both runtime roots, the ledger state vocabulary, the folder-ownership table for all 8 phase folders, and the operator-intent vocabulary with all required `intent_id` strings and their ledger-read/write/transition/precondition data.
- The per-site template ships intact under git with all expected folders.
- No bootstrap skill is generated (per-network init is Leaf 17 phase 1's responsibility).
- No JSON-contract files are shipped for ownership or intents (semantics live in README prose).
- No Ajv dependency is added to `package.json`. No validator wrapper is committed.
- No optional resolver stub is shipped at `.claude/workspaces/seo/blueprints/satellite-network.md`.
- No downstream leaf skill behavior is implemented.
- Framework verification passes.

## Done Means

Planning is done when this synthesized brief is accepted by the user and implementation planning can begin.

Implementation of this issue is done when:

- The six foundation contract artifacts are on disk under `.claude/workspaces/seo/satellite-network/`.
- The schema examples validate against the schemas.
- Leaves 02-16 can safely open worktrees and bind to stable schema, path, slug, ledger-state, folder-ownership, and operator-intent contracts.
- Leaf 17 can later generate the final runnable blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md` via `meta-create-blueprint`, absorbing per-network init as its phase 1, without renaming foundation paths or changing schema fundamentals.

## Addendum Log

- Initial planning draft framed foundation as workspace/config/schema/path setup.
- Codex and Claude independently agreed that the seed's workspace, blueprint path, and instance-state path assumptions needed correction.
- First rebuttal round resolved init ownership, ledger breadth, and folder ownership in favor of a generated foundation bootstrap skill, wider ledger state machine, and machine-readable ownership map.
- Second rebuttal round resolved the operator command surface in favor of machine-readable operator intents rather than normative slash-command filenames.
- Synthesis rewrote this brief as the planning decision contract for the issue and found no remaining user-choice fork. Result: 14 deliverables (schemas + examples + 2 contract JSONs + per-site template + README + bootstrap skill via meta-create-skill + Ajv dependency + validator wrapper + optional stub).
- User clarified that actual generated sites and files are hard project-root artifacts. The artifact root was corrected to `seo/satellite-network/<network_id>/<site_id>/` while control state remains under `.spec/workspaces/seo/satellite-network/<network_id>/`.
- **Framework-pattern audit and synthesis revision (Option A)**: User pointed out that the existing seo blueprints (`backlink-portfolio-audit.md`, `technical-seo-audit.md`) are each one markdown file, and `meta-create-blueprint`'s contract is "blueprint = one markdown file, 50-200 lines, frontmatter + prose only." A series-wide cross-reference audit confirmed that the 2 JSON contract files (`operator-intents.json`, `site-folder-ownership.json`), the bootstrap skill `admin-init-seo-network`, the Ajv dependency, the validator wrapper, and the blueprint-local verifier/smoke scripts have **zero references** in any of leaves 02-17, while schemas and the per-site template are load-bearing in 6+ leaves. The synthesis was revised in place: Decision 2 reversed (no bootstrap skill; init folds into Leaf 17 phase 1, matching the existing `backlink-preflight` precedent). Decision 5 reversed (operator-intent vocabulary is README prose with stable `intent_id` strings, not a JSON contract). Decision 6 simplified (folder ownership is a README table, not a JSON contract). The optional stub clause is dropped. Domain artifacts move from `.claude/workspaces/seo/blueprints/satellite-network/` (which is reserved for the eventual one-file manifest) to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. Decisions 1, 3, 4, 7 stand. Foundation deliverables reduced from 14 to 6: two schemas, two examples, the per-site template, and one README. The phase state stays at `I-synth`; the consultant addendum logs record this revision as forward-only history without rewriting the earlier independent positions or rebuttals.

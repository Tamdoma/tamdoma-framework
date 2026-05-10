# Satellite Network Series

Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md`

This series implements the `satellite-network` blueprint inside the existing `seo` workspace package. Six batches, 17 leaf issues. Batch 01 runs first (sequential foundation). Batches 02-05 are parallel: each leaf inside a batch can be opened in its own worktree without colliding with its siblings. Batch 06 is the integration phase and runs last, after every upstream leaf reaches `D-merge-...`.

## Halt And Failure Semantics

Default: failure of any one leaf inside a parallel batch does not block its siblings inside the same batch from completing, but it does block the series from advancing to the next batch. The integration leaf in batch 06 will not start until every upstream leaf is in `D-merge-...` state.

## Phase Index

### 01-foundation (sequential)

| Leaf | Slug | State |
|---|---|---|
| 1 | `D-merge-foundation-workspace-and-config` | D-merge |

### 02-skills-content (parallel)

| Leaf | Slug | State |
|---|---|---|
| 2 | `P-draft-persona-generator` | P-draft |
| 3 | `P-draft-schema-discovery-by-site-type` | P-draft |
| 4 | `D-merge-randomize-page-anatomy` | D-merge |
| 5 | `P-draft-authority-link-weaver` | P-draft |
| 6 | `P-draft-image-folder-bootstrap-and-helper-prompt` | P-draft |
| 7 | `P-draft-design-system-picker-from-pool` | P-draft |

### 03-skills-build (parallel)

| Leaf | Slug | State |
|---|---|---|
| 8 | `P-draft-dom-anonymizer` | P-draft |
| 9 | `D-merge-pbn-quality-audit` | D-merge |
| 10 | `P-draft-content-weaver` | P-draft |

### 04-skills-deploy (parallel)

| Leaf | Slug | State |
|---|---|---|
| 11 | `P-draft-cf-pages-deployer` | P-draft |
| 12 | `P-draft-cf-domain-purchaser` | P-draft |

### 05-skills-status-and-maintenance (parallel)

| Leaf | Slug | State |
|---|---|---|
| 13 | `P-draft-pbn-status-html-report` | P-draft |
| 14 | `P-draft-operator-tooling-design-system-bootstrap` | P-draft |
| 15 | `D-merge-drip-content-cadence` | D-merge |
| 16 | `P-draft-network-tear-down` | P-draft |

### 06-integration (sequential)

| Leaf | Slug | State |
|---|---|---|
| 17 | `P-draft-satellite-network-blueprint-orchestrator` | P-draft |

## Cross-Cutting Reuse vs Fork Decisions

Reused across multiple leaves and intentionally left open in this series:

- `arch-create-ia` — subroutine vs sibling (leaf 4)
- `arch-design-landing-wireframe` — composed at orchestrator level only (leaf 17)
- `write-content` family — subroutine vs sibling vs blueprint-level reuse (leaves 5, 10, 15)
- `dev-build-astro` — subroutine vs sibling (leaves 8, 17)
- `test-audit-deliverable` — subroutine vs sibling (leaf 9)
- `test-audit-technical-seo` — subroutine vs sibling (leaves 3, 9)
- `design-create-design-system` — composition only (leaves 6, 14)

Each leaf restates its own reuse decision in its planning brief. The orchestrator leaf (17) is the only place the leaves meet at runtime.

## Conventions

- Blueprint manifest path: `.claude/workspaces/seo/blueprints/satellite-network.md` (the `seo` workspace already exists with `backlink-portfolio-audit` and `technical-seo-audit`; this blueprint is added under it as one markdown file via `meta-create-blueprint` at Leaf 17, matching the framework's "blueprint = one markdown file, frontmatter + prose only" pattern).
- Foundation contract umbrella path: `.claude/workspaces/seo/satellite-network/` (sibling to `.claude/workspaces/seo/blueprints/`, NOT nested inside it). Holds the schemas, examples, per-site template, and README that downstream leaves bind to. Authored by Leaf 1.
- Per-network instance state path: `.spec/workspaces/seo/satellite-network/<network_id>/` (created by Leaf 17's blueprint phase 1 (`foundation-init`), which absorbs per-network init as an inline manual/system phase matching the existing `backlink-preflight` precedent — no separate bootstrap skill exists).
- Per-network project-root artifact path: `seo/satellite-network/<network_id>/<site_id>/`.
- Operator-tooling design system path (shared, framework-owned): `.claude/shared/design-systems/_operator/`.
- Industry design-system pool (hand-curated for v1, source for picker): `.claude/shared/design-systems/<industry>/<ds-slug>/`.

### Cross-skill runtime dependencies

- Leaf 2 (`arch-define-entity`) -> Leaf 9 (`pbn-quality-audit`): Leaf 2 declares a dependency on Leaf 9's `pbn-network-config.schema.json` carrying `cross_site_semantic_similarity_threshold`, `embedding_provider`, and `embedding_model_id`. Leaf 2 ships an out-of-default-sweep dependency-check script at `.claude/skills/arch-define-entity/scripts/check-leaf-9-dependency.ts`; `framework:verify` does not depend on this script. When Leaf 9 lands, a follow-up edit at Leaf 2 converts the script into a real Tier-2 test under `test/`.
- Leaf 2 (`arch-define-entity`) -> Leaf 10 (`content-weaver`): Leaf 2 owns and publishes `data/voice-pools/universal-bans.json` with shape `{_schema_version: "1.0.0", phrases: string[]}`. Leaf 10's prompt-assembly logic unions `persona.voice_seed.banned_transitions` with the phrases in this file. Leaf 2 guarantees no overlap between per-site bans and universal bans.
- Leaf 15 (`write-pbn-drip-cadence`) -> Leaf 1 (`foundation-workspace-and-config`): Leaf 15 is blocked before Slice 3 until the foundation contract exposes `09-maintenance/` in the per-site folder template, a `drip_cadence` config block, per-site ledger fields `drip_state` and `drip_last_run_ts`, a per-site page-inventory artifact contract with `last_synced_at`, an approved-authority-pool location convention, and a per-network site-domain list shape for sibling-domain exclusion. Leaf 15 consumes Leaf 1's declared schema version when available and does not introduce a parallel schema-version regime.
- Leaf 15 (`write-pbn-drip-cadence`) -> Leaf 5 (`authority-link-weaver`): Leaf 15 needs Leaf 5's dilutor live-verification path to be callable from outside the `write-content` family so drip dilutor-refresh candidates can remain `verified: false` until an operator or downstream skill verifies them.
- Leaf 15 (`write-pbn-drip-cadence`) -> Leaf 9 (`pbn-quality-audit`): Leaf 15 asks a future Leaf 9 v2 to audit `09-maintenance/drip-suggestions.json` for topic-cluster/tic over-concentration and cross-site semantic similarity after suggestion generation.

## Skill Creation Standard

Every leaf in this series that produces a skill, a blueprint, or an extension to an existing skill MUST go through the framework's meta-skill channel. Direct hand-authoring of `SKILL.md`, `kit/quickref.md`, `subroutines/<partition>/<name>.md`, or `.claude/workspaces/<package>/blueprints/<name>.md` is prohibited. The leaf briefs in this series specify the **inputs to the meta-skill handoff**, not the file content of the generated artifacts.

### Channel selection

| Artifact kind | Channel | Skill |
|---|---|---|
| New sibling skill (any prefix) | `meta-create-skill` invoked via Task subagent with handoff JSON | `.claude/skills/meta-create-skill/SKILL.md` |
| Subroutine added to an existing skill | `meta-update-skill-subroutines` invoked via Task subagent with subroutine spec | `.claude/skills/meta-update-skill-subroutines/SKILL.md` |
| Blueprint manifest | `meta-create-blueprint` invoked via Task subagent with handoff JSON | `.claude/skills/meta-create-blueprint/SKILL.md` |
| JSON Schema, reference example, per-site directory template, README | direct-authored (no meta-skill applies) | n/a |

### `meta-create-skill` handoff contract

Each leaf's planning brief specifies the inputs to a single `meta-create-skill` handoff. Required fields:

- **name**: `<prefix>-<noun>` matching `[a-z][a-z0-9-]*` (e.g., `test-audit-pbn-network`).
- **description**: 40-80 word semantic description per `libraries/semantic-description-guide.md`. Specific, discoverable, disambiguated from neighbor skills.
- **output-type**: `artifact` (every skill in this series produces deliverables; none produce log-only).
- **process-steps**: ordered array of 5-10 actionable bullets distilled from the brief's Detailed Checklist sections.
- **validation-checks**: ordered array of 3+ verification items distilled from the brief's Acceptance Criteria and Done Means.
- **subroutines**: ordered array of `<partition>/<name>` targets when the skill is partitioned. Omit for whole-skill skills. Partition naming follows the recognized partitions in `.claude/workflow/skill-shape-contract.md` (`phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, `conventions`). New partitions require a `_shared/subroutines/README.md` update at the implementation phase.

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools`, `workspace`, `model: opus` or `model: sonnet`, `tools`) is generated by `meta-create-skill` from `kit/skill-template.md` or `kit/partitioned-skill-template.md`. The brief specifies values where they deviate from the template default; everything else is template-driven.

### `meta-update-skill-subroutines` handoff contract

Used when a leaf extends an existing skill rather than creating a new one. The handoff carries a YAML subroutine spec validated against `libraries/subroutine-spec-schema.md`. The spec specifies subroutine id (exactly two kebab-case segments), purpose, inputs, outputs, and process; the meta-skill writes the subroutine file into the existing skill's folder and updates the SKILL.md `## Subroutines` table.

### `meta-create-blueprint` handoff contract

Used by the orchestrator integration leaf (Leaf 17) only. The handoff carries the full `phases` array, `handoffs`, `checkpoints`, and `prerequisites` known once every upstream leaf has reached `D-merge`. Foundation (Leaf 1) ships the contract artifacts under `.claude/workspaces/seo/satellite-network/` (schemas, examples, per-site template, README documenting slug rule, runtime roots, ledger state vocabulary, folder ownership table, operator-intent vocabulary). The blueprint manifest itself is one markdown file at `.claude/workspaces/seo/blueprints/satellite-network.md`, generated at Leaf 17. Per-network init (validate config, create runtime roots, copy template, write initial ledger) is absorbed into Leaf 17's phase 1 (`foundation-init`) as an inline manual/system phase, matching the existing `backlink-preflight` precedent — no separate bootstrap skill exists.

### Implementation phase contract for every leaf in this series

Each leaf's `implementation/plan.md` (synthesized from the planning brief at `I-synth`) MUST include these execution steps in order:

1. Compose the meta-skill handoff JSON from the planning brief's Creation Path section.
2. Write the handoff to `.spec/orchestrator/handoffs/<id>.json`.
3. Spawn a `Task` subagent invoking the appropriate meta-skill (`meta-create-skill` / `meta-update-skill-subroutines` / `meta-create-blueprint`) with that handoff path as `$ARGUMENTS`.
4. Read the meta-skill's execution log; verify the generated artifacts exist on disk.
5. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
6. (Conditional) Apply targeted edits to the generated subroutine bodies and quickref where the meta-skill's template scaffolds need to be filled with this leaf's specific prose, schemas, or data files. Each direct edit is recorded in the implementation log with the rationale "post-generation enrichment of template-scaffolded file."
7. Re-run framework verification after enrichment edits.

### What direct-authored files this series ships

These are NOT skills and do NOT go through any meta-skill. They are direct-authored at the relevant leaf's implementation phase:

- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (Leaf 1)
- Reference examples: `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json` and `.claude/workspaces/seo/satellite-network/examples/ledger.example.json` (Leaf 1)
- Per-site directory template at `.claude/workspaces/seo/satellite-network/per-site-template/` with `.gitkeep` markers (Leaf 1)
- Foundation README at `.claude/workspaces/seo/satellite-network/README.md` documenting schemas, slug rule, runtime roots, ledger state vocabulary, folder ownership table, and operator-intent vocabulary (Leaf 1)
- Schema files inside generated skill folders (`data/<name>.schema.json`) — these are direct-authored at the relevant leaf's implementation phase as enrichment edits to a meta-create-skill-generated skill folder.
- Data files inside generated skill folders (`data/llm-tic-bans.json`, `data/idempotency-exclusions.json`, etc.) — same pattern.
- Operator slash commands under `.claude/commands/pbn/*.md` (Leaf 17)
- Operator runbook at `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` (Leaf 17)
- Operator-tooling design system files under `.claude/shared/design-systems/_operator/` (Leaf 14)
- Industry design-system pool entries under `.claude/shared/design-systems/<industry>/` (out of series scope; the DS pool blueprint is a separate downstream seed).

Every other artifact this series produces is meta-skill-generated.

Note: Leaf 1 ships **no JSON contract files** for folder ownership or operator intents (those semantics live in the Leaf 1 README as prose plus stable identifiers downstream leaves reference) and **no bootstrap skill** (per-network init is absorbed into Leaf 17's phase 1, matching the existing `backlink-preflight` precedent).

## Status Legend

- `P-draft` — planning consultant files still missing substantive position or rebuttal
- `P-synth` — both planning positions plus rebuttals exist; planning synthesis is next
- `I-draft` — implementation consultant files still missing substantive position or rebuttal
- `I-synth` — both implementation positions plus rebuttals exist; implementation synthesis is next
- `I-ready` — implementation plan complete; execution next
- `C-ready` — implementation complete; checking next
- `C-fix` — checking found fixes; repair plus re-check next
- `D-merge` — checking complete; merge plus cleanup next

This file is updated when leaf states change.

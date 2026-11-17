# Quick Reference: Update Skill Subroutines

## Pre-Flight Checklist

Before creating a subroutine, verify:

- [ ] Spec file exists and is valid YAML
- [ ] Target skill path is under `/.claude/skills/`
- [ ] Target skill has a `SKILL.md` file
- [ ] Subroutine ID is exactly `<partition>/<name>` format
- [ ] Both segments are kebab-case (no spaces, underscores, caps)
- [ ] `inputs_required` list is explicit (no inference allowed)
- [ ] `outputs_written` list is explicit
- [ ] `halt_conditions` includes at least one MISSING_INPUT
- [ ] `verification` is non-empty, each check binary
- [ ] If output is a markdown deliverable consumed by other skills, `metadata_boundary: true` is set

## ID Validation Examples

### Valid IDs
- `analytics/ga4` – 2 segments, kebab-case
- `units/service-page` – 2 segments, kebab-case
- `prep/extract-specs` – 2 segments, kebab-case
- `validation/placeholder-scan` – 2 segments, kebab-case

### Invalid IDs
- `forms/contact/formspark` – 3 segments (rejected)
- `analytics_ga4` – underscores (rejected)
- `Analytics/GA4` – uppercase (rejected)
- `ga4` – 1 segment (rejected)
- `/analytics/ga4` – leading slash (rejected)
- `analytics/ga4/` – trailing slash (rejected)

## Overwrite Policies

| Policy | Behavior | When to Use |
|--------|----------|-------------|
| `halt` (default) | Stop if subroutine file exists | First-time creation |
| `version` | Create new version (append `-v2`) | Preserve old version |
| `overwrite` | Replace existing file | Intentional update |

## Subroutine Kinds

| Kind | Purpose | Typical Partitions | Execution |
|------|---------|-------------------|-----------|
| `feature` | Standalone functionality | `semantic/`, `validation/`, `extraction/` | On-demand |
| `prep` | Pre-parallel setup | `prep/` | Once before units |
| `unit` | Parallel unit writer | `units/` | Batch 1-5 parallel |

## Common Partitions

| Partition | Purpose | Examples |
|-----------|---------|----------|
| `prep/` | Extract specs, init manifest | `prep/extract-unit-specs`, `prep/init-manifest` |
| `units/` | Unit writers | `units/service-page`, `units/homepage` |
| `semantic/` | Content transformation | `semantic/description-generation` |
| `validation/` | Validation checks | `validation/placeholder-scanning` |
| `extraction/` | Data extraction | `extraction/ia-deliverable` |
| `migration/` | Migration helpers | `migration/legacy-structure` |

## Required Sections in Subroutine File

Every subroutine must have:

1. `# Subroutine: [partition]/[name]`
2. `## Purpose`
3. `## Required Inputs`
4. `## Procedure` (Step 1 must be input validation)
5. `## Outputs`
6. `## Verification` (non-empty, binary checks)
7. `## HALT Conditions`

## Bindings

Load these for detailed reference:

- `libraries/subroutine-spec-schema.md` – Full schema documentation
- `libraries/dispatcher-contract.md` – Orchestrator path rules
- `kit/feature-subroutine-template.md` – Template for feature subroutines

## Quick Decisions

### Which kind to use?
- Runs once, extracts data → `prep`
- Runs in parallel, writes content → `unit`
- Standalone helper → `feature`

### Which partition to use?
- Preparing for parallel? → `prep/`
- Writing content in parallel? → `units/`
- Transforming text? → `semantic/`
- Checking/validating? → `validation/`

## Anti-Patterns

- Inventing inputs not in the spec
- Using 3+ segment IDs
- Using underscores or uppercase in IDs
- Missing HALT conditions
- Fewer than 3 verification checks
- Writing to paths outside target skill
- Omitting metadata_boundary on markdown deliverables consumed by downstream skills

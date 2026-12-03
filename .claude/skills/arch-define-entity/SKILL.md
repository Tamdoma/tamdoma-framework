---
name: arch-define-entity
description: |
  Generates one persona.json artifact for a client satellite property: brand archetype, temperament, tone of voice, writing instructions, structured voice seed, and an editorial identity drawn from the local pool. For partner_business sites, pass business_name_override from operator entity_intake.display_name / legal name so the display name is never invented when the operator already supplied identity. Uses a Bun TypeScript core plus curated local JSON pools, with no LLM calls, so identical normalized inputs produce byte-identical output.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: low
tools: Read, Write, Bash
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: niche
      type: string
      description: "Site niche or topical market."
    - key: geography
      type: string
      description: "Target geography used for deterministic naming."
    - key: site_type
      type: enum
      values: [partner_business, review_or_comparison, info_or_blog, local_qa]
      description: "Satellite site type."
    - key: seed
      type: string
      description: "Stable site seed."
    - key: archetype_blacklist
      type: array
      description: "Blocked persona cells as {brand_archetype, temperament} objects."
    - key: identity_blacklist
      type: array
      description: "Blocked editorial identity ids (ed-NN) already drawn by the network."
    - key: pool_paths
      type: object
      description: "Pool path set, no default. Fixture runs pass networkPoolPaths; skill routes pass skillPoolPaths."
  optional:
    - key: archetype_override
      type: object
      description: "Optional full or partial archetype override. Operator override beats blacklist."
    - key: business_name_override
      type: string
      description: "Operator-supplied display name. Required in practice for partner_business so identity matches entity_intake."
    - key: business_name
      type: string
      description: "The network draw preview's allocated name; written verbatim. When business_name_override is also present it must equal it."
    - key: about_title
      type: string
      description: "Non-blank About page title. network-plan passes the network's frozen title for every fresh draw; it becomes editorial_identity.about_title. Without it the persona carries no about_title."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS" --page 10`


# Define Satellite Persona

## Purpose

Build a strict `persona.json` artifact for one satellite-network site. Each persona carries `editorial_identity`, one record drawn deterministically from the 20-record pool at `data/editorial-identities.json`; `identity_blacklist` excludes already-drawn ids. Every field a page states in that pool (`site_reason`, `topic_focus`, `research_method`, `voice`) says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show: subject matter such as cost or pricing stays allowed, while promised evidence (price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math") goes. The catalog carries no `about_title`: the optional `about_title` input, when given, is added to `editorial_identity`. The deterministic script owns hashing, selection, schema validation, output writing, and logging; this skill body only validates the handoff surface, invokes the script, verifies the artifact exists, and emits the uniform return.

## Dispatch

This skill has no subroutines. When the resolved route carries no entries, execute the whole-skill path below. If the resolved route carries entries, halt with `NEEDS_CLARIFICATION` because this skill intentionally has no partitioned targets.

## Process

### Step 0: Load Handoff

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.*` and `handoff.outputs.persona_path`.
4. Extract `handoff.outputs.log_path`.
5. Halt with `INVALID_HANDOFF` if any required field is missing.

### Step 1: Invoke Deterministic Core

Use Bash to run:

```bash
bun .claude/skills/arch-define-entity/scripts/generate-persona.ts "$ARGUMENTS"
```

The script performs deterministic composition, validates the result against `data/persona.schema.json`, writes `handoff.outputs.persona_path`, writes `handoff.outputs.log_path`, and prints the uniform return.

### Step 2: Verify Output

1. Verify `handoff.outputs.persona_path` exists.
2. Verify `handoff.outputs.log_path` exists.
3. Return exactly:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Handoff JSON was read before any other work.
- [ ] Required inputs were present: `niche`, `geography`, `site_type`, `seed`, `archetype_blacklist`, `identity_blacklist`, `pool_paths`.
- [ ] `persona.json` exists at `handoff.outputs.persona_path`.
- [ ] The execution log exists at `handoff.outputs.log_path`.
- [ ] No LLM calls were made by the skill pipeline.

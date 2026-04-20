# Naming Convention

Standardized naming for skills, subroutines, and units.

---

## Design Goals

- **Short & predictable** - Guess what it does from the name alone
- **Searchable** - Consistent tokens enable reliable filtering
- **Stable IDs** - Renames are rare; aliases handle legacy names

---

## Top-Level Skills

**Pattern:** `[prefix]-<verb>-<object>[-<qualifier>]`

### Category Prefixes

| Prefix | Category | Example Skills |
|--------|----------|----------------|
| `admin` | User-only commands | `admin-project-init`, `admin-project-status` |
| `arch` | Architecture & planning | `arch-create-local-business-ia`, `arch-design-landing-wireframe` |
| `cast` | Broadcasting & notifications | `cast-broadcast-framework-update` |
| `design` | Visual design | `design-create-mockup`, `design-create-design-system` |
| `dev` | Development | `dev-build-astro` |
| `improve` | Optimization | `improve-optimize-routing` |
| `meta` | Framework components | `meta-create-blueprint`, `meta-create-skill` |
| `test` | Quality assurance | `test-review-code`, `test-audit-deliverable` |
| `write` | Content creation | `write-local-content`, `write-draft-landing-copy` |

### Hard Rules

| Rule | Requirement |
|------|-------------|
| Case | Lowercase only; digits allowed |
| Separators | Hyphens inside slug; no underscores |
| Length | 2-4 tokens after prefix |
| Order | **Verb comes first** (after prefix) |
| Vocabulary | Use controlled verbs only (see below) |

### Controlled Verbs

Pick ONE verb per intent. Never mix synonyms.

| Intent | Verb | DO NOT USE |
|--------|------|------------|
| Make new | `create` | generate, make, produce |
| Examine for issues | `audit` | check, inspect, scan, qa |
| Evaluate quality | `review` | assess, examine, evaluate |
| Improve performance | `optimize` | enhance, refine, improve |
| Extract essence | `distill` | extract, summarize, condense |
| Modify existing | `update` | edit, change, modify, patch |
| Publish/announce | `broadcast` | announce, publish, notify |
| Verify behavior | `test` | verify, validate, confirm |
| Write content | `draft` | write, compose, author |
| Plan structure | `design` | architect, plan, blueprint |
| Construct code | `build` | develop, implement, code |
| Ship to production | `deploy` | ship, release, launch |
| Fix problems | `debug` | fix, troubleshoot, repair |
| Restructure | `refactor` | reorganize, restructure |
| Move/upgrade | `migrate` | move, upgrade, transfer |
| Integrate via API | `connect` | integrate, hook, wire, link |

### Allowed Abbreviations

Only these widely-recognized abbreviations are permitted:

`ia`, `qa`, `e2e`, `seo`, `ui`, `ux`, `api`, `db`, `ci`, `ga4`, `gtm`

### Examples

**Correct:**
- `arch-create-wireframe`
- `arch-create-analytics-config`
- `test-review-code`
- `meta-create-blueprint`
- `write-draft-landing-copy`
- `write-draft-landing-copy`

**Incorrect:**
- `arch-robustness-audit` - object before verb
- `dev-sveltekit-development` - generic suffix, not verb-first
- `write-landing-page-copy` - missing verb
- `test-web-interaction-e2e-testing` - too long, verb not first

---

## Shared Subroutines

**Pattern:** `<partition>/<verb>-<object>[-<qualifier>]`

### Rules

- Partition is a namespace (single word preferred)
- Slug follows same verb-first pattern as skills
- Use `/` only to separate partition from slug

### Partition Names

Partitions group related subroutines by domain:

| Partition | Purpose |
|-----------|---------|
| `detection` | Identifying/classifying inputs |
| `mapping` | Transforming data structures |
| `output` | Generating deliverables |
| `validation` | Checking correctness |
| `extraction` | Pulling data from sources |
| `analysis` | Examining patterns |

### Examples

- `detection/classify-business-type`
- `mapping/transform-schema`
- `output/generate-wireframe`
- `validation/check-accessibility`

---

## Unit Templates

**Pattern:** `units/<object>[-<qualifier>]`

Units are reusable output templates, not processes.

### Examples

- `units/service-page`
- `units/widget-embed`
- `units/hero-section`

---

## Common Objects

Reference list of standardized object names:

| Object | Use for |
|--------|---------|
| `wireframe` | Layout structures |
| `ia` | Information architecture |
| `mockup` | Visual designs |
| `design-system` | Component libraries |
| `routing` | Skill routing optimization |
| `seo` | Search engine optimization |
| `code` | Source code review |
| `content` | Written content |
| `architecture` | System design |
| `widget` | Embeddable components |
| `copy` | Marketing/sales text |
| `deliverable` | Generic output artifact |
| `robustness` | System resilience |
| `systems` | Infrastructure/workflows |

---

## Naming Checklist

Before finalizing a name, verify:

- [ ] Starts with controlled verb (or `units/` for templates)
- [ ] 2-4 tokens after prefix
- [ ] Lowercase, hyphens only
- [ ] No generic suffixes (`-development`, `-architecture`)
- [ ] Uses allowed abbreviations only
- [ ] Object matches controlled vocabulary (or is domain-specific)
- [ ] Preserves discriminating tokens for routing accuracy

---

## Migration Guide

When renaming existing skills:

1. Create new folder with correct name
2. Move all contents
3. Update `name:` in SKILL.md
4. Add `aliases:` with old name for backward compatibility
5. Full-text replace old ID across entire skill directory
6. Update any docs or examples that mention the old skill name
7. Update `SKILL.md` description for discovery surfaces
8. Search for cross-references in hooks/tests and update
9. Verify the skill appears in the catalog: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`

---

## Related

- [Creating Components](creating-components.md) - Full skill creation guide
- [Semantic Routing](semantic-routing.md) - How routing uses names

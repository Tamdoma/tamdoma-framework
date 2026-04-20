# Subroutine: detection/subroutine-scanning

## Purpose

Detect and extract subroutines from referenced skills to populate blueprint phases.

## When to Use

Invoke during Step 3g of meta-create-blueprint after skill existence is confirmed.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `skill_path` | path | Yes | Path to skill's SKILL.md file |
| `phase_scope` | string | No | Phase scope parameter (planning, validation, full, etc.) |

## Process

### Parse Subroutine Table

1. Read the skill's SKILL.md file
2. Find the `## Subroutines` section
3. Extract the table after the header:

```markdown
## Subroutines

| Subroutine | Description |
|------------|-------------|
| `detection/business-type` | Detect PLB vs SAB business type |
| `mapping/plb-locations` | Map location structure |
```

### Extract Identifiers

Parse each row to extract subroutine identifiers:
- Pattern: backtick-wrapped `[partition]/[name]`
- Examples: `detection/business-type`, `planning/meta-tag-generation`

### Validate File Existence

For each extracted identifier, verify file exists:
```
[skill_directory]/subroutines/[partition]/[name].md
```

Build existence map:

| Identifier | Expected Path | Status |
|------------|---------------|--------|
| `detection/business-type` | `subroutines/detection/business-type.md` | Exists |
| `mapping/invalid` | `subroutines/mapping/invalid.md` | Missing |

### Apply Scope Filtering

When `phase_scope` is provided, filter subroutines by partition match:

| Phase Scope | Included Partitions | Excluded |
|-------------|---------------------|----------|
| `planning` | `planning/*` only | All others |
| `validation` | `validation/*` only | All others |
| `full` | ALL partitions | None |
| (none/omitted) | ALL partitions | None |
| Other scopes | ALL partitions | None |

**Scope Filtering Policy:**
Only filter subroutines for explicit partition-matching scopes (`planning`, `validation`). For all other scopes (including `-only` variants like `crawl-only`), include all subroutines and let the skill handle internal filtering.

### Build Final List

Return only identifiers that:
1. Exist (file found)
2. Pass scope filter (if applicable)

## Output

Returns subroutine list for blueprint phase:

**When subroutines found:**
```yaml
subroutines:
  - detection/business-type
  - mapping/plb-locations
  - structure/url-design
```

**When no subroutines (or all filtered):**
No `subroutines` field is added to phase.

## Examples

### Example 1: Full Skill (No Scope Filter)

**Input:**
- `skill_path`: `/.claude/skills/arch-create-ia/SKILL.md`
- `phase_scope`: (none)

**Skill's Subroutine Table:**
```markdown
| Subroutine | Description |
|------------|-------------|
| `detection/business-type` | Detect PLB vs SAB |
| `mapping/plb-locations` | Map locations |
| `mapping/sab-service-areas` | Map service areas |
| `structure/url-design` | Design URL hierarchy |
| `output/site-tree-diagram` | Build tree diagram |
```

**Output:**
```yaml
subroutines:
  - detection/business-type
  - mapping/plb-locations
  - mapping/sab-service-areas
  - structure/url-design
  - output/site-tree-diagram
```

### Example 2: Planning Scope Filter

**Input:**
- `skill_path`: `/.claude/skills/test-audit-technical-seo/SKILL.md`
- `phase_scope`: `planning`

**Skill's Subroutine Table:**
```markdown
| Subroutine | Description |
|------------|-------------|
| `planning/meta-tag-generation` | Generate title tags and meta descriptions |
| `planning/schema-recommendation` | Recommend JSON-LD schema types |
| `validation/crawling-analysis` | Analyze robots.txt, sitemap, canonicals |
| `validation/security-audit` | Check HTTPS, security headers |
```

**Output (filtered to planning/* only):**
```yaml
subroutines:
  - planning/meta-tag-generation
  - planning/schema-recommendation
```

### Example 3: Other Scope (All Subroutines)

**Input:**
- `skill_path`: `/.claude/skills/test-audit-technical-seo/SKILL.md`
- `phase_scope`: `crawl-only`

**Output (all subroutines, no filtering for non-partition scopes):**
```yaml
subroutines:
  - planning/meta-tag-generation
  - planning/schema-recommendation
  - validation/crawling-analysis
  - validation/security-audit
```

## Validation

- [ ] Subroutine table section found in SKILL.md
- [ ] All identifiers extracted from table rows
- [ ] File existence verified for each identifier
- [ ] Scope filtering correctly applied (`planning`/`validation` only; other scopes include all)
- [ ] Only existing + scope-passing subroutines returned
- [ ] Empty result when skill has no subroutines

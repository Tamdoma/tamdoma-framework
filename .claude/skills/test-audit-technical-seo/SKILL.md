---
name: test-audit-technical-seo
version: "2.2.0"
_schema_version: "3.0.0"
description: |
  Operates in planning, validation, and SEO Spider workflow support modes. Planning mode generates title tags, meta descriptions, and schema recommendations from information architecture deliverables. Supports local, national, and e-commerce scopes. Validation mode audits built websites for crawlability, indexation, site architecture, canonical implementation, redirect chains, hreflang tags, security headers, and mobile-first readiness. SEO Spider setup and crawl modes support the remote technical-seo-audit blueprint by driving doctor-first preflight and remote crawl execution. Planning artifacts feed directly to development skills.
model: opus
tools: Read, Write, Glob, Grep, Bash, WebFetch
output-type: artifact
workspace: testing
inputs:
  required:
    - key: scope
      type: string
      description: "Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)"
  optional:
    - key: ia_path
      type: path
      description: "Path to IA deliverable (planning mode)"
    - key: target_url
      type: string
      description: "Website URL or local project path (validation modes)"
    - key: business_name
      type: string
      description: "Business name for title formatting (optional)"
    - key: business_type
      type: string
      description: "Business type (PLB, SAB, B2B, B2C, D2C, marketplace)"
    - key: business_scope
      type: string
      description: "Planning scope override (LOCAL, NATIONAL, ECOMMERCE). Auto-detected from business_type if omitted."
    - key: has_ecommerce
      type: boolean
      description: "True if business has ecommerce addon. Loads ecommerce schema/meta subroutines additionally."
    - key: business_schema_type
      type: string
      description: "Specific Schema.org type for local planning mode (e.g., Electrician, Dentist, Attorney). Required when scope=planning and business_scope=LOCAL."
    - key: pages
      type: array
      items_type: string
      description: "Specific URLs to audit (optional)"
    - key: prior_meta_mapping
      type: path
      description: "Planning output path for implementation verification (optional)"
    - key: prior_audit_path
      type: path
      description: "Prior audit path for comparison (optional)"
    - key: subroutine
      type: string
      description: "Optional dispatcher target (partition/name)"
  variants:
    - when:
        scope: setup
      optional:
        - key: target_url
          type: string
          description: "Target website URL if already known during preflight"
    - when:
        scope: crawl
      required:
        - key: target_url
          type: string
          description: "Website URL to crawl through the SEO Spider integration"
    - when:
        scope: planning
      required:
        - key: ia_path
          type: path
          description: "Path to IA deliverable (architecture.md)"
      optional:
        - key: business_schema_type
          type: string
          description: "Specific Schema.org type (e.g., Electrician, Dentist). Required for LOCAL scope only."
    - when:
        scope: validation
      required:
        - key: target_url
          type: string
          description: "Website URL or local project path"
    - when:
        scope: full
      required:
        - key: target_url
          type: string
          description: "Website URL or local project path"
    - when:
        scope: crawl-only
      required:
        - key: target_url
          type: string
          description: "Website URL or local project path"
    - when:
        scope: architecture-only
      required:
        - key: target_url
          type: string
          description: "Website URL or local project path"
    - when:
        scope: security-only
      required:
        - key: target_url
          type: string
          description: "Website URL or local project path"
kit:
  quickref: kit/quickref.md
  audit-report: kit/audit-report-template.md
  meta-mapping: kit/meta-mapping-template.md
  planning-meta-mapping: kit/planning-meta-mapping-template.md
  schema-recommendations: kit/schema-recommendations-template.md
libraries:
  required:
    - path: libraries/severity-classification.md
      default_load: true
      purpose: Severity levels and verdict rules for findings
    - path: libraries/crawling-indexation-guide.md
      default_load: true
      purpose: robots.txt, XML sitemap, canonical, and indexation analysis
    - path: libraries/international-seo-guide.md
      default_load: true
      purpose: hreflang tags, language targeting, and regional content
    - path: libraries/mobile-indexing-guide.md
      default_load: true
      purpose: Mobile-first readiness and viewport configuration
    - path: libraries/on-page-elements-guide.md
      default_load: true
      purpose: Title tags, meta descriptions, and H1 hierarchy audit
    - path: libraries/schema-structured-data-guide.md
      default_load: true
      purpose: JSON-LD schema validation and structured data checks
    - path: libraries/security-technical-guide.md
      default_load: true
      purpose: HTTPS, security headers, status codes, and redirects
    - path: libraries/site-architecture-guide.md
      default_load: true
      purpose: URL structure, internal linking, and site depth analysis
context_loading:
  mode: legacy_full
sources:
  - https://www.linkgraph.com/blog/technical-seo-checklist/
  - https://www.usiq.org/technical-seo-checklist-for-2025-a-complete-guide-for-better-rankings/
  - https://www.sangdigital.com/en/blog/seo/technical-seo-checklist/
# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: pages
parallel_max: 5
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/compute-audit-batches"

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Technical SEO

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `planning/meta-tag-generation` | Generate title tags and meta descriptions from IA (local) |
| `planning/schema-recommendation` | Recommend JSON-LD schema types per page type (local) |
| `planning/national-meta-tag-generation` | Generate meta tags for national page types (no geo modifiers) |
| `planning/national-schema-recommendation` | Recommend JSON-LD schema for national brands (Organization, Product, Article) |
| `planning/ecommerce-meta-tag-generation` | Generate meta tags for e-commerce page types (product-focused, no geo) |
| `planning/ecommerce-schema-recommendation` | Recommend JSON-LD schema for e-commerce (Product, Offer, ItemList) |
| `planning/content-cluster-mapping` | Map pillar-spoke internal linking for content clusters (national) |
| `validation/crawling-analysis` | Analyze robots.txt, sitemap, canonicals, indexation |
| `validation/security-audit` | Check HTTPS, security headers, status codes, redirects |
| `validation/spider-findings-ingest` | Normalize Screaming Frog crawl exports into factual per-URL findings |
| `validation/spider-findings-triage` | Turn normalized spider findings into a remediation plan |
| `validation/content-cluster-validation` | Verify pillar-spoke link integrity (national) |
| `validation/ecommerce-seo-validation` | Validate product schema, canonical variants, pagination, faceted nav (e-commerce) |
| `prep/compute-audit-batches` | Partition pages and template types into batches for parallel SEO planning |
| `batch/meta-tag-batch` | Process a batch of pages for meta tag generation (per-page, no cross-page dedup) |
| `batch/schema-batch` | Process a batch of template types for schema recommendation |
| `finalize/audit-merge` | Aggregate batch outputs into meta-mapping.md, schema-recommendations.md; handles cross-page dedup |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss — handoff inputs will not be loaded.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

Supported partitions: `planning`, `validation`, `prep`, `batch`, `finalize`

## Overview

Operates across planning, validation, and SEO Spider blueprint support:

**Planning Mode:** Generates SEO artifacts from information architecture for new site development. Produces title tags, meta descriptions, and schema recommendations that developers implement during build.

**Validation Mode:** Performs comprehensive technical SEO audit of built websites analyzing crawlability, indexation, site architecture, structured data, security, and on-page elements. Produces severity-classified findings with remediation recommendations.

**Setup Mode:** Runs `seo-spider:doctor`, helps drive preflight, and blocks only when real user input or external action is still needed.

**Crawl Mode:** Runs `seo-spider:pull --url <target>` and verifies the crawl artifacts land in the SEO workspace artifact root.

## When This Skill Is Used

Orchestrator spawns with this skill when:

**Planning Mode (scope: planning):**
1. IA phase is complete and approved
2. Developer needs meta tags before building pages
3. Schema recommendations needed for structured data

**Validation Mode (scope: validation or full):**
1. Post-development technical SEO validation needed
2. User requests SEO audit or health check
3. Periodic SEO maintenance review required
4. Post-migration SEO verification needed

**SEO Spider Blueprint Support (scope: setup or crawl):**
1. `technical-seo-audit` blueprint preflight needs doctor-first setup behavior
2. `technical-seo-audit` blueprint crawl phase needs remote crawl execution

## Input

What this skill needs to start:

### Planning Mode
- **Required:** `ia_path` - Path to IA deliverable (architecture.md)
- **Required:** `scope: planning`
- **Optional:** `business_name` - Business name for title formatting
- **Optional:** `business_type` - PLB or SAB for schema selection

### Validation Mode
- **Required:** `target_url` - URL of website to audit OR path to local project
- **Optional:** `scope` - validation, full, crawl-only, architecture-only, security-only (default: full)
- **Optional:** `pages` - specific URLs to audit (if not provided, discovers via sitemap)
- **Optional:** `prior_meta_mapping` - planning mode output for implementation verification
- **Optional:** `prior_audit_path` - previous audit for comparison

### Setup Mode
- **Required:** `scope: setup`
- **Optional:** `target_url` - URL to carry forward if already known during preflight

### Crawl Mode
- **Required:** `scope: crawl`
- **Required:** `target_url` - URL to crawl through the SEO Spider integration

**Validation Sub-Modes:**
- **Live Site:** `target_url` is a URL - uses WebFetch for analysis
- **Codebase:** `target_url` is a path - uses Glob/Grep/Read for static analysis

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

## Process

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Input Validation (BLOCKING)

Before proceeding, verify inputs based on mode:

**Planning Mode (scope: planning)**
- [ ] `ia_path`: [value or MISSING]
- [ ] `scope`: planning

**Validation Mode (any other scope)**
- [ ] `target_url`: [value or MISSING]

**Search for Missing Inputs:**
1. Check `/.spec/workspaces/[workspace]/deliverables/architecture/` for IA files
2. Check `/.spec/shared/business/**/*` for project URLs
3. Check previous deliverables for site references

**HALT if Still Missing:**
1. DO NOT proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [missing inputs]"

### 1. Mode Detection

Determine mode based on `scope` parameter:
- `scope: setup` -> Setup Mode (go to Setup Process)
- `scope: crawl` -> Crawl Mode (go to Crawl Process)
- `scope: planning` -> Planning Mode (go to Planning Process)
- Any other scope -> Validation Mode (go to Validation Process)

---

## Setup Process

### S1. Run Doctor First

Run `bun run seo-spider:doctor`.

### S2. Drive Preflight Forward

If doctor fails:
1. Read the first failing step.
2. Apply any straightforward fix you can perform directly in the repo or over SSH.
3. Re-run doctor immediately.
4. Repeat until doctor passes or you hit a real external blocker.

Only prompt the user when you need something you cannot obtain or change yourself, such as:
- VPS IP or hostname
- Screaming Frog licence key
- Provider dashboard or firewall actions outside the current shell

### S3. Confirm the Target URL

If `target_url` is missing, get it before the crawl phase begins.

### S4. Stop Until Ready

Do not proceed until doctor passes all required checks and the target URL is known.

---

## Crawl Process

### C1. Run the Remote Crawl

Run `bun run seo-spider:pull --url <target>` for the provided `target_url`.

### C2. Verify Crawl Outputs

Confirm that:
- `seo/<site-slug>/latest.json` exists
- `seo/<site-slug>/crawls/<timestamp>/manifest.json` exists
- raw export files exist under `seo/<site-slug>/crawls/<timestamp>/raw/`

If the crawl fails, stop and report the concrete failure instead of pretending the crawl succeeded.

---

## Planning Mode Process

### P0. Determine Planning Scope

Detect scope from handoff or input (`business_scope`, `business_type`):
- `PLB` or `SAB` → **LOCAL** scope
- `B2B` or `B2C` or `B2B2C` or `D2C` with no product catalog → **NATIONAL** scope
- `D2C` or `marketplace` or `B2B Commerce` with product catalog → **ECOMMERCE** scope

If `business_scope` is explicitly provided, use it directly.

**Hybrid handling:** If `has_ecommerce` is `true` and scope is LOCAL or NATIONAL, additionally execute ecommerce subroutines after the primary scope subroutines. This produces ecommerce schema (Product, Offer) and meta tags for addon product/category pages alongside the primary scope's outputs.

### P1. Read IA Deliverable

Load the information architecture (scope-agnostic):
1. Read `ia_path` (architecture.md)
2. Extract page inventory with URLs and target keywords
3. Identify template types per scope

### P2-P4. Generate Meta Tags + Schema (scope-dispatched)

| Scope | has_ecommerce | Meta Tags Subroutine | Schema Subroutine | Extra |
|-------|--------------|---------------------|-------------------|-------|
| LOCAL | false | `planning/meta-tag-generation` | `planning/schema-recommendation` | — |
| LOCAL | true | `planning/meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/schema-recommendation` + `planning/ecommerce-schema-recommendation` | — |
| NATIONAL | false | `planning/national-meta-tag-generation` | `planning/national-schema-recommendation` | `planning/content-cluster-mapping` |
| NATIONAL | true | `planning/national-meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/national-schema-recommendation` + `planning/ecommerce-schema-recommendation` | `planning/content-cluster-mapping` |
| ECOMMERCE | — | `planning/ecommerce-meta-tag-generation` | `planning/ecommerce-schema-recommendation` | — |

Execute the subroutines for the detected scope. Each subroutine contains the full title format tables, meta description patterns, and schema type mappings.

**LOCAL scope additional requirement:** `business_schema_type` must be provided (e.g., Electrician, Dentist) for JSON-LD schema generation.

### P5. Generate Planning Deliverables

Write to `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/`:
- `meta-mapping.md` — Title and description for all pages
- `schema-recommendations.md` — JSON-LD templates per page type
- `content-cluster-map.md` — Pillar-spoke link map (national scope only)

### P6. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

**Skip to Output section for deliverable format.**

---

## Validation Mode Process

### V1. Environment Detection

Determine audit mode based on `target_url`:
- If URL (starts with http/https): Live Site Mode
- If path: Codebase Mode

### V2. Crawling & Indexation Analysis

See: `libraries/crawling-indexation-guide.md`

Analyze robots.txt, XML sitemap, canonical tags, noindex directives.

### V3. Site Architecture Analysis

See: `libraries/site-architecture-guide.md`

Evaluate URL structure, internal linking, orphan pages, site depth.

### V4. Schema & Structured Data Validation

See: `libraries/schema-structured-data-guide.md`

Check JSON-LD presence, schema types, required fields, validation.

### V5. International SEO Check

See: `libraries/international-seo-guide.md`

Verify hreflang tags, language targeting, regional content.

### V6. Security & Technical Audit

See: `libraries/security-technical-guide.md`

Check HTTPS, security headers, HTTP status codes, redirect chains.

### V7. Mobile Indexing Analysis

See: `libraries/mobile-indexing-guide.md`

Verify mobile-first readiness, viewport configuration.

### V8. On-Page SEO Elements

See: `libraries/on-page-elements-guide.md`

Audit title tags, meta descriptions, H1 hierarchy. Generate meta mapping.

### V9. Implementation Verification (if prior_meta_mapping provided)

If `prior_meta_mapping` path is provided:
1. Load the planning mode meta mapping
2. Compare planned titles vs implemented titles
3. Compare planned descriptions vs implemented descriptions
4. Flag any discrepancies as findings
5. Note schema implementation status

### V10. Generate Findings Report

See: `libraries/severity-classification.md`

Categorize findings by severity, determine verdict, write report.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Pages audited, verdict, finding counts by severity
- **Deliverables Created**: Paths to audit report and meta mapping
- **Decisions**: Scope choices, severity classifications
- **Handoff Notes**: Priority items for development skills

Return log path in Task output: `Log: /.spec/workspaces/[workspace]/logs/testing/technical-seo/[filename].md`

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Planning Mode Deliverables

**Location:** `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/`

| File | Purpose |
|------|---------|
| `meta-mapping.md` | Title tags and meta descriptions for all pages |
| `schema-recommendations.md` | JSON-LD templates per page type |

**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[project]-planning.md`

### Validation Mode Deliverables

**Location:** `/.spec/workspaces/[workspace]/deliverables/testing/seo-audits/`

| File | Purpose |
|------|---------|
| `[YYYY-MM-DD]-[domain].md` | Audit report with findings |
| `[YYYY-MM-DD]-[domain]-meta-mapping.md` | Current vs recommended meta tags |

**Execution Log:** `/.spec/workspaces/[workspace]/logs/testing/technical-seo/[YYYY-MM-DD]-[domain].md`

### Format

- Planning mode meta mapping: `kit/planning-meta-mapping-template.md`
- Validation mode: `kit/audit-report-template.md` and `kit/meta-mapping-template.md`

## Validation Checklist

Before completing, verify:

### Execution Log (Both Modes)
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/testing/technical-seo/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Planning Mode Checks
- [ ] IA deliverable was successfully parsed
- [ ] Every page from IA has title tag generated
- [ ] Every page from IA has meta description generated
- [ ] Title lengths are 50-60 characters
- [ ] Description lengths are 150-160 characters
- [ ] All titles are unique
- [ ] All descriptions are unique
- [ ] Schema types recommended per template type
- [ ] No placeholder text remains
- [ ] Every page schema is self-contained (organization entity present on-page)
- [ ] No cross-page `@id` references in generated templates
- [ ] Organization `@id` is consistently `[Home_URL]#organization` across all templates
- [ ] `@graph` used for multi-entity pages

### Validation Mode Checks
- [ ] Audit mode correctly detected (live-site vs codebase)
- [ ] All applicable dimensions assessed based on scope
- [ ] Each dimension has specific findings (not just "looks good")
- [ ] Evidence provided for every Critical/High finding
- [ ] If prior_meta_mapping provided: implementation gaps identified

### Report Quality (Validation Mode)
- [ ] Executive summary accurately reflects findings
- [ ] Severity classifications appropriate to impact
- [ ] Recommendations are specific and actionable
- [ ] Recommendations reference correct implementation skill
- [ ] Meta mapping table populated for all audited pages
- [ ] No placeholder text remains
- [ ] Handoff Notes section completed

### Findings Quality (Validation Mode)
- [ ] Every Critical/High finding has file path or URL
- [ ] Every finding has evidence quoted
- [ ] Every finding has specific recommendation

## Quality Criteria

### Planning Mode

**Good planning output:**
- Title tags use primary keyword near beginning
- Meta descriptions include call-to-action
- Lengths are within optimal ranges (50-60 / 150-160)
- Every page has unique title and description
- Schema recommendations match business type
- Format consistent across all pages

**Bad planning output:**
- Generic titles without keywords
- Descriptions that just repeat title
- Lengths too short or too long
- Duplicate titles across pages
- Missing schema recommendations
- Inconsistent formatting

### Validation Mode

**Good technical SEO audit:**
- Comprehensive coverage of all dimensions (or clearly scoped subset)
- Specific evidence for every finding (code snippets, URLs, headers)
- Severity appropriate to actual SEO impact
- Recommendations reference the correct implementation skill
- Meta mapping includes recommendations, not just current state
- Distinguishes between critical blockers and nice-to-haves

**Bad technical SEO audit:**
- Vague findings ("robots.txt could be improved")
- No evidence or file paths cited
- Everything marked as critical (severity inflation)
- Generic recommendations ("fix the issue")
- Missing dimension coverage without explanation
- Meta mapping only shows current state without recommendations

## Handoff Requirements

### Planning Mode → Development

The developer needs:
- Path to meta-mapping.md
- Path to schema-recommendations.md
- Business name for title formatting
- Any location-specific notes

### Validation Mode → Development/Publication

The receiving agent/orchestrator needs:
- Path to audit report
- Path to meta mapping (current vs recommended)
- Verdict (pass, needs-work, critical-issues)
- Priority items requiring immediate attention
- Which implementation skill to use (dev-build-astro)
- If prior_meta_mapping was used: list of implementation gaps

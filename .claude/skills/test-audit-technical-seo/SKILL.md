---
name: test-audit-technical-seo
version: "2.3.0"
_schema_version: "3.0.1"
description: |
  Runs technical SEO planning, validation, and SEO Spider workflow support from handoff inputs. Planning produces title tags, meta descriptions, and schema recommendations for local, national, and e-commerce scopes; validation audits built sites for crawlability, indexation, architecture, canonical behavior, redirects, hreflang, security headers, and mobile readiness; spider modes drive doctor-first remote crawl execution.
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: testing
produces:
  - key: existing-url-inventory
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/testing/redirect-continuity/[project]/existing-url-inventory.json"
    format: json
    description: "Canonical inventory of crawled HTTP 200 URLs for redirect continuity mapping."
  - key: schema-recommendations
    consumers:
      - skill: dev-assemble-batch
        input: schema_recommendations_path
  - key: meta-mapping
    consumers:
      - skill: dev-extract-batch
        input: meta_mapping_path
  - key: technical_seo_audit_pack
    description: "Spider audit findings pack (findings.json with its page_inventory section + remediation-plan.md) written to the blueprint deliverable_dir, co-promoted to shared deliverables and consumed by the technical-seo-fix blueprint; findings.json declares root provenance.target_host for host identity."
inputs:
  required:
    - key: scope
      type: string
      description: "Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)"
  optional:
    - key: ia_path
      type: path
      description: "Path to IA deliverable (validation)"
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
    - key: dist_root
      type: path
      description: "Published build root whose `_headers`/`csp-policy.json` hold the compiled policy of the build identity; passed to validation/security-audit for the effective CSP policy check"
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
        - key: page_plan_path
          type: path
          description: "IA page plan (page-plan.yaml); its routes[] are the planned pages"
        - key: wireframes_path
          type: path
          description: "Wireframes dir, read per route through read-wireframes.ts"
        - key: business_data_path
          type: path
          description: "Client business folder"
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
    - when:
        scope: redirect-inventory
      optional:
        - key: target_url
          type: string
          description: "Old-site origin to crawl; optional when supplied URL lists cover the inventory"
        - key: old_origin
          type: string
          description: "Old-site origin passed as --origin when no crawl runs"
        - key: url_lists_root
          type: path
          description: "Folder of supplied <label>.txt URL lists for the inventory"
        - key: approved_redirect_map_path
          type: path
          description: "Approved redirect map from a previous run, ingested as the prior-map source"
kit:
  quickref: kit/quickref.md
  audit-report: kit/audit-report-template.md
  meta-mapping: kit/meta-mapping-template.md
  planning-meta-mapping: kit/planning-meta-mapping-template.md
  schema-recommendations: kit/schema-recommendations-template.md
libraries:
  required:
    - path: libraries/severity-classification.md
      purpose: Severity levels and verdict rules for findings
    - path: libraries/crawling-indexation-guide.md
      purpose: robots.txt, XML sitemap, canonical, and indexation analysis
    - path: libraries/international-seo-guide.md
      purpose: hreflang tags, language targeting, and regional content
    - path: libraries/mobile-indexing-guide.md
      purpose: Mobile-first readiness and viewport configuration
    - path: libraries/on-page-elements-guide.md
      purpose: Title tags, meta descriptions, and H1 hierarchy audit
    - path: libraries/schema-structured-data-guide.md
      purpose: JSON-LD schema validation and structured data checks
    - path: libraries/security-technical-guide.md
      purpose: HTTPS, security headers, status codes, and redirects
    - path: libraries/site-architecture-guide.md
      purpose: URL structure, internal linking, and site depth analysis
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/severity-classification.md
        - libraries/crawling-indexation-guide.md
        - libraries/international-seo-guide.md
        - libraries/mobile-indexing-guide.md
        - libraries/on-page-elements-guide.md
        - libraries/schema-structured-data-guide.md
        - libraries/security-technical-guide.md
        - libraries/site-architecture-guide.md
    subroutines:
      finalize/audit-merge:
        libraries:
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-crawl:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-planning:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-setup:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      phases/whole-skill-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/international-seo-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
          - libraries/security-technical-guide.md
          - libraries/site-architecture-guide.md
      planning/ecommerce-meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/ecommerce-schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      planning/meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/national-meta-tag-generation:
        libraries:
          - libraries/on-page-elements-guide.md
      planning/national-schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      planning/schema-recommendation:
        libraries:
          - libraries/schema-structured-data-guide.md
      prep/compute-audit-batches:
        libraries: []
      prep/redirect-inventory:
        libraries: []
      validation/content-cluster-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/site-architecture-guide.md
      validation/crawling-analysis:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
      validation/ecommerce-seo-validation:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/on-page-elements-guide.md
          - libraries/schema-structured-data-guide.md
      validation/security-audit:
        libraries:
          - libraries/severity-classification.md
          - libraries/crawling-indexation-guide.md
          - libraries/mobile-indexing-guide.md
          - libraries/security-technical-guide.md
      validation/spider-findings-ingest:
        libraries: []
      validation/spider-findings-triage:
        libraries:
          - libraries/severity-classification.md
          - libraries/international-seo-guide.md
sources:
  - https://www.linkgraph.com/blog/technical-seo-checklist/
  - https://www.usiq.org/technical-seo-checklist-for-2025-a-complete-guide-for-better-rankings/
  - https://www.sangdigital.com/en/blog/seo/technical-seo-checklist/
parallelizable: true
parallel_dimension: pages
parallel_max: 5
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/_batch-assignments.yaml"
  subroutine_path: ["test-meta-tag-batch", "test-schema-batch"]
  batching:
    units_per_agent_per_round: 3
  allowed_prep:
    - "prep/compute-audit-batches"
    - "prep/redirect-inventory"

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
routes:
  default:
    - phases/whole-skill-setup
    - phases/whole-skill-crawl
    - phases/whole-skill-planning
    - phases/whole-skill-validation
  setup:
    - phases/whole-skill-setup
  crawl:
    - phases/whole-skill-crawl
  analysis:
    - validation/spider-findings-ingest
    - validation/spider-findings-triage
  planning-ecommerce:
    - planning/ecommerce-schema-recommendation
    - planning/ecommerce-meta-tag-generation
  validation-ecommerce:
    - validation/crawling-analysis
    - validation/security-audit
    - validation/ecommerce-seo-validation
  planning-local:
    - planning/meta-tag-generation
    - planning/schema-recommendation
  validation-local:
    - validation/crawling-analysis
    - validation/security-audit
  planning-national:
    - planning/national-meta-tag-generation
    - planning/national-schema-recommendation
  validation-national:
    - validation/crawling-analysis
    - validation/security-audit
    - validation/content-cluster-validation
  prep:
    - prep/compute-audit-batches
    - prep/redirect-inventory
  finalize:
    - finalize/audit-merge
  redirect-inventory:
    - prep/redirect-inventory
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS" --page 10`

# Technical SEO

## Purpose

Operate across technical SEO planning, validation, and SEO Spider workflow support. The skill keeps Direct Mode usable by selecting the correct phase from `scope` when the resolved route carries no entries.

## Startup Contract

Before dispatching or local-planning, read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*`, `handoff.outputs.*`, and required input paths, then run startup checks before any output is written. Write execution logs exactly to `handoff.outputs.log_path`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `finalize/audit-merge` | Aggregate batch outputs into final metadata and schema deliverables. | Parallel planning batches need consolidation. | yes | batch outputs | meta mapping, schema recommendations |
| `phases/whole-skill-crawl` | Run remote SEO Spider crawl and verify crawl artifacts. | `scope=crawl` or crawl objective without explicit targets. | no | target_url | crawl artifacts, log |
| `phases/whole-skill-planning` | Generate SEO planning deliverables from the page plan and wireframes, then check them with `check-seo-plan.ts` at P5. | `scope=planning` or metadata/schema planning objective. | no | page_plan_path, wireframes_path, business_data_path | meta mapping, schema recommendations, log |
| `phases/whole-skill-setup` | Run SEO Spider doctor-first setup and preflight readiness. | `scope=setup` or setup objective. | no | optional target_url | readiness log |
| `phases/whole-skill-validation` | Run technical SEO validation and findings report generation. | validation/full/crawl-only/architecture-only/security-only objective. | no | target_url, pages, prior_meta_mapping | audit report, log |
| `planning/ecommerce-meta-tag-generation` | Generate product-focused ecommerce title tags and meta descriptions. | Ecommerce scope or hybrid ecommerce addon planning. | yes | page_plan_path, wireframes_path, business_data_path | ecommerce metadata |
| `planning/ecommerce-schema-recommendation` | Recommend Product, Offer, and ItemList JSON-LD. | Ecommerce scope or hybrid ecommerce addon planning. | yes | page_plan_path, wireframes_path, business_data_path | ecommerce schema recommendations |
| `planning/meta-tag-generation` | Generate local title tags, meta descriptions and H1s from the page plan. | Local planning scope. | yes | page_plan_path, wireframes_path, business_data_path, business_name | local metadata |
| `planning/national-meta-tag-generation` | Generate national meta tags without geo modifiers. | National planning scope. | yes | page_plan_path, wireframes_path, business_data_path, business_name | national metadata |
| `planning/national-schema-recommendation` | Recommend Organization, Product, and Article schema for national brands. | National planning scope. | yes | page_plan_path, wireframes_path, business_data_path, business_type | national schema recommendations |
| `planning/schema-recommendation` | Recommend local JSON-LD schema types per page type. | Local planning scope. | yes | page_plan_path, wireframes_path, business_data_path, business_schema_type | local schema recommendations |
| `prep/compute-audit-batches` | Partition pages and template types into audit batches. | Unit execution needs batch assignments. | yes | pages, output paths | manifest, batch assignments |
| `prep/redirect-inventory` | Build the canonical old-site URL set from a live crawl and/or supplied URL lists. | A selected redirect continuity extension needs the old-site URL set. | yes | existing_url_inventory_path, optional target_url, old_origin, url_lists_root, approved_redirect_map_path | existing-url-inventory.json |
| `validation/content-cluster-validation` | Verify pillar-spoke link integrity. | National validation includes content clusters. | yes | target_url or project path | cluster findings |
| `validation/crawling-analysis` | Analyze robots.txt, sitemap, canonicals, and indexation. | Crawlability and indexation validation is needed. | yes | target_url or project path | crawlability findings |
| `validation/ecommerce-seo-validation` | Validate product schema, canonical variants, pagination, and faceted navigation. | Ecommerce validation is in scope. | yes | target_url or project path | ecommerce SEO findings |
| `validation/security-audit` | Check HTTPS, security headers, status codes, redirects, and the effective CSP policy of the build identity. | Security or technical validation is in scope. | yes | target_url or project path, optional dist_root | security findings |
| `validation/spider-findings-ingest` | Normalize Screaming Frog crawl exports into factual per-URL findings. | Spider exports need ingestion before triage. | yes | crawl export files | normalized findings |
| `validation/spider-findings-triage` | Turn normalized spider findings into a remediation plan. | Spider findings need prioritization. | yes | normalized findings | remediation plan |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective`, `handoff.inputs.scope`, and resolved inputs:

| resolved scope | chosen plan |
|---|---|
| `setup` | `phases/whole-skill-setup` |
| `crawl` | `phases/whole-skill-crawl` |
| `planning` | `phases/whole-skill-planning` |
| `validation`, `full`, `crawl-only`, `architecture-only`, `security-only` | `phases/whole-skill-validation` |

Halt with `NEEDS_CLARIFICATION` when no safe advertised route exists or required inputs remain missing. Record local planning with this shape:

SEO Spider setup and crawl commands:

```bash
bun run integration seo-spider doctor
bun run integration seo-spider pull --url <target>
```

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Universal Rules

| rule | invariant | executable owner |
|---|---|---|
| Startup first | Handoff load, schema validation, input resolution, and log path resolution happen before targeted dispatch or local planning. | `SKILL.md`, all phases |
| Direct Mode preserved | A resolved route with no entries routes by `scope` instead of requiring a caller to know subroutine IDs. | `SKILL.md`, `kit/orchestration.md` |
| Planning scope integrity | LOCAL, NATIONAL, ECOMMERCE, and hybrid ecommerce dispatch rules remain authoritative. | `phases/whole-skill-planning` |
| Validation coverage | Crawlability, indexation, architecture, structured data, international SEO, security, mobile, and on-page checks keep evidence and severity classification. | `phases/whole-skill-validation`, libraries |
| SEO Spider proof | Setup runs doctor-first; crawl verifies latest, manifest, and raw export artifacts. | `phases/whole-skill-setup`, `phases/whole-skill-crawl` |
| Log contract | Return only `DONE` and `Log: [handoff.outputs.log_path]`; details live in the execution log. | all phases |
| Library authority | The technical SEO libraries loaded per resolved target remain the source for audit procedures. | libraries |

## Prohibited Operations

| prohibition | rationale | enforcement owner |
|---|---|---|
| Inventing missing IA, page plan, wireframes, target URL, business scope, or schema type | SEO output becomes false when source inputs are fabricated. | startup, phases |
| Reordering resolved route targets | The controller owns non-empty selected-target order. | dispatch contract |
| Running sibling subroutines through separate workers | Subroutines are leaf procedures executed inline. | phase files |
| Dropping ecommerce hybrid handling | Local or national projects with ecommerce addons need both primary and ecommerce outputs. | `phases/whole-skill-planning` |
| Severity inflation or vague findings | Technical audits require specific evidence and useful priority. | `phases/whole-skill-validation`, `libraries/severity-classification.md` |
| Pretending crawl success | Missing latest, manifest, or raw exports is a concrete failure. | `phases/whole-skill-crawl` |

## Final Verification

When `handoff.inputs.scope` is `planning`, after the selected route targets or whole-skill procedure finish, check both planning deliverables before returning `DONE`:

```bash
bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan <page_plan_path> --wireframes <wireframes_path> --business <business_data_path> --deliverables <deliverable_dir>
```

Exit 0 prints `SEO_PLAN_OK pages=<n>`. Exit 1 prints one `<CODE> <route> <detail>` line per fault (`SEO_PLAN_PAGE_MISSING`, `SEO_PLAN_TITLE_MISSING`, `SEO_PLAN_META_MISSING`, `SEO_PLAN_H1_MISSING`, `SEO_PLAN_SOURCE_MISSING`, `SEO_PLAN_SECTION_MISSING`, `SEO_PLAN_FACT_MISSING`, `SEO_PLAN_FAQPAGE`): repair the named rows or entries and rerun until exit 0. Exit 2 means an unreadable input: halt with its message.

Before completing, verify the execution log exists, includes Summary, Deliverables, Decisions, and Handoff Notes, and return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

The framework migration also requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.

## Sources

- `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`
- `/.claude/workflow/skill-shape-contract.md#omitted-target-local-planning`
- `/.claude/workflow/skill-shape-contract.md#skill-md-allowed-content`
- `/.claude/workflow/skill-shape-contract.md#plural-subroutines-field`
- `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`
- `kit/orchestration.md`
- `libraries/severity-classification.md`
- `libraries/crawling-indexation-guide.md`
- `libraries/international-seo-guide.md`
- `libraries/mobile-indexing-guide.md`
- `libraries/on-page-elements-guide.md`
- `libraries/schema-structured-data-guide.md`
- `libraries/security-technical-guide.md`
- `libraries/site-architecture-guide.md`

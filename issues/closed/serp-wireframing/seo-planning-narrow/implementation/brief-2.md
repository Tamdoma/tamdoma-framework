# Brief 2 (U3): test-audit-technical-seo planning reads the page plan and wireframes and writes technical output only

## 1. Goal

Rewrite the planning instructions of `test-audit-technical-seo` so a planning run reads the page plan, the wireframes (through the shared reader) and the business records. It writes `meta-mapping.md`, with a new H1 per page, and `schema-recommendations.md`, with every schema item tied to a section id or a recorded fact. It writes no FAQPage, no content cluster map, no sections and no slugs. Plan decisions: D1, D2, D3, D5, D6, D7, D8, D9 (skill parts), IN1, IN3.

Binding facts:
- D1: every planning subroutine and the `scope: planning` variant of `phases/whole-skill-planning.md` declare `required` inputs `page_plan_path`, `wireframes_path`, `business_data_path`, in that order (IN1), and drop `ia_path`. These keys already exist in `.claude/workflow/skill-dependencies.yaml`.
  - Scope comes from the route: `planning-local` LOCAL, `planning-national` NATIONAL, `planning-ecommerce` ECOMMERCE.
  - LOCAL PLB/SAB comes from the page plan's `offices[].office_type` (`plb` or `sab`), never from an IA `business-type`.
  - `business_schema_type` stays a LOCAL input.
  - Template type, stem and section ids per route come from `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>`, which prints JSON with `stem`, `template_type`, `sections`, `page_brief` and `locks`.
- D2: the page set is exactly the page plan's `routes[]` (`route`, `page_role`, `offices`, `office`, `area`, `services`, `parent`). Write no page the plan lacks. Never write sections or slugs.
- D3: the Quick Reference Table is `| Page URL | Title Tag | Meta Description | H1 |`, and each page detail block has an `**H1**` row. The H1 is the page's exact on-page H1, written by SEO planning. Wireframes carry no H1 directive on the hero.
- D5: the detail field `**Target Keyword**` is the page brief's `evidence.read.query` when the route view has a `page_brief` with a read, else `-`.
- D6: `schema-recommendations.md` keeps the `<!-- schema-plan:v1 -->` block unchanged in shape and adds a second marked block:
  ````
  <!-- schema-sources:v1 -->
  ```json
  { "routes": { "<route>": { "<entity @id as written in the template graph>": { "section": "<section id>" } } } }
  ```
  ````
  An entity may cite `{ "fact": "<business-relative file>[#key.path]" }` instead of a section, for example `facts/trust.yaml#disclosures` or `business/info.md`. Every top-level graph entity of each planned route's bound template needs one entry. The section must be in that route's own `sections` list. The fact file must exist under `business_data_path`, and a `#key.path` must resolve to a non-blank value. Which section or fact an entity cites is the model's choice. Say so loosely, with no count rules (L1).
- D7: at P5, after writing both files, the skill runs `bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan <page_plan_path> --wireframes <wireframes_path> --business <business_data_path> --deliverables <deliverable_dir>` (placeholder style as in `arch-create-wireframe/subroutines/finalize/section-traceability.md:38`, IN3).
  - Exit 0 prints `SEO_PLAN_OK pages=<n>`.
  - Exit 1 prints one `<CODE> <route> <detail>` line per fault. Codes: `SEO_PLAN_PAGE_MISSING`, `SEO_PLAN_TITLE_MISSING`, `SEO_PLAN_META_MISSING`, `SEO_PLAN_H1_MISSING`, `SEO_PLAN_SOURCE_MISSING`, `SEO_PLAN_SECTION_MISSING`, `SEO_PLAN_FACT_MISSING`, `SEO_PLAN_FAQPAGE`.
  - Exit 2 means unreadable input.
  - On exit 1 the skill repairs the named rows or entries and reruns until exit 0. Another unit writes the script, so you only name it.
- D8: no FAQPage anywhere in planning. Remove it from `national-schema-recommendation.md` (template table, notes, checklist, machine-plan text) and `ecommerce-schema-recommendation.md`. FAQ rich results stopped 2026-05.
- D9, skill parts:
  - Delete `subroutines/planning/content-cluster-mapping.md`.
  - Remove it from the `whole-skill-planning.md` P2-P4 table and its P5 output line.
  - Remove its SKILL.md routing entries and catalog row (SKILL.md lines ~220, ~323, ~367).
  - Remove `finalize/audit-merge.md` Step 4 and its `content_cluster_map` output key and Purpose mention.
  - In `validation/content-cluster-validation.md`, change line 112 and its Input Resolution so the hub link map comes from the IA page plan (`parent` routes) and navigation, never from a planning file.
  - In `.claude/workspaces/website/blueprints/national-brand-website.md`, remove the four lines at ~855, ~1189, ~1467 and ~1602 that name the map, keeping the rest of each list intact.
  - Afterwards no live file outside `.claude/hooks/tests/` may contain `content-cluster-map` or `content_cluster_map`. `content-cluster-validation` (the validation subroutine name) is fine.
- P1 in `whole-skill-planning.md` becomes "read the page plan, read each route's view through the reader, read business records". Remove IA reading and IA-based scope detection (P0 maps the route to scope). Keep the hybrid `has_ecommerce` handling.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "leaf single-entry manifests"` passes. Today it fails with `variant {"scope":"planning"} required should list page_plan_path`.
2. `grep -rIl "content-cluster-map\|content_cluster_map" .claude docs --exclude=*.jsonl --exclude-dir=node_modules | grep -v "^.claude/hooks/tests/"` prints nothing.
3. `grep -rn "FAQPage" .claude/skills/test-audit-technical-seo/subroutines/planning .claude/skills/test-audit-technical-seo/kit/schema-recommendations-template.md .claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` prints only lines that say FAQPage is not used.
4. `grep -rn "ia_path" .claude/skills/test-audit-technical-seo/subroutines/planning .claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md` prints nothing.
5. `bun run skills:scan` and `bun run sections:scan` pass.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/SKILL.md`, `subroutines/phases/whole-skill-planning.md`, all of `subroutines/planning/`, `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`, `subroutines/finalize/audit-merge.md`, `subroutines/validation/content-cluster-validation.md`
- `.claude/skills/_shared/scripts/read-wireframes.ts` and `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (`RouteView`, `PageBrief.evidence`)
- Pattern to copy for frontmatter inputs and script calls: `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`
- An example page plan: `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these):
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `subroutines/phases/whole-skill-planning.md`
- `subroutines/planning/{meta-tag-generation,national-meta-tag-generation,ecommerce-meta-tag-generation,schema-recommendation,national-schema-recommendation,ecommerce-schema-recommendation}.md`
- `subroutines/planning/content-cluster-mapping.md` (delete)
- `subroutines/finalize/audit-merge.md`, `subroutines/validation/content-cluster-validation.md`
- `kit/planning-meta-mapping-template.md`, `kit/schema-recommendations-template.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`

Prerequisites: none (wave 1). No shared test resource.

Per file:
- Meta-tag subroutines: replace IA inputs and frontmatter with D1, read pages per D2, write the H1 column and field per D3 and Target Keyword per D5. Keep title and description guidance. Drop guidance that depends on IA-only fields. Keep the Summary table built from `meta-plan-summary.js`.
- Schema subroutines: D1 inputs. Template mapping keyed by the route view's `template_type`. LOCAL PLB/SAB per D1. D6 sources block. D8. Keep the schema-plan:v1 "Machine Plan" section and its strict shape (`templates.<name>` carries only `graph`).
- Kit templates: the H1 column and field. A `schema-sources:v1` block example after the schema-plan block.
- SKILL.md: planning inputs (drop `ia_path` from planning, add the three paths), routes and catalog rows per D9, one line naming `check-seo-plan.ts` at P5.

## 5. Do-not, reasons and exceptions

- Do not edit anything under `.claude/hooks/tests/`, any test file, or `context-loading-coverage.md`. Tests are locked, and the coverage doc is regenerated by another unit.
- Do not write `check-seo-plan.ts`. Unit U2 owns it, and you only name its command.
- Do not change the schema-plan:v1 shape or `_shared/libraries/schema-plan/`. The injector and the conformance gate depend on it.
- Do not add sections, slugs, media SEO, link maps or count thresholds on model-written text (design exclusions, L1).
- Do not edit write-content or write-review-copy files, which belong to wireframe-readers-move.
- An interface conflict (for example a validator refusing the new frontmatter) is a mismatch you return with evidence.

Reasons restated: locked tests and regenerated docs, unit ownership, downstream parser dependency, design exclusions and L1, another leaf's surface. Exception: a revised brief from A.

## 6. Ordered steps

1. `whole-skill-planning.md`: frontmatter and P0-P6 (criteria 1, 4).
2. The three meta-tag subroutines and the meta-mapping template (D3, D5).
3. The three schema subroutines and the schema template (D6, D8). Criterion 3.
4. Delete `content-cluster-mapping.md`. Edit SKILL.md, `audit-merge.md`, `content-cluster-validation.md` and `national-brand-website.md` (criterion 2).
5. Run criteria 1-5. Commit as `feat: SEO planning reads the page plan and wireframes and writes technical output only` with no trailer.

Advisory size: 13 files and under 60 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u3-handoff -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "leaf single-entry manifests"`
- `akrogon run-check --name u3-skills-scan -- bun run skills:scan`
- `akrogon run-check --name u3-sections-scan -- bun run sections:scan`
- the greps in criteria 2-4 (plain shell)

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, with the `check` lines cited and the grep outputs pasted. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

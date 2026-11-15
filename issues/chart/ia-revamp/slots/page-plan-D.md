# Fork notes: page-plan, slot D

2026-11-14. Blind notes, my own position. Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/` unless they start with `/`.

Evidence tiers used below:
- T1: source I read myself today (function or section named).
- T1-run: I executed it today.
- T2: extracted by a read-only Haiku subagent today with file and section, not re-read by me.
- P: primary outside source, fetched today.

## Q1. Form of the handoff

### Pick

One YAML page plan is the authored source. The tree in the IA markdown is rendered from it by a script.

- P1. IA writes `[project]-page-plan.yaml` beside `[project].md`, declared as a second `produces` key (`page_plan_path`, `format: yaml`).
- P2. One row per page. Existing facts: route, name, type, page_type, parent, keyword. New facts, all optional: `role`, `serp_location`, `locks[]`, `link_up`.
- P3. A script in `skills/arch-create-ia/scripts/` renders the `## Page Hierarchy` block from the plan in today's five-column format. The four existing parsers and every model reader keep working with no change.
- P4. One check script, wired as a gate in a new `skills/arch-create-ia/verification-gates.json`, checks the plan's references and that the tree in the markdown equals the render.
- P5. Field meaning:
  - `role`: closed enum in `kit/contracts.md` beside Template Type Registry. The five intake values now. A page with no special behaviour has no role.
  - `serp_location`: present means this page gets a paid scrape for its `keyword` in that place. The pair is the intake's "query + city".
  - `locks[]`: `id` and `label`, only on `gbp_landing_page`. Label is the GBP secondary category as written in the business record.
  - `link_up`: `route` and `lock`, only on `core_service_page`.

Reason:
- R1. The new facts are a list (locks) and a reference (link_up). A tree column or a rule table cannot hold either, so a structured file is needed whatever else is chosen.
- R2. Once that file exists, typing route, TYPE and keyword a second time in the tree creates drift that a guard must catch. Rendering removes the drift instead of guarding it. The "drift check" becomes one equality test.
- R3. It removes model work. `subroutines/output/site-tree-diagram.md` has the model draw an aligned ASCII tree today. That is formatting, not judgment.
- R4. New script readers (SERP call planning, cost guard, SEO planning) read YAML and never parse markdown. The tree parsers are already fragile (E3, E4, E5).
- R5. It fills a gap that exists today: write-content requires internal links "from IA" and IA has no link plan (E11).

Cost:
- C1. Two scripts with fixtures (render, check). One gate file.
- C2. Rewrites: `subroutines/output/site-tree-diagram.md`, the Page Hierarchy part of five kit templates, `subroutines/targeted/apply-change.md` (edit the plan, re-render), `kit/contracts.md` (plan fields, role enum).
- C3. `produces` gains a key, so `workflow/skill-dependencies.yaml` is regenerated. Each new reader declares `page_plan_path` in its inputs: arch-create-wireframe, test-audit-technical-seo, write-content.
- C4. A project with a finished IA needs a plan once (PF6).

Framework patterns reused:
- Second declared output file: `schemas/skill.schema.yaml` `produces` (formats markdown, yaml, json, directory). Precedent: `skills/arch-create-analytics-config/SKILL.md` `produces` lists YAML, JSON and markdown files together.
- Consumer binding: `produces[].consumers[]`, checked by `hooks/validation/validate-producer-consumer-bindings.ts`. Precedent: `skills/test-audit-technical-seo/SKILL.md` `produces`.
- Script gate: `skills/<skill>/verification-gates.json`, run by `hooks/infrastructure/verification-gates.ts`. Precedent: `skills/design-create-design-system/verification-gates.json` gate `token-contrast`, args `${output_path}/tokens.yaml`.
- Two files from one model so they cannot differ: `skills/design-bootstrap-image-slots/SKILL.md` ("Build one in-memory model ... The manifest and helper prompt must consume this same model").
- Copied record facts checked against the record: `skills/write-content/scripts/check-purchase-facts.ts` (deep-compares a spec block to record frontmatter).
- No pattern exists for a script that rewrites one section inside a model-written deliverable in the website lane. See PF5.

### Rejected

- X1. Sixth tree column. It cannot hold a lock list or a parent reference, so a second home is still needed. `kit/contracts.md` Tree Structure Rules says "exactly five columns". The keyword is read by position (`fields[4]`), so a column placed before it breaks the duplicate check. Pattern reused: none beyond the existing column format.
- X2. Role derived from TYPE by a rule table. HOME is `gbp_landing_page` for one location and `brand_homepage` for several: same TYPE, two roles, decided by a business fact. The table also cannot produce locks, link targets or the scrape place. It hides the paid-scrape decision (signpost S2) from the operator at the IA checkpoint. Pattern it would reuse: `URL_RULES` and `TYPE_RULES` in `skills/write-content/scripts/map-unit-types.ts`.
- X3. Plan and tree both written by the model, check script refuses drift (the map's wording). It works and costs less to build. I rank it second. Every shared field is typed twice and each mismatch costs a repair turn. Pattern it would reuse: wireframe sidecar parity in `skills/arch-create-wireframe/scripts/verify-section-traceability.ts` `runGate`.
- X4. Plan as frontmatter of the IA markdown. No new key is needed. Rejected because every model reader of the IA then reads a 40-60 page block it does not use, and the existence check on declared outputs does not cover it. Pattern it would reuse: `skills/write-research-voc/libraries/local-facts.md` ("YAML frontmatter is the record").

### Evidence

- E1 (T1). `skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification and Tree Structure Rules: five columns, routes slash-free by default, noindex pages carry `-`.
- E2 (T1). `skills/arch-create-ia/SKILL.md` frontmatter: `produces` has one key, `ia_path`. `inputs` declares `output_path` as a typed path, so a gate can bind `${output_path}`.
- E3 (T1). `skills/write-content/scripts/map-unit-types.ts` `parseIaRows`: splits on `|`, accepts 4 or more fields, reads positions 0, 1, 2 and 4. pageType is never read. `skills/arch-create-ia/scripts/check-keyword-duplicates.ts` reuses this function (T2).
- E4 (T1-run). `iaRoutes` in `skills/design-create-compositions/scripts/check-candidate-bindings.js` matches only routes that end in a slash. I ran the regex on a contract-conformant row (`/botox | SERVICE`): no route returned. `skills/dev-build-astro/scripts/check-extracted-entries.js` has the same function (T2). So two of the fork's "four parsers" read nothing but `/` from a conformant tree.
- E5 (T2). No script enforces five columns. `skills/test-audit-deliverable/libraries/rules/architecture.md` still checks four columns and a "Site Tree Diagram" heading. A zero-row IA exits 0 in both TypeScript checks.
- E6 (T2, run by the subagent). An appended sixth column changes nothing in `parseIaRows` or the duplicate check. A column inserted before the keyword makes the duplicate check read the wrong cell.
- E7 (T1). `hooks/infrastructure/verification-gates.ts` `bindDeclaredKey`: a gate argument binds only a declared, typed key, else `GATE_INPUT_UNBOUND`. Seven skills have a gate file. arch-create-ia has none.
- E8 (T1). `skills/arch-create-ia/SKILL.md`, Keyword Duplicate Check (BLOCKING, every route): the one IA script is run by the model as a step, not by a gate.
- E9 (T1). `schemas/skill.schema.yaml` `produces`. (T2) `workflow/scripts/generate-skill-deps.ts` emits every `produces` entry into `workflow/skill-dependencies.yaml`, which the resolver uses to fill later handoff inputs (`workflow/orchestrator/input-resolution.md`).
- E10 (T2). `workspaces/website/blueprints/local-business-website.md`, phase list: information-architecture has `checkpoint: true`. The operator already stops there.
- E11 (T1). `skills/write-content/kit/contracts.md`: `internal_links: # Required: from IA`. `skills/write-content/subroutines/prep/extract-unit-specs.md` Step 1 expects an "Internal linking map". No IA template or subroutine writes one (T2).
- E12 (T1). `skills/design-create-compositions/scripts/check-candidate-bindings.js`, fragment map: a `#fragment` link resolves against the target page's writer heading slugs. An upward link to a lock is therefore already checkable.
- E13 (T1). `skills/write-content/kit/contracts.md`, Hero H1 canonical sources: `core-homepage` takes the business name, `service-page` and `location-page` take the IA page name.
- E14 (T1). `skills/arch-create-wireframe/kit/contracts.md`, Template-to-Wireframe Mapping: "Homepage is excluded from wireframe generation."
- E15 (T2). `page_role` and "secondary categor" have zero hits in the framework. GBP appears only in satellite-network skills. Every part of this handoff is new.
- E16 (P). Google, "Guidelines for representing your business on Google", https://support.google.com/business/answer/3038177, fetched 2026-11-14, no date on page. It says "Choose the fewest number of categories it takes to describe your overall core business" and "Google can also detect category information from your website". It states no rule that pages or headings must match categories. Locks are operator policy, and the list per page is short.

### Pitfalls

- PF1. Plan and tree disagree. Removed by rendering the tree from the plan and by the gate's equality test.
- PF2. Wireframing drops a lock under the S1 "punished" rule and the child page's upward link loses its target. Removed by a fixed fallback: the link uses the anchor only when the landing page emitted the lock, otherwise it targets the route alone. Resolved where `internal_links` are built (write-content prep). Wireframing never edits the plan.
- PF3. Lock labels copied from the business record drift from it. Removed by the check script comparing labels to the record, the `check-purchase-facts.ts` pattern. This needs the business-facts fork to give the GBP record machine-readable frontmatter.
- PF4. The gate cannot find the plan path. Removed by deriving it from `${output_path}` as `token-contrast` does. Proof: run `hooks/scripts/run-verification-gates.ts` on a fixture handoff.
- PF5. A script writing into `deliverables/` may be refused by the write-lane hooks (`workflow/orchestrator.md`, Runtime Model: output trees "are written through Write or a Skill"). Proof on a fixture first. Fallback with no new mechanism: the script prints the block, the model writes it, the gate's equality test still holds.
- PF6. A finished IA has a tree and no plan (Buffalo Exterminators). Removed by one import on the `targeted` route: `parseIaRows` already yields route, name, type, keyword and tree depth. Roles and locks are then added. From there the plan is the source.
- PF7. The role must change behaviour in readers that hard-code the opposite today: homepage H1 is the business name (E13) and the homepage has no wireframe (E14). The plan only carries the role. serp-wireframing forks W8, W12 and W13 must list these two readers.
- PF8. The role list is local-only. Removed by making role optional and making `serp_location` the scrape marker. National and e-commerce pages get scrapes without any role, and gain roles only where a fork shows a behaviour needs one (S7).
- PF9. A gate that compares H2 wording will fail on harmless edits. The gate checks lock ids and references only.

### Questions the fork does not ask

- Q1a. Which file is authored when both hold the page list? The fork assumes both and a drift check.
- Q1b. Does every `core_service_page` get its own paid scrape, or one per template (map M1)? The plan marks pages one by one. Buffalo Exterminators has 12 services and 3 offices. The planned call count should be shown at the IA checkpoint.
- Q1c. Is navigation placement (header, footer, none) a plan field? `navigation.md` has no `produces` key, no template and no parser (T2), and the intake's clean-menu and footer-hub rules need a checkable home.
- Q1d. Does `check-keyword-duplicates.ts` move into the same gate file? Otherwise one skill has two wiring styles.
- Q1e. Is `serp_location` a plain place name resolved by the DataForSEO integration, or a provider location code stored by IA?
- Q1f. The IA page name is already the H1 on service and location pages (E13), while the map (W13) gives H1 to SEO planning. Who owns H1 on a `gbp_landing_page`?

## Q2. Sections or named locks

### Pick

IA owns no page sections. It hands forward named locks only.

- P6. A lock is `id` plus `label` on a page in the plan. One kind now: a GBP secondary category on a `gbp_landing_page`. The trust-factors fork decides whether a second kind is ever added.
- P7. Wireframing owns every section, its order and its heading. A lock means "a section with this id must exist on this page, or its omission is recorded with SERP evidence".
- P8. Removed from IA: the checklist line "Every page has sections listed" and the "page detail tables" note in `kit/process-local.md`.
- P9. Removed from wireframing, in the serp-wireframing leaves: the "Sections per Template" extraction, `ia-sections.yaml`, the `ia_extraction` and `ia_gap` tiers, the `--ia` argument, and the "fall back to IA-specified order" lines.
- P10. Reader wording fixed to name wireframes, not IA, as the section source: design-create-components, design-create-mockup, write-content prep Step 1, test-verify.

Reason:
- R6. S1 ranks three sources: client facts, IA/GBP locks, SERP evidence. An IA section list is none of them. IA runs before any SERP data exists.
- R7. The section claim is not implemented. No template has a slot, no IA subroutine writes sections, and the national and e-commerce checklists do not ask for them (E17, E18). Keeping it means building a new feature.
- R8. Section names get one owner. write-content already says wireframes are the single source (E22).

Cost:
- C5. The wireframe tier enum and fixtures change (11 `ia-sections.yaml` fixtures, about 15 files naming `ia_gap`). This lands in serp-wireframing W6.
- C6. Four reader text edits (P10).
- C7. The IA-order fallback disappears. It is dead under S3, which stops a page that has no usable SERP data.

Framework patterns reused:
- Lock coverage: the consensus coverage rule and the Omission Waiver Contract in `skills/arch-create-wireframe/kit/contracts.md`, checked by `hasConsensusWaiver` in `verify-section-traceability.ts`. Today it is consensus-only. A lock tier extends the same rule and waiver record.
- Section ids: the `## Sections` numbered list checked by `hooks/validation/validate-section-contract.ts`. A locked section uses the lock id as its section id.
- No existing concept of a locked or required section exists in arch-create-wireframe (grep for `lock`, zero hits, T2). The lock tier is an extension of the waiver pattern, not a new mechanism.

### Rejected

- X5. IA keeps section lists. See R6 and R7. It also keeps two owners, and the gate already lets an IA-listed section drop with no waiver (E21).
- X6. IA keeps sections only for pages with no scrape (about, contact, legal, hub). S2 puts those on fixed patterns, and patterns already live in `skills/arch-create-wireframe/libraries/section-patterns.md`. A second home in IA duplicates them.
- X7. Locks that also fix position and final heading wording. The map (W13) gives H2 and H3 to wireframing. A lock that fixes order would overrule SERP evidence on layout, which S1 does not ask for. Wording is settled in Q2b.

### Evidence

- E17 (T2, quoted). `skills/arch-create-ia/kit/process-local.md`, Validation Checklist: "Every page has sections listed". Build Tree Diagram: "Sections are documented separately in the page detail tables". None of the five `kit/architecture-template-*.md` files has a page detail table or a "Sections:" block. I read the PLB template myself (T1): it has Business Context, Legend, Page Hierarchy, Page Summary, Handoff Notes.
- E18 (T2). No file under `skills/arch-create-ia/subroutines/` mentions page sections. The national, e-commerce and addon checklists do not require them.
- E19 (T2, quoted). `skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, Read IA Deliverable: expects `## HOME Template` and `Sections:` blocks and has no branch for their absence. It writes `ia-sections.yaml`, which `verify-section-traceability.ts` requires (T1: grep of `ia-sections` and `ia_gap`).
- E20 (T1). `verify-section-traceability.ts`: tier enum `consensus | ia_gap | opportunity | ia_extraction`. (T2) `ia_gap` is defined in `subroutines/research/page-section-intelligence.md` as "Present on competitors but missing from IA deliverable".
- E21 (T2). The gate enforces coverage only for `consensus`. Waivers exist only for `consensus`.
- E22 (T2, quoted). `skills/write-content/subroutines/prep/extract-unit-specs.md`, Step 2.6: "Wireframes are the SINGLE authoritative source for section names and order". Step 1 of the same file still lists "Section requirements per page" from IA (T1).
- E23 (T1). `skills/design-create-components/kit/contracts.md`: "Every IA section has a corresponding `comp-*` class in the library". (T2) `skills/design-create-mockup/kit/orchestration.md` reads "IA section order". `skills/test-verify/subroutines/verify/content-writing-coverage.md` reads "the IA or wireframe artifact that defines required sections".
- E24 (T1). `skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`, Research Tier Application: "Fall back to IA-specified order when research is degraded." Same line in `kit/process-wireframing.md`.
- E25 (T2). `skills/arch-create-ia/libraries/location-page-guide.md` (Required Sections), `industry-page-guide.md` and `product-page-guide.md` prescribe sections. No process step copies them into the deliverable.
- E14 and E16 above also apply.

### Pitfalls

- PF10. With no IA sections, `ia_gap` matches every competitor section and `ia_extraction` can only be backed by sections the model made up while writing `ia-sections.yaml`. Removed by deleting both tiers and the artifact (P9). I have not seen a real run's `ia-sections.yaml`, so the invented-section risk is read from the process text only.
- PF11. A lock is dropped without a record. Removed by lock coverage in the gate: emitted, or waived with a reference to saved SERP data (S1, S5).
- PF12. The single-location landing page is the homepage, and the homepage has no wireframe today (E14) and `sections: null` in write-content. Its locks have nowhere to land. Removed only when serp-wireframing W8 makes the `gbp_landing_page` role give the homepage a wireframe. Until then the lock cannot be enforced on the most important page.
- PF13. Link anchors come from the writer's heading slug, not from the section id (E12). If the writer rewords a locked H2, the child page's upward anchor breaks. Removed by settling Q2b. With the label used word for word, the slug equals the lock id and the existing `unresolved-ref` check guards the link with no new code.
- PF14. Section knowledge stays behind in IA libraries nobody reads for output (E25). serp-wireframing W6 or W15 decides whether it moves to the wireframe libraries as id vocabulary or is deleted.

### Questions the fork does not ask

- Q2a. Which page carries the locks when the homepage is the landing page and has no wireframe (PF12)? This must be answered before any lock leaf is written.
- Q2b. Is the lock label the H2 text word for word, or a topic the writer may reword? The intake says H2s "mirror" the categories. My lean is word for word, because anchors are fixed references (PF13).
- Q2c. `skills/arch-create-ia/SKILL.md` Step 3.5 asks for a "Template type registry output" with a "Content area description" per template type, and no template has a slot for it. Is that a section claim to delete with the rest?
- Q2d. Do trust factors ever become locks? If the trust-factors fork picks "required facts in section briefs", the lock stays a single kind and P6 needs no `kind` field.

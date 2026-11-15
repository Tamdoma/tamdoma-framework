# Page plan: blind notes, slot C

Scope read: intake, fork Question and Carries, signposts, merged map M3 and I1, related fork stubs, and the framework files named below. No outside sources used. This is an internal format-fit question and inspected source outranks any web source for it.

## Q1. Form of the handoff: role, target query, locks per page

### Pick

A YAML page plan beside the IA markdown, keyed by route, holding only the new fields. The tree stays five columns and stays the page list. A blocking check script refuses drift between tree and plan.

One entry per route:

- `route` as the key. Routes are already unique (`arch-create-ia/kit/process-local.md`, Validation Checklist, "No duplicate URLs").
- `page_role` as a closed enum, using the intake values.
- `h2_locks` on `gbp_landing_page` entries only, as a list of `{name, section_key}`.
- `city` and `parent_route` plus `parent_lock` (the parent lock's `section_key`) on `core_service_page` entries.
- `target_query` only on pages that get a scrape. Presence of the field is the scrape mark, per signpost S2 ("only pages IA marks with a target query"). Do not store a separate scrape flag. A stored flag can disagree with the query and adds a second fact to keep in sync.

Reason: three of the four new fields are not scalar. H2 locks are a list per landing page. The upward link is a route plus a section inside that route. Query plus city is a pair where the city alone feeds scrape location. A pipe cell holds none of these without a packed sub-format, and a packed sub-format inside the tree is a new mechanism. YAML beside markdown is not new:

- `arch-create-wireframe/kit/contracts.md`, sidecar paragraph under the manifest: `output_path/_section-source-map/<wireframe_stem>.yaml` sits beside `wireframes/<stem>.md`, and `manifest.yaml` is "the authoritative stem list for downstream skills".
- `arch-create-wireframe/scripts/verify-section-traceability.ts`, `readYaml`, reads those YAML files with `js-yaml`.
- `write-content/scripts/map-unit-types.ts`, `mapRows` and the `js-yaml` `dump` import: a YAML `pages:` list built from IA rows already exists as a shape.
- `arch-create-ia/SKILL.md`, Step 4: the IA deliverable already ships with a companion file ("create navigation companion file"), and `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, Input, already receives both `ia_path` and `navigation_path`. A third companion passed the same way reuses that pattern.

The drift check reuses the one blocking IA check that already exists:

- `arch-create-ia/scripts/check-keyword-duplicates.ts`, header contract and `findKeywordDuplicates`: exit 0 silent, exit 1 with one stderr line per violation, exit 2 with usage. It already imports `parseIaRows` from `write-content/scripts/map-unit-types.ts`, so the new check parses the tree through the same single parser instead of writing a fifth one.
- `arch-create-ia/SKILL.md`, "Keyword Duplicate Check (BLOCKING, every route)": runs after the deliverable is written or edited, repeat until exit 0, no DONE before that. The page-plan check runs in the same step under the same rule.

What the check refuses: a route in the tree with no plan entry or the reverse; a `target_query` that differs from the tree keyword for that route; a `page_role` that is impossible for the row's TYPE and route (the rule-table idea below, used as validation, not storage); a `core_service_page` whose `parent_route` is not a tree route with role `gbp_landing_page`; a `parent_lock` that is not one of that parent's `h2_locks` keys; a `gbp_landing_page` with no `h2_locks`.

Cost: one new file per IA run, one new check script, a `produces` entry and handoff wiring in `arch-create-ia/SKILL.md` (today `produces` lists only `ia_path`), contract text in `arch-create-ia/kit/contracts.md`, and reader changes in wireframing extraction and SEO planning so they read the plan instead of guessing from the tree. That reader cost is already owed under signpost S6.

### Rejected options

O1 Sixth tree column. Pattern reused: `arch-create-ia/kit/contracts.md`, Site Tree Format Specification, plus the Line Format line in all five `kit/architecture-template-*.md` files and the Validation list in `subroutines/output/site-tree-diagram.md` ("All five columns present"). It would not even break the parsers if appended after the keyword: `parseIaRows` in `write-content/scripts/map-unit-types.ts` skips rows with fewer than 4 fields and reads the keyword from `fields[4]`, and `iaRoutes` in both `design-create-compositions/scripts/check-candidate-bindings.js` and `dev-build-astro/scripts/check-extracted-entries.js` matches only a route followed by `|`. Rejected because it carries exactly one of the four fields. Role fits a cell. A lock list, a parent route plus section, and a city split do not, unless someone invents separators inside the cell, which the operator's no-new-mechanism rule bans. The remaining fields would still need a home, so the column buys a second format change (every "exactly five columns" sentence in contracts, templates, process files and `site-tree-diagram.md`) and still leaves the hard fields unsolved. If role were the only new field, this option would win.

O2 Derive role from TYPE by a rule table, store nothing. Pattern reused, and it is the strongest existing one: `write-content/scripts/map-unit-types.ts`, `classify`, where `URL_RULES` bind before `TYPE_RULES` and each rule is scope-conditioned, and `arch-create-ia/kit/contracts.md`, pageType Values classification table. Rejected as storage because the mapping loses exactly the cases this fork exists for. `HOME` is `gbp_landing_page` for a single-location business and `brand_homepage` for a multi-location one. The tree cannot say which, because that fact comes from the locations fork and the business record. `CUSTOM` covers the about page (`trust_credentials_page`), the support hub (`footer_support_hub`), the locations hub and contact. The PLB template's Page Hierarchy in `kit/architecture-template-physical-location-business.md` shows `/locations`, `/services`, `/about` and `/contact` all as CUSTOM. URL exceptions could patch some of this, following the `URL_RULES` precedent, but single versus multi still needs a stored business-level fact, and derivation produces role only. Locks, city and parent target still need a home. Two partial mechanisms lose to one file. The table survives inside the drift check as a compatibility test.

### Evidence

- E1 `better-than-training`, inspected 2026-11-14: `arch-create-ia/kit/contracts.md`, Site Tree Format Specification and Keyword Ownership. Five columns, one primary keyword per indexable URL, `-` for noindex. So the tree already marks "has a query" roughly, but carries no role, locks, city or parent.
- E2 `better-than-training`, inspected 2026-11-14: `write-content/scripts/map-unit-types.ts`, `parseIaRows`, `classify`, `URL_RULES`, `TYPE_RULES`. One shared parser, imported by `arch-create-ia/scripts/check-keyword-duplicates.ts`. Any form change should route through this parser, not add a new one.
- E3 `better-than-training`, inspected 2026-11-14: `check-candidate-bindings.js` and `check-extracted-entries.js`, `iaRoutes` in both. These two do not parse columns at all; they regex routes out of the file. The fork's "four scripts parse that tree" overstates their coupling. Only `parseIaRows` and its importer read columns.
- E4 `better-than-training`, inspected 2026-11-14: `arch-create-ia/scripts/check-keyword-duplicates.ts`, `keywordParts`. A keyword cell can hold several phrases split on ` / `. The tree keyword is therefore not already a single scrape query.
- E5 `better-than-training`, inspected 2026-11-14: `arch-create-wireframe/kit/contracts.md`, manifest and sidecar paragraphs; `verify-section-traceability.ts`, `readYaml`. YAML beside markdown, read by a gate script, is the standing pattern for machine-read facts that do not belong in prose.
- E6 `operator`, 2026-11-14: intake section 3 lists the three handoff items (`page_role` flags, H2 locks, query and city pairs with upward link targets), and the intake plus signposts carried operator lines require framework patterns only and working downstream extraction (S6).

### Pitfalls

- P1 Route as key breaks on template placeholder routes. The PLB template shows two `/locations/[slug]` rows, and `parseIaRows` dedupes on route plus TYPE, so placeholders collapse. Removed by: the contract states the plan is keyed by expanded deliverable routes only, and the drift check comparing route sets fails loudly on any `[slug]` route left in a finished deliverable.
- P2 Three page vocabularies already exist: TYPE (tree), `pageType` (compositions, `arch-create-ia/SKILL.md` Step 3.5) and `unit_type` (`map-unit-types.ts`, `UnitType`). A fourth, `page_role`, invites readers to use the wrong one. Removed by: the plan holds only fields none of the three carry, restates none of them, and the contracts text says in one line what role decides (scrape marking is by query presence, locks and parent links hang off role) and what it never decides (composition and content unit type).
- P3 `target_query` duplicates the tree keyword and can drift from it. Removed by: the drift check forces equality after the same normalization `keywordParts` applies, so the duplication is checked, not trusted. The alternative, readers splitting the keyword cell themselves, spreads ` / ` parsing into every reader.
- P4 The upward link needs a fragment, and nobody owns fragment spelling at IA time. `check-candidate-bindings.js` resolves fragments against writer heading slugs, which do not exist yet. Removed by: the plan stores `parent_route` plus `parent_lock` as a `section_key`, never a `#...` string. The slug is produced downstream where headings exist.
- P5 The intake role names are local-only, but S2 scrape marking also covers category and product pages. A local-only plan file forces e-commerce and national readers back to tree guessing. Removed by: the file is written on every route (the blocking check already runs on every route per `arch-create-ia/SKILL.md`), with `target_query` doing the scrape marking in all scopes, and the GBP roles simply not appearing outside local scope. Whether non-local scopes need role values of their own is Q-A below, not something this fork should invent values for.

### Questions the fork does not ask

- Q-A Does the plan need `page_role` values for national and e-commerce pages, or is role a local-only field while the file itself is all-scope for `target_query`? The fork's options assume the intake's five local roles.
- Q-B When a keyword cell holds several ` / ` phrases, which one is the scrape query? Signpost S2 says the query decides a paid scrape, so "first phrase" versus "IA must pick one into `target_query`" changes paid calls.
- Q-C Is a plain `SERVICE` page (no city, Template Type Registry in `arch-create-ia/kit/contracts.md` lists both `SERVICE` and `SERVICE-LOCATION`) a `core_service_page`? The intake says every core service page is one service plus one city. Either city-less service pages stop existing in local scope, or `city` is sometimes empty. The fork does not say.
- Q-D What happens to IA deliverables already written without a plan, including the Buffalo fixture whose IA is done (signposts N5)? Reader requires the plan, reader tolerates its absence, or those projects rerun IA. S6 left the mid-build point unanswered and this fork inherits it.

## Q2. Does IA own page sections, or only named locks

### Pick

IA owns no sections. It hands named locks only: the secondary GBP category locks in the page plan, as `{name, section_key}` pairs, and nothing about order, count or completeness. A lock is a constraint wireframing must place or explicitly drop under signpost S1. It is not a section list.

Reason: IA section ownership is already dead text, so keeping it means building a format, not preserving one. `arch-create-ia/kit/process-local.md` says "Sections are documented separately in the page detail tables, not in the tree diagram" and its Validation Checklist demands "Every page has sections listed". None of the five `kit/architecture-template-*.md` files contains a page detail table or a sections block. Their headings stop at Page Hierarchy, Page Summary and Handoff Notes. Meanwhile `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, Process step 2, reads `## HOME Template` blocks with a `Sections:` list that no IA template can produce, and persists them to `ia-sections.yaml`. So today the checklist cannot pass as written and the extraction reads a block that does not exist. Deleting both claims removes a contradiction. Building real section lists into five templates would make IA do wireframing's job before any SERP data exists, against S1 (SERP evidence decides sections, IA locks only constrain) and against the speed aim of this chart.

Locks enter wireframing through the existing traceability pattern, not a new one:

- `arch-create-wireframe/kit/contracts.md`, sidecar paragraph: `source_tier` is a closed enum and `source_name` references the tier-appropriate upstream `section_key`. The lock tier points at `h2_locks[].section_key` in the page plan instead of at `ia-sections.yaml`.
- `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, Output: the `{name, section_key}` shape and the lowercase kebab-case normalization rule already exist. The plan's locks reuse both.
- `arch-create-wireframe/scripts/verify-section-traceability.ts`, `sourceKeys` and `SourceTier`: one function maps each tier to its key set. Repointing the IA tier at the plan is a contained change there, in the contracts enum, in `subroutines/definition/section-skeleton.md` (Research Tier Application table), and in the fixtures under `arch-create-wireframe/test/section-traceability/`.

One correction to the fork text and to merged map I1: the tier that dies is `ia_extraction`, not `ia_gap`. In `verify-section-traceability.ts`, `sourceKeys` reads `ia_gap` keys from `_section-research.yaml` (`research.templates[templateType].ia_gaps`), produced by `arch-create-wireframe/subroutines/research/page-section-intelligence.md`. That tier is research-owned and its name is the only IA link. `ia_extraction` is the tier backed by `ia-sections.yaml`. A leaf that "deletes the ia_gap tier" per I1 would delete live research backing used by the passing fixtures. This fork should record: delete `ia_extraction`, the extraction step that builds `ia-sections.yaml`, and the checklist line. Leave `ia_gap` to the serp-wireframing tier fork (map W6).

Cost: enum and fixture churn in arch-create-wireframe, removal of the `ia_sections_path` input from `subroutines/finalize/section-traceability.md` and `kit/process-wireframing.md` in exchange for the page-plan path, and one hard dependency: locks are per page (one branch's categories) while wireframes are per template (`arch-create-wireframe/kit/contracts.md`, Template-to-Wireframe Mapping). Three branches share one LOCATION wireframe but hold different locks, so locks cannot be baked into the template wireframe as fixed sections. They have to be consumed at whatever per-page layer serp-wireframing map item M1 settles. This fork can only fix the lock's form and keying (by route, in the plan). How a lock becomes a placed H2 on a specific page belongs to that chart.

### Rejected option

O3 IA keeps section lists per template. Pattern reused: extraction step 2, `ia-sections.yaml`, and the `ia_extraction` tier exactly as they stand, plus new template blocks to feed them. Rejected on three grounds. First, it duplicates the section authority that `_section-research.yaml` consensus is becoming under S1 and S5, and S1 already ranks IA below client facts and lets SERP evidence drop an IA item, so IA lists would carry gate weight while being advisory. Second, per-template lists cannot express the actual new requirement, which is per-page: each branch landing page locks its own secondary categories. Third, it slows the IA run with section writing that wireframing then redoes from data, which is the waste the ia-speed fork exists to remove.

### Evidence

- E7 `better-than-training`, inspected 2026-11-14: `arch-create-ia/kit/process-local.md`, Common Steps step 4 note and Validation Checklist. This is the only IA process file that mentions page sections at all. `process-national.md` and `process-ecommerce.md` never claim them, so "IA owns sections" is not even a cross-scope rule today.
- E8 `better-than-training`, inspected 2026-11-14: all five `arch-create-ia/kit/architecture-template-*.md` files, full heading lists. No sections block, no page detail table in any scope.
- E9 `better-than-training`, inspected 2026-11-14: `arch-create-wireframe/subroutines/extraction/ia-deliverable.md`, Process and Output; `kit/process-wireframing.md`, the `ia_sections_path` lines; `subroutines/finalize/section-traceability.md`, Input. The `ia-sections.yaml` artifact and its required-input status are the full footprint of IA section ownership downstream.
- E10 `better-than-training`, inspected 2026-11-14: `arch-create-wireframe/scripts/verify-section-traceability.ts`, `sourceKeys`, `hasConsensusWaiver`; fixtures under `test/section-traceability/fixture-pass/`. `ia_gap` is research-backed and used in passing fixtures. Waivers clear consensus omissions only: `hasConsensusWaiver` requires `source_tier === 'consensus'`.
- E11 `better-than-training`, inspected 2026-11-14: `arch-create-wireframe/kit/contracts.md`, Template-to-Wireframe Mapping. Wireframes are per template type, and "Homepage is excluded from wireframe generation". A single-location homepage with role `gbp_landing_page` contradicts that exclusion, which is map W8's problem, but the page plan's role is what makes the exception testable.
- E12 `operator`, 2026-11-14: signpost S1 as taken. A GBP-locked section drops only when the topic is consistently on page 2 and absent from winners, and the service keeps its navigation link and its own page.

### Pitfalls

- P6 A dropped lock orphans the child page's upward link anchor (merged map I1 makes this point too). Removed by: P4 already splits the link into `parent_route` plus `parent_lock`. When a lock drops under S1, the link falls back to the parent route with no fragment, which matches the operator's "still in navigation" answer. The drop itself needs a record. The existing record shape is the omission waiver in `arch-create-wireframe/kit/contracts.md`, Omission Waiver Contract, but it is consensus-only today (E10). Extending that contract to the lock tier is a serp-wireframing change. This fork should state the need, not design the waiver.
- P7 Deleting `ia_extraction` while a leaf text says `ia_gap` (per I1's wording) deletes the wrong tier and breaks passing fixtures for no reason. Removed by: the Taken text names `ia_extraction` and `ia-sections.yaml` as the deleted pieces and says `ia_gap` is untouched here.
- P8 Pages with no scrape (about and trust, contact, legal, support hub) get no SERP section research. If IA also gives up sections, these pages have no named section source at all. S2 says they "use fixed patterns", and the pattern libraries live in wireframing (`arch-create-wireframe/subroutines/patterns/section-referencing.md`). Removed by: the Taken text names wireframing's fixed patterns as the section source for non-scrape pages, with trust facts bound from business records per the trust-factors fork. IA's only say on those pages is role and, where the trust fork decides it, required-fact lock names. Not section lists.
- P9 Lock names drift into free text ("Laser Hair Removal" versus "laser-hair-removal") and the gate lookup misses. Removed by: locks carry both `name` and `section_key` with the kebab-case rule from extraction Output (E9), and the page-plan drift check can refuse a key that is not the kebab form of its name, using the same single-parser check script from Q1.
- P10 Trust items from intake Rule 3 (pricing framework, service boundaries, credentials) get smuggled in as IA sections through the lock door, recreating section ownership under a new name. Removed by: in this fork a lock is a name and a key only. Whether a trust item is a lock, a required fact inside a section brief, or a section is the trust-factors fork's question. Nothing here lets IA require a pricing section.

### Questions the fork does not ask

- Q-E Who owns the sections of non-scrape pages, stated as a contract line, not assumed? P8 gives my answer, but the fork's two options both stay silent on it, and wireframing's pattern libraries currently describe referencing, not a fixed per-role section list.
- Q-F Does a lock guarantee placement as a top-level H2 on the landing page, or only presence somewhere on the page (merged into a SERP section, a nav block)? The intake says H2. S1's drop rule covers the punished case, but the merge case (SERP has the topic inside a differently named section) is unaddressed, and it decides whether the child's `parent_lock` anchor exists.
- Q-G When the same secondary category name appears on two branch landing pages with different offered services under it, is the lock just the category name, or must the lock also carry which child service pages hang under it? The parent link runs child to parent, so the grouping is derivable from children's `parent_lock` values, but nobody has said the landing page's H2 block must list exactly those children.

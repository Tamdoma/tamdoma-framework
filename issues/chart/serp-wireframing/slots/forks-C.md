# Slot C blind notes: serp-wireframing forks

## wireframe-unit

### Q1. Unit of one wireframe

**Pick:** (c) two layers. Per-template ordered section list from pooled reads is what design and dev build. Per-page brief keyed by section id is what the writer reads. A CUSTOM page with a `serp` object gets its own list. Reason: evidence is per page, building is per template, writing is per page. Cost: the brief-to-list join must be checked, and a brief can never add a section the template list lacks.

**Rejected:** (a) per page duplicates one structure across every Buffalo office and city page and gives design no stable template to build. (b) per template only loses per-page facts: GBP locks, banned topics, city terms.

**Evidence:** operator, signposts S2/S6/S17, read 2026-11-15, one read per page head term and every reader must extract. Practitioner (framework): `.claude/skills/arch-create-wireframe/kit/contracts.md` Section Source Sidecar Contract, manifest units already split one template type into several stems. `issues/chart/ia-revamp/forks/page-plan.md` Taken Q1, page plan gives each route its own `serp` object.

**Pitfalls:** Brief invents a section, removed by a leaf done-criterion that the traceability script refuses a brief key absent from its template list. Pooled reads hide one page's different intent, removed by the CUSTOM rule already in the pick. Template list changes after design starts, removed by S16 rerun plus manifest status, no partial hand edits.

### Q2. Where fields live, which stay

**Pick:** Public `wireframes/<stem>.md` stays the numbered `## Sections` list only. Extend the existing sidecar: template sidecar keeps source tiers and adds per-section UI element kinds; per-page briefs are YAML files in the same sidecar area, keyed by section id. Fields kept: `section_name` (the existing id), `heading_directive`, `resolution_brief` (first-sentence verdict inside it only where the section answers one question), `required_ui_elements` as kinds with no image or video counts, `banned_topics` at page level only. `depth_word_range` is dropped as a numeric range and replaced by one coarse `depth_hint` (short, standard, deep) from script-counted words per heading. Cost: readers join two files (see readers-seo Q1 parse script).

**Rejected:** Enriching public markdown breaks the contract that traceability stays out of it and makes every markdown parser carry YAML-shaped data. A separate per-page YAML outside the sidecar invents a second home for the same data. Keeping numeric word ranges makes a gate out of a number Google says it does not use.

**Evidence:** framework, `kit/contracts.md` Sections ("Traceability metadata must not be embedded in public wireframe files"), read 2026-11-15. `.claude/hooks/validation/validate-section-contract.ts` parses only numbered lines under `## Sections`. Better-than-training: Google Search Central, creating helpful content, read 2026-11-15, "Are you writing to a particular word count? (No, we don't.)" P-W1 (wireframe-unit Findings): content parsing returns no media counts, so counts would be invented.

**Pitfalls:** `depth_hint` hardens into a quota, removed by naming it writer guidance in the contract and giving no hook a check on it. Sidecar grows unread, removed by the capped digest and per-page split in the pick.

## evidence

### Q1. Which competitor pages, who filters

**Pick:** Reuse IA's `detection/competitors` marks, one classification per read. Require that output to carry a `kind` per result (competitor, directory, forum, article, other) as an interface condition on the ia-skill-revamp leaf, whose shape is still open. Wireframing parses competitor-kind pages at positions 1-10 for consensus, competitor-kind at 11-20 for the page-2 test, and forum or low-authority page-1 pages only for granular trigger harvest, never in the consensus denominator. Cost: chart depends on that one interface field landing upstream.

**Rejected:** Wireframing reclassifying page type creates two truths for one read and a second model pass. Parsing all 20 unfiltered lets directories and aggregators set the section denominator and wastes digest space.

**Evidence:** framework, `issues/open/ia-revamp/ia-skill-revamp/design.md` Leaf architecture, competitor output shape "Open for the plan", read 2026-11-15. Operator S5/S15: scripts count, drop steps no reader uses. P28 via carries: a Cloudflare page returned nothing, so the denominator must count parsed pages, not positions.

**Pitfalls:** IA marks drift from what wireframing needs, removed by making `kind` a leaf done-criterion tested in the IA spine reads stage. A failed parse quietly shrinks the denominator, removed by the digest script reporting parsed versus attempted per read (feeds the thin test, stops-locks-trust Q1).

### Q2. Digest shape, UI and depth without media counts

**Pick:** A script in the wireframe skill turns each `content-parsing` result into a capped digest: position, host, kind, heading tree, words per heading, a short excerpt per heading, `table_content` presence. The model reads digests only (S10). UI kinds come from what the section must resolve: a comparison named in text across at least 3 options and 2 criteria gets a table, a sequence gets a numbered list, symptom-to-fix pairs get an accordion. Media is a slot flag only where digest text or the pattern library calls for it, never a count. Depth uses words-per-heading medians, script-counted, outliers trimmed by named defaults.

**Rejected:** `instant_pages` gives one page-level image count that cannot be assigned to a section. `on_page/raw_html` adds a second paid step and an HTML counting problem for numbers no reader can act on per section. Extending the browser reader changes a handed-off skill and spends the operator's single Chrome on counting.

**Evidence:** better-than-training, P-W1 (2026-11-15, paid proof): markdown holds headings, paragraphs, links only; `instant_pages` gives only `images_count` and word count per DataForSEO docs read that day. Framework: `integrations/dataforseo/commands/content-parsing.ts` already wraps `on_page/content_parsing/live` at $0.00015 per page.

**Pitfalls:** Excerpts too short hide triggers, removed by a leaf done-criterion on a Buffalo fixture where known triggers survive the cap. Model invents UI kinds with no text basis, removed by traceability: each UI kind cites a digest heading or pattern id.

### Q3. Page-2 punish test and what a drop leaves

**Pick:** The digest script counts lock-topic presence per parsed competitor page using the GBP category term plus aliases from `facts/services.yaml`. Named defaults in a new settings file inside `arch-create-wireframe` (same pattern as the keyword skill's, different owner): winners are parsed competitor pages at positions 1-5, consistent means present in at least 3 parsed page-2 competitor pages and in 0 winners, with at least 5 parsed page-2 pages or the test cannot fire. The model confirms synonym matches the script flags. A drop leaves one record: a waiver in the sidecar with reason `serp_punished`, the two counts and the read id, promoted into `_wireframe-notes.md` by the existing finalize merge. The same differential on non-lock topics writes page-level `banned_topics` with counts.

**Rejected:** Putting these numbers in the keyword skill's settings file couples a wireframing judgment to an upstream owner that IA and the competition skill already share for merge bands and search limits. A drop recorded only in prose notes cannot be checked by `verify-section-traceability.ts`.

**Evidence:** operator S1/S5, signposts Taken, read 2026-11-15. Framework: `kit/contracts.md` Omission Waiver Contract accepts only `consensus` today, so the contract gains one reason code, not a new record type. Outside: searched my knowledge for a primary source for any page-2 differential threshold and found none stronger than model-knowledge, so every number must stay a named default, never a cited fact.

**Pitfalls:** Small samples make 3-of-5 noise look like punishment, removed by the minimum parsed-pages floor in the pick. A dropped lock reappears on rerun with newer reads and breaks built pages, removed by the waiver persisting until the operator clears it through `targeted`.

### Q4. SERP features

**Pick:** Leave features out. No PAA, AI Overview, or pack data enters the wireframe. FAQ-style questions enter only when competitor headings in digests carry them. Cost: topics visible only in PAA or an AI Overview are missed until a competitor page also covers them.

**Rejected:** Extending the reader reopens a handed-off skill and its hook exception for unproven gain. One DataForSEO SERP call per page directly conflicts with S8.

**Evidence:** operator S8 (no DataForSEO SERP, reuse saved reads). Framework: `issues/open/ia-revamp/competition-read-skill/brief.md` What, reads save hostname and pathname at positions 1-20 only. Better-than-training: Google FAQPage structured data doc, read 2026-11-15, the FAQ rich result "is no longer shown in Google Search results", so feature-chasing for FAQ display has no payoff.

**Pitfalls:** AI Overview becomes the only place a subtopic shows, removed by a proof the door can run later: compare one read's competitor headings against a manual look at that SERP and reopen only on a named miss.

## stops-locks-trust

### Q1. Stopped page inside one run

**Pick:** Per-unit status in the existing manifest: a thin or failed read marks that unit `stopped` with a reason, other units finish, `finalize/wireframe-merge` refuses stopped units, and the phase ends with a halt listing them. The operator gives another query or records a waiver, then the `targeted` route reruns that unit. CAPTCHA-skipped pages are `complete` with an evidence flag saying defaults were used and are listed in `_wireframe-notes.md` (S21). Thin is a named default in the wireframe settings file: fewer parsed competitor pages than the floor in evidence Q3. No blueprint checkpoint change.

**Rejected:** `checkpoint: true` adds a second operator stop against S19's one stop at IA and blocks whole runs for one bad page. Halting the whole phase at the first thin read wastes finished units.

**Evidence:** operator S3 corrected by S21, S19, signposts. Framework: manifest unit `status` exists in `kit/contracts.md` Section Source Sidecar Contract and as a typed union in `scripts/verify-section-traceability.ts`; all three blueprints under `.claude/workspaces/website/blueprints/` have wireframing `checkpoint: false`.

**Pitfalls:** A stopped unit is forgotten because the phase "mostly passed", removed by merge refusing it so downstream phases cannot consume a partial set silently. Waiver becomes the easy path, removed by the waiver record naming the failed query and read.

### Q2. Lock to jump target

**Pick:** The wireframe section id is the anchor. Wireframing records `lock -> section_id` in the per-page brief (a merged topic points at the differently named section's id), the page plan already carries parent route plus lock key, and the rendered section wrapper carries that id as its element id. The existing fragment check then proves it, because it already accepts bound mounted-component ids. Door proof needed before handoff: confirm on one Buffalo fixture that dev-build or compositions actually emit the section id as a DOM id; if they do not, the smallest fix is the composition binding writing the section id on the bound component wrapper, as a leaf done-criterion.

**Rejected:** Writer heading slug recorded back breaks under the operator correction that heading wording is free. Page-top links were already foreclosed in ia-revamp.

**Evidence:** framework, `issues/chart/ia-revamp/forks/page-plan.md` Taken Q3 plus its Correction 2026-11-15 (topic not label, up-link still targets the section). `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` header: anchors resolve against writer heading slugs plus bound mockup or mounted-component ids. `.claude/skills/_shared/constants/section-markers.json`: the id is the canonical identifier for design, composition and dev-build, but markers are comments, invisible to rendering, which is why the proof is needed.

**Pitfalls:** Two sections on one page claim one lock, removed by the traceability script refusing a duplicate lock mapping. Dropped lock leaves a dead fragment, removed by the drop record forcing link resolution to the parent route with no fragment (already the ia-revamp rule).

### Q3. Homepage and H1

**Pick:** The homepage gets a wireframe exactly when the page plan gives it a `serp` object (one-city GBP landing page, or multi-city main service plus region). It is its own stem with its own list, like a CUSTOM page. No `serp` object keeps today's exclusion. H1: SEO planning owns the exact H1 text beside the title in `meta-mapping.md`; wireframing owns only the hero `heading_directive` constraint (for a GBP landing homepage, primary category plus city). The writer renders the SEO H1 word for word.

**Rejected:** Wireframing owning exact H1 splits the title and H1 pair across two phases. Writer owning it keeps today's business-name default, which cannot name category and city. Wireframing every homepage pays for reads S2 does not authorize.

**Evidence:** operator S2; intake section 4 gives SEO planning Title and H1. Framework: `.claude/skills/write-content/kit/contracts.md` Hero H1 canonical sources sets `core-homepage` to `inputs.business.name` today, so that table is the reader that changes. `kit/contracts.md` Template-to-Wireframe Mapping excludes the homepage today.

**Pitfalls:** Title and H1 drift apart on rerun, removed by both living in one meta-mapping row regenerated in one pass. A GBP homepage H1 names a city the office moved from, removed by the directive citing `facts/gbp-profiles.yaml`, checked at rerun.

### Q4. Trust facts

**Pick:** One record: `facts/trust.yaml` in `/.spec/shared/business/`, created through the same create-only lane as the other facts files (`admin-add-business-records` plus `check-business-facts.ts`). It holds licences, insurance, guarantees, pricing stance and required disclosures, each with a `source` and `verified` flag. A claim found only on the client's old website is `verified: false` and unusable until the operator confirms it in info-gathering, like GBP identity. A legally required disclosure sits in `required_disclosures`: client facts outrank SERP (S1), wireframing places it even when no competitor shows it, sourced as a client-fact tier in the sidecar. Asking happens in the info-gathering steps from a fixed checklist; wireframing only lists gaps in its report because the business write gate blocks it from writing records. Fixed layouts key on template type (pageType), the key the wireframe mapping already uses; drop `trust_credentials_page` and `footer_support_hub` from the `page_role` enum before the IA leaf ships.

**Rejected:** Trust facts inside `business/info.md` prose cannot be checked or placed per fact. Wireframing prompting mid-run creates a second operator stop (S19) and it cannot write the answer down anyway. Keying layouts on `page_role` keeps two layout keys alive.

**Evidence:** operator S4/S13. Framework: `issues/open/ia-revamp/business-facts-records/brief.md` What sets the facts-file pattern and the create-only lane; `.claude/hooks/validation/business-write-gate.ts` opens business writes only in info-gathering or the declared lane. `issues/chart/ia-revamp/forks/trust-factors.md` Taken leaves the role decision to this chart; S14 forbids a support hub before the first article.

**Pitfalls:** Unverified old-site claim ships as fact, removed by the `verified` flag refusing placement. Missing required disclosure blocks launch late, removed by wireframing listing it as a stopped-page reason, not a note, when `required_disclosures` names one with no text recorded.

## readers-seo

### Q1. Downstream readers

**Pick:** Because the public format is unchanged, structural readers do not move: the section-contract hook, and every reader that only needs ids and order, get a check on fixtures, not an edit. Readers that change are the ones consuming new fields: `write-content/subroutines/prep/extract-unit-specs.md` (join per-page briefs, take H1 from meta-mapping, drop the producer-less `word_count_targets` input and IA-section reads, accept the moved IA leftovers), design-create-components section extraction and design-create-compositions (UI kinds, section-id anchor), dev-build-astro (anchor emission check), test-audit-deliverable architecture rules (IA Page Summary and per-page sections gone), and `arch-create-ia` leftovers (Page Summary, Page Details, `PLB`/`SAB` values) in the order the IA leaf states. One parse script in `arch-create-wireframe/scripts/`, beside `verify-section-traceability.ts`, emits the joined per-page view (template list, brief, sidecar, locks) and each changed reader calls it. Cost: readers gain one script call instead of reading markdown directly.

**Rejected:** Each reader parsing markdown plus two YAML shapes repeats the join about six times and the copies drift. A new `_shared` library up front is a new mechanism before a second owner exists.

**Evidence:** operator constraint verbatim in the brief: fit framework patterns, invent no mechanisms; signpost 6 on downstream extraction. Framework: `extract-unit-specs.md` Step 2.6 is pseudocode today, so the script replaces invented parsing with one tested parser. Reader map in wireframe-unit Findings: no parser of the sidecar exists outside the wireframe skill today.

**Pitfalls:** A grep-only reader breaks silently on the IA leftovers, removed by a leaf done-criterion running each named reader's existing fixtures against new-format inputs. Parse script becomes a second contract, removed by it emitting only fields the kit contract names.

### Q2. SEO planning

**Pick:** Planning mode reads the IA tree and page plan, the wireframes through the parse script, and business facts. It writes per page: title, exact H1, meta and social tags, a schema plan mapped to page role and the UI kinds actually in the wireframe, media SEO patterns (filename and alt pattern) only for declared media slots, and the core internal link map with up-links resolved to section ids. It never adds, deletes or renames a section; a schema wish with no matching section is reported back, not fixed there. Slugs stay with IA under the landed URL Rule. No FAQPage schema for display: FAQ sections may exist for readers, the rich result is gone.

**Rejected:** Staying IA-only with H1 added cannot map schema or media to wireframe elements, which the intake requires. Leaving it as is keeps two phases that can disagree on structure.

**Evidence:** operator intake section 4; framework `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md` P1 reads only the IA deliverable today and writes titles, meta and schema per template. Better-than-training: Google FAQPage doc read 2026-11-15, rich result no longer shown.

**Pitfalls:** Per-page meta output grows past what write-content prep can slice, removed by keeping `meta-mapping.md` as one row per page, the shape Step 2.6 prep already slices. Schema plan promises data no fact backs (ratings, prices), removed by schema fields citing a facts record or being omitted.

### Q3. Removals and leaf split

**Pick:** Remove: WebSearch competitor discovery, 3-per-template cap, degraded and domain-only success states, expert citations as section sources, homepage exclusion where a `serp` object exists, IA sections extraction, `ia-sections.yaml`, the `ia_extraction` tier and `ia_gap` (locks and client facts replace both). Keep: section ids and markers, the hook, sidecar, waiver shape, traceability script and fixtures, batch model, `targeted` route, pattern libraries as the id vocabulary. Four leaves, fewest with one outcome each (S12):

1. **wireframe-core** (owns the IA spine wireframing stage): evidence pipeline, digest script, settings file, two-layer output, sidecar v2, stops, locks, homepage, trust placement, `facts/trust.yaml` check extension. Blocked by business-facts-records, competition-read-skill, ia-skill-revamp.
2. **wireframe-readers**: parse script plus write-content, design, compositions, dev-build, deliverable-audit changes and the IA leftover removals. Blocked by wireframe-core's contract landing, not its full run.
3. **seo-planning-narrow**: planning mode per Q2 plus blueprint input keys. Parallel with readers.
4. **wireframe-e2e**: Buffalo plus both synthetic fixtures end to end, including one page added through IA `targeted/apply-change`, `hooks:verify` green. Blocked by all three.

**Rejected:** One mega-leaf cannot be checked or run in parallel. Splitting evidence, stops and trust into separate leaves multiplies contract edits to the same skill files.

**Evidence:** operator S11/S12/S20. Framework: `issues/chart/ia-revamp/CHART.md` Spine leaves the wireframing stage to this chart; `scripts/verify-section-traceability.ts` still carries `ia_gap` and `ia_extraction` in its typed unions, which is the removal surface.

**Pitfalls:** Reader leaf starts against a moving contract, removed by core landing `kit/contracts.md` first as its earliest done-criterion. Removals strand fixture references, removed by e2e running the kept traceability fixtures after tier deletion.

## Questions the forks do not ask

1. When an operator rerun (S21) brings a missing read and wireframing changes sections mid-build, who approves the delta before design or writing consume it: silent `targeted`, or the run report as an operator step?
2. What is the per-run paid cap for `content-parsing` in calls and dollars, and does it live in the same wireframe settings file with the N3 epic budget as its source?
3. Who owns updating blueprint `produces` and input keys for the per-page brief and the H1 column, the readers leaf or seo-planning leaf?
4. Does the standing DataForSEO entry in `.env.example` from the intake already exist from the integration chart, and if not, which leaf adds it?
5. When a lock drops, the GBP still lists that category: who checks that navigation and the service page itself stay consistent, IA `targeted` or the wireframe run report?
6. How many recorded model test runs does this chart need (three routes, one model-run skill), asked as a need with the handoff like N11?

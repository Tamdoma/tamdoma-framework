# Hub sections: blind notes B

Inspected 2026-10-20 at framework `5ee9b523642b53cd4bad131d8dbefcc6f8273522`. Independent answer to Q1, respecting the hub-unit Taken decisions. No current Findings or peer notes were read. Only this return file was edited. No model calls were made.

## Q1. Section list and display title for CUSTOM hubs

### Pick, reason and cost

Make the wireframe producer cover the CUSTOM pages that the new writer supports. Each unclaimed TYPE CUSTOM page gets an explicitly bound wireframe. Writing prep consumes its ordered section IDs and takes the display title from that page's IA **Page Name** column. It does not invent either value when the corresponding source is missing.

Use the existing wireframe manifest as the binding authority. Add the page's exact IA `route` to CUSTOM hub rows, retaining the existing `template_type`, `wireframe_stem` and `path` fields. Resolve each custom-page to exactly one completed row by route, then read that row's file. Keep multiple CUSTOM rows distinct. Do not store their sections in a dictionary keyed only by `template-type: CUSTOM`.

The producer creates one wireframe per such page using the existing IA/research section-selection process and per-stem source sidecar. The existing `/shop/` wireframe can remain `shop-hub.md`, with its route bound explicitly. Other hubs are not implicitly assigned the shop outline. Existing About, Contact and Pricing mappings remain outside the new custom-page branch. The homepage exception remains unchanged.

Prep emits the IA display name as `inputs.page_title`; the custom writer uses it verbatim for the H1. Parse away the tree/emoji syntax, but do not rewrite the editorial name, derive it from the URL, or substitute an SEO title. Keep SEO title and description in their existing fields.

If the wireframe directory is absent, retain `MISSING_INPUT: wireframes_path`. If the directory exists but a custom page has no unique completed binding and section list, halt before publishing that run's specs or writing plan, naming the route and missing or conflicting wireframe rows. A missing display name uses the existing render-ready-source refusal. Correct these inputs upstream.

This repairs the producer-to-consumer gap while keeping one structural authority. Cost: a narrow wireframe coverage/binding change, writing prep's route join and the new title field. It is more work than adding one generic outline, but handles two CUSTOM pages with different purposes without extra fallback rules. Existing projects missing these wireframes must regenerate the affected upstream artifacts.

### Rejected options

- **O1:** Let the writer choose its sections, or have writing prep use IA sections when a wireframe is absent. This introduces a second structural authority and makes missing upstream output change the writing behavior. IA informs wireframe creation, then the finalized wireframe supplies writing structure.
- **O2:** Use one universal CUSTOM outline or borrow About, Contact, Pricing or shop-hub. A location index, gallery and landing page need not share sections. A landing page without children must not acquire a required child listing.
- **O3:** Require callers to hand-author an extra hub wireframe while leaving the producer unchanged. That can unblock one run, but the normal pipeline still emits incomplete upstream artifacts. Update the producer contract rather than making a permanent manual step.
- **O4:** Look up by CUSTOM alone, pick the last matching file, or guess a file from a route basename. Multiple CUSTOM wireframes already exist. Exact route binding removes ambiguity without making display text or filenames carry an undocumented join rule.
- **O5:** Build the H1 from the slug or SEO title. The IA already has a page name. Route identifiers and search titles are different inputs and need not be the editorial display title.

### Evidence: tier, source and date

- **E1, operator, 2026-10-19:** Brief-named `INTAKE.md`, source #301, requires the emitted CUSTOM pages to have a working writing path. The hub-unit Taken lock adds custom-page across scopes and retains sourced IA/wireframe inputs. Merely halting on every existing hub would not deliver that path.
- **E2, better-than-training, inspected 2026-10-20:** `.claude/skills/arch-create-wireframe/kit/contracts.md`, `Template-to-Wireframe Mapping (All Scopes)`, explicitly covers About/Contact locally, adds Pricing nationally and provides shop-hub for ecommerce. It excludes the homepage. These tables do not establish coverage for all other CUSTOM pages.
- **E3, better-than-training, inspected 2026-10-20:** The same contract's `Section Source Sidecar Contract` already permits several manifest rows sharing a template type, each with its own stem, public file and source sidecar. `kit/process-wireframing.md`, `Step 3: Identify Wireframes Needed`, makes the manifest authoritative and permits a new filename for an unmapped template. This supports extending the existing producer, rather than creating another section-authoring stage. Exact page-route binding is a proposed addition, not a field claimed to exist today.
- **E4, better-than-training, inspected 2026-10-20:** `process-wireframing.md`, `Step 2: Read IA Deliverable` and `Step 4: Define Section Lists`, use IA section assignments and research to create ordered section IDs. `subroutines/definition/section-skeleton.md`, `Source Traceability Contract`, returns per-section backing for the existing sidecar. The producer already owns this selection work.
- **E5, better-than-training, inspected 2026-10-20:** `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, Step 2.6, assigns `sections_by_type[template_type] = sections` and requires wireframes. Several CUSTOM files therefore cannot be safely selected by that key alone. `.claude/skills/arch-create-ia/kit/contracts.md`, `Site Tree Format Specification`, provides Page Name and URL as separate columns. The existing render-ready contract forbids deriving display labels from identifiers.

### Pitfalls and what removes them

- **R1:** A new writer type maps correctly but still cannot receive sections from a normal run. Remove this with producer coverage and a real producer-to-prep artifact handoff. Do not count a hand-created happy-case wireframe as proof of producer coverage.
- **R2:** Two CUSTOM pages receive the same sections through a TYPE-key overwrite. Remove this with the exact route join. Prove two pages with different section sequences retain their own ordered IDs, including one nested route.
- **R3:** A generic outline invents a listing or service claims. Remove this with page-specific upstream section selection and the existing source traceability rules. Canonical listings still belong to composition `dataSource`; the writer supplies editorial copy only.
- **R4:** A missing page-specific file is mistaken for a valid wireframe directory. Remove this with a named per-page refusal before publication. Also prove an ambiguous binding refuses rather than choosing a file.
- **R5:** The display-title binding quietly uses SEO or a slug. Remove this by capturing a case where Page Name, SEO title and route differ, then checking the emitted field and H1 against the IA display name.
- **R6:** The earlier one-happy-recapture proof is presented as proving this new upstream behavior. The lock predates this producer change. Add the smallest fresh recorded wireframe-producer interaction under a covering grant, feed its real artifacts into the locked happy prep/writer recapture, and replay through existing checks. Use existing capture machinery. If that machinery cannot exercise the added stage, settle the prerequisite before opening implementation.

### Question the fork does not ask

**Q2:** Will this chart include the wireframe producer's coverage and route binding, or establish them as a prerequisite? They are required for a normal pipeline run to supply the chosen inputs. Lock the ownership and proof before claiming that the new writing unit is ready to implement.

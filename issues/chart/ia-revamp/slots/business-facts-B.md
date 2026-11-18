# Business facts: blind notes, slot B

Framework evidence below is first-party implementation or contract, inspected 2026-11-15. External source dates are access dates where publication dates are unavailable. No paid API calls made.

## Q1. Source of secondary GBP categories

### Pick, reason and cost

Have the operator copy the primary and complete secondary category list for each location from that location's GBP owner dashboard and record its source and confirmation date. Record a confirmed empty list separately from unknown. An owner view gives the actual category labels needed for the word-for-word H2 lock. Cost: manual work and access to each profile. The existing pattern is operator-supplied sourced facts in `.claude/skills/admin-add-business-records/SKILL.md`, Purpose and Step 2: Create Missing Records; note its create-only boundary in Q2.

### Rejected options

- Public Maps extraction as the sole authority: Sterling Sky reports GMB Everywhere shows categories on a Maps listing, but this was not tested against the fixture's owner dashboard and the dashboard/display labels may differ. Use it as a proposal for operator confirmation, not proof of an empty list or the required exact owner label. Existing technical pattern for a GMB Everywhere or PlePer connector under `.claude/` has not been established; none is proposed.
- DataForSEO alone: the provided P8 proof returned `additional_categories: null` twice, which does not distinguish unavailable from genuinely empty. Existing pattern is `integrations/dataforseo` business-info named in the brief, but a null value cannot establish the list. Do not make an additional paid call without a specific test that can change the decision.
- Model inference: no framework pattern authorizes guessed client facts. `.claude/skills/admin-add-business-records/SKILL.md`, Constraints, forbids inventing them.

### Evidence

- Practitioner tier: Sterling Sky, an established local SEO agency, [How to Choose the BEST Category](https://www.sterlingsky.ca/category-google-business-profile/), accessed 2026-11-15, says its team uses PlePer in Maps and that GMB Everywhere displays all categories used by a listing. The same article notes display and dashboard names can differ. This supports public retrieval as a candidate, not completeness or freshness on every profile.
- Practitioner tier: Joy Hawkins, Sterling Sky, [How to See What Categories a Google Places Listing is Using](https://www.sterlingsky.ca/see-categories-google-places-listing-using/), published 2014, accessed 2026-11-15, describes an older public-listing method and its limitations. Its age means it is not proof the old method still works.
- Primary tier: Google, [Manage your business category](https://support.google.com/business/answer/7249669?co=GENIE.Platform%3DDesktop&hl=en), accessed 2026-11-15, describes the owner profile's category edit view. Google [Business Information API location data](https://developers.google.com/my-business/content/location-data), accessed 2026-11-15, identifies primary and additional categories in managed location data; its API is an alternative requiring account access and an integration not established in the framework, not a recommended new connector.
- First-party fixture: `locations/buffalo-ny/info.md`, Facts, has the GBP share link but no category or place ID. P8 in the brief reports two null responses and explicitly cannot establish whether secondary categories exist.

### Pitfalls and removal

- Mistake unavailable data for no categories: require explicit confirmed `[]`; missing means stop for the affected location. `.claude/skills/arch-create-ia/SKILL.md`, Step 1: Input Validation, already halts on missing required input.
- Wrong branch or outdated label: tie source and date to each location and check against its own record, not a business-wide category list. The page-plan Taken decision requires its lock-label comparison.

### Question not asked

If operator access to the owner dashboard is unavailable, is a publicly retrieved category list that the operator approves sufficient, or must IA wait for dashboard verification?

## Q2. Business record form

### Pick, reason and cost

Use a separate structured Markdown record with YAML frontmatter for each location's GBP facts and an equivalent structured service-decision record under the business folder. Keep the existing human-readable location and service facts as they are; make the new records the single authority for these new fields, with source and confirmation date. For each location store place ID, primary category and explicit secondary list; for each service store its operator-confirmed page/call decision. Compare the plan's labels to those structured values. Cost: record paths and fields must be declared and created, and the checker and discovery inputs need extension. This preserves existing files and enables mechanical comparison without scraping prose.

Existing patterns: `.claude/skills/write-research-voc/libraries/local-facts.md`, Facts file format, uses YAML frontmatter as the record and includes source paths and dates; `.claude/skills/write-content/scripts/check-purchase-facts.ts`, `recordFacts` and `diffLines`, compares frontmatter to a YAML artifact. `.claude/skills/admin-add-business-records/SKILL.md`, Step 2, accepts supplied `content` and creates declared missing files. The new fields and comparison are adaptations, not existing GBP contracts.

### Rejected options

- Append structured frontmatter to the existing location/service files: reuses frontmatter and comparison patterns above, but the inspected writer is create-only and halts for an existing file. The Buffalo fixture already has these files; assuming the skill can edit them would violate its explicit contract. A separately authorized existing-file update path was not established.
- `## Facts` prose alone: reuses `.claude/skills/admin-add-business-records/SKILL.md`, Step 2, and matches existing fixture records, but a script comparing exact category values would need an additional reliable parsing convention. No current parser for these category bullets was established.
- YAML copied into the page plan as the source: reuses page-plan YAML but breaks S4's business-folder authority and duplicates the data that the plan must check.

### Evidence

- `.claude/skills/admin-add-business-records/SKILL.md`, Purpose, Step 1 and Constraints: writes only declared paths, create-only, never in a checkpoint stop. `.claude/skills/_shared/business-data-discovery.md`, Discovery Algorithm, does not list location/service records in its structural table. IA must be explicitly taught the chosen paths rather than assume discovery already covers them.
- Buffalo fixture `locations/buffalo-ny/info.md`, Facts, and `services/ants.md`, Facts, are already sourced prose. `services/categories.md`, Facts, lists services and also labels a grouping as an unconfirmed proposal; neither proves a commercial page decision.

### Pitfalls and removal

- Duplicated or conflicting authority: store each new fact once, point to it from IA, and keep provenance in the record. No duplicate YAML-plus-prose value maintained by hand.
- Empty versus unconfirmed and malformed data: make confirmed empty lists valid and absent/unconfirmed values blocking. Compare the precise per-location list to the page plan using the existing frontmatter comparison pattern, adapted to category labels.
- Existing record updates and changed approvals: `admin-add-business-records` cannot overwrite or run during a checkpoint. Choose and verify an authorized update workflow before promising refresh or a second run; do not silently create a conflicting replacement record.

### Question not asked

Which existing authorized workflow updates a previously created business fact when the owner changes GBP categories or reverses a service decision? The inspected create-only skill does not do so.

## Q3. Service page decisions

### Pick, reason and cost

The operator confirms wanted and unwanted services during the existing info-gathering checkpoint, before IA runs. Save those confirmed decisions in the structured business record. IA may propose candidates from the supplied service inventory, but must halt for unconfirmed decisions rather than infer margin or invent approval. Cost: one upfront review and an explicit decision for each candidate; page planning cannot complete until the record is supplied. Existing patterns: `.claude/workspaces/website/blueprints/local-business-website.md`, User Checkpoints and Phase 2, already place info gathering before IA, while `.claude/skills/arch-create-ia/SKILL.md`, Step 1: Input Validation, halts for missing inputs. Use the IA checkpoint to review the resulting site structure, not as a substitute for the upstream confirmation.

### Rejected option

First approve the list at the IA checkpoint: reuses the existing IA checkpoint in `.claude/workspaces/website/blueprints/local-business-website.md`, Phase 2 and User Checkpoints, but it occurs after IA produces its structure. Unapproved decisions cannot simultaneously be authoritative input for that output, and `.claude/skills/admin-add-business-records/SKILL.md`, Purpose, expressly disallows dispatch under a checkpoint stop. If corrections arise there, the authorized record-update and rerun path must be settled before wireframing.

### Evidence

- `.claude/workspaces/website/blueprints/local-business-website.md`, User Checkpoints: info gathering confirms business info first; IA checkpoint approves the structure before wireframing.
- Buffalo `services/categories.md`, Facts, shows offered services and a marked proposal, but contains no page or call preference. Service existence and an old URL do not establish current commercial priority.

### Pitfalls and removal

- Missing candidate silently treated as unwanted: distinguish unconfirmed from an explicit no and stop for review. A complete operator-reviewed candidate list is needed, not just decisions for services the model happened to select.
- Existing live service pages: a decision against new calls does not itself decide deletion or redirects. Surface the existing URL in IA review and resolve treatment explicitly; `.claude/skills/arch-create-ia/kit/contracts.md`, URL Rule, distinguishes kept live URLs from new URLs.
- One decision for all locations may be wrong: confirm whether service availability and commercial preference vary by location before applying it across locations.

### Question not asked

Does “no page and calls” apply to each service across the whole business or can it differ by branch, and how should already-live pages be handled when a service is declined?

## Addendum after note 1

The new proofs change Q1: DataForSEO can return secondary categories, so start with its existing `business-info` command as the proposal source. It returned nine secondary categories for each of two other businesses and `Service establishment` for Sanborn. Withdraw the earlier implication that the endpoint is generally unable to supply them. The operator still confirms the listing and category labels, including whether a null represents a genuinely empty list. P8 and the new proof do not establish that Buffalo and Niagara Falls actually have no secondaries, or that `Service establishment` is meaningless; an API null cannot prove either.

Best low-parts combination: for every location with a confirmed place ID, call `business-info` with `keyword: "place_id:<id>"` and the appropriate location and language fields. Where an ID is missing, use the existing command with a location-specific name query, then verify the returned name, address, share link and place ID against that location before accepting its result. Stop for an unambiguous ID if the match cannot be established. Read the primary category, returned secondary categories, place ID and other supplied listing facts from the raw response, then present them for operator confirmation. Do not assume a name search discovers all branches or that it can safely select among same-name offices. Services still need the business record and operator decision: the new proofs report `services: null` on all calls.

Pattern: `integrations/dataforseo/README.md`, Commands, and `integrations/dataforseo/commands/business-info.ts`, `businessInfo` and `ALLOWED_FIELDS`, already implement this exact endpoint, task fields, capped paid batches and saved responses. Three successful branch tasks at the proof's $0.0054 each total $0.0162, excluding any additional identification or retries; actual costs must come from the manifest. No extra call was made here. If the IDs are already verified, one task per branch is sufficient for this approach.

Alternative: one Business Listings search found all three Buffalo offices for $0.013 in the proof, slightly less than three `business-info` tasks, but the current `integrations/dataforseo/README.md`, Commands, has no Business Listings or Maps SERP command. Adding either would reuse the existing `business-info` thin-command/`runPaidBatch` pattern, but is additional code, and a single search must not be assumed exhaustive for every multi-location business. A separate `business-info` confirmation per discovered ID would raise the observed three-branch total to $0.0292 before retries. The Maps endpoint likewise has no existing command and one endpoint returned a primary category that differed from `business-info`; do not combine them silently or infer the owner dashboard's exact wording. The operator's dashboard confirmation resolves source disagreement before the exact-label lock is written.

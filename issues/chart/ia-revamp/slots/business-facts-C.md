# Business facts: blind notes, slot C

Scope read: intake, fork Question and Carries (including proof P8), signposts, merged map I2 and I8, page-plan Taken, the Buffalo fixture records, and the framework files named below. No paid API call made.

## Q1. Source of each location's secondary GBP categories

### Pick

The operator copies them from the client's GBP owner dashboard, per location, into the business record, with source and date. This is a human step, like the client setting each GBP website URL (merged map H1). Nothing in framework code fetches secondary categories.

Two aids are allowed around that copy, neither of them canonical:

- `integrations/dataforseo/commands/business-info.ts` (`business_data/google/my_business_info/live`) fills `place_id`, `cid` and primary category per office. P8 proves those fields. It does not fill secondaries.
- The public Maps page carries the full category list in its page data, so the operator can read the same list off the live listing with a browser tool when dashboard access is slow. If the two disagree, the dashboard wins. The record's source line names which surface was used.

Reason: page-plan 3a makes the record the word-for-word authority for lock H2s, and S1 ranks verified client facts first and forbids inventing. The dashboard is the only source that is both authoritative (it is what Google has on file, editable by the owner) and free of a new mechanism. The cost is one manual copy per location per client, at info-gathering, plus staleness: categories change, and the record is a dated snapshot (see pitfalls).

Outside research, practitioners first. BrightLocal's Claire Carlile (named local SEO author and GBP product expert) states the primary category is visible in the local pack, one primary plus up to nine secondary categories can be selected, and does not claim secondaries are displayed anywhere public (2022-05-05). Sterling Sky's Joy Hawkins, who runs a local SEO agency and tests GBP changes first-hand, confirms up to 10 categories per profile with ranking effect from added categories (2025-08-12). Liz Eisworth of SangFroid Web, a local SEO practice, documents the retrieval method practitioners actually use for competitor categories: in Google Maps page source, the category array begins with the primary and each following entry is a secondary category (2023-12-01). GMB Everywhere's product page (vendor, not practitioner) sells exactly that extraction: primary and all secondary categories displayed beside any Maps profile, free. They agree secondaries are not shown in the public UI but are present in Maps page data. Nobody above claims an official public API returns them, and Google's own Business Information API returns a `categories` object only for managed locations behind OAuth 2.0 and project approval, stating these "aren't public APIs" (Google developer docs, read 2026-11-15). Synthesis: publicly displayed, no. Publicly extractable from Maps page data, yes, by hand or extension. Owner-authoritative, dashboard and owner API only. For our own clients the dashboard is available, so the extractable copy is a convenience, never the authority.

### Rejected options

- O1 DataForSEO as the secondary-category source. Pattern reused: `integrations/dataforseo/commands/business-info.ts` and its runPaidBatch cost guard. Rejected on P8 evidence: `additional_categories: null` on two claimed listings, one fetched by `place_id:` keyword. More calls would only re-prove primary facts. Named call not made: 2 further `business-info` tasks for the Niagara Falls and Sanborn offices at $0.0054 each per P8 pricing ($0.0108 total), which would prove their `place_id` and primary category, not secondaries.
- O2 Google Business Information API (owner OAuth). Existing framework pattern: none. `integrations/` commands authenticate with env login and password (`integrations/dataforseo/config.yaml`); there is no Google OAuth integration. Cost is project approval, per-client consent and token custody to retrieve at most nine short strings per location that a person can copy in one minute. New mechanism, rejected under the operator rule.
- O3 Scripted extraction from Maps page data. Existing framework pattern: none. `integrations/dataforseo/commands/` holds serp, content-parsing, business-info, locations and doctor, no Maps page scraper. The category array is undocumented page internals. Fine as an operator's browser aid, rejected as framework code.
- O4 Model infers the categories. Forbidden by S1, and 3a would then check H2s word for word against a guess.

### Evidence

- E1 `operator`, 2026-11-15: fork Carries, proof P8. Two claimed listings return primary `category`, `place_id`, `cid`, and null `additional_categories`, `category_ids`, `services`, at $0.0054 per task.
- E2 `practitioner`: Claire Carlile, BrightLocal, "Google Business Profile Categories", 2022-05-05, https://www.brightlocal.com/learn/google-business-profile-categories/ — primary visible in the local pack; one primary and up to nine secondary categories.
- E3 `practitioner`: Joy Hawkins, Sterling Sky, "How Many Categories Does Your Google Business Profile Need?", 2025-08-12, https://www.sterlingsky.ca/google-business-profile-categories/ — up to 10 categories per profile, added categories changed rankings in client work.
- E4 `practitioner`: Liz Eisworth, SangFroid Web, "How To Find Competitors' Google Business Profile Categories", 2023-12-01, https://www.sangfroidwebdesign.com/google-my-business/find-competitors-google-business-profile-categories/ — Maps page source holds `["Primary Category", ...]`, following entries are the secondaries.
- E5 `better-than-training`: GMB Everywhere features page, read 2026-11-15, https://gmbeverywhere.com/ — "primary and secondary categories display automatically" for any Maps business. Vendor claim, used only to confirm the extraction is productised.
- E6 `better-than-training`: Google Business Profile APIs docs, read 2026-11-15, https://developers.google.com/my-business/content/basic-setup and the Business Information `locations` reference — project approval plus OAuth 2.0 required, "protected, non-public data", Location resource carries a `categories` object. Owner-scope only.
- E7 `better-than-training`, inspected 2026-11-15: `integrations/dataforseo/commands/business-info.ts`, `ALLOWED_FIELDS` — keyword and location inputs only, no field requests secondaries specially.

### Pitfalls

- P1 Dashboard and Maps extraction disagree (pending edits, Google-side changes). Removed by: dashboard wins, source and date recorded per location, so a mismatch found later names its own provenance.
- P2 The record goes stale. Google renames and removes categories over time (Sterling Sky maintains a category-changes tracker) and clients edit profiles. Removed by: `retrieved` date in the record, and a stated recheck point before wireframing locks are consumed. Who rechecks monthly-SEO changes after launch is Q-A below.
- P3 "No secondaries recorded" is ambiguous: business has none, or nobody copied yet. Removed by Q2's form: an empty list means confirmed none, an absent block means not recorded, and IA halts only on the absent block.
- P4 The dashboard shows category display names in the account's language and casing, and 3a compares word for word. Removed by: copy verbatim, no model cleanup, same rule as `admin-add-business-records` Step 2 ("write it verbatim") for supplied content.

### Questions the fork does not ask

- Q-A Who re-verifies categories when they change after the record is written (client edits, Google renames), and at which phase? The locks are checked against the record, so a silently stale record passes every gate while the H2 no longer matches the live GBP.
- Q-B What is the source when the business has no GBP yet (new location, pre-launch client)? Then the flow inverts: the record holds the categories the operator intends to set, and someone must confirm they were actually set. The fork assumes a live listing per location.

## Q2. Where and in what form the GBP facts live

### Pick

A YAML frontmatter block in the files that already exist, and the frontmatter is the machine record:

- In each `locations/<slug>/info.md`: a `gbp:` block holding `place_id`, `primary_category`, `secondary_categories` (list of exact strings, dashboard order, `[]` for confirmed none), `source`, `retrieved`. The existing `## Facts` bullets stay the human record and do not restate the category list. The GBP share link already in Facts is not duplicated into frontmatter.
- In each `services/<service>.md`: a block holding `service_page: wanted | not_wanted`, `source`, `confirmed_at`. Absent block means undecided (Q3).

Reason: the page-plan check must read categories by script, and the framework already has exactly one pattern for a script comparing a downstream block to a business record: `write-content/scripts/check-purchase-facts.ts`, `recordFacts`, which splits record frontmatter with `splitFrontmatter` and loads it with `js-yaml` CORE_SCHEMA, then deep-equals against the spec block, exiting 0, 1 with one line per differing key, 2 on bad input. The page-plan lock check is the same shape: plan locks versus record `secondary_categories`. "YAML frontmatter is the record" is also the literal rule of `write-research-voc/libraries/local-facts.md`, Facts file format, with `scripts/check-local-facts.ts` parsing typed frontmatter the same way. Confirmation fields (`source`, `confirmed_at`) copy the privacy/consent record shape documented in `_shared/business-data-discovery.md`, Discovery Algorithm.

Prose Facts bullets are the wrong form for these specific facts. A script reading `- Secondary categories: A, B (source: ...)` needs a new line parser, category names contain commas rarely but source text always does, and word-for-word comparison (3a) against parsed prose is fragile. Facts format stays for human facts. The create-only writer, `admin-add-business-records` Step 2, can still create these files for a new client: an item supplying `content` is written verbatim, frontmatter included.

Cost: two block shapes to document (one home: `arch-create-ia/kit/contracts.md` or the business-records skill, not both), `_shared/business-data-discovery.md` needs rows for `locations/<slug>/info.md` and `services/*.md` (today its table has neither, so IA finds them only by semantic discovery), and the first fill for Buffalo is an edit to existing files, which no current skill performs (P5).

### Rejected options

- O5 Categories and marks as `## Facts` bullets only. Pattern reused: `admin-add-business-records` Step 2 standard layout, and the Buffalo records as they stand. Rejected because no existing script parses Facts bullets, so the 3a check would need a new prose parser, and an empty secondary list cannot be stated in a bullet that a script can distinguish from a missing bullet.
- O6 One standalone YAML file for all GBP facts (for example `business/gbp.yaml`). Pattern reused: `legal/privacy-context.yaml` in `_shared/business-data-discovery.md`, and Buffalo's `integrations/*.yaml` files. Rejected because it splits each location's facts across two homes (info.md for address and hours, gbp.yaml for categories), and the per-service mark would sit away from the service record that write-content already reads. It is the fallback if P5 blocks frontmatter edits, since create-only writing admits a new file.
- O7 One central marks list in `services/categories.md` frontmatter instead of per-service blocks. Pattern reused: same frontmatter pattern, one file. Rejected: `categories.md` in the fixture is a grouping document whose own Facts bullet already warns one grouping is "not from the client". The per-product-record precedent (`check-purchase-facts.ts` reads one record per product) puts a service's mark in that service's file, where a missing file and a missing mark are the same visible gap.

### Evidence

- E8 `better-than-training`, inspected 2026-11-15: Buffalo fixture `locations/{buffalo-ny,niagara-falls-ny,sanborn-ny}/info.md`, `## Facts` — GBP share link present, no `place_id`, no categories, no frontmatter in any record file.
- E9 `better-than-training`, inspected 2026-11-15: `write-content/scripts/check-purchase-facts.ts`, header contract, `recordFacts`, `specFacts`, `deepEqual` — the standing script pattern for record-versus-downstream-block equality.
- E10 `better-than-training`, inspected 2026-11-15: `write-research-voc/libraries/local-facts.md`, Facts file format ("YAML frontmatter is the record"), and `write-research-voc/scripts/check-local-facts.ts`, typed frontmatter parse with named failure codes.
- E11 `better-than-training`, inspected 2026-11-15: `admin-add-business-records/SKILL.md`, Purpose and Steps 1-2 — create-only, existing target halts with `BUSINESS_RECORD_EXISTS`, supplied `content` written verbatim, never Edit.
- E12 `better-than-training`, inspected 2026-11-15: `_shared/business-data-discovery.md`, Discovery Algorithm table — no `locations/` or `services/` structural rows; Fallback Chain says proceed without data and do not HALT, which is the opposite of what lock-building needs.
- E13 `better-than-training`, inspected 2026-11-15: Buffalo fixture `services/` holds both `rodents.md` and `mice.md` plus `rats.md`, and `services/categories.md` lists "Rodents (Mice, Rats)" as one treated pest group. Service identity is not one file per page candidate.

### Pitfalls

- P5 No existing skill edits an existing business record (E11), so adding frontmatter to Buffalo's three `info.md` and twelve service files has no sanctioned writer today. Removed by: the leaf names the writer explicitly. My position: the first fill is the operator's own edit at info-gathering, in the same sitting as the Q1 dashboard copy, because Q1 is already a human step; skill writes stay create-only for new clients. If the write gate refuses operator edits in that folder, fall back to O6 new files, which create-only admits.
- P6 The plan check needs to know which record pairs with which `gbp_landing_page`. Nothing keys them: the plan is keyed by route, the record by location folder, and the homepage of a single-location business has route `/`. Removed by the `check-purchase-facts.ts` invocation shape: the check takes the two files as arguments (`<spec.yaml> <record.md>` there, page plan plus `locations/<slug>/info.md` here), so IA supplies the pairing per landing page instead of a script guessing slug-to-route rules.
- P7 Frontmatter and a Facts bullet both stating categories would drift. Removed by: frontmatter only. The Facts section gains no category bullet; `local-facts.md` body-summary precedent is deliberately not copied for these fields.
- P8 Discovery currently tolerates missing business data (E12), so an IA run could silently proceed with no locks. Removed by: IA treats an absent `gbp:` block on a location it is making a `gbp_landing_page` as missing input (Q3's halt), not as a discovery zero-hit.

### Questions the fork does not ask

- Q-C What updates a record when categories or marks change after creation, given the only writer skill is create-only (E11)? Post-launch monthly SEO will hit this first, not the initial build.
- Q-D Is `cid` recorded too? P8 returns it, and it builds stable Maps URLs, but nothing in the taken forks consumes it. Recording unconsumed fields is how records rot. My pick omits it; the fork never asks.

## Q3. Who decides the profit filter, and when

### Pick

The operator, recording the client's answer, before IA runs, as the per-service mark in Q2. IA builds a service page only for `wanted` services and halts on any service record with no mark, naming the unmarked services. The model may enumerate the candidate list (from service records, the old site, GBP services where present) for the operator to mark, but enumeration is not a decision.

Reason: margins and nuisance value are client-only facts (S4: written once in the business folder, read by IA and wireframing). The blueprint gives this a home: `local-business-website.md` runs `info-gathering` (manual, user) before `information-architecture`, and Q1's dashboard copy happens in that same sitting. The halt reuses the existing input gate: `arch-create-ia/SKILL.md` startup validation, "If STILL MISSING after search: `HALT: MISSING_INPUT: [list]`". A halt before tree-building costs one restart; the whole downstream chain (S2 scrapes, wireframes, keyword ownership) never sees an undecided service. The existing IA checkpoint stays as what it is, post-phase approval of the finished tree, where the operator can still flip a mark and rerun through the targeted route.

Cost: one marking pass per client before the first IA run, and IA cannot be run speculatively on a fresh client to "see a tree" without marks. That is the correct price; a speculative tree with unfiltered services produces keyword assignments and page counts the operator then has to unpick.

### Rejected options

- O8 IA proposes the page list and the operator approves at the IA checkpoint. Pattern reused: `.claude/workspaces/website/blueprints/local-business-website.md`, `information-architecture` phase with `checkpoint: true`, and `.claude/workflow/orchestrator/interaction-checkpoints.md`, Post-Phase Checkpoint. Rejected on timing and on knowledge. The checkpoint gate is set after the skill completes, so the tree is already built with included unwanted services (wasted keyword ownership, plan entries, serp marking) or excluded wanted ones. Approval there is a reject-and-rerun loop, not an input. And IA proposing the filter means the model guesses at margins from service names, which is exactly the client fact S1 says never to invent; a cheap service can be a wanted feeder and an expensive one unwanted for capacity reasons.
- O9 Default every offered service to `wanted` unless marked unwanted. Existing pattern: none, and it inverts the intake rule ("Never generate standalone pages for cheap, low-margin nuisance tasks"). Silence would manufacture pages, the failure the filter exists to prevent. Unmarked must mean undecided, not yes.

### Evidence

- E14 `operator`, 2026-11-14: intake Rule 2 — high-value services get pages, nuisance work does not, "confirmed with the operator during intake". Intake confirmation is the decision point the operator already named.
- E15 `better-than-training`, inspected 2026-11-15: `.claude/workspaces/website/blueprints/local-business-website.md`, phase list — `info-gathering` (manual) precedes `information-architecture` (`checkpoint: true`).
- E16 `better-than-training`, inspected 2026-11-15: `.claude/workflow/orchestrator/interaction-checkpoints.md`, Post-Phase Checkpoint sections — the hook sets `checkpoint_gate` when the skill completes; the gate approves or stops a finished phase.
- E17 `better-than-training`, inspected 2026-11-15: `arch-create-ia/SKILL.md`, startup and handoff validation — `HALT: MISSING_INPUT` after search is the standing refusal for absent required facts.
- E18 `better-than-training`, inspected 2026-11-15: Buffalo `locations/buffalo-ny/services.md` — "All pests are treated from every location" (12 pests). Offered is recorded; wanted-for-pages is recorded nowhere. The two are different facts (P10).

### Pitfalls

- P9 The halt only sees services that have a record file. A service the client offers with no `services/<x>.md` is invisible, so "no unmarked services" can be falsely complete. Removed by: IA enumerates candidates from at least the service records plus the treated list in `services/categories.md`, and the halt message lists what it enumerated from. In the fixture those two disagree in shape (E13: rodents as one group versus three files), so enumeration needs a stated canonical list — Q-E.
- P10 "Wants a page", "wants calls" and "offers it" are three different facts and the fork's Q2 wording merges the first two. A client can offer drain unclogging, refuse a page for it, and still take the call from the landing page. S1 also needs offered-versus-not for section inclusion. Removed by: `service_page` marks the page decision only; offered comes from the treated/service records; no mark here claims anything about calls. If a client wants calls without a page, that is Q-F.
- P11 Marks recorded once can be wrong for one location (a branch lacks the equipment or licence for a service). The fixture says all locations treat all pests (E18), but nothing in the mark's shape allows a per-location difference. Removed by: not removed in this fork. Named as Q-G; adding per-location marks now would invent structure no client has needed yet.

### Questions the fork does not ask

- Q-E What is the canonical service list IA enumerates against: `services/*.md` files, the treated list in `services/categories.md`, GBP services, or the old site's service pages? The fixture gives three different-shaped answers (E13, E18), and the halt is only as complete as this list.
- Q-F Can a service be "no page, but yes calls and yes a landing-page mention"? Intake Rule 2 bans the page and the unwanted call together, but a feeder service breaks that pairing. If yes, wireframing needs to know, and one boolean mark cannot say it.
- Q-G Is the wanted mark ever per location, using `locations/<slug>/services.md`, which already exists per location in the fixture? The fork asks only for a per-service mark.

## Addendum after note 1

Note 1 (A's proofs, 2026-11-15) kills E1's reading: `my_business_info/live` does return `additional_categories` when a listing has them (Sanborn: ["Service establishment"]; a Chicago dentist and a Denver roofer: 9 each). Buffalo and Niagara Falls returning null most likely means none set. Changes to my positions:

### Q1 pick changes: API proposes, operator confirms

Secondary categories now come from DataForSEO as a proposal, recorded only after operator confirmation. That is signpost S4's original shape (agent proposes from GBP data, operator approves). Confirmation is not ceremony: note 1 shows one primary category differing by endpoint (Maps SERP "Dentist" versus `my_business_info` "Dental clinic"), and 3a compares lock H2s word for word, so the operator confirms the strings against the dashboard once, at the same info-gathering sitting. After confirmation the record stays the authority and the dashboard remains the tie-breaker (P1 unchanged). O1 (DataForSEO as source) is un-rejected for retrieval and still rejected as unconfirmed authority. O2, O3, O4 rejections stand. `services` was null on every call in note 1, so GBP services remain unretrievable this way: my Q3 enumeration list loses "GBP services where present" and stands on service records plus old site only.

P2 and Q-A improve but do not close: a refresh is now one `business-info` call per recorded `place_id`, diffed against the record. Who runs it, when, and who confirms a diff is still unasked.

### Best DataForSEO combination: existing commands only, one call per location

1. Free `locations --country us` (already saved once) gives each office town's `location_code`.
2. One `business-info` batch: one task per location, `keyword: "<business name> <city>"` with that town's `location_code` on first fill, and `keyword: "place_id:<id>"` on every refresh. A single call returns `place_id`, `cid`, primary category, `additional_categories`, address and phone. Cost $0.0054 per location at P8 pricing ($0.0162 for Buffalo's three offices), one `--max-cost` cap for the batch.
3. The run's raw answers stay in the integration out dir per `integrations/dataforseo/README.md`, Paid commands paragraph (fingerprinted answer files reused at $0), so a repeat proposal costs nothing until a task changes.

New parts needed: none. `integrations/dataforseo/commands/business-info.ts` `ALLOWED_FIELDS` already admits keyword, location_code and language_code, and `index.ts` plus `config.yaml` already register `business-info` and `locations`. IA needs from the listing exactly: place_id, primary, secondaries, and name/address/phone only as an identity check against the existing Facts before trusting a name-search hit (a same-name business in the same town is the failure mode; mismatch stops and the operator supplies the place_id).

Rejected combos:

- New `business-listings-search` command (`business_data/business_listings/search/live`). Note 1: all three offices in one $0.013 call. It saves roughly $0.003 per three-office client and can discover offices the operator never listed. IA does not need office discovery; the records already enumerate locations. A new command (fields set, registration in `index.ts` and `config.yaml`) for a $0.003 saving fails the fewest-new-parts test.
- New Google Maps SERP command (`serp/google/maps/live/advanced`, $0.002 at depth 20). Cheapest per call and note 1 shows 64 of 102 listings carry secondaries, but `integrations/dataforseo/commands/serp.ts` hardcodes the organic endpoint, so this is a new command; it fetches 20 competitors to answer a one-listing question; and its category strings are the endpoint that disagreed on the primary. For word-for-word locks, one canonical endpoint wins: `my_business_info`.

One unresolved point note 1 creates: whether `my_business_info` category strings always match dashboard display names word for word is proven only against itself. The first client's operator confirmation is the proof; if a string differs there, the dashboard string goes in the record and the API becomes discovery-only.

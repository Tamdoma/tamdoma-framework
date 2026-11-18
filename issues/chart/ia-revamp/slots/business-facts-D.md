# Fork notes: business-facts, slot D

2026-11-15. Blind notes. Note 1 is folded in. I made no paid call and opened no `.env`.

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/` unless stated. "Fixture" is the Buffalo Exterminators business folder named in the fork Carries.

Evidence tiers used here: T1 = a run proof. T2 = a file or web page inspected by me or my reader agent, with the cited section spot-checked by me where a pick depends on it. T3 = inference, or a search summary I did not fetch.

## Q1. Where do each location's secondary GBP categories come from?

### Pick: O1a, the existing `business-info` command, one task per office, confirmed by the operator

- Source: `bun run integration dataforseo business-info`, which calls `business_data/google/my_business_info/live`. It returns `category`, `additional_categories`, `place_id`, `cid` and `address` in one answer.
- When and who: during `info-gathering`. The operator runs it or asks the main-session agent to. The answer is copied into the record of Q2, and the operator confirms it.
- Reason: the fork premise P8 is corrected. The endpoint returns secondaries when the profile has them. Copying by hand is slower and error-prone, and lock H2 text is compared word for word.
- Cost: $0.0054 per office per read. No new command. One sentence added to the blueprint Phase 1 action list and to the Phase 0 tree.
- Pattern reused:
  - `workspaces/website/blueprints/local-business-website.md`, Phase 1: "The operator populates the files, or asks the agent in the main session to fill them".
  - `hooks/validation/business-write-gate.ts`, allow reason `info-gathering`.
  - `integrations/dataforseo/README.md`, Commands, `business-info`.
- Fallback inside the same pick: when the API returns no listing or the operator disputes the answer, the operator types the categories from the owner dashboard into the same record with `source: owner dashboard`. Same file, same check.

### Rejected

- O1b. Operator copies from the owner dashboard as the main path. Kept only as the fallback. It needs client account access for every office and a hand copy of exact strings. Pattern: same as O1a.
- O1c. Model infers the categories. Forbidden by S1, and `admin-add-business-records/SKILL.md` Step 2 says "Never invent facts beyond the supplied set."
- O1d. Google Business Information API (`categories.additionalCategories[]`). It needs OAuth access to the client's account. No integration exists for it. Pattern: none exists.
- O1e. Chrome extensions or view-source on the listing. Not scriptable, and the on-page methods broke over time. Pattern: none exists.
- O1f. IA itself calls the integration and writes the record through `produces`. IA would then write the fact that its own check compares against, with no operator confirmation, and each IA run would be slower. The pattern exists (`write-research-voc/libraries/local-facts.md`, draft, check, one Write), but it is the wrong owner.
- O1g. `write-research-voc` writes it at `info-gathering-research` as a third `produces` key. The pattern fits mechanically. It puts a profile fact inside a customer-quote skill and leaves it unconfirmed.

### DataForSEO combination (note 1)

Pick C1: one `business-info` batch, one task per office, zero new parts.

- C1.1 First read, no place id known: task `{keyword: "<business name> <city> <state>", location_coordinate or location_code for that office, language_code: "en"}`. The answer holds the place id and both category fields, so finding the office and reading its categories is one call.
- C1.2 Guard: the returned `address` must equal the address in `locations/<slug>/info.md`. A mismatch means the wrong listing. The operator then supplies the place id.
- C1.3 Later reads: `keyword: "place_id:<id>"`. A proved this form on the existing command.
- C1.4 All offices go in one `--input` file with one `--max-cost`. A repeated task is reused at $0 by fingerprint.
- C1.5 Use only this endpoint for labels. A found one primary that differs by endpoint (Maps "Dentist", my_business_info "Dental clinic").
- Cost on the fixture: 3 tasks, $0.0162.

Unproven part of C1: name search resolving each non-headquarters office. P8 proved it only for the Buffalo office. Proof to run: `business-info` with two tasks, Niagara Falls and Sanborn, keyword name plus city, each with its own location. Cost $0.0108. Pass = each returned address equals the record address. It proves C1.1 works for branch offices.

Fallback C2, only if that proof fails: one new command `business-listings` (`business_data/business_listings/search/live`, $0.013). A proved it returns all three offices with place ids in one call. It is one new file beside `integrations/dataforseo/commands/business-info.ts` using the same `allowedFields` contract in `shared.ts`. Then C1.3 reads the categories. I would not take the categories from this endpoint, for the C1.5 reason.

Rejected: a Maps SERP command. It is a new command, it returns competitors that IA does not need here, and its labels differ.

Other listing fields IA can use from the same answer, at no extra cost:
- `address`: the C1.2 guard.
- `cid`: a second stable id.
- `is_claimed`: an unclaimed profile cannot be fixed by the client.
- The website link on the listing: it shows which page each profile points to today, which decides the `gbp_landing_page` per office. T3: I did not see the raw answers, so the field name needs a look in A's scratch files.

Not available: `services` was null on every call. The service list keeps coming from `services/` records.

### Evidence

- T1, run by A, relayed in `slots/business-facts-note-1.md`, 2026-11-15, raw answers not seen by me: `my_business_info/live` returns secondaries (Sanborn ["Service establishment"]. Chicago dentist and Denver roofer 9 each). Buffalo and Niagara Falls offices have none. 64 of 102 Maps listings across five verticals carry secondaries.
- T2, BrightLocal, Claire Carlile (GBP Platinum Product Expert), updated October 2025, fetched 2026-11-15, https://www.brightlocal.com/learn/google-business-profile/optimization/categories: "Unfortunately, Google doesn't show these to normal users". Tools show competitor primary and secondary categories. One primary and up to nine secondary.
- T2, Whitespark, Claire Carlile, 2026-01-19, fetched 2026-11-15, https://whitespark.ca/google-business-profile-guide/categories/: a rank tracker report lists all categories competitors use.
- T2, Local Falcon, 2024-08-26, fetched 2026-11-15, https://www.localfalcon.com/blog/how-to-choose-categories-for-google-business-profile: a scan lists competitor categories.
- T2, Sterling Sky, Joy Hawkins, 2025-08-12, fetched 2026-11-15, https://www.sterlingsky.ca/google-business-profile-categories/: "use all 10 category slots".
- T2, Local Search Forum thread, 2015-2016, fetched 2026-11-15, https://localsearchforum.com/threads/how-to-see-all-the-categories-a-g-page-is-using.50076/: view-source methods stopped working (post of 2016-03-09).
- T2, DataForSEO docs, fetched 2026-11-15, https://docs.dataforseo.com/v3/business_data-google-my_business_info-live/: `additional_categories` documented. Keyword accepts `cid:` and `place_id:`. Sample cost 0.0054 USD.
- T2, Google, fetched 2026-11-15, https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations: `categories.primaryCategory`, `additionalCategories[]`, owner side only.
- T2, `integrations/dataforseo/commands/business-info.ts`, `ALLOWED_FIELDS`: `keyword`, `location_name`, `location_code`, `location_coordinate` are accepted.
- T3, search summaries only: GMB Everywhere, GMBspy and PlePer extensions show secondaries.
- Summary: secondaries are hidden in the listing UI and public to scraping tools. Practitioners read them with tools, not by hand.

### Pitfalls

- PF1.1 Wrong listing matched by name. Removed by the C1.2 address guard.
- PF1.2 Category names change with language. Removed by pinning `language_code: "en"` in every task. T3.
- PF1.3 Stale record after the client edits the profile. Removed by `retrieved_at` in the record plus a re-read by place id before a rebuild. See Q1.q3.
- PF1.4 Credentials. The runner reads the `.env` of the project it runs from (signposts N8). A client project without the two names cannot run C1. Removed by `doctor` first, which names each missing env name.
- PF1.5 Junk categories copied into H2 text. Sanborn's only secondary is "Service establishment". Not removed by any check. See F1.

### Questions the fork does not ask

- Q1.q1 What does IA do when an office has zero secondaries? See F1.
- Q1.q2 Does the operator advise the client to add secondaries before the build? Sterling Sky advises using all ten slots. A lock exists only for a category that is on the profile.
- Q1.q3 Who re-reads the profile later, and what triggers it? No refresh pattern covers an operator-confirmed record. `write-research-voc` has a `refresh` input, but it owns its file.

## Q2. Where and in what form do the GBP facts live?

### Pick: O2a, two standalone YAML files at exact paths, one per source

File 1, GBP profiles, `/.spec/shared/business/locations/gbp-profiles.yaml`:

```yaml
source: "dataforseo business_data/google/my_business_info/live"
retrieved_at: "2026-11-15"
confirmed_by: "<operator>"
confirmed_at: "YYYY-MM-DD"
locations:
  buffalo-ny:
    place_id: "..."
    cid: "..."
    primary_category: "Pest control service"
    secondary_categories: []
```

File 2, service page marks, `/.spec/shared/business/services/pages.yaml`:

```yaml
source: "operator, intake call"
confirmed_by: "<operator>"
confirmed_at: "YYYY-MM-DD"
services:
  termites: { page: false }
  bed-bugs: { page: true }
```

- Keys: `locations` keys are the `locations/` folder names. `services` keys are the `services/<slug>.md` file stems.
- Reason:
  - One exact path per file gives the handoff resolver an exact key. A folder of candidates resolves as ambiguous.
  - New files leave every existing prose record untouched. The record lane is create-only, so it can create these files on a project that is past info-gathering, and it cannot add a fact to an existing `info.md`.
  - The page-plan check already parses a YAML file (the plan), so no new parser is needed.
- Cost: two new keys in `workflow/skill-dependencies.yaml`, two lines in the blueprint Phase 0 tree, two inputs on `arch-create-ia`, and two entries in its Step 0.5 data categories. No new script. The page-plan check reads both files and fails on a missing field, so a separate record checker would duplicate it.
- Pattern reused:
  - `legal/privacy-context.yaml`: standalone YAML with `source`, `confirmed_by`, `confirmed_at`, pinned as `privacy_context_path` in the blueprint phase `inputs` (`skills/_shared/business-data-discovery.md`. `arch-create-analytics-config/subroutines/prep/load-handoff.md`, required keys).
  - `write-research-voc/libraries/local-facts.md`, "Facts file format": one file for all places, entries tied to the `locations/` folder name.
  - `workflow/skill-dependencies.yaml`, `shared_business_mode: exact`.
  - `admin-add-business-records/SKILL.md`, Step 2: `content` is written verbatim, so the lane can create YAML.

### Rejected

- O2b. `## Facts` bullets in each `locations/<slug>/info.md` and `services/<slug>.md`. No script parses `## Facts` bullets anywhere. Word-for-word labels inside prose bullets are fragile. The lane cannot edit an existing file. Pattern: the format exists, a reader does not.
- O2c. YAML frontmatter added to each `info.md` and each service file. The pattern exists (`splitFrontmatter` in `hooks/infrastructure/frontmatter-utils.ts`). It changes every existing record, the lane cannot do it, and many files have no exact dependency key.
- O2d. One file per location or per service. Same missing exact key, more files to check.
- O2e. One file for both the profiles and the marks. One key fewer. It mixes an API fact and an operator decision under a single `source` and a single confirmation, so a re-read of the profile would touch the operator's decisions.
- O2f. Markdown with frontmatter as the record at one path, like `facts/local.md`. Workable and close to O2a. I rank it second because the file would have no prose body, and the confirmation keys already have a YAML home.

### Evidence

- T2, fixture, read 2026-11-15: no primary category, secondary category, place id or cid anywhere. `locations/<slug>/info.md` has `## Facts` bullets and a `share.google` link. No frontmatter. `services/` has 12 pest files and `categories.md` with no wanted mark. Only `facts/local.md` and `voc/research.md` have frontmatter. `legal/privacy-context.yaml` exists with `source`, `confirmed_by`, `confirmed_at`.
- T2, `workflow/skill-dependencies.yaml`: keys under the business root are `business_data_path`, `business_info_path`, `privacy_context_path`, `voc_research_path`, `local_facts_path`, `integrations_record_path`. None for `services/` or `locations/`.
- T2, `workflow/orchestrator/handoff-drafting.md`: shared-business inputs resolve only with an exact contract.
- T2, `workflow/orchestrator/halt.md`, Missing Business Records: "The lane is create-only: it refuses to write a file that already exists."
- T2, `workflow/orchestrator/handoff-schema.md`, `business_paths` row: the lane may declare any exact file under the business root outside `from-client/`.
- T2, `write-content/scripts/check-purchase-facts.ts` and `write-research-voc/scripts/check-local-facts.ts`: the only script readers of business records, both on frontmatter.

### Pitfalls

- PF2.1 A YAML file inside `locations/` beside the slug folders. A reader that lists `locations/*` as folders could trip on it. Removed by checking the two skills that walk that folder before the path is fixed, or by placing the file at `facts/gbp-profiles.yaml`. T3: I did not list those readers.
- PF2.2 A slug in the YAML with no folder, or a folder with no entry. Removed by the page-plan check comparing keys to folder names and file stems.
- PF2.3 A record that parses but is unconfirmed. Removed by the check requiring `confirmed_by` and `confirmed_at`, as `load-handoff.md` requires them for the privacy record.
- PF2.4 The lane cannot update either file later. Outside `info-gathering` only the operator's own edit changes them. See Q1.q3.

### Questions the fork does not ask

- Q2.q1 How does a plan entry name its office? The check compares the locks of a `gbp_landing_page` to one office's `secondary_categories`. The Taken plan holds no location key. A single-location homepage and a branch page both need one.
- Q2.q2 How does a plan entry name its service? "No page for a `page: false` service" can only be checked by script if a SERVICE row carries the service file stem. The route's last segment is not guaranteed to equal it.
- Q2.q3 Does wireframing or SEO planning read these two files directly, or only through the plan? S4 says IA and wireframing read the business folder.

## Q3. Who decides which services get their own page, and when?

### Pick: O3a, the operator records the mark before IA, and IA halts when a mark is missing

- Flow: the operator fills `services/pages.yaml` during `info-gathering`. IA reads it. A missing file halts `MISSING_BUSINESS_DATA: service-pages`. A service file stem with no mark halts and names the stems. The orchestrator asks the operator once and re-dispatches.
- Every service gets an explicit `page: true` or `page: false`. No default. A silent default of "wanted" is today's behavior and is the failure Rule 2 removes.
- Reason:
  - Margin is a client fact. S4 puts client facts in the business folder, and intake Rule 2 says "confirmed with the operator during intake".
  - `arch-create-ia` is `context: fork` and cannot ask. `workflow/orchestrator/interaction-checkpoints.md`, Mid-Execution Question Protocol: "A `context: fork` skill never asks: it returns the item in its artifact or HALTs".
  - The mark is decided once and survives every IA rerun. Other skills can read it.
  - The answer costs no IA run. A change request at the checkpoint reruns IA, which holds 113 pages on the fixture.
- Cost: the operator answers one yes or no per service (12 on the fixture). One halt when a mark is missed. `kit/process-local.md` PLB-2 and SAB-3 change from "Each service becomes a page" to "each service marked `page: true`".
- Pattern reused:
  - `workflow/orchestrator/halt.md`, Missing Business Records, and its "Example: IA Skill Missing Service Categories".
  - `write-content/SKILL.md` Step 0.5: `MISSING_BUSINESS_DATA: <category>`.
  - `write-content/subroutines/prep/extract-unit-specs.md`, Ecommerce Purchase Facts Admission: `PURCHASE_FACT_MISSING <unit_id> <fact>: <guided question>` for a record that exists with a missing key.

### Rejected

- O3b. IA proposes the list and the operator approves at the existing checkpoint.
  - IA has no margin data, so the proposal is a guess (S1).
  - The checkpoint has no reject answer. "Changes" respawns the skill, and no text ties that to the `targeted` route.
  - The decision is recorded only inside the IA deliverable. The fixture shows this: decision D17 dropped termites and spiders and exists only in the IA.
  - Pattern: `checkpoint: true` exists (`workflow/orchestrator/interaction-checkpoints.md`, Post-Phase Checkpoint Protocol). No pattern writes an approved item back to the business folder from that checkpoint.
- O3c. A new user phase between research and IA for the marks. `actor: user` phases exist (`schemas/blueprint.schema.yaml`). It adds a phase for one question, and agent business writes open only in the phase named `info-gathering` (`hooks/validation/business-write-gate.ts`).
- O3d. Pass the marks through the handoff as an input, as the halt.md IA example does for `service_categories`. The fact then lives in a handoff and not in the business folder.

### Evidence

- T2, `arch-create-ia/SKILL.md` frontmatter: `context: fork`, tools Read, Write, Glob, Grep, Bash.
- T2, `arch-create-ia/kit/process-local.md`, PLB-2 and SAB-3: "Each service becomes a page." No step picks a subset today.
- T2, `arch-create-ia/kit/process-local.md` PLB-3 and SAB-4, `subroutines/detection/business-type.md` Ambiguous Cases: the skill text still says "Ask", which a fork skill cannot do.
- T2, `hooks/userprompt/userprompt-controls.ts`, `checkpointDecision`: answers are Approve, Review, Changes, Stop.
- T2, blueprint User Checkpoints: "After Phase 2 (IA): Approve site structure before wireframing begins". No IA-specific review items.
- T2, fixture `goals/audience.md`, `## Unknown`: "Highest-value pest services to prioritize". The fact was never collected.
- T2, `INTAKE.md`, Rule 2.

### Pitfalls

- PF3.1 A new service file added after the marks were confirmed. Removed by the check that every `services/<slug>.md` stem has a mark.
- PF3.2 The file exists and lacks one mark. The lane is create-only and cannot add it. Removed by the halt naming the stems and the operator editing the file. Agent edits are closed outside `info-gathering`.
- PF3.3 The operator marks everything `true` to get past the halt. Not removed by a script. `confirmed_by` puts a name on it.
- PF3.4 An unwanted service that is a GBP secondary category. The lock stays on the landing page with no service page under it. Needs a rule. See Q3.q2.

### Questions the fork does not ask

- Q3.q1 What happens to a `page: false` service on the site? Options are a line on a parent page, or no mention at all.
- Q3.q2 Which wins when a `page: false` service matches a secondary category, the lock or the mark?
- Q3.q3 Is the mark per business or per office? The fixture has `locations/<slug>/services.md` per office.
- Q3.q4 Do the IA "Ask" steps (PLB-3, SAB-4, business type) move to the same halt pattern in this chart? They cannot run as written.

## Findings across the three questions

- F1. The fixture cannot exercise the Taken lock path. Buffalo and Niagara Falls have zero secondaries, so those landing pages get zero locks. Sanborn's one lock would read "Service establishment" as an H2. The Taken check refuses an upward link "whose lock key is not one of that parent's locks", so every service page under a lock-less office needs the no-lock form of the link spelled out. A second fixture with real secondaries, or a synthetic record, is needed to prove locks.
- F2. The check needs two join keys the Taken plan does not hold: office (Q2.q1) and service (Q2.q2).
- F3. `services` is null from the API on every call. Nothing outside the business records can list a client's services.
- F4. The fixture's `info.md` files hold a `share.google` link and no place id. C1.1 or the operator must supply the id once.

## Positions in one place

- Q1: O1a. Existing `business-info`, one task per office, run in `info-gathering`, operator confirms. Combination C1, with one $0.0108 proof still to run.
- Q2: O2a. Two standalone YAML files at exact paths, keyed by folder name and file stem.
- Q3: O3a. Operator marks every service before IA. IA halts on a missing mark.

# Territory map, slot B: local-landing-services (#936)

Tiers: `agent` = a Haiku reader quoted the line on main, not re-checked by me. `read` = I ran or read it. `memory` = my recall, unverified. Paths are under `.claude/` unless noted. `X` = `skills/arch-extract-competition-data`, `IA` = `skills/arch-create-ia`, `WF` = `skills/arch-create-wireframe`, `KW` = `skills/arch-research-keywords`.

Nothing from the decision exists on main (signposts-B M2). The decision's item 5 is record context only.

## 1. What exists and the smallest change

### Item 1, mobile reads
- E1. The reads use only six claude-in-chrome tools. No emulation, width or user-agent value exists anywhere in the skill (`X/scripts/serp-js.ts:14-21`, `X/scripts/competition-reads.ts:90-120`, agent).
- E2. The raw page line is the only open shape: `RAW_SHAPE = openObject({ r, f? })` (`competition-reads.ts:119-120`, agent). Saved read, plan and report shapes are closed and a test refuses unknown keys (`hooks/tests/ia-spine.test.ts:2748`, agent).
- E3. `save-page.ts:48` joins `pages: [first.results, second.results]` with no cross-page dedupe. Positions are `at * 10 + index + 1` (`competition-reads.ts:379`, agent).
- E4. Three texts forbid the change today: `agents/arch-competition-reader/agent.md:23` "Never use proxies or change browser settings", `workflow/orchestrator.md:76` "never spoof a browser User-Agent", `X/subroutines/search/read-google.md:26` (agent).
- Smallest change:
  - `serp-js.ts` script 1 also returns `w: document.documentElement.clientWidth`.
  - `save-page.ts` refuses with a new `NOT_MOBILE` code when `w` is missing or over 500, and drops page-2 results whose host and path are on page 1.
  - The saved read shape stays unchanged, so recorded reads stay valid.
  - Two helper scripts set and hold the emulation (fork K1).
  - The four texts name the helper as the one exception.

### Item 2, services section
- E5. Marks: `MARK_CLASSES = ['competitor','directory','marketplace','article','local','other']`, closed shape (`IA/scripts/ia-plan.ts:75-77`). Only `competitor` on page 1 counts (`competitorIndexes`, `:228-229`) (agent).
- E6. Bands: `cityBand` (`ia-plan.ts:256-270`) with `merge_min_shared: 3`, `keep_max_shared: 1` in `KW/data/settings.yaml:24-30` (agent). Reuse these two constants for the landing band. Do not add new ones.
- E7. Plan entries are strict: `PLAN_ENTRY_SHAPE` (`ia-plan.ts:103-119`) and `IA/kit/contracts.md:275` "no other key is allowed" (agent). `landing_services` needs both changed.
- E8. The role is `gbp_landing_page`, not `gbp_landing`. With one office city `/` is that landing (`IA/subroutines/mapping/local-pages.md:26`). A plain home is `page_role: home` (agent). The model writes the entries and scripts check them (`ia-plan.ts:419-420,541`).
- E9. A script-built link row already exists: `childLinks` in `skills/write-content/scripts/carry-wireframe-briefs.ts:118-131`, row `{to_route, href, anchor_text, keyword, section}`. `siblingParent` (`:60-69`) already finds the entry holding `service/<service>`. A city-service page is role `city_service` with page key `city/<city>/<service>` (agent). Reuse both.
- E10. One required-section gate exists, hard-coded: `AREA_SECTION_MISSING` at `WF/scripts/verify-section-traceability.ts:181-182` (agent). `SERVICES_SECTION_MISSING` is one more line in the same form.
- E11. Section patterns: `services-grid` is item 2 of the fixed homepage list (`WF/libraries/section-patterns.md:17,76`). `child-links` is operator-only (`:63`) (agent).
- E12. Shape role `child-listing` already has `groups[].heading` and `groups[].items[].{title,content,href}` (`skills/_shared/schemas/section-shape-contract.ts:325-366`). No canonical component is bound to it (agent). The nearest canonical section in form is `skills/design-create-components/libraries/canonical-sections/service-area-grid.md` (grouped links).
- E13. `skills/test-verify/scripts/check-writing-pages.ts:11` has four checks and no link check (agent). `services-links` is new. It compares `inputs.internal_links` rows tagged with the section against the page source.
- E14. `skills/design-create-components/scripts/verify-local-business-coverage.ts:59-62` hard-codes two component ids. The contract table is `kit/contracts.md:122-126` (agent). The new component is one id and one table row.

### Item 3, keyword input
- E15. Names come from `namedOfferings` (`KW/scripts/keyword-research.ts:235-266`). List files `categories.md` and `overview.md` turn every `- ` bullet into a name (`:209`, `settings.yaml:48-49`). `- **Name** - description` becomes the whole name. No character check exists (agent).
- E16. `plan-keywords.ts` is free. The first paid call is in `KW/subroutines/discovery/keyword-volume.md:16` (agent). A refusal inside `namedOfferings` is therefore before any paid call.
- E17. The volume rule is `keyword-research.ts:761`, one saved row per office and offering, else `ANSWER_MISSING` (`:581`). It needs a row, not a number (agent).
- E18. No scope input exists beyond `--route` and `--office` (`plan-keywords.ts:3-4`, agent).

### Item 4, walk friction
- E19. `skills/_shared/scripts/batch-size-fit.ts:70-74` hard-codes `mode: 'blueprint'` with `blueprint` and `phase`. `batch-lane.ts:235` fails a manifest with no `blueprint:` key (agent).
- E20. Walks draft handoffs with `--mode direct`, `blueprint: null`, `phase: null` (`workflow/orchestrator/mini-blueprint-plan.md:45`). The hook blocks any handoff naming a blueprint or phase while state is Direct (`hooks/validation/validate-phase-sequence.ts:198-207`) (agent).
- E21. `locations/<office>.md` is documented nowhere. The documented home is `locations/<slug>/geo-areas.md` (`workspaces/website/blueprints/local-business-website.md:710-713`). `keyword-research.ts:361-362` returns `[]` when it is missing. The gate fails at finalize (`verify-section-traceability.ts:147`, `SOURCE_UNRESOLVED`) (agent).

## 2. Open forks

K1. How a script sets iPhone emulation in the Chrome the reads use.
- Facts: claude-in-chrome has no emulation tool. The repo has no `Emulation.*` call and no CDP attach to the operator's Chrome (agent grep, and my grep of `hooks/pretool` was empty). The helper name `mobile-hold` implies a held session.
- O1 (pick): the helper attaches over CDP to the running Chrome (the `chrome://inspect/#remote-debugging` toggle, as the operator's `chrome-cdp` skill does, read), sends `Emulation.setDeviceMetricsOverride` and `Emulation.setUserAgentOverride` for the reads tab, and stays attached until the reads end. Could break: the override ends when the client detaches, and a Chrome update can change the attach route.
- O2: launch a second Chrome with a debugging port. Could break: it is not the operator's Chrome, so Google location and CAPTCHA behaviour differ, and a pretool policy reportedly blocks that launch flag (agent, unconfirmed).
- Who starts the hold: pick the skill's prep step in the main session, not the Haiku reader. `NOT_MOBILE` at save makes the reader's trust unnecessary.
- Needs observations B1 to B3 (section 3).

K2. Does a `landing` mark still count as a competitor? The decision text does not settle this, and it changes fixtures.
- Today a rival's home page ranking for a service read is class `competitor` and counts in merge bands, thin counts and the wireframe parse list.
- O1 (pick, literal reading of "merge bands stay competitor-only"): `landing` is excluded from the merge `shared` count, and included in thin counts and the parse list ("service pages still learn from all page-1 results"). One predicate in `ia-plan.ts` holds this. Could break: merge outcomes change against today on reads where a home page was shared.
- O2: `landing` counts everywhere `competitor` counts. No existing outcome changes. Could break: a home page that ranks for every service keeps pushing service pages to merge.
- Excluding `landing` from thin counts is wrong under both: Ansonia had 70 landing marks over 10 reads (report), so most service reads would turn thin.

K3. Who writes `landing_services`.
- O1 (pick): `plan-pages.ts` prints the band per office and service. The model writes the list. `check-page-plan` requires every 3+ service, refuses every service at 1 or below, and leaves 2 free. This is the existing merge pattern (`mergeProblems`, `ia-plan.ts:555-572`) without a decision record.
- O2: the stamp script writes it. Could break: the 2 band needs judgment a script cannot make.
- Plain multi-office home (`page_role: home`): no read belongs to it. Pick: section with plain links only, no new field.

K4. Section id.
- O1 (pick): a new `services-directory` pattern that replaces `services-grid` in the local fixed homepage list and is added to local LOCATION stems. Could break: any local fixture that expects `services-grid` on the home page.
- O2: reuse `services-grid`. Could break: one id with two shapes, because national and e-commerce homes also use it.
- O3: reuse `child-links`. Could break: it collides with an operator `required_sections` entry on the same page.
- A should read the fixed-list text in `section-patterns.md` before picking.

K5. How featured and plain rows differ in the shape.
- Pick: no new field. A featured item has `content` (the one line). A plain item has only `title` and `href`. The component renders a card when `content` is present and a pill otherwise.
- One row per distinct target route, in record order. A service with no page (`never_page` in `facts/services.yaml`) gets no row. State that under "every service".

K6. Where categories come from. This blocks the grouping as written.
- Fact: no services record format has category headings. The reader drops headings (`keyword-research.ts:209`). The only `categories.md` fixture is a `| Service | File |` table (agent).
- O1 (pick): `services/categories.md` with `## Category` headings and `- Service` bullets, parsed by one function beside `bullets` in `keyword-research.ts`. Carry imports it. No file means one ungrouped list. A paged service missing from an existing file halts with its name.
- O2: a `category:` line in each service file. Could break: twelve files to keep in step.
- This is the same file whose bullets caused the Ansonia keyword halts (E15), so it shares a leaf with the name refusal.

K7. Which characters are refused.
- The repo has no list (agent). Google Ads keyword rules reject `, ! @ % ^ ( ) = { } ; ~ \` < > ? \ |` (memory). Confirm with observation B4.
- Pick: refuse on that set and on `**`, with file and line, in `namedOfferings`.

K8. Homepage scope.
- The Ansonia homepage walk still ran 10 service reads (report), so services must stay in `phrases.yaml`.
- O1 (pick): a scope input that skips the `:761` volume requirement for offerings and keeps every service with its record phrase. Order falls back to record order. Could break: a later full walk reuses a `phrases.yaml` with no volumes. Write the scope into `phrases.yaml` so a full walk refuses it.
- O2: drop offerings from the plan. Breaks the landing signal.

K9. Which mode `batch-lane create` emits in a walk.
- O1 (pick): a manifest with no blueprint yields `mode: direct`, `blueprint: null`, `phase: null`. Changes `batch-lane.ts:235` and `batch-size-fit.ts:70-74`.
- Could break: repair. `repairs-envelope.ts:70`, `gate-repairs.ts:163,171` and `unit-outcomes.ts:146` require a blueprint (agent).
- O2: the walk carries a real blueprint name, as the Design Request Walk does (`skills/admin-mini-blueprint/SKILL.md:221`). Could break: the hook blocks it unless walk state admits it. `handoff-resolver.ts:1103-1124` already promotes a direct draft to blueprint mode for `repairs_with` phases (agent).
- The two paths point in opposite directions. A should read `mini-blueprint-plan.md` "the one exception" and that resolver function before picking. The done-clause covers a fresh walk, not repair.

K10. geo-areas.
- O1 (pick, "ask at intake"): on the local route `plan-keywords` halts `MISSING_BUSINESS_DATA` with the path when `locations/<office>/geo-areas.md` is missing, replacing the silent `[]` at `keyword-research.ts:361-362`. It is the first free step of the walk. An empty file means no areas.
- O2: read towns from `locations/<office>.md`. Could break: a second home for one fact, in a file no doc defines.

## 3. Proof per done-clause

| Done-clause | Cheapest proof at the real boundary |
|---|---|
| Location/home wireframe with the grouped section | `hooks/tests/ia-spine.test.ts` on `fixtures/ia-spine/buffalo` (3 offices, 12 services, agent): `assemble-wireframes.ts` then `verify-section-traceability.ts`. Red `SERVICES_SECTION_MISSING` when the section is removed. Add a `categories.md` to the fixture. |
| Featured cards for landing services | Same spine: marks with `landing` class, `plan-pages.ts` band output, `check-page-plan.ts` red on a missing 3+ service, carry rows with `content` required. No fixture has `/` as `gbp_landing_page` (agent, low confidence), so add a small single-office plan as the child-links tests do (`:6949-7013`). Component: `kit/fixtures/local-business-coverage/` plus the child-listing case at `hooks/tests/extract-template-family-spine.test.ts:226`. |
| Script-built links pass `services-links` | `hooks/tests/check-writing-pages.test.ts` on `fixtures/check-writing-pages/lbw`, plus one planted-defect copy with a link removed. |
| Mobile reads saved | Spine stage "reads": `rawPage(..., extra)` already takes extra numeric keys (`ia-spine.test.ts:2287-2293`). Cases: `w: 393` saves, `w: 1280` and no `w` give `NOT_MOBILE`, a page-2 duplicate is dropped. `runPageScript` stubs `document` only (`:2298-2308`), so read the width from `document.documentElement`. |
| No manual handoff edits | Run `batch-lane.ts create` on a fixture manifest with no blueprint and pass the handoff to `validate-phase-sequence` in Direct state. A missing `geo-areas.md` halts at `plan-keywords`. |

The clause "a fresh local walk produces" is proven per stage. An end-to-end proof needs a live walk on a consumer, which the hard limits exclude.

Real observations at charting:
- B1. Attach to the operator's Chrome, set the iPhone 16 override, read `document.documentElement.clientWidth` and `navigator.userAgent` on one Google results page.
- B2. On that mobile page, check that `#rso a h3` and `#footcnt` still return results and the footer place.
- B3. Load the same query with `&start=10` on mobile and count results that repeat page 1. This confirms the dedupe premise.
- B4. One DataForSEO `keyword-ideas` call with a seed holding `(` and `,`, and record the error body. Paid, under the standing 3b answer.
- B1 to B3 run in the operator's browser and need the operator's Chrome session.

## 4. Leaf split

- L1 mobile-reads: `X` scripts, the four texts, read fixtures. Needs B1 to B3. No dependency.
- L2 landing-signal: `landing` class, band output, `landing_services` field and check. Needs the K2 pick. No dependency.
- L3 record-input: name refusal, category parser, early geo-areas halt. All in the `KW` record reader. Needs B4. No dependency.
- L4 homepage-scope: the volume rule and the scope stamp. No dependency.
- L5 services-section: pattern, `SERVICES_SECTION_MISSING`, carry rows, `services-links`. Depends on L2 (field) and L3 (categories).
- L6 services-directory component: canonical section, contract row, coverage fixtures. Depends only on the shape fixed in K5, so it can run beside L5.
- L7 batch-lane-walk: mode emission. No dependency.

## 5. Pitfalls

- P1. Committed read fixtures replay through current scripts (`ia-spine.test.ts:5`, agent). If they hold raw lines, every one fails `NOT_MOBILE`. Adding `w` to a desktop recording would be a false record, and each raw line carries a checksum. Removal: keep the saved-read shape unchanged and check how the stage replays `session` before L1 is sized. A re-record on mobile cascades into the marks and the 144-route plan fixture.
- P2. Old `pending/<id>.json` files are re-parsed on page 2 (`save-page.ts:44-45`, agent). A run started before the change halts mid-read. Removal: "new walks only", stated in the leaf.
- P3. `generate-emdash-block-map.ts:117-120` treats `child-listing` as text-only and drops hrefs (agent). The services section loses every link on a converted EmDash site. Removal: a criterion in L6, or a note to emdash-static-parity.
- P4. The landing mark is a model judgment per result. Removal: `competitors.md` defines `landing` as "the rival's home or location page, not a page about this service". Do not derive it from the path.
- P5. The UA rule in `orchestrator.md:76` is general. Removal: the exception names the helper file, not "mobile emulation".
- P6. The finalize log under `.spec/architecture/logs` (report) is the null-workspace form of `skillLogPath` (`hooks/infrastructure/skill-registry.ts:388-390`, agent). It is not in the decision. Record it only, or check it while proving L7, since walk handoffs may be drafted with a null workspace.
- P7. The decision names `gbp_landing`. Leaves should use the real role `gbp_landing_page`.

## Inputs
Read: the brief, the signposts `## Taken`, and the intake and seed (held from the signposts turn). Code facts came from three Haiku readers. Not read by anyone: `assemble-wireframes.ts`, `stamp-page-plan.ts`, `capture-reads.ts`, read fixture contents, batch worker skills, tests beyond the cited ranges, `.env`.

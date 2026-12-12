# Intake: one-office-local

## Scope

A one-office local site's path from keyword research to written pages. #1055 joins because #936's decision item 3 already settles it.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1054
- GitHub: Tamdoma/tamdoma-framework#1055
- GitHub: Tamdoma/tamdoma-framework#1056
- GitHub: Tamdoma/tamdoma-framework#1057
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1054

# arch-research-keywords: tied local search volumes are cut in A-Z order, so small-town offices lose their real head terms

Source: Tamdoma/tamdoma-framework#1054
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1054

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

`cutIdeas` sorts keyword ideas by search volume at the office's own Ads location, breaks ties with `compareText` (alphabetical), and keeps the first `ideas_cap_per_area` (300). For a small town the Ads volumes are almost all at the floor (0, 10 or null), so the cap becomes an A-Z cut.

Evidence (local-business-website, office New Providence, NJ, Ads location 1022298):
- 5 saved keyword-ideas answers (overlapping seeds across reruns), 26,614 rows. Volume spread: 0 = 3,583, 10 = 2,847, null = 20,184. No row above 10.
- The 300 kept terms run alphabetically from "1 week detox" to "causes of hashimoto's disease".
- Real searcher terms present in the answers were cut: "trt clinic", "semaglutide injections", "nad iv therapy", "testosterone replacement therapy near me", "pt-141".
- Result: 43 of 45 offerings fell back to "<record phrase> <city>" as head term. Only 2 got a provider-seeking term.

Knock-on in arch-extract-competition-data: `read_services_per_office` (10) takes services in phrases.yaml order, which follows the same tied volumes. Here it read Detox, Allergy Relief, Iron Injections, Migraine Relief and After Party, and skipped TRT, GLP-1 weight therapy, peptides and NAD. The operator has no supported way to choose which services are read.

## Location

`.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `byVolume` (line 600) and `cutIdeas` (lines 612-626). Setting `ideas_cap_per_area: 300` in `.claude/skills/arch-research-keywords/data/settings.yaml`. Downstream: arch-extract-competition-data `read_services_per_office`.

## Reproduction

Run arch-research-keywords on the local route for a one-office business in a small town whose Ads location returns floor volumes. Happened on every rerun (3 runs).

## Expected behavior

The cut keeps the terms searchers actually use when local volume is at the floor, so core offerings get a provider-seeking head term and the competition reads cover the main services.

## Urgency

Small-town local sites get weak head terms and competition reads on minor services. Workaround: operator pins in `overrides.yaml` (`main_keyword`) for the core services. That fixes head terms but not which services competition research reads.

## Suspected cause

Tie-break on `compareText` makes the cap alphabetical when local volumes carry no signal. The area volume the plan already resolves (here New Jersey, 21164) is not used as a tie-break.
Whose view: agent.
Files read: `keyword-research.ts` (byVolume, cutIdeas, recordPhrases), `data/settings.yaml`, the saved keyword-ideas answers. Vendored framework copy in a consumer repo.
Not inspected: arch-extract-competition-data service ordering code beyond its settings.
Related reports: Tamdoma/tamdoma-framework#882 (closed, office pages per service on the same keyword route, different defect). Searched Tamdoma/tamdoma-framework, all states, limit 10: "cutIdeas keyword-research", "ideas_cap_per_area", "keyword ideas alphabetical", "read_services_per_office", "record_phrase".

## Source: Tamdoma/tamdoma-framework#1055

# arch-research-keywords: record phrases with ( ) / + reach Google Ads and fail the whole search-volume task

Source: Tamdoma/tamdoma-framework#1055
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1055

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

A service record heading such as "Testosterone Replacement Therapy (TRT)" becomes the record phrase "testosterone replacement therapy (trt)" and the city phrase "testosterone replacement therapy (trt) new providence". DataForSEO search-volume rejects the whole task with 40501 "Invalid Field: 'keywords'. Keyword text has invalid characters or symbols". The run halts `INVALID_KEYWORD_CHARACTERS` after the paid keyword-ideas step.

7 headings in one client failed this way: "(BHRT)", "(HGH)", "(GLP-1/GIP Weight Therapy)", "Niagen / NAD+", "(PCOS)", "(Women)", "(TRT)". Headings with an abbreviation in brackets are common in client records.

## Location

`.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `record_phrase` built from the service record heading (lines 284/288), used unchanged in city phrases (line 398) and volume tasks (line 628 onward).

## Reproduction

Give a service record a heading containing `(`, `)`, `/` or `+` and run arch-research-keywords on the local route. Fails every time.

## Expected behavior

Headings with these characters do not fail the volume task, or are refused at the plan step before any paid call, naming the record to fix.

## Urgency

One run lost after paying for keyword ideas. Workaround: rename the record headings through admin-amend-business-records and rerun.

## Suspected cause

The record phrase is derived from the heading without removing characters Google Ads refuses, and nothing checks phrases before the paid calls.
Whose view: agent.
Files read: `keyword-research.ts` (record_phrase, city phrase, recordPhrases), the DataForSEO error answer. Vendored framework copy in a consumer repo.
Not inspected: the integration runner's request validation.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 10: "invalid characters keywords", "INVALID_KEYWORD_CHARACTERS", "record_phrase". Related by area: Tamdoma/tamdoma-framework#1054 (tied volumes cut A-Z, same script, different defect).

## Source: Tamdoma/tamdoma-framework#1056

# One-office local sites: city service pages get no office in wireframe route facts, so finalize halts EVIDENCE_STALE on the local-area section

Source: Tamdoma/tamdoma-framework#1056
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1056

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

local-business-website, one PLB office (New Providence, NJ). arch-create-ia planned `/` as the gbp_landing_page and 45 `city_service` rows at `/<service>` under a `/services` hub. The service rows carry `tree_parent: /services` and no `parent`. check-page-plan exited 0.

wireframing-finalize then halted:

```
assemble-wireframes: EVIDENCE_STALE: .../_section-source-map/service.yaml: section local-area client_fact locations/new-providence/geo-areas.md on /adrenal-insufficiency-treatments has no page office; rerun plan-units.ts
```

The wireframe gate requires `local-area` on every stem holding a `city_service` page (`AREA_SECTION_MISSING` otherwise), and its source needs a page office. Adding `parent: {route: /}` to the 45 rows passed check-page-plan and let assembly build all 58 briefs with the gate passing.

## Location

- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` line 36, `officeOf`: follows `office`, `offices[0]` or `parent`, never `tree_parent`.
- `.claude/skills/arch-create-wireframe/kit/contracts.md` line 90 (office rule) and line 201 (local-area required on city_service stems).
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` "One office city": says the menu service pages are the city service pages, but gives no `parent` instruction for them (only geo rows get `parent.route`).
- `.claude/skills/arch-create-ia/kit/contracts.md` page plan table: `parent` is "Entries linked up to a landing page"; check-page-plan does not require it on `city_service`.

## Reproduction

Run local-business-website for a one-office business through wireframing-finalize. Every city service page hits it.

## Expected behavior

A one-office site's city service pages resolve the office, and finalize assembles without a hand edit to page-plan.yaml.

## Urgency

Blocks wireframes for every one-office local site. Workaround: add `parent: {route: /}` to each `city_service` row in page-plan.yaml, rerun plan-units.ts and finalize.

## Suspected cause

The IA and wireframe contracts disagree on how a one-office city service page reaches its office. #710 added `officeOf` assuming city service pages link to their landing through `parent` (true on multi-office sites, where they sit under the office landing). On one-office sites IA puts them under a `/services` hub with no `parent`, and the IA check does not require one.
Whose view: agent.
Files read: the four files above, page-plan.yaml, the finalize log.
Not inspected: whether multi-office plans always set `parent` on city service rows.
Related reports: Tamdoma/tamdoma-framework#710 (closed, introduced `officeOf` for multi-office local-area sources; different case). Searched Tamdoma/tamdoma-framework, all states, limit 10: "EVIDENCE_STALE office", "plan-units officeOf", "local-area office", "city_service parent", "AREA_SECTION_MISSING", "single office service pages office".

## Source: Tamdoma/tamdoma-framework#1057

# One-office local sites: write-content prep halts SIBLING_PARENT_MISSING on every service page because no service/ page exists

Source: Tamdoma/tamdoma-framework#1057
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1057

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

local-business-website, one PLB office (New Providence, NJ). write-content prep (content-writing-prep) halted at Step 5c on the first of 45 service pages:

```
carry-wireframe-briefs: SIBLING_PARENT_MISSING /mens-hormone-health: no page-plan entry holds service/men-hormone-health; rerun arch-create-ia so the page plan names the parent
```

Every service entry in page-plan.yaml is `page_role: city_service` with `pages: [city/new-providence/<service>]`. phrases.yaml holds 0 `service/` page keys, because a one-office site gets no service hubs. arch-create-ia's one-office rule makes the menu service pages the city service pages, so no entry can hold `service/<service>`. Adding `service/<service>` to the rows by hand fails check-page-plan with `PAGE_KEY_UNKNOWN ... is not a page in phrases.yaml`, so no page-plan edit can satisfy both scripts.

## Location

- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` lines 60-69, `siblingParent`: a `city_service` entry whose `pages` lack `service/<service>` is treated as a town page and must find another entry holding `service/<service>`.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` "One office city".
- arch-research-keywords phrases.yaml for a one-office site (no `service/` pages).

## Reproduction

Run local-business-website for a one-office business through content-writing-prep. Every service page hits it.

## Expected behavior

A one-office site's city service pages are not treated as town pages, and prep carries the wireframe briefs without a sibling parent.

## Urgency

Blocks content writing for every one-office local site. Workaround used locally: in `siblingParent`, treat a `city_service` page as a town page only when the plan holds any `service/` page or the entry has no `city/<city>/<service>` office-city key. `bun test ./.claude/hooks/tests/ia-spine.test.ts ./.claude/hooks/tests/recording-driver-inputs.test.ts`: 153 pass, 0 fail with that change.

## Suspected cause

The sibling-place rule assumes the multi-office layout, where each service has a `service/<service>` hub and city service pages in other cities link up to it. One-office sites have no hubs, so every service page looks like an orphaned town page.
Whose view: agent.
Files read: carry-wireframe-briefs.ts, local-pages.md, page-plan.yaml, phrases.yaml, the ia-spine wfu-c4 tests, the prep log.
Not inspected: whether other write-content prep steps make the same assumption (prep halted at Step 5c).
Related reports: Tamdoma/tamdoma-framework#1056 (open, same one-office layout breaks wireframe office lookup; different script). Searched Tamdoma/tamdoma-framework, all states, limit 10: "SIBLING_PARENT_MISSING", "carry-wireframe-briefs sibling", "siblingParent", "one office city_service service hub", "single-city site service pages town".

## Agent findings

Read by A on main 73294f72b9, 2026-12-10:

- `plan-units.ts` `officeOf` reads `office`, then `offices[0]`, then walks `parent`. One-office service rows carry none of them (#1056).
- `carry-wireframe-briefs.ts` `siblingParent` treats any city_service row without `service/<service>` as a town page (#1057).
- `keyword-research.ts` `byVolume` breaks ties A to Z; `byValueDesc` in the same file keeps input order on ties. `ideasTasks` asks for ideas at each office's location only, so area volume for tied terms is not in hand at the cut (C). Ideas arrive in chunks of 20 seeds joined in order, so keeping input order could let the first chunk fill the cap (B). The order DataForSEO returns is unchecked.
- Map disagreements to settle: R4 the IA step writes the office (A,C) or `officeOf` falls back to the only office (B); R5 the tie-break. See issues/chart/verify-signal/slots/map-rebuttal-B.md and -C.md.
- #1055 is settled by #936 item 3: plan-keywords refuses the name before any paid call, names the line, never strips silently. issues/chart/local-landing-services holds that text in forks/seed-936.md and lists the same rule as a candidate leaf and an open fork "Refused characters"; strike both there when this chart takes it. `INVALID_KEYWORD_CHARACTERS` is nowhere on main (C).
- This chart lands before #936 starts, since both edit the same files (B).

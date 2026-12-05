# T2 final per-case ledger

Before: `t2-before.xml` (206 cases, zero failures/skips). After: `t2-final.xml` (147 cases, zero failures/skips), kept log `check-repair-t2-final-1796413178785-775155.log` (147 pass, 11,105 expects). The prior t2-after.xml is the initial 146-case artifact. No original case is missing from this ledger.

135 cases retain their exact identity. Eleven names represent folds/renames or the seven input-validator additions, plus the restored wf-a2 refusal under its shorter name. The rpf-c1 byte assertion is restored inside its existing case. Decisions are the existing plan D1–D9 and the notes below, with the F2/F3 corrections explicitly noted.

| Before case (all passed) | Final disposition | Target or existing decision |
|---|---|---|
| [grl-c3] contracts.md and local-pages.md ask for no reads on geo entries (geo-reads-leave-ia-plan criterion 3) > the Page Plan key table states geo entries carry no reads and asks for none, and the geo sections ask for none | DROP | Existing planner decision: see the matching named case in Decision notes below |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c1] on the committed Buffalo page plan every geo_area page takes stem service-area with facts_only no_read evidence, and no page carries borrowed_from | KEEP | Same case passes. |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c2] a geo_service entry takes stem service-area-combo with the same facts-only evidence and is in no unit | KEEP | Same case passes. |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c3] a geo_service row cannot stand in for its office city_service row | KEEP | Same case passes. |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c3] stamp-page-plan writes no borrows key, and a geo_service entry naming a service its office has no city_service page for is refused naming it | KEEP | Same case passes. |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c3] the page plan reader refuses an entry carrying a borrows key as an unknown key | KEEP | Same case passes. |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c4] the plan-units-before folders keep only the national and ecommerce rows | DROP | Existing planner decision: see the matching named case in Decision notes below |
| [gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5) > [gso-c5] every geo page brief of the re-recorded Buffalo set sits in a sidecar whose base stem is service-area | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > fails a geo_service entry whose office and area match no planned geo_area entry | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > fails a route that collides with an existing route: a geo_area route, and another geo_service route | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > geo-reads-leave-ia-plan F2: a blank reads: key on a geo entry is refused as READS_MISMATCH naming the route, while a non-geo blank reads: still fails shape validation | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > geo-reads-leave-ia-plan criterion 1: a geo_service entry carrying reads is refused as READS_MISMATCH naming the route, reads: [] included, and a non-geo entry with wrong reads is still refused as before | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > passes a geo_service entry carrying no reads on its office and service | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > passes a geo_service entry on a merged city-service route: its one service is one of the route's two services | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > refuses a duplicate town tree route even when the plan has only one entry | KEEP | Same case passes. |
| [gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1) > requires a town page to name its own office landing as parent | KEEP | Same case passes. |
| [gsp-c2] plan-units output on the geo-free scopes stays byte-equal (geo-service-pages criterion 2) > ecommerce: plan-units output is byte-equal to its output before geo-pages-own-stem | KEEP | Same case passes. |
| [gsp-c2] plan-units output on the geo-free scopes stays byte-equal (geo-service-pages criterion 2) > national: plan-units output is byte-equal to its output before geo-pages-own-stem | KEEP | Same case passes. |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] a geo_area entry with no parent stops the carry with exit 1 naming the route, writing no spec | KEEP | Same case passes. |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] a re-carry after the entry stops being a town page drops sibling_place | KEEP | Same case passes. |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] a town page whose service no route holds as service/<slug> stops the carry with exit 1 naming the route | KEEP | Same case passes. |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] each marked spec holds one untagged link to parent_route, beside a child-links row to the same route | MERGE / RENAME | [wfu-c4] geo_area takes its parent.route and town pages the route holding service/<slug>, other entries carry no sibling_place, and each marked spec holds one untagged link to parent_route beside a child-links row to the same route |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] geo_area takes its parent.route; city_service and geo_service town pages take the route holding service/<slug> | MERGE / RENAME | [wfu-c4] geo_area takes its parent.route and town pages the route holding service/<slug>, other entries carry no sibling_place, and each marked spec holds one untagged link to parent_route beside a child-links row to the same route |
| [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] the merged service-and-city entry, home and the office landing page carry no sibling_place | MERGE / RENAME | [wfu-c4] geo_area takes its parent.route and town pages the route holding service/<slug>, other entries carry no sibling_place, and each marked spec holds one untagged link to parent_route beside a child-links row to the same route |
| joined run (serp-wireframe-e2e) > [e2e-c2] a withheld service page added back to the plan reaches a page brief and a unit spec, and voids only the write-content units whose inputs changed | KEEP | Same case passes. |
| joined run (serp-wireframe-e2e) > [e2e-c3] a project wireframed in the old format reads in the new format after the rerun, and every write-content outcome is voided | KEEP | Same case passes. |
| joined run (serp-wireframe-e2e) > [e2e-c4] split stems sharing a template type reach write-content as separate unit specs with the stem of each route | KEEP | Same case passes. |
| stage 1: records > Buffalo office coordinates: both storefronts get their listing coordinates and Sanborn null, with no operator input (office-coordinates criterion 1) | KEEP | Same case passes. |
| stage 1: records > Buffalo trust: a second build keeps the saved facts/trust.yaml (trust criterion 3) | KEEP | Same case passes. |
| stage 1: records > Buffalo trust: the hand-written confirmation builds facts/trust.yaml with only the confirmed facts (trust criteria 3, 4) | KEEP | Same case passes. |
| stage 1: records > Buffalo without confirmation: the shared phone stops the build and nothing is saved (criterion 3) | MERGE / RENAME | Buffalo without confirmation: the shared phone stops the build and nothing is saved, while showing every office fact for confirmation (criterion 3, B-F1) |
| stage 1: records > Buffalo: build-gbp-profiles.ts stdout stays byte-identical to the committed record (office-coordinates criterion 1) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > Buffalo: recordings plus confirmation write three offices and the check passes (criteria 1, 4, 9) | KEEP | Same case passes. |
| stage 1: records > a confirmation that leaves Sanborn out still stops for Sanborn (criterion 3) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > a confirmed place id that differs from the listing stops the build (criterion 3) | KEEP | Same case passes. |
| stage 1: records > a confirmed read_place missing from the Ads list stops the build before anything is printed (criterion 1) | KEEP | Same case passes. |
| stage 1: records > a confirmed read_place overrides the office city (criterion 1) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > ecommerce synthetic folder is marked synthetic and passes the check (criteria 8, 9) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > national synthetic folder is marked synthetic and passes the check (criteria 8, 9) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > records stage checks facts/trust.yaml on the buffalo fixture (trust criteria 4, 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > records stage checks facts/trust.yaml on the ecommerce fixture (trust criteria 4, 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > records stage checks facts/trust.yaml on the national fixture (trust criteria 4, 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 1: records > the first Buffalo build shows every office fact for confirmation while withholding YAML (B-F1) | MERGE / RENAME | Buffalo without confirmation: the shared phone stops the build and nothing is saved, while showing every office fact for confirmation (criterion 3, B-F1) |
| stage 1: records > the national fixture serves several states of one country; the e-commerce fixture ships to one country (criterion 8) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > Buffalo market regions: the office-city region is no longer refused, a null-volume tie picks the first covering region in record order [mr-c1][mr-c3][mr-c5] | KEEP | Same case passes. |
| stage 2: phrases > Buffalo recording: every geo-areas row in geo_areas as {office, area} in file order, no geo task or geo call, no town phrase or page [kig-c4] | KEEP | Same case passes. |
| stage 2: phrases > Buffalo recording: every head term is a provider term or the office city phrase, naming the office city once, at the highest candidate volume [kig-c1] | KEEP | Same case passes. |
| stage 2: phrases > Buffalo recording: one city/<city> home read page per office city, the main office shares the home read [kig-c6] | KEEP | Same case passes. |
| stage 2: phrases > Buffalo recording: services by grouped volume, offices by total, main office first [kig-c2] | KEEP | Same case passes. |
| stage 2: phrases > [omk-c1] Buffalo recording: one main keyword per service, never near me or an office city, the highest volume summed over office codes with ties in group order | KEEP | Same case passes. |
| stage 2: phrases > [omk-c1] a banned record phrase with no surviving provider term fails, naming the service and the main_keyword pin, and writes no phrases.yaml | KEEP | Same case passes. |
| stage 2: phrases > [omk-c1] hand groups: near-me and office-city terms never win, the sum over office codes decides, ties go to group order, no survivor falls back to the record phrase, at three offices and at one | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > [omk-c2] a main_keyword pin in overrides.yaml sets that main keyword; near me, an office city word or an unknown service halts plan-keywords before any write; a targeted run keeps the pin and the full-run main keywords | KEEP | Same case passes. |
| stage 2: phrases > [omk-c3] the committed Buffalo phrases.yaml is the current build of the recorded run and carries main_keywords | KEEP | Same case passes. |
| stage 2: phrases > [omk-targeted-legacy] a targeted head-term plan refuses pre-leaf phrases before writing overrides or plan files | KEEP | Same case passes. |
| stage 2: phrases > [opl-c1] office_pages lists the services that get office pages: plan.yaml carries the list, city/<city>/<service> pages exist for exactly the two picks in all three cities, and hubs, landings, offices[] and main_keywords equal the no-key replay (office-pages-list criterion 1) | KEEP | Same case passes. |
| stage 2: phrases > [opl-c3] office_pages: [] writes no office service page and keeps every hub and landing, and plan.yaml holds the empty list (office-pages-list criterion 3) | KEEP | Same case passes. |
| stage 2: phrases > [opl-c5] a targeted office run merged without --head-terms leaves the office pages the listed subset (office-pages-list criterion 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > [opl-c7] office_pages refusals: a non-offering entry, a repeated entry, and any present list on a one-city business exit 1 naming the entry or key and write nothing (office-pages-list criterion 7) | KEEP | Same case passes. |
| stage 2: phrases > a hand-written geo-areas.md mixing bullets and a table keeps file order [kig-c4] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > a record phrase naming the office city is its own city phrase, so no head term names the city twice [kig-c1] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > check-groups requires the local provider map and refuses a provider term outside its own group [kig-c1] | KEEP | Same case passes. |
| stage 2: phrases > e-commerce: phrases seeded from its categories at its one-country location, location not honored (criterion 6) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > each written file with one unknown key is refused naming the file and keyword research; vendor answer keys stay open; an old-shape phrases.yaml is refused [kig-c11] | KEEP | Same case passes. |
| stage 2: phrases > ecommerce: no provider map or city phrase, head terms follow the existing rule, services by grouped volume, no geo areas [kig-c8] | KEEP | Same case passes. |
| stage 2: phrases > every Buffalo terms volume is the saved answer at its office code; a term with no row is null, a saved 0 stays 0; no slug key [kig-c12] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > hand-written groups: an exact volume tie picks the first listed provider term, a term naming the office city still loses, the hub follows list order [pm-c2] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > hand-written groups: close variants count once, any differing field counts both [kig-c3] | KEEP | Same case passes. |
| stage 2: phrases > hand-written groups: ties, all-null fallbacks, provider-only candidates and unsure flags [kig-c1] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > hand-written volumes: null after known, ties in record order, main office by total [kig-c2] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > market region pick on hand fixtures [mr-c1][mr-c4] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > market.yaml region offices name real offices or the plan halts [mr-c2] | KEEP | Same case passes. |
| stage 2: phrases > national: a facts/market.yaml read_place wins over the inferred area (criterion 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > national: a record phrase within one Ads bucket of the top term still wins, labelled unknown-volume; a provider map is refused [kig-c8] | KEEP | Same case passes. |
| stage 2: phrases > national: no provider map or city phrase, head terms follow the existing rule, services by grouped volume, no geo areas [kig-c8] | KEEP | Same case passes. |
| stage 2: phrases > national: records naming several countries halt with MISSING_BUSINESS_DATA before anything is written (criterion 5) | KEEP | Same case passes. |
| stage 2: phrases > national: the country is the one location, no uule, location not honored, seeds include solutions and industries (criterion 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > pins at two offices survive a targeted change at one; a refused --head-terms call or a stale pin changes no file [kig-c7] | KEEP | Same case passes. |
| stage 2: phrases > settings: read_services_per_office 10 with a source; no live file names the four retired keys [kig-c9] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > stages.json lists the phrases stage as real (criterion 9) | DROP | Existing planner decision: R-TABLE |
| stage 2: phrases > targeted head_terms: writes overrides.yaml, only the pinned services change at $0, a following targeted run and full run keep the pins [kig-c7] | KEEP | Same case passes. |
| stage 2: phrases > targeted planning creates a fresh office run folder (B-F1, criterion 8) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > the keyword-research phase sits after info-gathering-research and before information-architecture in all three website blueprints and validates (criterion 7) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 2: phrases > the targeted merge without --head-terms replaces only the named office entries and keeps office order [kig-c7] | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 3: reads > Buffalo read plan: per office one home read, then up to read_services_per_office services in office order at the office city; home and city/<city> share one read; the rest are service_limit; a hub off the main office reads is hub_term; no town read; main office first (criterion 2) | KEEP | Same case passes. |
| stage 3: reads > Buffalo recorded run: every planned read saved ok with pages 1 and 2, one title per result and paths under the 200-character cut with one over 80; office boundary gaps 240-300 s inside a sitting; one search per batch (criterion 3) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 3: reads > [opl-c4] plan-reads plans a read for each listed office page, the past-cap pick included, and nothing for an unlisted office page in reads, unread or report unread_pages (office-pages-list criterion 4) | KEEP | Same case passes. |
| stage 3: reads > [rpf-c1-bytes] report-reads leaves every saved read file byte-identical (read-pages-from-plan criterion 1) | MERGE / RENAME | [rpf-c1] report-reads writes each report read's pages from its planned read, never the frozen pages of the saved read file (read-pages-from-plan criterion 1) |
| stage 3: reads > [rpf-c1] report-reads writes each report read's pages from its planned read, never the frozen pages of the saved read file (read-pages-from-plan criterion 1) | KEEP | Same case passes. F3 restores the planned byte comparison here. |
| stage 3: reads > a CAPTCHA keeps saved reads, the report counts skipped reads per page, and the targeted route plans only the missing reads, including a read whose head term changed (criterion 5) | KEEP | Same case passes. |
| stage 3: reads > a city read whose footer names another place is saved failed with no footer text; the read place's footer saves ok (criterion 6) | KEEP | Same case passes. |
| stage 3: reads > a page output that differs from what its page script printed (one result path changed, the footer dropped, the checksum dropped) is refused by save-page.ts with RAW_INVALID naming the read and page and nothing saved for that page; the unchanged output saves ok, with the footer non-breaking spaces typed as spaces (criterion 11) | KEEP | Same case passes. |
| stage 3: reads > a superseded read file is ignored by the report and the targeted plan; report.yaml lists the current reads and a built date; one unknown key in a saved read, reads plan or report is refused naming competition reads; an fbb9743a0c read without titles and raw output with an extra key parse (criterion 10) | KEEP | Same case passes. |
| stage 3: reads > each recorded case: plan-reads rebuilds the recorded reads plan from the committed phrases, every current read parses, and report-reads rebuilds the recorded report apart from its built date (criterion 9) | KEEP | Same case passes. |
| stage 3: reads > national and e-commerce reads carry no uule, location_honored false, no browser location and page-1 titles (criterion 7) | KEEP | Same case passes. |
| stage 3: reads > one wait-next call sleeps at most 100 s: with 240 s of office pause left it prints the wait and the same wait-next command, and repeating that command reaches the next read step only after the pause has passed (criterion 12) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 3: reads > page 2 results take positions 11-20 when page 1 has fewer than 10 results (review B-F1: capture 18 bed-bug read, 7 page-1 results) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 3: reads > pause before a load: google_load_pause_seconds after the newest saved page; office_pause_seconds when the load is the first of a new office or the newest saved read has no plan entry (criterion 4) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 3: reads > stages.json lists the reads stage as real (criterion 9) | DROP | Existing planner decision: R-TABLE |
| stage 3: reads > the competition-research phase sits after keyword-research and before information-architecture in all three website blueprints and validates (criterion 8) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c10] the IA checkpoint of each blueprint names the six items, and the Buffalo log lists each geo page with its office and fact count and each merge (criterion 10) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c11] the recorded audit passes the Buffalo IA with its page plan and fails it without (criterion 11) | MERGE / RENAME | [ipd-c3] the recorded audit passes the Buffalo IA with its page plan and fails it without, on the tree recorded after the current run (ia-page-detail-drop criterion 3, criterion 11) |
| stage 4: IA tree and plan > [ia-c13] stage 4 is listed as real (criterion 13) | DROP | Existing planner decision: R-TABLE |
| stage 4: IA tree and plan > [ia-c13a] Buffalo plan and marks keep their keys: plural lists, no reads on geo entries, known services and page keys, marks cover every current read position once, and nested unknown keys are refused naming IA (criterion 13a) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c14] a superseded read file left in reads/ is never counted and its marks are refused (criterion 14) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c14] an accepted title suggestion re-plans only that service: pin, one new read, superseded read and marks dropped, every other pair unchanged (criterion 14) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c15] a geo page unit gets area facts for its own area only (criterion 15) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c1] Buffalo: merges follow the bands, every merge is named with its reason, and the plan, page-plan and duplicate checks pass on the recording (criterion 1) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c2] Buffalo: one landing page per office with its record office type, a route for every service page in each city, service hubs, and the homepage term on / (criterion 2) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c3] a refused city keeps the pair whatever the other city says; a city-phrase refusal needs both reads (criterion 3) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c3] bands follow the settings: 3 shared real competitors merge, 1 keeps, 2 is the model's, a thin pair takes the same bands on its real shared count, page 2 and non-competitors never count (criterion 3) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c4] Buffalo: every unread page of the recorded report is listed with its plan reason, keeps its own route and is named in the recorded log (criterion 4) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c4] missing, past-the-cap, CAPTCHA-skipped and failed pages keep their own page, are listed with their reason, and a reread clears the skip (criterion 4) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c5] Buffalo: all 25 geo areas get a page in file order under their office landing page, and no geo entry carries reads (criterion 5) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c5] geo pages join area and office on facts/local.md, refuse an area with a fact only under another office or with no entry, and stop on an area under two offices (criterion 5) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c5] single-city Buffalo keeps geo URLs under locations while the homepage is their parent (F3) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c6] the recorded title run suggests a term only where real competitors agree on more than the business type, takes a thin read's first real title, and the suggestions pass the script check (criterion 6) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c7] a support hub needs an article: a hub or footer link with no article is refused, recorded Buffalo and e-commerce hold no hub, and national holds one only with an article (criterion 7) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-c8] no live file names the four removed subroutines and the IA skill asks the user nothing (criterion 8) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ia-c9] the recorded national and e-commerce runs hold the outputs, and the page-plan and duplicate checks pass (criterion 9) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ia-thin-band-c2] a model pair must land in the IA's Decisions naming both services and a reason, or check-page-plan refuses the deliverable (ia-thin-band criterion 2) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ipd-c1] the scope templates and the three recorded runs hold no Page Summary, Page Details or page sections, and the page-plan and duplicate checks pass (ia-page-detail-drop criterion 1) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [ipd-c1a] each re-recorded run marks every saved position 1-20 of every current read once, keyed by read id and position (ia-page-detail-drop criterion 1a) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ipd-c1b] the re-recorded Buffalo run keeps its geo page entries, title suggestions and areas-with-no-fact list (ia-page-detail-drop criterion 1b) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ipd-c2] the page-plan check refuses a page with role trust_credentials_page or footer_support_hub (ia-page-detail-drop criterion 2) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [ipd-c3] the architecture audit, recorded after the current Buffalo run, accepts the tree without the dropped sections (ia-page-detail-drop criterion 3) | MERGE / RENAME | [ipd-c3] the recorded audit passes the Buffalo IA with its page plan and fails it without, on the tree recorded after the current run (ia-page-detail-drop criterion 3, criterion 11) |
| stage 4: IA tree and plan > [mo-c1] three-office Buffalo: / holds home + the Buffalo landing; two cities on /, home + city off /, and a non-landing role on / stay MERGE_REFUSED (multi-office-home criterion 1) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [omk-c4] Buffalo: plan-pages prints the main keywords, one cell per place page in page order and one geo cell per geo page [mr-c6] | KEEP | Same case passes. |
| stage 4: IA tree and plan > [omk-c4][mr-c6] hand fixture: / and the hubs carry the first market region when covers_all, office pages the city; partial or absent market_regions print the bare term; a homepage term naming the region is not doubled; one office city prints no / cell | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [opl-c6] check-page-plan accepts the derived IA covering exactly the filtered pages and refuses a route holding an unlisted office page key with PAGE_KEY_UNKNOWN (office-pages-list criterion 6) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [rpf-c2] plan-pages treats a dropped page as having no read and an added page as read, the pages the report entries carry (read-pages-from-plan criterion 2) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [spas-c1] a local segment row typed INDUSTRY fails check-page-plan with UNMAPPED_IA_PAGE; typed SERVICE it passes and the writer maps it to service-page (segment-pages-are-services criterion 1) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [spas-c1] a national plan with an INDUSTRY row passes check-page-plan (segment-pages-are-services criterion 1) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [spas-c2] a local plan reads ecommerce_model presence as the e-commerce addon: a PRODUCT row passes with the key and is refused without it (segment-pages-are-services criterion 2) | KEEP | Same case passes. |
| stage 4: IA tree and plan > [spas-c2] a national plan with an e-commerce addon accepts both its INDUSTRY pages and a PRODUCT row | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 4: IA tree and plan > [spas-c2] check-page-plan takes e-commerce scope from facts/market.yaml ecommerce_model: an INDUSTRY row is refused, a COLLECTION row passes (segment-pages-are-services criterion 2) | KEEP | Same case passes. |
| stage 5: evidence > [we-c1] the Buffalo parse list holds each read's marked competitors per side up to the cap, each URL once with every reference, and logs the omitted ranks (criterion 1) | KEEP | Same case passes. |
| stage 5: evidence > [we-c2] a read with an unmarked saved position is refused naming the read, and nothing is written (criterion 2) | KEEP | Same case passes. |
| stage 5: evidence > [we-c3] the recorded Buffalo responses replay at $0 and give digests with the listed fields, opaque sorted ids and no rank (criterion 3) | KEEP | Same case passes. |
| stage 5: evidence > [we-c3a] a page whose parse holds no main content is not usable, a vendor-failed page is not usable, and a missing response is refused (criterion 3) | KEEP | Same case passes. |
| stage 5: evidence > [we-c4] the counts mark punished only when all three thresholds hold, inconclusive below the floor, and not_offered by the record rule (criterion 4) | KEEP | Same case passes. |
| stage 5: evidence > [we-c5] every threshold and cap comes from wireframe-defaults.json with its source, a change changes the outcome, and a cap below the floor is refused (criterion 5) | KEEP | Same case passes. |
| stage 5: evidence > [we-c6] one national and one e-commerce read give a parse list, digests and counts from committed marks and one recorded batch each (criterion 6) | KEEP | Same case passes. |
| stage 5: evidence > [we-c6a] the committed Buffalo scope is the page plan cut to the Buffalo office reads, its read-less pages and its geo pages (criterion 6a) | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 5: evidence > [we-c7] the evidence stage is listed as real and replays on the Buffalo scope and both synthetic fixtures (criterion 7) | DROP | Existing planner decision: R-TABLE |
| stage 5: evidence > [we-c8] evidence YAML sits under deliverables/architecture/evidence/<project>/, refuses one unknown key naming wireframe evidence, and vendor keys outside the shape still parse (criterion 8) | KEEP | Same case passes. |
| stage 5: evidence > geo-reads-leave-ia-plan F3: build-parse-list refuses a blank reads: key on a geo entry as PAGE_PLAN_INVALID and writes nothing | KEEP | Same case passes. |
| stage 6: wireframes > [psb-c1] every page brief section takes its sidecar section brief, and a sidecar brief edit reaches every page brief of that stem | KEEP | Same case passes. |
| stage 6: wireframes > [psb-c2] a card sub-point equal to a page ban or a stem operator topic is not emitted from the card, and the other sub-points stay | KEEP | Same case passes. |
| stage 6: wireframes > [psb-c3] on the recorded replays and the recorded Buffalo first round, every page brief section takes its sidecar section brief | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-a1] every page brief copies services and page_role from its route facts, and each geo page brief names its own area with one local-area topic for it on the section source | KEEP | Same case passes. |
| stage 6: wireframes > [wf-a2] a stem holding a page with an area and no local-area fails the gate AREA_SECTION_MISSING, and a set with no facts/local.md assembles and passes | MERGE / RENAME | [wf-a2] a stem holding a page with an area and no local-area fails the gate AREA_SECTION_MISSING |
| stage 6: wireframes > [wf-a3] the recorded Buffalo first round reassembles from its own inputs and model outputs to the committed first/ stem lists and briefs | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c10] stages.json lists stage 6 wireframes as real and every case is recorded | DROP | Existing planner decision: R-TABLE |
| stage 6: wireframes > [wf-c11] overrides apply to base and split stems, back a lock drop, and a stale override halts prep and assemble before any write | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c12] a card with an unknown key stops assembly naming wireframing, and no product file names the old brief keys | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c13] prohibited_sections and required_topics keys naming a section of the stem or split sidecar apply at prep, assemble and the gate; a typo, a section the stem lacks, a non-library required_sections id and an unknown stem halt OVERRIDE_STALE | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c13] route facts give every local page its own office, else its landing office, else its parent office, and each page brief carries that office | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c14] two offices sharing a stem: each page brief names only its own read and its own office records, a stale office stops assembly naming plan-units.ts, and an <office> stem ref resolves per office | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c1] the recorded Buffalo run replays: lists pass the hook, home exists, every page has one brief, locks are hosted or waived, gate passes | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c2] the gate passes a hand set, refuses each fault naming the page and field, and refuses nothing for a hero directive or digest overlap | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c3-recorded] the recorded Buffalo prep closed without stopping, logged the thin read count, and the thin pages briefs record the model call | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c3] a thin read is a unit with a logged count, prep closes, and its brief records the model call with a rationale | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c4] a disclosure without text names its pages at prep; a trust gap is a report until a section cites it | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c4a-recorded] withheld pages added after wireframing joined through the batch tools, and the finalize rerun names every changed brief | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c4a] a finalize rerun names exactly the pages whose brief changed, and an unchanged rerun names none | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c5] captcha-skipped and unread pages get facts-only briefs with no residue, and carry the model-picked borrowed bans with counts, reads and a rationale | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c5a] every recorded Buffalo geo page brief is facts-only (no_read) on the service-area stem | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c5b] every recorded Buffalo office service page has the local-area section | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c6a] the recorded Buffalo lock with no record offering is logged, hosted by no section, and waived on the record | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c7] the skill scripts hold no stem-list parser of their own | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-c8] the recorded national and e-commerce runs replay to stem lists and briefs the gate passes | KEEP | Same case passes. |
| stage 6: wireframes > [wf-c9] no skill or blueprint file names the removed competitor research | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 6: wireframes > [wf-f1] required topics survive an operator-added section on base and split stems | KEEP | Same case passes. |
| stage 6: wireframes > [wf-p1] punish-shaped counts drop no lock and ban no topic by themselves, and an unhosted lock without a waiver still stops assembly (criterion 1) | KEEP | Same case passes. |
| stage 6: wireframes > [wf-p2] punished sidecar picks write the bans and lock drops, each recording the counts weighed (criterion 1) | KEEP | Same case passes. |
| stage 6: wireframes > [wf-p3] the gate accepts a punished drop or ban naming a real read, topic and reason whatever the share, and refuses a missing one (criterion 2) | KEEP | Same case passes. |
| stage 6: wireframes > [wf-p4] assembly and traceability refuse a blank reason on a not-offered lock waiver | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 7: SEO planning > [seo-c1] buffalo recorded plan passes the planning check on the replayed wireframes | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c1] ecommerce recorded plan passes the planning check on the replayed wireframes | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c1] national recorded plan passes the planning check on the replayed wireframes | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c2] buffalo the planning check refuses a missing section, a missing fact and a missing H1, naming each page | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c2] ecommerce the planning check refuses a missing section, a missing fact and a missing H1, naming each page | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c2] national the planning check refuses a missing section, a missing fact and a missing H1, naming each page | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c4] planning writes no content cluster map and no live file names it | MERGE / RENAME | [seo-c4] no recorded planning output holds a content cluster map |
| stage 7: SEO planning > [seo-c6] stages.json lists SEO planning as stage 7 and every case is recorded | DROP | Existing planner decision: R-TABLE |
| stage 7: SEO planning > [seo-c7] buffalo the planning check refuses two plan routes sharing one H1, naming both | KEEP | Same case passes. |
| stage 7: SEO planning > [seo-c7] ecommerce the planning check refuses two plan routes sharing one H1, naming both | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 7: SEO planning > [seo-c7] national the planning check refuses two plan routes sharing one H1, naming both | DROP | Existing planner decision: see the matching named case in Decision notes below |
| stage 7: SEO planning > [seo-c8] the planning check holds primary_keyword and the title tag to the stamped plan keyword | KEEP | Same case passes. |
| stage 7: office coordinates in the recorded Buffalo plan (office-coordinates criterion 4) > LOCATION and HOME routes carry record coordinates, SERVICE-AREA routes carry no geo, and no [LAT]/[LONG] is left | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] a childless page links its tree parent once, tagged rel: parent, keeping the lock fragment; a childless root gets no row | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] a stem without the entry gets no section and no rows | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] carry writes one child-links row per tree child in plan order, replacing prep and stale rows to the same targets | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] child-links ends every enabled stem list and page brief; a stem without the entry has no such section | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] every spec names each to_route once among its child-links rows and once among its other rows, and a second carry run and a one-unit rewrite run match the first run | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c1] removing the override clears carried child-links rows and the brief on the next carry | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c4] carry writes inputs.office_type verbatim from the office landing entry, only on a page whose brief holds an office | KEEP | Same case passes. |
| stage 8: write-content prep > [clt-c4] the carried child-links section brief is the pattern purpose | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-a1] the Buffalo carry gives each geo page spec its own area topic in the local-area section brief, and the landing spec none | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-c1] buffalo prep carries wireframe briefs, sections and lock links without SEO copies | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-c1] ecommerce prep carries wireframe briefs, sections and lock links without SEO copies | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-c1] national prep carries wireframe briefs, sections and lock links without SEO copies | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-c2] prep refuses a route with no stem, a page with no H1 row and an unknown lock, writing no spec, and re-specs only the named units | KEEP | Same case passes. |
| stage 8: write-content prep > [wcp-c7] stages.json lists write-content prep as stage 8 | DROP | Existing planner decision: R-TABLE |
| stage table > stages.json lists the records stage as real | DROP | Existing planner decision: R-TABLE |

## Final new or renamed case identities

- [wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4) > [wfu-c4] geo_area takes its parent.route and town pages the route holding service/<slug>, other entries carry no sibling_place, and each marked spec holds one untagged link to parent_route beside a child-links row to the same route
- stage 1: records > Buffalo without confirmation: the shared phone stops the build and nothing is saved, while showing every office fact for confirmation (criterion 3, B-F1)
- stage 4: IA tree and plan > [ipd-c3] the recorded audit passes the Buffalo IA with its page plan and fails it without, on the tree recorded after the current run (ia-page-detail-drop criterion 3, criterion 11)
- stage 6: wireframes > [wf-a2] a stem holding a page with an area and no local-area fails the gate AREA_SECTION_MISSING
- stage 7: SEO planning > [seo-c4] no recorded planning output holds a content cluster map
- validate inputs: the committed capture inputs pass today's prep validators > every committed SEO plan passes check-seo-plan.ts against the replayed wireframes
- validate inputs: the committed capture inputs pass today's prep validators > every committed evidence set passes check-evidence.ts
- validate inputs: the committed capture inputs pass today's prep validators > every committed page plan parses strict and carries its stamp
- validate inputs: the committed capture inputs pass today's prep validators > every committed phrases run passes check-groups.ts
- validate inputs: the committed capture inputs pass today's prep validators > every committed reads plan, report and saved read passes its strict reader
- validate inputs: the committed capture inputs pass today's prep validators > the business facts of every case pass check-business-facts.ts
- validate inputs: the committed capture inputs pass today's prep validators > the wireframe prep gates accept the committed ecommerce inputs on a scratch copy

## Decision notes for removed or renamed initial cases

Reason classes: R-DUP replay-equality cover, R-EDGE duplicated input edge, R-TEXT doc/source-shape pin, R-TABLE stages.json row pin, R-REC recording hygiene without an independent outcome, R-FOLD folded into a kept case.

### Stage 1 records
- R-TABLE: describe stage table test for records
- R-FOLD: Buffalo no-confirmation stop (folded with B-F1 office facts into one case)
- R-DUP: byte-identical build-gbp-profiles stdout vs committed record
- R-EDGE: confirmation omitting Sanborn still stopping for Sanborn
- R-EDGE: confirmed read_place overriding office city
- R-EDGE: national/ecommerce synthetic-folder marking and checks
- R-DUP: facts/trust.yaml checks across buffalo/national/ecommerce
- R-EDGE: national fixture serving several states, ecommerce shipping to one country

### Stage 2 phrases (18 drops)
- R-TABLE: stages.json lists the phrases stage
- R-DUP: hand-written groups: ties, all-null fallbacks
- R-EDGE: an exact volume tie picks the first listed provider term
- R-EDGE: a record phrase naming the office city is its own city phrase
- R-EDGE: hand-written volumes: null after known
- R-EDGE: a hand-written geo-areas.md mixing bullets
- R-DUP: the targeted merge without --head-terms replaces only the named office entries
- R-EDGE: settings: read_services_per_office 10 with a source
- R-DUP: every Buffalo terms volume is the saved answer at its office code
- R-EDGE: market region pick on hand fixtures
- R-DUP: national: the country is the one location
- R-EDGE: national: a facts/market.yaml read_place wins
- R-DUP: e-commerce: phrases seeded from its categories
- R-TEXT: the keyword-research phase sits after
- R-EDGE: targeted planning creates a fresh office run folder
- R-DUP: [omk-c1] hand groups
- R-DUP: [opl-c5] a targeted office run merged
- R-TABLE: stages.json lists the reads stage

### Stage 3 reads
- R-DUP: Buffalo recorded run: every planned read saved ok (replay equality in report-builds covers it)
- R-EDGE: pause before a load (pause arithmetic)
- R-TEXT: the competition-research phase sits after keyword-research
- R-DUP: page 2 results take positions 11-20
- R-DUP: one wait-next call sleeps at most 100 s
- R-FOLD: [rpf-c1-bytes] report-reads byte-identical (the byte-preservation comparison is now restored inside rpf-c1 by repair F3).

### Stage 4 IA
- R-DUP: [ia-c3] a refused city keeps the pair whatever the other city says
- R-REC: [ia-c4] Buffalo: every unread page of the recorded report
- R-REC: [ia-c5] Buffalo: all 25 geo areas get a page
- R-EDGE: [ia-c5] single-city Buffalo keeps geo URLs under locations
- R-TEXT: [ia-c8] no live file names the four removed subroutines
- R-TEXT: [ia-c10] the IA checkpoint of each blueprint
- R-FOLD: [ia-c11] the recorded audit passes (folded into ipd-c3)
- R-FOLD: [ipd-c1] scope templates text scan (folded arm; behavioral checks kept in ipd-c1a/b)
- R-DUP: [spas-c2] a national plan with an e-commerce addon accepts both
- R-TABLE: [ia-c13] stage 4 is listed as real
- R-EDGE: [omk-c4][mr-c6] hand fixture keyword cells
- R-TEXT: the Page Plan key table states geo entries carry no reads
- R-TEXT: [grl-c3] contracts.md and local-pages.md ask for no reads on geo entries (empty describe shell; heading only)

### Stage 5 evidence
- R-REC: [we-c6a] the committed Buffalo scope is the page plan cut (equality covered by we-c1 + gsp-c2 pins)
- R-TABLE/R-DUP: [we-c7] evidence stage listed as real and replays (replay covered per-case in we-c3/we-c6; buffalo counts equality folded into we-c3)

### Stage 6 wireframes
- R-FOLD: [wf-p4] blank-reason waiver refusals (arm of the wf-p3 refusal matrix)
- R-DUP: [wf-c4a] hand rerun-names (the recorded finalize-rerun covers the behavior)
- R-REC: [wf-c3-recorded] prep closure and thin-read log pins
- R-REC: [wf-c5a] recorded geo briefs facts-only
- R-REC: [wf-c5b] recorded office service pages carry local-area
- R-REC: [wf-c6a] recorded lock with no record offering logged and waived
- R-REC: [psb-c3] recorded sidecar briefs carry through
- R-TABLE: [wf-c10] stages.json lists stage 6
- R-TEXT: [wf-c9] no skill file names removed competitor research
- R-TEXT: [wf-c7] no stem-list parser in skill scripts
- R-TEXT: [gso-c4] plan-units-before folders keep only the national and ecommerce rows
- R-FOLD: [wf-a2] refusal arm restored under its shorter name by repair F2. Only the duplicate no-facts/local.md positive arm remains removed, as D6 directs.

### Stage 7 SEO planning
- R-DUP: [seo-c7] national and ecommerce rows (buffalo row kept standalone)
- R-TEXT: [seo-c4] live-file content-cluster scan arm (output-absence arm kept)
- R-TABLE: [seo-c6] stages.json lists SEO planning stage 7

### Stage 8 write-content prep
- R-TABLE: [wcp-c7] stages.json lists write-content prep as stage 8
- R-FOLD: [wfu-c4] three positive rows merged into one (refusal rows kept)


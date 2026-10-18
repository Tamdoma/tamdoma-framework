# Systems map, slot A (2026-10-17, HEAD ef896529d)

Sources: the 29 seeds and 17 open charts in handed-index.md, read through fact extractions with path:line checked at HEAD. The citations below are as the extractions confirmed them, plus my own reads of `issues/open/agent-latitude/new-rules-pilot/brief.md:3-12` and `issues/chart/satellite-deploy-truth/CHART.md`.

## Stocks
- S1 Open defects: 75 open reports, 46 of them handed here. Inflow: consumer runs on a release. Outflow: merged leaves.
- S2 Stale framework files in consumer repos. Inflow: every release that removes files. Outflow: none without a marker (`admin-factory-update/scripts/run-factory-update.ts:197,368-384,755`). The 4 stale rule files throw at `hooks/infrastructure/enforcement/engine.ts:73-76` and block every Skill call (#283). Also #255, #250, #249.
- S3 Unfinished hook-state records (`.hook-state.json`):
  - deferred progressions (#290)
  - open dispatch records and output windows (#291)
  - killed-run records (#295)
  - held, uncommitted pages (#293)
  - stale phase index, accepted residue that still blocks, a hard break never superseded (#240, #261)
  - a launch marker never cleared (#235)
  
  Inflow: every abnormal exit, such as a host denial, an unverified transcript, a fork waiting on children, a failed attempt then a retry, or a blueprint change. Outflow: only the happy path, plus `recheck-completion.ts:88-90,122-128` for blocked records. Everything else is a hand edit.
- S4 Operator workarounds: waivers, accepted FAILED validations, hand-edited data files, scratch copies, local patches. Inflow: false-positive checks and missing producers. Outflow: a framework fix. Hand edits to shipped data (#281, #284) are overwritten by every update, so this stock refills.
- S5 Shipped-site defects nobody's check sees:
  - dead forms (#297, #269)
  - hub pages with no child links (#294)
  - unrelated dilutors (#292)
  - brand not matching the domain (#280)
  - home-services copy in other niches (#284)
  - slow pages and full-size images (#263, #264)
  - video with no Range support (#266)
  - admin CSP (#274)
  - D1 location (#239)
  - 307 canonicals (#193)
  
  Inflow: generation defects with no sensor. Outflow: an operator noticing in production.

## Reinforcing loops
- R1 Stale-file loop:
  1. Update removes nothing.
  2. Stale rules and hooks break Skill calls and typecheck (#283, #255).
  3. The operator patches or deletes them by hand.
  4. Update sees local edits and halts (#250), or the operator delays updating.
  5. Consumers run older code and hit already-fixed defects, which become more reports (S1).
  
  It also blocks every other fix from reaching consumers whole, so it caps the outflow of S1.
- R2 Workaround loop:
  1. A false positive leads to a waiver or hand edit.
  2. Waivers teach that red is normal (alarm fatigue).
  3. Real defects get waived too (S5).
  4. Updates overwrite hand edits (#281, #284), and the waiver is repeated.
- R3 Stuck-state loop:
  1. An abnormal exit leaves a record.
  2. Phase close refuses.
  3. A rerun is refused by the log-collision guard (`hooks/pretool/pretool-skill.ts:344-372`, #290), or it adds another record (#291, #293).
  4. The operator hand-edits `.hook-state.json`.
  5. The state machine and disk diverge further (#240 phase index).
- R4 Self-confirming tests:
  1. Fakes and fixtures are written from the code author's own belief: hand-typed Wrangler text (#275), install checks under the session environment (#200), fixture paths without spaces (#198, #190), a landing happy path that never runs the checker (#260).
  2. Tests pass, so no live check runs.
  3. Drift reaches consumers.
- R5 Charting backlog: one chart per symptom, with every fork waiting on attended answers. 17 charts sit at "pending handoff review" with no fork taken, while reports arrive faster than charts hand off. Autopilot is the operator's own fix for this loop.

## Balancing loops: sensor and target faults
Wrong target (checks pass on bad work):
- B1 `arch-discover-providers/scripts/build-pools.ts --check` compares file totals (`:689-717`), with citations need 0 (`:354`) and page_records summed across kinds (`:335-338`). The real target is network-plan's draw: `link-allocator.ts:190-193` and `generate-sitemap.ts:385-398` (#282, #285).
- B2 Install verification runs under the session-imported manager environment (`run-schedule-install.ts`, start plus `show -p Result`), but boot runs with the manager's own PATH (#200). The ExecStart quoting is never exercised with a space (#198).
- B3 Dilutor liveness reads `urls` while writers emit `pages[].dilutors[]` (`audit-core.ts:144,925`, #184). It finds none and passes.
- B4 All-noindex detection returns false on ENOENT (`dev-cf-workers-deploy/scripts/deploy-core.ts:752-757`). The wrong folder (`:2172-2174,:3035`, #270) silently means "not all noindex".
- B5 The upgrade test fake returns one text for every call (`dev-build-emdash/test/upgrade.test.ts:414`), so the JSON branch at `run-upgrade.ts:665-676` is never sensed (#275).

Wrong sensor (checks fail on correct work):
- B6 The completion sensor uses a transcript proxy:
  - end_turn on the last entry (`effort-evidence.ts:286-294`, #290)
  - a fork's end_turn while it waits on children (`subagentstop-skill.ts:65-87`, `effort-evidence.ts:384-412` with a 5000 ms wait, #295)
  - typed slash commands never registered (#241)
  
  The target should be the step's log and outputs, which `recheck-completion.ts` already reads.
- B7 Parser or scope sensors read the wrong thing:
  - page links read as files (`_shared/scripts/mockup-dependencies.ts:11,58`, #271)
  - mid-scroll sampling under smooth scroll (`motion-probe.mjs:172,195,218`, #272)
  - an empty string read as a path (`check-candidate-bindings.js:274-279`, #276)
  - tags compared on different elements (`verify-mockup-fidelity.js:103,121,324-326`, #287)
  - wrong path base (`check-extracted-entries.js:464,508`, #288)
  - URL cut at `)` (`content-weaver-contract.ts:988`, #289)
  - image fields counted as prose (#242)
  - escaped pipes (#243)
  - `var(--x)` read as a font name (#265)
  - liveness probed before claim and import (#237)
- B8 Incomplete target set:
  - fragments taken from copy headings, not mockup ids (`candidate-binding.js:575-600,833-845`, #278)
  - H2 labels that never render, counted as units (`:1049-1070`)
  - a literal formspark action (#248)
  - absent conditional outputs (#245)
  - a consumer deletion of a framework-internal file counted as a local edit (#250)
  - a manifest from another producer (#260)
  - byte-identical images required where resizing is intended (#264, `compare.ts:281-283`)
- B9 Late sensor: the persona schema cap of 200 characters (`persona.schema.json:57-61`) fires in the consumer's run (`generate-persona.ts:637`), never in framework tests on the shipped templates (`archetypes.json:367,412,457,502`, #281). Missing inputs fire in the consumer's run (`design-create-compositions/SKILL.md:185,188`, #273), not when a blueprint is authored.

Missing sensor (no balancing loop at all):
- B10 No check exists for:
  - hub-to-child links (#294)
  - copy versus what the form does (#297)
  - dilutor topic fit (#292)
  - brand versus domain (#280)
  - identity versus niche (#284, `generate-persona.ts:477-486` filters by blacklist only)
  - the EmDash form role (#269, `block-map.json` has 13 roles and no form)

## Wrong inflows and outflows
- Writer and reader each hold their own copy of a shape. Every copy is an inflow of drift:
  - input names (#277)
  - path base (#286, #270, #288)
  - empty astroComponent (#276)
  - dilutor shape (#184)
  - config filename (#188)
  - schema version (#194)
  - action marker (#248)
  - comp-id element (#287)
  
  The operator already chose the fix direction: a writer-owned loader (agent-latitude file-shapes). It is piloted on sitemap, persona, link plan and dilutors, and widening waits on the operator's comparison.
- Phases are declared without a producer for their inputs:
  - phase 0 (#258)
  - wireframe_path (#259)
  - manifest (#260)
  - ia_path and content manifest (#273)
  - design_system_path (#262)
  - SITE (#234)
  - repo connection (#236)
  - cf_hosting_pool (#279)
  - child lists (#294)
  - product facts (#205)
  - drip inputs (#188, #214)
  - pages json (#247)
- Missing outflows:
  - retired files (S2)
  - stuck records (S3)
  - the launch marker (#235)
  - a live site's path into EmDash (#232)
  - Formspark settings after provisioning (#238)
  - a frozen network's read path (#194)
- Outside behavior assumed, never observed:
  - systemd (#198, #200)
  - `whoami --json` (#185)
  - trailing slash (#193)
  - Range (#266)
  - D1 location (#239)
  - the CSP merge (#274)
  - forked AskUserQuestion (#298)
  - typed slash commands (#241)
  - forks waiting on children (#295)
  - swr with cache.put (#263)
  - smooth scroll (#272)
  - BOM and crawl names (#267, #257)

## Root classes and the change that removes each
- K1 Stale-file outflow (S2, R1): #255, #283 (full match of #255's mechanism), #250, #249. Fix: update retires exactly the shipped files the release removed, markerless or not, and keeps local edits. This is the highest leverage, because every other fix reaches consumers through it.
- K2 Stuck-record outflow (S3, R3): #290, #291, #293, #295, #240, #261, #241, #235 (launch.json). Fix: every record a hook writes has a terminal transition on every exit path, decided from the step's log and outputs (the B6 target). One supported replay or retire command replaces hand edits. Real dependency: new-rules-pilot changes the same hooks' failure path ("one failure path ... pending-halt gate goes", `new-rules-pilot/brief.md:8`), so these leaves are blocked-by new-rules-pilot.
- K3 Producer chain (inflow): #258, #259, #260, #273, #277, #262, #234, #236. Fix: each missing producer is added or the requirement is removed. One framework test walks every blueprint's phases through the handoff resolver on an empty project and fails on MISSING. That moves the B9 sensor from the consumer's run to framework CI, and it is an added test, not a framework change. Open question: does contracts-verify already scan this (`contracts-verify.ts:5`)?
- K4 Check accuracy (B7, B8): #242, #243, #252, #253, #265, #271, #272, #276, #278, #286, #287, #288, #289. Fix: each check is corrected, and its test must pass one real correct output from the producer it checks (kit, writer or recorded run) and fail one planted defect. The good case must come from the producer, never be hand-typed, which removes R4 for checks.
- K5 Wrong targets on capacity and fit (B1, B3, B4, B10) on the satellite plan: #282, #285, #292, #280, #281, #284, #294, #279. Fix: `--check` runs network-plan's own draw functions, so its target is the consumer's need. The shipped templates are tested against the persona schema (B9 moved earlier). Identities and dilutors are filtered by the site's niche and topic. Hub briefs carry their child list, and a verify check fails a hub without child links. Real dependency: the persona, dilutor and sitemap loaders come from new-rules-pilot.
- K6 Runtime truth (outside behavior): #198, #200, #185, #193, #266, #270, #239, #274, #263, #264, #298. Fix: decide from one real observation (the Take operation-proof rule) and verify under the environment where the thing runs. For example, the unit's own environment at boot means `Environment=PATH` in the unit, because wrangler's `#!/usr/bin/env node` makes `process.execPath` insufficient.
- K7 Promise versus capability: #269, #297, #238, #232, #205, #188, #214, #194. Fix: the copy and the declaration match what the site actually does, or the capability is built. For example, satellites render no form they cannot send. Each is its own outcome.
- One-offs: #253 (MedicalSpa), #267/#257 (crawl format), #190 (test paths).

## Proposed destinations (handed list only; 17 charts become 16 plus 1 new)
1. framework-update-clean adds #283 as a duplicate source of #255, with its 4 stale-rule evidence. Go first: it is the outflow every other fix needs.
2. walk-resume (phase close) adds #290, #291, #293, #295. Destination: a run can always close its phase with no hand edit of hook state. Blocked-by new-rules-pilot.
3. blueprint-walk adds #273, #277, #298. Destination widens to the advertising-landing-page walk through composition-maps, plus a blueprint-chain test.
4. check-accuracy adds #271, #272, #276, #278, #286, #287, #288, #289. Destination: the website build and content checks report only real defects, each proven on real producer output.
5. NEW satellite-plan-fit: #279, #280, #281, #282, #284, #285, #292, #294. Destination: network-plan passes only when every site can be drawn, and the brand, persona, identity, dilutors and hub links fit each site's topic and domain. Blocked-by new-rules-pilot for the loaders.
6. forms-wiring adds #269 and #297. Destination: every form a framework site shows sends its data, and the copy claims no more than the form does.
7. emdash-speed adds #274. Destination: the EmDash runtime wrapper serves cache, images and the admin correctly.
8. test-paths-with-spaces adds #275. Destination: framework tests run real inputs, meaning any checkout path and recorded tool answers.
9. video-range adds #270 (same deploy-core surface, the static Worker serve path). This is weak, and #270 could stand alone.
10. redirect-inventory absorbs seo-crawl-exports. They share one real crawl under the approved profile and one need (the Screaming Frog licence).
11. The rest keep their own chart: emdash-launch, emdash-live-adoption (blocked-by emdash-launch's leaves), emdash-fleet-unattended, satellite-current, satellite-deploy-truth (#184 blocked-by new-rules-pilot for the dilutor loader), satellite-frozen-read, product-facts-intake.

## Forks per destination (A picks)
- framework-update-clean, retired-files: pick retirement through shipped release tuples for markerless repos, plus a one-time repair for stamped repos. Keeping the closed "removes nothing" lock keeps R1 running.
- walk-resume, completion target: pick the step's log and outputs as the terminal signal, with transcript signals kept only as effort evidence. Waiting longer than 5000 ms only moves the race.
- check-accuracy, fixture rule: pick a real producer output per check. A hand-typed good case re-creates R4.
- satellite-plan-fit, capacity check: pick `--check` calling network-plan's draw. A duplicate formula in build-pools drifts again.
- forms-wiring, satellites: pick no form on satellites, with copy saying how to reach the client. Wiring Formspark into the satellite renderer adds a provider, a secret and a cost per site.
- emdash-fleet-unattended, unit-runtime: pick `Environment=PATH` built from the install-time PATH with the bun directory first, plus ExecStart quoting. `process.execPath` fails for wrangler's node shebang. Pitfall: a version-specific mise path breaks after a tool upgrade, which the health timer surfaces.

## Pitfalls over the work's lifetime
- Widening the new rules early. Fixes on non-pilot workflows stay within today's rules, and loader migration waits for the operator's comparison (agent-latitude Taken).
- Removing a check to stop a false positive. The agent-latitude check-retirement lock says only the operator retires a check, so fix the sensor instead.
- A blueprint-chain test that hard-codes today's phases goes stale. It must read the blueprints and skill-dependencies, never a copied list.
- Retirement deleting a consumer-edited file. Remove only exact shipped tuples, and keep edits (retired-files finding `:16`).

## Questions the map leaves open
- Q1 Does contracts-verify or validate-skill-deps already check the producer chain per blueprint?
- Q2 Does new-rules-pilot's "one failure path" already cover #291's host-denied record and #293's retry, which would shrink K2?
- Q3 Should #298's forked skills run inline, or take approvals before dispatch as #179's fix did (`issues/closed/analytics-apply-run/preflight-inputs/design.md`)?

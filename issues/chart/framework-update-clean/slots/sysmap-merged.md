# Systems map, merged A and B (2026-10-17, HEAD ef896529d)

Inputs: map-A.md, map-B.md (same folder). The tags name the slots that wrote each line.

## Evidence corrections
- #283: the updater already removes installed-owned files missing upstream (`run-factory-update.ts:404-412`). Only markerless adoption plans no removal (`:197,:368-384,:755`), so #283 has the same mechanism as #255 (A,B).
- #279: a hosting picker exists (`dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:38`). The gap is the cross-network inventory, distinctness, and adding the pool after init trips CONFIG_HASH_MISMATCH (`network-plan.ts:604,612`) (B; A's fact pass confirms the hash).
- EmDash fit preflight now refuses before config writes (`launch-core.ts:212`), but it still edits runtime and review mode before launch finishes (`:232`) (B).
- Stop-token evidence fails in both directions. #290 rejects finished work without end_turn, and #295 treats a waiting fork's end_turn as death (A,B).
- #269's fixture maps the form to a CTA on purpose (`comp-contact-form.astro:2-5`), and an unmapped role raises ROLE_UNMAPPED (`convert-fit.ts:335-340`) rather than falling back (A,B).

## Stocks and root classes
| Class | Stock | Wrong inflow | Missing outflow | Tags |
|---|---|---|---|---|
| K1 release reconciliation | stale framework files, repeated local edits, unreadable frozen networks | markerless adoption, an incomplete release strip list, schema bumps with no old reader | no retirement for markerless or stamped leftovers, no frozen-read path | (A,B) |
| K2 state transitions | unfinished dispatches, deferred progressions, held pages, old findings, stale phase index, launch marker | admission recorded as execution, a turn stop recorded as terminal, a retry treating its predecessor's files as foreign | no supported retire, supersede or ownership transfer, so hand edits of `.hook-state.json` | (A,B) |
| K3 boundary disagreement | unusable handoffs, falsely blocked phases | separate names, path bases, inventories and parsers for one artifact, and phases with no producer for a required input | each overlay repairs one run only | (A,B) |
| K4 wrong quality target | off-topic dilutors, orphan hubs, niche-blind identities, inert forms with receipt copy | count and shape targets standing in for fit and delivery | no sensor, so the defect ships | (A,B) |
| K5 evidence differs from execution | escaped runtime defects, green but wrong checks | fakes from the author's belief, one-environment verification, sampled state | no real-tool or served-behavior proof | (A,B) |

## Reinforcing loops
- R1 False gate, then workaround, then drift. Waivers and hand edits change the verified material, and updates erase the edits, so the block returns (A,B). Alarm fatigue lets real defects through waivers (A).
- R2 Stale-file loop. No retirement leads to broken hooks, then hand deletes, then local edits, then a halted update and older consumer code, which re-hits fixed defects. It caps the outflow of every other fix (A).
- R3 Stuck-state loop, in two forms:
  - A record blocks close. The rerun is refused by the log-collision guard (`pretool-skill.ts:344-372`) or adds records, which leads to hand edits (A).
  - A failed attempt dirties the baseline. The retry holds it, so pages stay uncommitted forever (`step-baseline.ts:110,294`) (B).
- R4 Self-confirming tests. A fake agrees with the code, so the release goes green, the consumer finds the defect, and they patch locally (`upgrade.test.ts:414`, Pages whoami, the CTA form fixture) (A,B).
- R5 Quota loop. Site-wide uniqueness and count quotas lead to more citations, poorer fit, filler and rewrites (`link-allocator.ts:185`) (B).
- R6 Charting backlog. 17 charts sit at pending with no fork taken. Autopilot is the operator's fix (A).

## Balancing loops: sensor and target faults
Wrong target, passing bad work:
- build-pools `--check` totals versus network-plan's draw (`build-pools.ts:338,354,689-717`; `link-allocator.ts:190-193`; `generate-sitemap.ts:385-398`) (A,B)
- install verification under the session environment versus boot (#200) (A,B)
- dilutor liveness on `urls` finds none and passes (`audit-core.ts:144,925,1090`) (A,B)
- the all-noindex ENOENT returns false (`deploy-core.ts:752-757,768`) (A,B)
- the upgrade fake (#275) (A,B)

Wrong sensor, failing correct work:
- completion by stop token (#290, #295, #241) (A,B)
- references by role: links read as files (#271), anchors (#278), a form action (#248) (A,B)
- path bases (#286, #288, #276) (A,B)
- parsers: Markdown URL (#289), escaped pipes (#243, the real parser is `_shared/libraries/meta-slice/meta-mapping.js:9,60`, B), prose versus metadata (#242), FAQ and lead-ins (#252), `var()` fonts (#265), mid-scroll (#272), the wrapper tag (#287) (A,B)
- liveness probed before import (#237) (A,B)
- byte-equal images where resizing is intended (#264) (A,B)

Late sensor:
- the persona cap fires in the consumer run (#281) (A)
- missing inputs fire at run time, not at blueprint authoring (#273, #259, #260) (A)

No sensor: hub to child links, copy versus form, dilutor fit, brand versus domain, identity versus niche (A,B).

Targets that must stay: missing expected input fails, real endpoint verification, account identity, consumer-edit preservation, actual termination before releasing a writer (B). Never fix a false positive by treating missing evidence as success or exempting a whole class (A,B).

## Destinations (where the slots differ, both are shown)
- framework-update-clean adds #283 (A,B). Pick:
  - retire exact shipped tuples, markerless and stamped, keeping local edits (A,B)
  - exclude only the release workflow (B)
  - #249 stays held on provenance (B)
- walk-resume adds #290, #291, #293, #295, #298 and moves #258 (with the phase-zero fork) in from blueprint-walk, because deleting phase 0 shifts the indexes that phase-reconcile owns (B). A had #258 and #298 in blueprint-walk.
- Landing route inputs (#259, #260, #273, #277) (A,B). B merges this with check-accuracy into one landing-pipeline chart. A keeps them as two charts: blueprint-walk for inputs, check-accuracy for sensors.
- check-accuracy adds #271, #272, #276, #278, #286, #287, #288 (A,B). On #289, A puts it here and B puts it in satellite-plan-fit.
- forms-wiring adds #269 and #297 (A,B).
- NEW satellite-plan-fit: #280, #281, #282, #284, #285, #292, #294, plus #289 (B). On #279, A puts it here. B makes a separate satellite-hosting-assignment chart, because inventory and reservations have other owners.
- On #274, A puts it in emdash-speed (the runtime wrapper surface). B puts it in emdash-launch (first boot usable).
- On #270, A puts it in video-range (weak). B makes a new deploy-artifact-root chart.
- On #275, A puts it in test-paths-with-spaces (tests run real inputs). B makes a new emdash-upgrade-replay chart.
- seo-crawl-exports and redirect-inventory merge on one real crawl (A,B).
- The remaining charts are kept (A,B): emdash-launch, emdash-live-adoption, emdash-fleet-unattended, satellite-current, satellite-deploy-truth, satellite-frozen-read, product-facts-intake.

## Fork leanings
- Completion terminal. A: the step's log and outputs. B: host-correlated lifecycle plus attempt identity, with a turn stop distinct from the final handback, proven on the host. B's objection to A: DONE alone can release a still-writing child. Both: never a stop token alone.
- Retry ownership: same-work inheritance with hash evidence after the predecessor is terminal (B).
- Phase zero: delete it after entry setup is proven, with reconcile by unique phase name shipping first (B). Typed skills are refused early unless host parity is proven (B). For #298, decisions are collected before the fork is dispatched (B, A Q3 via #179).
- Capacity: `--check` runs the planner's own draw functions (A,B). Citation fit is judged per page, with reuse across pages (B). A niche filter (A) versus niche-neutral identities plus niche context (B). The brand and domain pair is set before hashing, through `business_name_override` (B).
- Persona cap: test the shipped templates against the schema in framework tests (A). Check the readers, then adjust or remove the cap (B).
- Satellite form. A: render no form. B: truthful no-delivery copy, because frozen renderer revisions change only through the version path.
- Unit runtime. A: `Environment=PATH`, with the bun directory first, then the install-time PATH (wrangler's `#!/usr/bin/env node` needs node). B: explicit runtime executable propagation including descendants, warning that a captured PATH goes stale.
- emdash recovery: the locked placeholder redeploy, then gate close, then rerun (B). D1 location is explicit for new databases (B). Admin CSP is route-owned and keeps core's policy (B).
- Crawl: export names only after a real crawl, with an immutable run id (B).
- Test paths: fileURLToPath in the affected harnesses, with no repo-wide ban (B).
- Video: prove native Range first (B).
- #253: correct the entry, add no lint (B).

## Real dependencies
- The phase-reconcile change goes before or with the phase-zero deletion (B).
- D9 fresh launch comes before D10 adoption proof (A,B).
- Citation fit and count policy come before capacity (B).
- new-rules-pilot (open, check.fix) changes the shared failure path ("a failed step keeps its failed dispatch record ... until a later dispatch supersedes it", `issues/open/agent-latitude/new-rules-pilot/brief.md:8`) and adds the sitemap, persona, link plan and dilutor loaders (`:10`). So walk-resume's supersession and retire leaves, satellite-plan-fit's loader readers and #184's dilutor reader are blocked-by new-rules-pilot (A). B is silent on this.

## Cross-chart rules (A,B)
- Every corrected check passes one real producer output and fails one planted defect, and the good case is never hand-typed.
- Missing or empty evidence never passes.
- Fix the sensor. Only the operator retires a check.
- Terminal state is never decided by a transcript stop token alone.
- Verify in the environment where the thing runs.
- One authority per shape. No new copies, and no loader rollout beyond the pilot until the operator's comparison.

## After B's rebuttal (rebuttal-B.md, 2026-10-17)
B conceded R10 (blueprint-walk and check-accuracy stay split, #289 in check-accuracy), R12 (render no satellite form, changed through the normal renderer publication path with the contact and thank-you templates and checks), R13 (a verified unit PATH covering the actual descendant executables, proven on the whole scheduled chain before login, re-rendered when runtime paths change) and R14 (#269: the CTA fixture is B's finding, the ROLE_UNMAPPED refusal is A's).
A conceded:
- R1: only leaves consuming new-rules-pilot's four loaders or its failed-step rule are blocked-by it. Resume and retired dispatch, the DONE-log collision and the output window stay unchanged there (`new-rules-pilot/design.md:14`). Widening still waits on the operator comparison.
- R2: the rule "missing or empty evidence never passes" is replaced by "missing required evidence or missing expected identities fails, and a valid empty scope passes" (`new-rules-pilot/brief.md:22`).
- R3: the rule "the good case is never hand-typed" is replaced by "one actual producer-to-reader good case at each repaired boundary, with synthetic variations allowed beyond it". Real recordings stay required for pinned outside-tool fakes.
- R4: #283 is explained by markerless-origin leftovers until the affected files' ownership history is established (`run-factory-update.ts:325,404`).
- R5: #241 is an entry and admission parity defect, not a stop-token defect. #258 goes to walk-resume.
- R6: accepted outputs and terminal execution get separate predicates (`skill-completion.ts:185-205`, `subagentstop-skill.ts:65-75`). The host signal is chosen after a suspended-parent and final-handback probe. DONE plus files is never the sole terminal authority.
- R7: the persona cap is settled by checking whether any reader needs it, and template tests then verify that decision (`generate-persona.ts:420-432`, `persona.schema.json:57`).
- R9: #279 gets its own chart.
- R11: #274 goes to emdash-launch, with usable admin under core's CSP as the outcome (`pattern-emdash-worker.ts:62-68`).

A's autopilot split pick, "1a 2a 3a":
- 1a: 19 charts. #270 goes to check-accuracy and #275 to test-paths-with-spaces, each its own leaf. B's standing dissent (R8) is that these should be separate charts so their acceptance criteria stay distinct. A keeps one leaf per issue, so the criteria stay distinct, and saves two chart reviews. #275's real recording already exists, so it is local work.
- 2a: redirect-inventory and seo-crawl-exports stay separate charts and share one real crawl as proof, because no folder-merge rule exists.
- 3a: the narrowed new-rules-pilot dependency from R1.
- Order: framework-update-clean first, because the stale-file loop caps every other fix.

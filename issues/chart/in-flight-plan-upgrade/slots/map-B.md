# Slot B territory map

Independent opening map, 2026-11-11.
Checkout inspected at HEAD d41fd0ce3f.
No other agent's map or terminal was read.

## Position

F1. The proposed cause is too broad.
`PLAN_DRIFT` protects deployed snapshot entries, not every saved plan.
A cycle-free, never-deployed plan already redraws under current code.
It now re-derives its link-plan/dilutors pair too.
Evidence: `network-plan.ts::planSites`, `checkDrift`, `planPairEquals`.

F2. Most of the six cited issues do not establish a need for plan migration.
They include allocation failures, maintenance reading the wrong page set,
and a checker using a different renderer contract from the build.
A plan-format upgrader would leave those causes in place.
See the issue-by-issue account below.

F3. There is a real boundary worth fixing before adding a migration system.
`planSites` defines `updateRun` as any update-cycle history.
`affectedSites` then selects only open cycle members.
But predeploy repair opens cycles with `baseline: 'none'`.
Those sites can still be in their first build.
Consequently, cycle-free replan is narrower than never-deployed replan.
Evidence: `network-plan.ts::planSites`,
`lib/update-cycle.ts::affectedSites`, `cycleBaseline`,
`dilutor-opener.ts::recordSwapIdeas`, and runbook `## Commands`.
I inspected `recordSwapIdeas` references and the documented baseline contract,
not every internal write in that function.

D1. Prefer an explicit predeployment replan/rework path using the existing
producers, with a defined effect on existing work.
Do not start with a chain of historical format converters.
First prove a case the existing cycle-free path cannot handle.
This is a recommendation, not an operator decision.
Evidence for reuse: `runPlan`, `previewSiteDraws`, `boundFitInput`,
`prepare-briefs.ts::main`, and runbook `## Rework`.

D2. Keep frozen renderer history and live-network compatibility out of
the proposed deletion budget.
An upgrade forbidden from touching live networks cannot eliminate the
readers required by those networks.
Evidence: `resolveRendererVersion`, `ledgerBuildContract`,
and the operator's binding in this brief.

## Evidence names and limits

Paths below are relative to this repository.
These abbreviations name exact directories, not new components.

| Reference | Directory |
| --- | --- |
| P | `.claude/skills/arch-plan-satellite-network/scripts/` |
| D | `.claude/skills/_shared/scripts/` |
| L | `.claude/skills/_shared/libraries/` |
| W | `.claude/skills/write-satellite-content/scripts/` |
| R | `.claude/skills/dev-render-satellite/scripts/` |
| H | `.claude/skills/design-satellite-homepage/scripts/` |
| N | `.claude/workspaces/seo/satellite-network/` |
| Q | `.claude/skills/arch-discover-providers/scripts/` |

The earlier unqualified function names refer to these paths.
I read the named producer, loader, boundary and comparison code.
Search results alone are identified where the consumer was not read fully.
This was a static investigation, not a successful end-to-end replay.
No paid call, external call, network request, test run or temporary probe ran.
No production consumer repository was inspected.

## 1. What a recorded plan contains

F4. There are three different meanings of recorded here.

1. P1: A completed plan is any `phase_log` entry with
   `phase: network-plan`, `status: completed`.
   A later failed run does not erase that fact.
   Evidence: `D/site-draws.ts::isPlanRecorded`.
2. P2: A deployed baseline is a site snapshot under the control root,
   `deployed/<site>/current.json` pointing to
   `revisions/<revision>/{snapshot.json,tree/}`.
   Evidence: `N/lib/deployed-snapshot.ts::currentSnapshot`, `publishSnapshot`.
3. P3: A renderer pin is `07-build/build-record.json::renderer_version`,
   optionally overridden by `00-network/renderer-upgrade.json`.
   It is written during build/design, not by `network-plan`.
   Evidence: `R/render-sites.ts::resolveRendererVersion`,
   `L/build-record.ts::writeBuildRecord`, `H/design-prep.ts` upgrade block.

F5. The exact per-site output list of `planSites` is seven files.
Every site is staged before final-file renames start.
The rename loop is sequential, so an I/O failure can still leave a partially
published network. This is not a whole-directory transaction.
Evidence: `P/network-plan.ts::planSites`, `staged`, `stagedBySite`.

| Artifact | Writer | Readers inspected or located | Marker today |
| --- | --- | --- | --- |
| A01 `01-persona/persona.json` | `generatePersona`, staged by `planSites`. Update snapshots can supply the recorded bytes instead. | `planSites`, `peerState`, `previewSiteDraws`, `W/prepare-briefs.ts::siteInputs`, `W/verify-network.ts` site loader, `R/site-dist.ts::loadSiteInputs`. | `_schema_version: 1.1.0`. Strict current loader. Raw peer reads also accept pre-identity personas. |
| A02 `01-persona/persona-log.json` | `generatePersona`, final paths substituted by `planSites`. | `planSites` keeps a snapshot or working log. Fixture boundary/read references found. No other production TS reader found by literal filename search. | No schema/version marker. The log records skill, status, paths, persona/cell and deterministic seed. |
| A03 `03-ia/sitemap.json` | `generateSitemap` through `previewSiteDraws`, then title projection and appended ideas in `planSites`. | `recordedFitSites`, `peerDrawState`, `siteInputs`, verify site loader, `H/design-prep.ts` site loop, `R/design-facts.ts::loadDesignFacts`, `loadSiteInputs`. | `_schema_version: 0.1.0`. This same marker spans several semantic changes. |
| A04 `02-schema/schema.json` | `P/schema-mapper.ts::renderSiteSchema`, called by `planSites`. | `loadSiteInputs` and `R/site-dist.ts::fillSchemaPayload`. Build hashes the schema directory. Content briefs carry its path. | `_schema_version: 0.1.0`, plus `_identity_binding_hash`. The binding hash is an identity invariant, not a format version. |
| A05 `04-content/link-plan.json` | `P/link-allocator.ts::allocateSiteLinks`, staged by `planSites`. | `peerState`, `siteInputs`, verify, `loadSiteInputs`, `resolveShutdownRoutes`. | `schema_version: 0.2.0`. Different from the older per-page-link contract. |
| A06 `04-content/dilutors.json` | `allocateEligibleDilutors` / `allocateDilutors`, staged by `planSites`. Content finalization also applies resolved swaps. | `preservedDilutors`, `loadSwapContext`, `siteInputs`, verify, `finalize-network.ts`, build hashing. | `schema_version: 0.1.0`. Shared with the standalone link-plan skill's dilutor schema. |
| A07 `06-images/slot-plan.json` | `P/slot-planner.ts::planImageSlots`, staged by `planSites`. | Drift check and fixture/render-expectation/update-replay harness references found. No production TS filename reader beyond the planner was found. I did not trace every instruction-driven image input. | `_schema_version: 1.0.0`. |

A01/A02 marker evidence: `generate-persona.ts::generatePersona` and
`arch-define-entity/data/persona.schema.json`.
A03: `generate-sitemap.ts::generateSitemap`, sitemap schema and contract loader.
A04: `schema-mapper.ts::renderSiteSchema`.
A05/A06: allocator interfaces and `link-plan-contract.ts`.
A07: `slot-planner.ts::planImageSlots`.

F6. Init writes additional state before that seven-file plan.

| Artifact | Writer and reader | Marker / boundary |
| --- | --- | --- |
| A08 `<control-root>/ledger.json` | `P/init.ts::runInit` through `N/scripts/satellite-ledger.ts::createNetworkLedger` / `newLedgerHeader`. Planning appends phase entries through `updateNetworkLedger`. Readers include init, planner, content, design, renderer, operator commands, deploy and status. | New ledgers are `_schema_version: 0.4.0`. Schema accepts 0.3.0 and 0.4.0. `updateNetworkLedger` refuses changing it. No plan-format version is stored. |
| A09 `00-network/persona-seeds.json` | `runInit`: `{seed: configHash, sites: siteIds}`. Written before the ledger. | No shape marker. Literal-reader search found fixture/harness uses, not a production planner load. Current plan derives its seed from the ledger config hash through `drawSeedHash`. |
| A10 `<control-root>/satellite-network-config.json` | Operator input. Fresh `runInit` rewrites it with assigned hosting labels and pool entries, validates it, then freezes the canonical hash. | `_schema_version: 0.6.0`. `readSatelliteConfig` refuses incompatible config. Description explicitly says no upgrade step exists. |

Init can call the hosting service on the fresh path.
Do not use fresh init as a supposedly free replan probe.
Evidence: `P/init.ts::runInit`, hosting assignment call.

F7. Research supplies other recorded inputs, not outputs of `network-plan`.
An upgrade must say whether it changes these inputs too.

| Artifact family | Writer | Reader / marker |
| --- | --- | --- |
| A11 `00-network/providers.json` | `Q/build-providers.ts::buildProviders`, `main`. | Planner, draw preview, content dossier. `_schema_version: 1.0.0`. I inspected producer references/shape, not every ranking rule. |
| A12 `00-network/pools/**` | `Q/build-pools.ts::buildFiles`, `main`. | Shared draws / sitemap generator. Includes `name-topics.json` 1.0.0, `page-records.json` 1.0.0, `qa-questions.json` 2.0.0, `qa-topics.json`, slug pools, neighborhoods and QA scopes 0.1.0. Current research uses multiple geography files. |
| A13 `00-network/citations.json` | `buildFiles`, `citationsPoolFile`, `runRecordedBuild`. | Fit, facts, planner and swap/cadence machinery. `_schema_version: 1.0.0`. Recorded build appends citations without rebuilding draw pools. |
| A14 `00-network/dilutor-eligibility.json` | `Q/dilutor-fit.ts::main`, `P/dilutor-contract.ts::buildEligibilityFile`. | Planner and maintenance openers. `schema_version: 1.0.0`, binding hashes for config, citations and pages. These hashes identify judged inputs, not a planner release. |
| A15 `00-network/topic-facts.json`, captures and judgment inputs | `Q/topic-facts.ts::main`, `buildTopicFactsFile`, `runCapture`. Research records observations/judgments too. | Content prep, facts freshness and replay. Facts use `_schema_version: 1.0.0`. I inspected the facts binding/output code references, not the entire capture protocol. |

There is no one plan-release marker covering A01–A15.
Per-file versions do not mean all values were generated by today's code.
Evidence: version literals above and `runPlan` phase entry:
input/output hashes, deliverables, timestamps and status, with no planner version.

F8. These later records are separate from the plan but matter for rework.

1. A16: Page briefs, pages, evidence, weave manifest, editorial direction,
   chrome, home-display and choice files live under `04-content/`.
   Prep, writer/assembler, finalizer and verify own them.
   Examples of markers are page frontmatter 2.0.0, evidence/manifest 1.0.0,
   chrome 1.0.0 and home-display `schema_version: 1`.
   Evidence: `W/prepare-briefs.ts::main`, `briefJson`,
   `W/assemble-page.ts::main`, `W/finalize-network.ts`,
   `L/chrome-copy.ts::parseChromeJson`, `W/home-display-contract.ts`.
2. A17: Homepage directions, design requests, renderer-upgrade intent,
   package manifest/templates/fonts and tokens are design/build records.
   Package manifest version is 2. Old homepage manifest version is 1.
   The upgrade intent is `{to_version, site_ids}` without a format marker.
   Evidence: `H/design-prep.ts`, `L/site-design.ts::parseSitePackage`,
   `L/homepage-design.ts` manifest loader. I did not inventory every repair log.
3. A18: Build record, pooled variant assignment, photo placement, favicon
   assignment, review captures/findings, gate approval, domain purchase and
   deploy receipts record later work, not plan completion.
   Build record is 1.0.0. Variant assignments accept 1.0.0 and 1.1.0.
   Evidence: `L/build-record.ts`, `R/variant-assignment.ts`,
   `R/photo-gate.ts`, `R/favicon-assign.ts`, deploy core and blueprint phases.
   I did not exhaustively inventory every audit/deploy sidecar schema.

The legacy `write-network-link-plan` skill remains a separate producer.
Its `process.md::Pipeline` and `SKILL.md::Output Contract` describe two files,
per-page client links, direct/production modes, seeded allocation and deferred
cross-links. It has no `scripts/` directory in this checkout.
Do not assume its model-written link-plan is the current 0.2.0 network plan.
The shutdown reader explicitly supports both shapes.

### Exactly what PLAN_DRIFT locks

F9. `P/network-plan.ts::checkDrift` receives a deployed snapshot tree.
The call is conditional on `state.snapshot !== null`.
`previewSiteDraws` selects snapshot baselines in update mode.
It is not a comparison against the previous working plan by default.

| Artifact | Locked comparison |
| --- | --- |
| A01, A02 | Whole canonical JSON equals snapshot, including any fields present there. |
| A03 | Drawn page count matches snapshot count after excluding emitted-idea slugs. Every snapshot page equals the same-index staged page in full. Extra pages must be recorded emitted slugs. Header fields outside `pages` are not compared here. |
| A04, A05, A07 | Every snapshot page entry, keyed by slug, must still exist and be canonically equal in full. Top-level metadata is not compared here. This includes titles, payloads, URLs, link placements and slot fields inside those entries. |
| A06 | Every snapshot page keeps the same ordered `{url,title,source}` dilutors after recorded swaps are applied to the snapshot. `verified_at` is excluded. |

A file missing from the snapshot is skipped.
That branch handles snapshot coverage, not an unconditional permission to
change a file that was deployed but lost locally.
Evidence: `checkDrift::previous === null` and deployed snapshot hash validation.

Other locks are distinct.
`runPlan` refuses config-hash changes before any cycle history.
With cycles it preserves the recorded seed and refuses affected-site persona,
identity-binding and domain drift through `PLAN_UPDATE_INPUT_REFUSED`.
`handed_off` affected sites are refused before planning writes.
Evidence: `runPlan`, `planSites` update-input and handoff prepasses.

## 2. Old-shape tolerance found today

This inventory separates historical acceptance from ordinary optional data.
I searched the named planner/content/design/render readers, shared loaders,
cadence and admin lanes. I did not audit the minified/internal logic of every
one of the 45 frozen bundles independently.
No claim of exhaustive historical compatibility across all framework skills.

| Finding | File / function | Accepted earlier record and provenance |
| --- | --- | --- |
| C01 | `P/network-plan.ts::peerState` and `D/site-draws.ts::peerDrawState`, `previewSiteDraws` | Persona 1.0.0 lacks `editorial_identity`, so a read-only peer contributes no identity reservation. Added by editorial-identity planning work, including c6b400c8d4, then kept-persona parity c18fcb9a73 / 33950d4fed. This raw peer path differs from strict `loadPersona`, which only accepts 1.1.0. |
| C02 | `generate-sitemap.ts::loadPersona`, `buildPages`; `previewSiteDraws` kept identity/title handling | Old personas lack identity/about_title. About falls back to a titleized slug. Kept identities can lack a current catalog entry, while snapshot titles remain recorded. Added/extended by about-identity-title, 811af2fa29 and c18fcb9a73. Current schema makes about_title optional. |
| C03 | `D/site-draws.ts::previewSiteDraws`, `peerDrawState` | A recorded contact page without `contact_pair` reserves no profile and draws a current pair when affected. Earlier sitemaps without `record_id`/`group` reserve only information they actually record. Shared preview extraction 6d1762df8c, contact-form-profiles de99a873df. I inspected those branches, not every historical producer that emitted such a sitemap. |
| C04 | `L/build-record.ts::parseBuildRecord` | Missing old `chrome`, `chrome_plan`, `design` input hashes become empty SHA256. The corresponding additions include 4b441cd81b, 7363579b5d and 7a24e78ceb. These are build-record compatibility, not plan conversion. |
| C05 | `L/build-record.ts::staleBuildInputs` | Package records with the old empty chrome hash are exempt from chrome staleness, 5ebb2df9dc. Renderer versions below 1.16.0 are exempt from home-display freshness, 4370bd61f4. Missing home_display is accepted by parseBuildRecord. Rebuilding current inputs produces a fully hashed current record. |
| C06 | `R/variant-assignment.ts::parseVariantAssignment`, `resolveVariantAssignment`, `ensureNetworkAssignments` | Assignment 1.0.0 has no profile. A pooled renderer with a profile pool draws/persists a 1.1.0 profile. a1c28910c8 introduced the profile field. Version migration now belongs to the network prepass, described below. |
| C07 | `H/design-prep.ts::readPackage`, `currentCycle` | Old homepage manifest v1 or absent package is treated as no package for package-create bookkeeping. c1b6eee762 switched producer to package model. This is a replacement-design route, not proof that an old package satisfies the new validator. |
| C08 | `H/design-prep.ts` Chrome migration block, `L/chrome-copy.ts::parseChromeJson` | Old chrome has root-keyed nav_labels and no nav_routes. On admitted package-era sites design prep adds section-root nav_routes, keeping labels. 59e19c78c0. Pooled frozen renderers still require their roots contract. |
| C09 | `L/frozen-bundle-inputs.ts::stagePersonasFor` | Newer persona documents are projected down to the selected frozen bundle's persona schema, including removing nested about_title and restoring its version const. Originals are restored by callers. 39dba129b6. This accepts newer input at an older reader, the reverse direction from the proposed upgrade. |
| C10 | `W/assemble-page.ts::main` review checks; `W/content-weaver-contract.ts::runReviewPageChecks` | Old briefs lack client_name, so the first ranked provider supplies the client name. Earned-rank work 7794d56a03. This is a generated brief transition, not a network-plan schema change. |
| C11 | `W/dilutor-opener.ts` group coverage/rejection/pending handling, `W/verify-network.ts` swap repairs, `W/rebalance-dilutors.ts::main` | Old dilutor_refresh ideas lack slugs, so they cover all citing pages. Grouping came from 5485b0d4cd (#543). Re-sharing further handles a slugs-less pending with no remaining citing row by considering all saved rows, 0d0b7175a2. Applies to ledger ideas and repair state. |
| C12 | `L/build-record.ts::ledgerBuildContract`, approve/reject/republish/cadence boundaries | Ledger 0.3.0 selects the legacy anonymizer contract. 0.4.0 selects renderer. Most active v2 operations refuse the frozen ledger. 0f722250f7 and the frozen-lane cutover. Retain for live old networks. |
| C13 | `write-satellite-publish-cadence/scripts/proposal-inputs.ts::bannedOutboundDomains`, config schema | Old 0.6.0 configs use banned_outbound_domains_path and three retired path/freshness fields. Legacy-config-compat accepts them unchanged, resolves the ban file from repo root, ignores retired inputs. Exact lock: satellite-config-evolution fork, Taken 1–2. |
| C14 | `admin-satellite-network-decommission/scripts/link-resolution.ts::resolveShutdownRoutes` | link_plan_schema_version or schema_version, old 0.1.0 per-page links or 0.2.0 site placement. Added in repair-shutdown-deploy, 9e714b12f4. Each shape has its own parser. Live shutdown support cannot be deleted by a prelive upgrade. |
| C15 | `cast-satellite-status-report/scripts/preflight.ts` config-read boundary | Frozen status validates only fields it reads by references into writer schema, rather than demanding today's complete config/version. Exact decision: satellite-frozen-read/frozen-loader, Taken. I inspected its validation references, not the entire status renderer. |

C16. Output repairs also compensate for recorded values, but are not all
historical-format branches.
`R/site-dist.ts::fillSchemaPayload` fills content-weaver marker payloads from
current body/meta/children and removes local-QA answer attribution.
`collectSources` takes the home headline from home-display rather than old
frontmatter. The latter is delivered #547 in renderer 1.16.0.
The drift lesson links marker repair to #487 and old titles to #478.
The new home binding is an enduring runtime binding: copy can change again.
Do not remove it merely because old plans were upgraded.

C17. These are not evidence of old-shape support by themselves:
`update_cycles ?? []` on a never-updated ledger,
`withdrawn_dilutors ?? []` before a withdrawal,
ledger-domain before config-domain, missing photos, optional supplied facts,
and footer versus body placement.
They represent valid runtime states.
`prepare-briefs.ts::siteInputs` also accepts planned_topn_slug or
rank_topn_slug from different link-plan producers.
Its comment describes different producers, not just release age.
Evidence: `siteInputs`, `update-cycle.ts::cycles`, `loadSiteInputs` and schemas.

C18. Shared `image-slot-assignment.ts` accepts legacy flat properties and
nested contentArea properties. The comment and commit 403f3d9fa0 identify
legacy custom input support. I did not establish that these are network-plan
slot-plan files. Keep it outside this chart unless a real network path proves it.

## 3. The six delivered issues

Sources were matched through each leaf's `state.yaml::sources`.
The brief's `## What` / `## Why`, current producer/reader code and the
chart's settled decisions supply the account below.
No GitHub or other outside source was consulted.

| Finding | Earlier network's failure | Where delivered | Would a plan upgrade remove it? |
| --- | --- | --- | --- |
| I523 #523 | A failed URL on many sites could not receive candidates because the first sites reserved all shared candidates under the three-site cap. Widening fit could also fail after newer QA draw rules. | recorded-plan-fit/fair-share-candidates: exact capacity matching in the maintenance openers. recorded-fit-pages and recorded-citation-refresh: bind maintenance to recorded sitemap and append citations without redrawing old pools. Current functions: `selectSwapCandidates`, `recordedFitSites`, `runRecordedBuild`, `loadSwapContext`. | No for the allocation failure. It can happen on a newly planned network. Redrawing an old plan may evade one QA mismatch at the cost of replacing work, but is unnecessary for maintenance to use the actual pages. |
| I524 #524 | New fit/citation research could not run against a pre-#462 network because current pool requirements/redraws rejected or changed its saved QA pages. | Same three leaves. Research/maintenance reader fix, not renderer fix. | An upgrade could replace those pages, but the intended remedy deliberately preserves them. The current recorded-page source removes the producer/consumer disagreement without migrating anything. |
| I543 #543 | A replacement had to fit every unrelated page citing one URL on a site. Even 11,757 eligible links left empty intersections on 13 pairs. | dilutor-rebalance-fit/dilutor-page-groups. `groupCitingPages`, both openers, group-scoped choice/brief/swap/verify paths. | No. Current pages can be unrelated in a perfectly current plan. This is repair grouping, not old shape. Upgrading the plan would not make one replacement fit incompatible pages. |
| I546 #546 | ayang packages passed the live 1.15 save checker but failed the pinned 1.12 renderer's contact-field contract. | site-package-check/pinned-package-check. `D/check-site-design.ts` pinned acceptance runs the build-resolved frozen prepare on a scratch copy. | No. Planner artifacts do not select the saved package's acceptance contract. Repinning can change the symptom, but version-aware acceptance remains necessary while any supported pin differs from current. |
| I547 #547 | Old homepage title/frontmatter stayed Home and old templates contained literal hero copy. The new copy could not affect rendering. | renderer-home-bindings/home-display-render and home-rebind-repair. `collectSources`, package bindings, design prep rebind and upgrade intent. | A sitemap-only rewrite is insufficient: renderer reads page frontmatter and templates. Rebuilding all dependent content/design could repair a first-build network, but does not eliminate sidecar bindings or the template rebind. New renderer adoption is a separate step. |
| I574 #574 | After provider changes, prospective sitemaps differed from recorded fit pages and the old recorded link/dilutor pair. Replan could refuse forever or report success with stale pair entries. | replan-link-drift/replan-fit-selection and recorded-pair-rederive. `boundFitInput` caller-stated page source, projected draw fit, `planSites` pair re-derivation and timestamp-masked compare. | This fits the replan class most closely. Its delivered fix already is a reconstruction step inside ordinary planning. A second converter is unnecessary for the cycle-free case. Written content remains outside its fix. |

D3. #543 and #546 do not fit the working statement at all as root causes.
#523's fair-share component also does not fit.
#524 and part of #523 concern maintaining an old plan without changing it.
#547 mixes saved display data, template bindings and renderer adoption.
Only #574 directly supplies the already-delivered predeployment replan model.
Evidence: I523–I574 and named closed leaf briefs.

## 4. Building versus live on disk

F10. Network and site states are separate, and neither is a history bit.
Fresh init sets network `building` and each site `planned`.
`writeNetworkState` writes the aggregate field.
`writeSiteState` checks `SITE_STATE_TRANSITIONS` and changes the site field.
Evidence: `P/init.ts::runInit`, `N/scripts/satellite-ledger.ts` writers,
`N/lib/site-state.ts`.

The exact permitted site states are:
planned, building, built, audited, awaiting_approval, approved,
domain_ready, deploying, live, handed_off, halted, tearing_down,
archived and aborted.
They are not a mandatory straight-line sequence.
For example planned can become audited or domain_ready, and live can become
built, deploying or halted.
Evidence: `SITE_STATE_TRANSITIONS`.

| Stage | Recorded evidence and writer |
| --- | --- |
| S01 planned | Init ledger row and network-init entry. Completed network-plan phase entry means actual plan artifacts were produced. `runInit`, `runPlan`. |
| S02 content written | Page files/evidence/weave manifest and batch/finalize completion. There is no `content_written` site enum. `assemble-page`, `finalize-network`, blueprint content phases. |
| S03 rendered | `07-build/build-record.json` with renderer version, site URL, dist hash, input hashes and built_at, plus site-render/network-build phase entries. `writeBuildRecord`, `renderSites`. A build record alone does not prove deployment. |
| S04 reviewed | Content-review/content-verify and rendered-review/prep/verify records. There is no separate `reviewed` enum. Blueprint phases, review sidecars, verify route. I did not trace every site-state write made by those phases. |
| S05 approved | Gate intent/purchase approval and network `approved`. `admin-satellite-approve/scripts/resolve-gate.ts::approveSatelliteGate` calls writeNetworkState. Approval is not deployment. |
| S06 deploying | `09-deploy/deploy_pending.json` is persisted before activating wrangler calls in network mode, with attempted hashes, previous state/version and attempt identity. `deploy-core.ts::runSingleSiteDeploy`, `writeDeployPending`. |
| S07 live | transitionToLive, completed 09-deploy log/ledger entry, deploy receipt, deployed snapshot current pointer and metadata. `finishActivatedDeploy`, `publishSnapshot`, deploy ledger helpers. A crash can interrupt these local finishing steps after activation. |
| S08 handed off | `current_state: handed_off`, `handed_off: true`. `satellite-ledger.ts::writeHandoffState`, admin mark-handoff Process. Only a live site can be handed off. |
| S09 republished | Republish keeps the site live and adds an idea-less open cycle with snapshot baseline. Not a new site state. `admin-satellite-republish/scripts/republish.ts::republishSite`. |

F11. Reuse the existing historical deployment classification.
`N/lib/deployed-set.ts::deployedSiteIds` treats a site as deployed when it has
a completed `09-deploy` phase entry OR a current snapshot.
Both openers use it, even if a site's current state moved away from live.
Do not invent `update_cycles.length > 0` as a substitute.
`baseline: 'none'` proves why that substitute is wrong.

F12. That helper alone does not settle concurrent or interrupted activation.
Deploy writes pending state before activation, and finishes log, live state,
snapshot and cycle closure afterward.
An activated Worker may therefore exist without completed local evidence.
A new rewrite must refuse pending deployment, even on a site whose state
still looks prelive. It must also serialize with deployment, or the check
can pass just before activation starts.
Evidence: `deploy-core.ts::runSingleSiteDeploy`, `finishActivatedDeploy`,
`reconcilePendingSite`, `runNetworkDeploy` pending prepass.

### Where the line could sit

| Option | Allowed rewrite | Consequence |
| --- | --- | --- |
| O1 before content starts | Planning records only, then ordinary downstream generation. | Cheapest invalidation story, but cannot deliver fixes to most networks already being built. |
| O2 before gate approval | Can replace content/design/review when needed, then seek approval on current artifacts. | Avoids rewriting approved work but leaves approved never-deployed builds without fixes. |
| O3 before the first site starts deployment, whole network | Any predeploy record can be reconstructed with dependent rework. Refuse on any historical deployment or pending activation. | Simple reading of the operator's network-level lock. Partially live networks remain on maintenance lanes. Recommended scope boundary. |
| O4 per never-deployed site inside a partly live network | Only unserved site records can move, with served sites as read-only reservations. | More reach, but network-wide pools, uniqueness, anchor quotas, caps and shared fit evidence make isolation harder. Requires explicit operator interpretation of “a live network.” |

O3 is my pick, not an existing guarantee.
Do not widen “live” to “handed_off only”. Deployment has already exposed pages.
Do not use network.current_state alone: per-site history can differ.

## 5. What already upgrades state

| Finding | Existing mechanism | Reach and limit |
| --- | --- | --- |
| U01 | `P/network-plan.ts::runPlan`, `planSites` | Ordinary replan reconstructs seven artifacts from config/pools/providers/citations and ideas. Config hash must remain bound before cycles. Current cycle-free reruns re-derive the saved pair, preserving bytes when semantically equal. Does not rewrite pages, packages or deployment state. |
| U02 | `R/variant-assignment.ts::ensureNetworkAssignments` | Resolves post-migration renderer versions first, validates slots/profiles, handles duplicate releases and capacity, then writes targets. Built non-upgrade sites retain pins. Selected built seed targets can release duplicates. This is assignment migration, not persona/sitemap/schema migration. |
| U03 | Historical `migrateVariantAssignment` | No current function by this name exists. variant-spread/network-assignment-prepass deleted the per-site migration and moved it into the shared prepass. Its implementation report and current ensureNetworkAssignments agree. The 2026-09-29 lesson describes the former wrong order. |
| U04 | `resolveVariantAssignment` | Adds a profile to old 1.0.0 records on a pooled renderer that has profiles. It does not make package-era renderer inputs from pooled design state. |
| U05 | `H/design-prep.ts` | Creates package designs, automatically admits built package sites below current renderer, writes renderer-upgrade.json, converts admitted chrome roots to routes, and dispatches hero rebind. Does not upgrade pooled sites automatically. Rebind can spend a designer session while preserving the normal repair allowance. |
| U06 | Cadence/update lanes | Open cycle entries bind deployed snapshots, ideas and outcomes. Planning keeps deployed personas and old page entries, appends articles and permits recorded swaps. New plan reconstruction must not erase those decisions. `effectiveIdeas`, `previewSiteDraws`, `planSites`, `run-drip-cadence.ts`. I inspected engine entry/version checks, not every proposal check. |
| U07 | Predeploy swap/rebalance | Reuses update-cycle machinery with baseline none on never-deployed sites. Changes selected link/content repairs, not an all-record format migration. `loadSwapContext`, opener mains, runbook Commands. |
| U08 | Republish | Opens a deployed-snapshot baseline with no ideas. Build/deploy can update serving output, keeping the plan invariant. Rejects 0.3.0. `republishSite`, deploy update path. |
| U09 | Discard | Restores deployed snapshots rather than upgrading. Its restart states preserve the old tree during swaps. `admin-satellite-discard/scripts/discard-update.ts` restart handling. I searched/read that handling, not the whole restore implementation. |
| U10 | Ledger/config handling | newLedgerHeader creates current ledger version, updateNetworkLedger forbids version changes, config reads validate current schema, and frozen status consumes a narrower contract. No general ledger/config migration exists. |

The update route deliberately preserves recorded deployed values.
Do not turn it into a general upgrade by weakening PLAN_DRIFT.
That would change a different contract from allowing a first-build network
to receive fixes.

## 6. Renderer folder facts

F13. A fresh local filesystem inventory found 45 renderer version folders,
41,511,158 regular-file bytes, about 41.51 MB or 39.59 MiB.
This agrees with the intake's approximate decimal figure.
It is logical file size, not a measured git-pack or allocated-disk size.
No outside networks were queried.

Version sizes in bytes, counted recursively under
`.claude/skills/dev-render-satellite/renderers/<version>/`:

```text
1.0.0     664269       1.0.1     664306
1.1.0     663822       1.1.1     666115
1.2.0     686655       1.3.0     693782
1.4.0     697531       1.5.0     703282
1.6.0     703736       1.6.1     703766
1.6.2     703767       1.6.3     705161
1.7.0     704660       1.7.1     705410
1.7.2     705460       1.7.3     705546
1.8.0     699611       1.8.1     699845
1.8.2     699876       1.8.3     700156
1.8.4     700108       1.8.7     700449
1.8.8     700532       1.9.0     703182
1.9.1     703265       1.9.2     703679
1.10.0    704187       1.10.1    705449
1.10.2   1475747       1.10.3   1478839
1.11.0   1791771       1.11.1   1791817
1.11.2   1792128       1.11.3   1793774
1.12.0   1066103       1.12.1   1066482
1.13.0   1073712       1.13.1   1073646
1.13.2   1080993       1.13.3   1083139
1.13.4   1084494       1.13.5   1084525
1.14.0   1090071       1.15.0   1091133
1.16.0   1095177
```

F14. This repository does not contain a production `.spec` network root.
The committed build records establish these fixture pins:

| Network / fixture | Pin |
| --- | --- |
| fixture-network sites 1–4, `N/test/fixture-network/sites/` | 1.11.3, all four build records and variant assignments |
| u6-review-net-2026-07, rendered-review/distinct-15 case and recording copies | 1.10.2, fifteen sites in each copy |
| fixture-drip-2026-q2, sites 1–2 and their deployed snapshots | synthetic fixture-renderer-0.1.0 |
| u7-review-net/u7-judge case and recording copies | synthetic 0.4.0 |

Build-record-free sites resolve current `RENDERER_VERSION`, 1.16.0,
unless an upgrade intent applies. There was no on-disk renderer-upgrade.json
in the checked `.claude` tree.
Evidence: recursive JSON inventory plus `resolveRendererVersion`.
Actual customer pins are unknown under this brief's repo-only limit.
Historical leaf briefs name ayang 1.12.0, but that is not a current inventory.

F15. Pins select executable behavior and its frozen assets/schemas/fonts,
not just an old JSON decoder.
`freeze-renderer.ts::main` writes render.js, assets, closure hashes and Bun
runtime pins. Re-freezing an existing bundle is refused.
Changing a plan format cannot reproduce an old renderer's output behavior.
Old frozen renderers therefore remain a separate contract.
Their cost cannot be credited as removed by this chart.
Evidence: `resolveRendererVersion`, frozen closure inventory, freeze main.

## 7. Decisions already taken elsewhere

I read the `## Forks taken` section of all twelve named charts.
For the following material locks I also read the linked `## Taken` section
where noted. These are prior decisions, many made in autopilot, not new
operator answers to this chart.

| Finding | Prior decision | Effect here |
| --- | --- | --- |
| B01 | satellite-plan-fit/replan Taken: frozen personas, identities and allocations stay, no silent published rewrite. | Binding for served networks. A predeploy route can coexist. Rewriting frozen records would require changing it and violates today's operator binding. |
| B02 | recorded-plan-fit: maintenance uses saved pages and only refreshes citations on recorded networks. | Keep for maintenance. Do not make every repair regenerate pages. Any broader “current everything” upgrade would change this contract. |
| B03 | link-plan-drift: caller-stated plan versus recorded page source, pair re-derivation, masked stamps, atomic stage boundary. | Reuse. Do not restore recorded-pair-as-fallback behavior. A second migration path would duplicate existing reconstruction. |
| B04 | satellite-config-evolution Taken: configs stay byte-identical, one ban policy source, hashes/seeds/identity bindings hold. | Plan refresh should preserve config and seed. Rehashing/migrating config requires an explicit changed decision. |
| B05 | satellite-update-loop: rerun v2 on affected sites, auto-apply, gate each cycle, frozen renderer pins, scripted discard. | Preserve live maintenance. A new plan-upgrade step must not enter that walk automatically. |
| B06 | satellite-frozen-read Taken: status validates consumed fields, no config migration or historical-schema loader. | Keep. A prelive converter cannot replace live frozen status. |
| B07 | satellite-frozen-content-repair: predeploy opener baseline none, repeat append, eligibility-bound swap. | Must be represented in prelive eligibility/rework. Do not classify every cycle as deployed. |
| B08 | satellite-current: canonical network paths, ledger/citation inputs and policy-based cadence. | Reuse canonical roots and recorded maintenance sources. |
| B09 | satellite-version-pins: upgrade-listed built targets use to_version, release eligible duplicates before allocation, failed prepasses recorded. | Leave renderer assignment migration here. Plan rewrite is not authority to repin. |
| B10 | site-package-check: live checks plus pinned frozen prepare, no auto-repin. | Still required while pins differ. No deletion from prelive plan normalization alone. |
| B11 | dilutor-rebalance-fit: page groups over filtered eligibility, group-scoped repair, review check unchanged. | Keep grouping and any required legacy live-idea handling. Plan migration does not replace it. |
| B12 | renderer-home-bindings Taken: runtime sidecar bindings, rebind old templates, auto-admit built package pins, preserve allowance. | Separate renderer/design change. If the operator wants all automatic live renderer adoption forbidden, that is a new decision about this existing lane, not an implied part of this map. |

The session's rule-retirement signpost also binds this chart.
For each blocking rule touched, name the bad outcome prevented and one
valid variation accepted. Operator decides changes to blocking behavior.
Evidence: in-flight-plan-upgrade/forks/signposts.md `## Taken`.

## 8. Material forks and practitioner questions

| Question | Options and consequences |
| --- | --- |
| Q1 What is the actual outcome? | O5: existing-producer replan with current research and explicit rework, recommended. O6: targeted version migrations preserving old selections, useful only for lossless known transformations. O7: automatic current-shape normalization on every reader entry, risks silent expensive rework and repeats old-reader compatibility for live networks anyway. |
| Q2 What counts as a live network? | O3 whole network before any activation, or O4 per-site never-deployed work within a partly live network. Pick explicitly before a leaf chooses targets. |
| Q3 Can fixes change chosen values, or only add fields? | O8 lossless field/shape changes only, low content cost but misses title/URL/allocation fixes. O9 current producer values with dependent regeneration, broader reach but can change persona, pages, links and design. “Current shape” does not decide this. |
| Q4 What input authority applies to domain changes? | O10 config-only preserves current planner source but misses ledger-only changes. O11 effective ledger domain for predeploy reconstruction aligns build and schema but changes the planner input contract. O12 store relative semantic site URLs and bind once at render, removes host duplication but is a separate deliberate schema/render change. #592 makes this concrete. |
| Q5 What happens to written work? | O13 identify affected units and regenerate them through existing lanes. O14 restart all downstream work, simpler but can be expensive. O15 preserve written files while only editing the plan, unsafe when their requirements changed. Reject O15 as a completion claim. |
| Q6 When does replan run? | O16 explicit operator rework using existing entry, recommended. O17 automatic before every entry/reader needs reliable stale-input detection, consistent restart and budget behavior. A new blueprint phase alone is bypassed by the five existing re-entry phases. |
| Q7 Are predeploy cycles in scope? | O18 preserve/apply their recorded decisions while refreshing other predeploy data. O19 explicitly discard/reopen those repairs. Silently treating them as no-cycle loses withdrawals, choices and outcomes. |
| Q8 Which old readers can really be removed? | O20 remove only branches used exclusively by normalized never-live records, with a proof. O21 remove all old-format support would strand the very live networks this chart cannot rewrite. |
| Q9 Does a new revision/version marker earn its cost? | O22 use current input/output hashes and producer re-derivation. O23 add one plan revision only if it selects a real transform or binds downstream work. A marker based solely on source version does not repair semantic bugs in same-version records. |

Additional practitioner questions to settle before implementation:

1. Q10: Which concrete never-deployed fixture fails on HEAD after the documented
   research/replan/rework path? #574's old reproduction may already pass.
2. Q11: Is all previously paid content disposable, or must specific copy and
   operator design/photo choices survive? What unit-level budget is approved?
3. Q12: Who serializes a rewrite against content writers and deployment?
   The ledger's short update lock does not protect a multi-file operation.
4. Q13: What is the expected action when eligibility/facts cannot be renewed
   without a paid judgment? Leave an explicit unfinished rework, not a success
   flag saying the plan is current.
5. Q14: Is a missing/invalid deploy record proof of never deployed?
   It is not. How are manually deployed or damaged legacy networks handled?
6. Q15: What valid changed plan should PLAN_DRIFT accept? For a live baseline,
   existing allowed appended ideas and recorded swaps are already examples.
   For a never-deployed baseline, the lock often does not run at all.

## 9. Lifetime pitfalls and required proofs

### What goes stale and what it costs

| Risk | Changed record | Required downstream work and existing evidence |
| --- | --- | --- |
| R01 | Persona/name/identity/voice | Recheck briefs, page prose, evidence, home-display, chrome, design/templates, tokens and generated schema. A build-only run does not update brand text already written. `siteInputs`, generatePersona, design facts, currentBuildInputHashes. |
| R02 | Slugs, paths, kinds, parent relations, page counts or subjects | Renew prospective fit and topic facts, page briefs and written content, internal links, chrome nav selection, home/design directions, photo routes, schema child lists and build. `pagesHash`, boundFitInput, boundFactsInput, prepare keep-set and collectSources. |
| R03 | Link placement, targets, anchors or dilutors | Regenerate/repair the affected page and evidence through content lanes, then verify. Footer links can be rendered from plan but body links are authored. Saved choices and pending swap groups can become stale. `clientLinkFor`, assemble checks, resolveDilutorEntry, verify repair routing. |
| R04 | Schema-only title/host/payload correction | Rebuild output and re-review. A semantic payload correction may need content if claims or page meaning changed. fillSchemaPayload fills current known slots but does not rebind all baked-in hosts. `renderSiteSchema`, `fillSchemaPayload`, staleBuildInputs. |
| R05 | Body content changes | Photo placement `_content_hashes` becomes stale. Non-inline placements can be revalidated with keep, changed inline placement needs re-placement. Home-display freshness may also require its normal producer. `loadPhotos`, photo gate and runbook Rework. |
| R06 | Any build input or rendered bytes | Build record/input hashes, rendered capture/review, audit evidence and deploy readiness must correspond to the new output. Prior gate approval must not stand in for review of new artifacts. Existing re-entry clears checkpoint. `currentBuildInputHashes`, staleBuildInputs, blueprint Entry/Human Gate, runbook Rework. |

R07. There is useful existing invalidation, but not a complete dependency engine.
Prep fingerprints briefs and units, prunes dropped slugs and preserves a
matching request. Build hashes persona, sitemap, schema directory, pair,
content, manifest, tokens, images, variant assignment, chrome, chrome plan,
design and current-package home-display.
These detect work tied to old bytes.
They do not prove that unchanged-path prose was rewritten after its subject,
identity or links changed.
Evidence: `prepare-briefs.ts::main`, `pruneSiteContent`,
`L/build-record.ts::currentBuildInputHashes`, `staleBuildInputs`.

R08. A normal no-cycle content-prep emits the page work for the current plan.
It also does this for an open idea-less cycle without a weave-manifest.
Other open-cycle work follows cycle ideas and existing sources.
Do not promise that a replan plus build automatically rewrites content.
#574's brief explicitly leaves written content alone.
Evidence: `prepare-briefs.ts::main`, `resolveSiteIdeas`, `keepSetSlugs`,
recorded-pair-rederive brief.

R09. Cost must be reported at the work actually repeated.
The plan itself is local computation. Research fit/facts, page writing,
display copy, template rebind and review can involve paid sessions.
`PhaseLogEntry` has no cost field, so a completed network-plan entry is not
an accounting record for all dependent regeneration.
The fixture recorder already records session ids and numeric total_cost_usd
in recording-meta.json. Reuse that evidence pattern rather than calling a
plan rewrite “free” after it invalidates paid work.
Evidence: `satellite-ledger.ts::PhaseLogEntry`,
`record-fixture-weave.ts::sessionCostUsd` and recording metadata writes.

The current four fixture recording-meta files all report the same
USD 13.7905741 total for their shared re-record.
Do not add those four copies as four independent charges.
This is historical fixture spend, not an estimate for a customer network.
The README names a USD 15 homepage-chain bound with consumed grants.
Any changed paid recording needs its own operator-approved call.
Evidence: on-disk metadata and fixture README Recorded inputs / Command inventory.

### How a new step must never touch a live network

1. R10: Use canonical network paths and the whole-network/per-site boundary
   chosen in Q2. Never trust a supplied alternative artifact root to select a
   different ledger. Existing assertControlRoot already prevents that split.
2. R11: Before any plan-temp/persona write, refuse historical deployed ids,
   live/handed-off sites, and any pending activation. Invalid evidence refuses
   with its error. It must not mean “no deployment”. Reuse deployedSiteIds and
   readDeployPending. No new state enum is needed just to replace these facts.
3. R12: Serialize the check and commit with deployment, or stop the lane before
   any deployment can begin. A check then unlocked multi-file write cannot
   guarantee the operator's never-rewrite requirement. Current ledger updates
   lock only their own mutation. No common whole-operation lock was verified.
4. R13: Never edit deployed snapshots or their pointer as part of the rewrite.
   They are both serving-history proof and discard baselines. Test byte and
   mtime preservation for live/handed-off/partially-live/pending cases.
5. R14: A crash during sequential renames must resume to a coherent plan and
   cannot let build consume a mixture. The current phase A/B boundary prevents
   validation failures from publishing early sites, but not an I/O failure
   halfway through final renames. Choose recovery scope explicitly, without
   claiming the existing per-file rename is a network transaction.

R10–R14 are proposed acceptance requirements, not claims that HEAD supplies
the complete new guarantee.
Relevant existing functions: assertControlRoot, deployedSiteIds,
currentSnapshot, readDeployPending, runSingleSiteDeploy, updateNetworkLedger,
planSites staging/publish loops.

### Blocking rules that earn their place here

| Rule | Outcome prevented | Valid variation it accepts |
| --- | --- | --- |
| G01 current artifact schemas | A malformed plan reaching allocation/content/render with missing required meaning. | New titles and values within the schema. Different valid page counts/kinds allowed by the site contract. |
| G02 config seed binding | A changed bound config silently changing deterministic identity/draws. | Same canonical config with different JSON formatting. Cycle updates preserve the recorded seed. |
| G03 PLAN_DRIFT | An update silently changing deployed page/identity records outside recorded actions. | Recorded appended idea pages and normalized recorded dilutor swaps. |
| G04 fit/facts freshness | Eligibility or claims judged for a different config/citation/page set. | A fresh judgment for prospective pages on replan, or recorded pages for maintenance. |
| G05 build freshness | Serving dist whose recorded inputs no longer match current artifacts. | Identical bound inputs reused without regenerating the site. |
| G06 proposed never-live refusal | A plan refresh rewriting serving or possibly activated work. | A network with rendered/reviewed content but no deployment history or pending activation. |

Keep or alter these only after the operator's rule decision.
Do not add exact prose/ordering requirements to the map or migration receipt.

## 10. Proposed split and dependency order

I would not split by artifact family into independent migrations.
Persona, page selection, schema, links and slots consume each other's results.
Independent leaf claims there would hide a shared commit boundary.
Evidence: `planSites` two-pass dependency order and `previewSiteDraws`.

1. A1: Prove and define the predeployment boundary and missing case.
   Produce a real old first-build fixture including a baseline-none cycle,
   rendered-but-not-deployed work, partially-live network and pending deploy.
   Check what current replan already repairs.
   Independently checkable outcome: the operator can see exactly what changes
   and what never changes. This must precede a rewrite implementation.
2. A2: If A1 finds a remaining failure, extend the existing replan path for
   eligible first-build state, preserving seed and selected repair decisions.
   Use one staged result from existing producers. Define recovery and
   serialization with deployment, and where dependent work restarts.
   Depends on A1's eligibility and operator's Q1–Q7 answers.
3. A3: Prove downstream regeneration and completion.
   Bind changed plan requirements to existing prep/finalize/photo/design/
   build/review/gate re-entry. Record paid calls only if the chosen proof
   actually changes model inputs. Depends on A2's concrete changed artifacts.
4. A4: Retire only old branches that A2/A3 demonstrably make unreachable for
   all supported readers. Name the remaining catcher for every removal.
   Depends on A2/A3. Could be empty because live networks stay supported.

Renderer pin cleanup, fair-share algorithm changes, grouping changes and
secret setup are independently checkable work, but belong outside this chart.
Do not attach them merely to make a larger epic.

### Useful checks, without running them now

T1. Existing planner suite already names useful outcomes:
changed pools against deployed snapshots halt PLAN_DRIFT,
late-site drift leaves all final paths unchanged,
old snapshot titles survive,
kept personas survive,
cycle-free recorded pair reruns re-derive safely.
Evidence: `arch-plan-satellite-network/test/network-plan.test.ts` named tests.
Use them alongside a new missing-case proof, not as evidence they ran here.

T2. Cheap gate includes schema/version checks, type checks, lint,
contracts and the recorded fixture spine.
Core adds renderer, planner, provider, content, network, update/discard,
cadence and version expectation checks through the configured rest lanes.
Evidence: `package.json::scripts`, framework:verify:cheap/core/rest-*.
No gate was run during this read-only map.

T3. Paid recording is conditional, not an automatic new prerequisite.
Fixture README says named weave units can be re-recorded while unnamed units
remain unchanged. A schema-only local probe can stay free.
If prompts/content requirements change, operator approves each named paid
call under N1 before it runs.

## 11. Is an upgrade step the right change?

D4. Not as the current blanket working statement.
There is no demonstrated universal old-plan-format bottleneck in the six
issues, and ordinary cycle-free reconstruction already exists.
Adding a plan-version ladder would create transforms, version dispatch,
partial-write recovery and downstream invalidation while leaving live
compatibility and renderer history intact.
Evidence: issue account, C01–C18 and U01–U10.

D5. The simpler candidate is one explicit first-build replan/rework contract:
current prospective research feeds existing planning, changed requirements
restart dependent lanes, and serving history excludes the network.
The concrete gaps to prove are predeploy-cycle handling, downstream work
after changed same-slug values, domain authority, and activation exclusion.
Do not claim these are all confirmed failures just from static inspection.

Narrowing PLAN_DRIFT is not the simplest fix for a never-deployed network:
the snapshot comparison usually does not run there.
Weakening it for live snapshots would violate the operator's requirement.
Making maintenance read its recorded sitemap instead of a fresh draw already
removed that particular failure class in #523/#524.
Evidence: checkDrift call, recordedFitSites and recorded-fit-pages brief.

### What could be deleted, and what still catches the failure

| Candidate | Position and remaining catcher |
| --- | --- |
| X01 old peer-persona branches | Not deletable globally. Untouched live peers can retain the old record. A strict current loader catches invalid upgraded affected data, but cannot replace valid old live-peer reads. |
| X02 old build-hash defaults/exemptions | Not deletable while old build records are supported. A successful rebuild can replace one site's record, after which currentBuildInputHashes/staleBuildInputs protect it. Global removal needs a separate supported-cohort decision. |
| X03 old chrome roots / frozen persona projection | Not deletable while pooled pins remain. Pinned renderer contract and frozen schemas still require them. Normalizing a plan upward can increase the need for downward projection. |
| X04 slugs-less repair idea support | Potentially reducible only for newly created prelive cycles after explicit normalization. Keep it for old supported live cycle records. Group-scope schemas/current idea writers then catch missing membership on the normalized cohort. |
| X05 recorded-pair reuse branch | Already replaced for cycle-free reruns by #574. Keep its masked-equality byte-preservation behavior. Fresh allocation/schema checks and stage boundary catch the mismatch instead of accepting old pair contents as fallback. |
| X06 PLAN_DRIFT and identity/domain guards | Keep on live maintenance. Their protected part still exists. A first-build route should not inherit them through a false cycle=live classification, but changing target eligibility is not deleting live protection. |
| X07 marker fill / home-display renderer binding | Keep. Those fields are derived at render time from content, children and editable copy, even for brand-new plans. Current schema/render invariants catch unresolved markers. |
| X08 per-file historical migration tests | Remove only when the corresponding historical path is truly retired and supported live inputs still pass. Do not delete general old-snapshot or frozen-renderer proofs. |
| X09 2026-10-29 drift-lock lesson | Narrow its wording if a predeploy repair route is delivered. It describes update snapshots, not every saved plan. Its live-network warning still holds. History should retain the original observation. |
| X10 2026-10-24 pool fixture lesson and 2026-09-29 migration-order lesson | Keep. Shared geography pools can still change later draws, and occupancy must still use post-migration assignments. A plan upgrade does not remove either cause. |

### Open seeds

1. Z583: #583 is a planner selection/intent problem.
   The seed reports absent theme inputs to deterministic selection.
   An old plan might need reconstruction after that producer is fixed,
   but an upgrade alone does not add thematic selection.
   Keep the producer decision separate.
   Evidence: seed Observation/Suspected cause, generate-sitemap seed/selection
   inputs and preview call. I did not independently verify the customer case.
2. Z592: #592 is in the stale-derived-value class.
   Planner schema bakes config host, domain CLI changes ledger host,
   renderer prefers ledger host but uses already-baked schema URLs.
   Replan from the same config is not enough.
   This is a useful concrete test for Q4, or a simpler single-authority URL fix.
   Evidence: seed, renderSiteSchema, render-sites.ts::siteUrlFor,
   fillSchemaPayload, satellite-ledger.ts::writeSiteDomain.
3. Z602: #602 is setup timing for Cloudflare token readiness.
   No old recorded-plan shape is involved.
   Init records account/env references but does not check their secret values.
   Keep it out of plan upgrade work.
   Evidence: seed and runInit. I did not run the domain preflight or verify
   whether another current early route now checks those secrets.

The strongest next decision is whether the operator wants an explicit
predeployment replan/rework contract, with O3's never-started-deploy boundary,
instead of a general recorded-plan migration system.

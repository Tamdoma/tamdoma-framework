# Map B: topic-theme-fit

Independent opening map at HEAD f754f69c54, 2026-11-11.
No other slot's map was read.
Paths below are relative to the repo unless absolute.
Function names identify source, section names identify process evidence.
Recommendations are proposals, not decisions already authorized by this map.

## Position

F1. The report's mechanism is correct, with one qualification.
The theme fields affect the whole config hash, hence random seeds indirectly.
They never affect suitability. Hashing the theme into another seed would
still choose unrelated pages.
Evidence: arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts
`GenerateInput`, `seedDigest`, `buildPages`, `jointSelection`, under
`.claude/skills/`; arch-plan-satellite-network/scripts/init.ts `siteSeed`;
network-plan.ts `runPlan`; _shared/scripts/site-draws.ts `drawSeedHash`.

D1. My preferred shape is one model judgment of topic ownership across the
whole network during research, recorded beside the frozen pool. The judgment
uses existing config meaning and assigns coherent sections AND child records.
The script selects only within the site's assigned stock and uses the existing
count and group calculation. It does not guess meaning from keyword scores.
This removes the theme-blind cross-site pick without replacing unrelated draws.
The closest existing pattern is dilutor eligibility: research judges meaning,
the shared preview and allocator consume recorded choices.
Evidence for that pattern: arch-discover-providers/SKILL.md `Process`;
network-plan.ts `planSites`; topic-facts.ts `boundFactsInput`.
The exact assignment artifact is a fork to settle, not an existing file.

D2. A short on-theme pool should refuse and name the missing site/kind/count.
Research gathers additional sourced records, then the same preview runs again.
No off-theme fallback and no silent count reduction. Both would hide the
reported failure or alter the page-mix promise.
Existing enforcement: generate-sitemap.ts `jointSelection`, `assertPoolSize`;
page-mix-tables.json `site_types.info_or_blog`.
A new semantic refusal or changed blocking condition needs the operator's
choice under signposts.md `Taken`, check-retirement direction.

D3. Use the existing predeploy replan work to reach networks in flight.
Keep config bytes and the ledger seed unchanged. Do not require this new
judgment on live update cycles or redraw live pages.
Evidence: in-flight-plan-upgrade/CHART.md `Forks taken`, `Off route`;
predeploy-replan/predeploy-replan-route/brief.md `What`.

## 1. Current mechanism and consumers

F2. `runInit` in arch-plan-satellite-network/scripts/init.ts hashes canonical
config data and records `ledger.config_hash`. `siteSeed` returns
`networkSeed + '|' + siteId`. `runPlan` in network-plan.ts validates the config,
checks `CONFIG_HASH_MISMATCH` while no update-cycle history exists, and takes
the seed of record through _shared/scripts/site-draws.ts `drawSeedHash`.
With a ledger that helper returns its recorded hash, not a new live-config seed.

F3. `previewSiteDraws` in _shared/scripts/site-draws.ts visits sites in config
order. It resolves geography, persona cell, identity, name and contact pair.
Its `generateSitemap` call passes site type, industry, geography, seed,
persona identity, pool paths and exclusions. It passes none of
`persona_angle`, `target_keywords`, `working_title` or domain as topic meaning.
`working_title` is used earlier for the business name, not topic selection.

F4. `seedDigest` in generate-sitemap.ts hashes
`persona_id|niche|city|region|seed`. `resolveCounts` supplies the seeded mix.
`buildPages` filters out excluded record IDs, buckets records by page kind,
and calls `jointSelection` for topic_hub/article and topn_list/comparison.
The record's `route_key` is stored but is not a filter in this record draw.
`jointSelection` shuffles both pools, enumerates section combinations, and
accepts the first with enough children whose `group` matches exactly.
It solves coherence and capacity within one site. It has no theme judgment
and no search over later siblings' needs.

F5. A child takes its slug/title/subject/group/record_id from one record and
its parent from a selected section with that group (`buildPages`).
QA uses a parallel joint selection of topic strings and QuestionRecords,
matching slugified group names. Provider reviews and service-city pages use
`resolveParentUrl` and `seededParentOrder`, not record ownership.
Several hubs can declare the same group. A group is not a unique hub ID.
Do not introduce a one-hub-per-group assumption.
Evidence: generate-sitemap.ts `jointSelection`, `buildPages`,
`resolveQuestionParentUrl`, `resolveParentUrl`; fixture pool in section 2.

F6. `previewSiteDraws` preloads every unaffected peer's recorded IDs and QA
identities, including peers ordered after an affected site. It extends the
exclusions after each successful affected draw. QA question/topic/geo exclusions
and URL-slug exclusions are separate from record IDs. A failure blocks later
dependent sites. `planSites` consumes this same preview, stages the sitemap
and related artifacts, then writes them. Research must keep using that shared
calculation rather than approximate its capacity elsewhere.
Evidence: site-draws.ts `peerDrawState`, `previewSiteDraws`;
network-plan.ts `planSites`.

F7. The pick propagates through these consumers:

- C1. `network-plan.ts::planSites` writes `03-ia/sitemap.json`, projecting the
  final business name onto the home title and preserving snapshot titles on
  the current update path.
- C2. `schema-mapper.ts::renderSiteSchema` / `renderSiteSchemaFromSources`
  maps every sitemap page to `02-schema/schema.json` by type/kind/template.
- C3. `link-allocator.ts::allocateSiteLinks` uses sitemap pages for client,
  cross and dilutor links. `planSites` writes link-plan.json and dilutors.json.
  Changing the selected pages invalidates page-bound eligibility.
- C4. `slot-planner.ts::planImageSlots` / `planImageSlotsFromSources` maps
  schema pages to per-slug image slots. `planSites` writes slot-plan.json.
- C5. write-satellite-content/scripts/prepare-briefs.ts `siteInputs`,
  `sitemapFields`, `planRun`, `briefJson` read the written sitemap and plan.
  `page-brief.ts::pageBrief` carries subject, title, URL, hub children, facts
  and links into the writing brief. `pruneTargets` / `keepSetSlugs` handle
  removed content. The merged forecast work already exposes `planRun`.
- C6. write-satellite-content/subroutines/targeted/page-kind-article.md and
  page-kind-topic_hub.md `LLM Template` tell writers to write about `subject`.
  Writers consume the bad choice. They cannot repair topic ownership by prose.
- C7. dev-render-satellite/scripts/site-dist.ts `loadSiteInputs` reads sitemap,
  schema, pages and chrome. site-package-render.ts `packageItemsHtml`,
  `packageNav`, `renderSitePackage` use sitemap routes, titles and parents.
  render-sites.ts `resolveRendererVersion`, `renderSites` choose frozen bundles.
  The renderer does not select topics.

C2-C4 paths are under `.claude/skills/arch-plan-satellite-network/scripts/`.
This source trace does not claim a full renderer run was performed.

## 2. Pool coverage

F8. Research reads the network config, but its fixed search templates are
industry-wide: `<industry> <page_kind> subjects`, not each site's theme.
It records sourced subjects, derived titles/slugs, parent groups, page kinds
and route keys. At least three articles per hub group and two comparisons
per top-N group are required. QA has its own question/group arrays.
Evidence: arch-discover-providers/subroutines/discovery/search-pools-citations.md
`Procedure`, steps 1-4.

F9. `build-pools.ts::buildFiles` assigns `record_id = slug`, validates values,
rejects duplicate titles/slugs, dangling groups and groups below minimum,
and writes a shared `pools/page-records.json`. Its record has:
`record_id, subject, title, slug, group, page_kind, route_key`.
The frozen file keeps aggregate source URLs. The observation additionally
carries its own source_url and observed_at. Records carry no per-record
keywords, theme tag, site owner or fact excerpts.
`planSites`, `expectedFiles` size the pool to summed network record needs.
A sufficient total does not prove enough stock for each theme or each group.

F10. Topic facts are later evidence about already selected pages, not a theme
catalog. `topic-facts.ts::boundFactsInput` derives topic pages from the shared
fit selection; `buildTopicFactsFile` freezes captured excerpts against those
pages. The procedure searches for uncovered page subjects after selection.
Use subject/title/group as the primary meaning input, not facts that require
the allocation to exist first.
Evidence: topic-facts.ts named functions;
finalize/topic-facts.md `Procedure`.

F11. The checked fixture's pool is concrete counterevidence to assuming themes
are already covered. In
`.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json`
and its frozen homepage-chain/seed/00-network/pools/page-records.json:

- P1. Water Heaters: 2 hubs, 13 articles.
- P2. Drain Care: 1 hub, 8 articles.
- P3. Emergency Leaks: 1 hub, 8 articles.
- P4. Comparison stock: four top-N records, eight comparisons across
  Water Heater Installers, Drain Specialists, Leak Detection, Water Heater Sizing.

The info_or_blog mix requires 2-4 hubs and 7-12 articles.
A three-site network narrowly themed around those first three areas cannot
fit this stock: drain and leak sites each have fewer hubs than even the floor.
That is independent of the random seed. The current four-site fixture has
only one info site, with a broad maintenance persona. It is not a three-theme
medical proof. Evidence: fixture control config; page-mix-tables.json.

F12. A local temporary probe filtered that frozen fixture pool by each group.
With seed `fixture-theme-probe`, 2 hubs were required. Water Heaters fitted.
Drain Care and Emergency Leaks each refused `PAGE_RECORD_POOL_TOO_SMALL`,
`page_kind=topic_hub, pool_size=1, required=2`.
The other inputs used the generator's existing HVAC pool paths/persona and
chiropractic niche. This isolates capacity, not a medical content judgment.

F13. I did not inspect the reporter's real pool. A filename search under
/home/ivan/Work found fixtures and consumer fixture copies, and immediate
MDConsultingNY project names did not include dream-spine-and-wellness.
This does not prove it is absent from every directory on the machine.
The intake proves only the reported shapes and misplaced examples, not how
many disjoint on-theme records exist. Joints, PRP/prolotherapy and spine also
overlap in meaning: PRP for knee osteoarthritis could fit two sites.
Only a network-wide judgment can resolve that ownership honestly.
Evidence for the examples: INTAKE.md `Observation`.

## 3. Theme signals

F14. The config site schema requires persona_angle, target_keywords,
working_title and domain, but no topic pin/weight field exists and
additionalProperties is false.
Evidence: satellite-network-config.schema.json `$defs.site`.

| Signal | Writer/time | Shape | Can a script match without a model? |
|---|---|---|---|
| persona_angle | Config author/operator before init | Nonempty free text | Lexically yes, reliably by meaning no |
| target_keywords | Config author/operator before init | Nonempty list of free strings | Contains useful intent but no fixed topic vocabulary |
| working_title / business_name_override | Config author before init, final name resolved by planner | Free text | Often a useful clue, never a reliable topic taxonomy |
| domain | Config author before init, recorded address later | Mode enum plus free hostname | Weak meaning, abbreviations and geography invite wrong matches |
| New per-site topic field | Would be config author before init | Could be group IDs, weights or free text | Exact IDs yes, free text still needs interpretation |
| Existing pool group / subject | Research before plan | Free strings in records | Exact group equality supports parenting, not equivalence to site intent |
| Persona editorial_identity.topic_focus | Seeded catalog identity during planning | Authored catalog text, selected from fixed records | Describes a drawn identity, not the operator's theme |
| Topic facts | Research fact judgment after selected-page preview | Page-bound excerpts | Too late to be the source of allocation intent |

Config ownership is the brief's stated contract; I found no config-generating
function that authors the free-text theme fields. Schema proves their shape.
Identity evidence: site-draws.ts `previewSiteDraws`; page-brief.ts `pageBrief`.
Facts evidence: topic-facts.ts `boundFactsInput`.

D4. Prefer persona_angle + keywords as the main declared intent, showing name
and domain as context. Ask for clarification when those conflict. Do not let
a short domain string silently overrule the operator's explicit explanation.
Use existing fields without adding defaults or schema version edits merely
to carry a theme already written in the config.

## 4. Shapes of a fix

O1. Deterministic scores over existing text, then best-fit seeded selection.
Small wiring change, but requires normalization, synonyms, weighting,
thresholds and tie policy. It mistakes a clinical relation for a shared word,
and PRP/knee overlap can starve the later PRP site. A positive match does not
mean the whole page belongs. Adding theme text to seed alone fixes nothing.
This treats common spellings of this case, not the general meaning problem.
Source of the current replacement target: generate-sitemap.ts `jointSelection`.

O2. Operator pins or weights groups/topics in config.
Exact ownership can remove theme-blind selection for explicitly covered kinds.
It also makes operators maintain research vocabulary and resolve overlaps.
Weights alone still admit off-theme choices unless there is a hard allowed set.
New values on an initialized config change its hash and every site's seed.
An optional schema field alone changes no old config hash; populating it does.
This route cannot help the reported initialized network under the config-edit
lock unless that lock is reopened or ownership is recorded outside config.
Evidence: `$defs.site`; init.ts `runInit`, `siteSeed`; network-plan.ts `runPlan`;
in-flight-plan-upgrade/CHART.md `Off route`.

O3. Model assigns sections and their children once across all sites during
research, freezes the judgment, script checks and consumes it. Preferred.
The existing pool can stay shared on disk. Ownership is a site-scoped view,
not a requirement to add one pool file per site. Record explicit IDs, not
substrings to be reinterpreted on every run. Keep the seeded selection within
that stock if counts remain drawn. Validate actual feasible selected parents
through the existing generator. Assigning only hub labels is insufficient:
children under a broad hub can still be off-theme, and groups need not be unique.

This removes algorithmic selection without theme input for the covered kinds.
It does not prove the model's judgment is correct. That quality belongs in
model review and a real recorded proof, not a keyword checker behind it.
Inputs and recorded ownership must be bound so pool/config changes require a
fresh judgment. Replays use that judgment, not another model invocation.
The existing eligibility/facts pattern provides precedent, not an already
implemented topic-assignment API.

O4. Research builds site-owned stock from each site's theme from the outset.
This removes the cross-site topic pick most directly and reduces overcollection.
It must still coordinate globally so siblings do not discover the same record,
and it changes research queries, stock ownership and legacy pool reading.
O3 with site-owned collection as part of the same research judgment is a
simpler implementation path than separate files plus another allocator.
If research records exactly the final pages, the old section-combination
search becomes unnecessary on that new path, but that is a larger fork because
counts and non-topic PRNG consumption must remain deliberate.
Evidence for the replaced collection: search-pools-citations.md `Procedure`;
for combination search: generate-sitemap.ts `jointSelection`.

O5. Record only. No code change and no new cost, but #583 remains reproducible.
It does not meet the in-flight-fixes outcome for this class.

D5. Cover all content-bearing pool selections whose declared site intent can
be narrow, or explicitly name the narrower promise. At minimum hubs/articles.
QA topics/questions and top-N/comparison records are the same meaning problem
through different representations. Industry-wide service slug pools are an
additional boundary to inventory before claiming every planned page fits.
Do not silently convert provider ranking, locations or Contact into theme
allocation. Their constraints are different.
Evidence: generate-sitemap.ts `buildPages`; research query table.

## 5. Properties and refusals

F15. Existing properties worth keeping have concrete purposes:

- I1. Single use of records and QA identities prevents siblings publishing the
  same planned pages. Valid variation: siblings may cover related subjects
  with different records. Preserve exclusions and check ownership globally.
- I2. Replay from recorded inputs lets research, preview and plan agree.
  Valid variation: fixing code/pools before deploy can change a previewed pick.
  The model judgment must be recorded once, with original seed preserved.
- I3. Counts and coherent parent groups prevent unfilled or wrongly filed pages.
  Valid variation: any feasible group combination can pass. Reuse required
  counts and joint feasibility, not a new exact wording test.
- I4. A shortage refuses instead of publishing an incomplete plan. Valid
  variation: enough differently worded sourced records passes. On-theme
  shortage needs the same transparent remedy, not off-theme substitution.

Evidence: page-records closed brief `Done-criteria`; generate-sitemap.ts
`requiredPoolCounts`, `jointSelection`, `buildPages`; previewSiteDraws.
These are proposed reasons to retain boundaries. Operator still decides
new/changed blocking semantics under the session signposts.

F16. Relevant existing refusal codes and proof locations:

| Code | What it prevents | Existing test/proof inspected |
|---|---|---|
| PAGE_RECORD_POOL_TOO_SMALL | Too few section or child records after exclusions | jointSelection calls assertPoolSize; my fixture-filter probe observed it. No dedicated assertion for this code found in the searched test files |
| PAGE_RECORD_GROUP_CAPACITY | Totals exist but selected section count cannot cover children | question-records.test.ts, `joint selection finds a feasible hub set when the only matching group is drawn last`; site-draws-preview.test.ts criterion 3 |
| POOL_COUNT_INSUFFICIENT | New pool below summed demand | page-records-e2e.test.ts `combined records below summed need names file plus have plus need`; build-pools.test.ts record/summed-neighborhood/QA cases |
| FROZEN_POOLS_INVALID | Missing/invalid/short frozen file | build-pools.test.ts `one count-failing file halts FROZEN_POOLS_INVALID with zero writes`, QA summed-need test |
| POOL_DRAWS_FAILED | Shared prospective draw fails at research gate | pool-parity.test.ts criterion 2, group-capacity check/plan parity |
| QA_TOPIC_GROUP_CAPACITY | No coherent QA section/question set | question-records.test.ts `a group with no drawable cluster halts QA_TOPIC_GROUP_CAPACITY naming site, kind, need and have` |
| QA_TOPIC_POOL_TOO_SMALL / QA_QUESTION_POOL_TOO_SMALL / QA_GEO_SCOPE_POOL_TOO_SMALL | QA-specific stock below needed counts | buildPages explicit guards. Research QA summed-size and thin-group tests found; I did not find a direct assertion for each generator code |
| SLUG_POOL_TOO_SMALL | Slug stock or unheld replacements exhausted | site-draws-preview.test.ts network-distinct-slugs criterion 3, slug pool one short |
| NEIGHBORHOOD_POOL_TOO_SMALL | Too few unheld local names | site-draws-preview.test.ts network-distinct-slugs criterion 3, only peer-held names |
| POOLS_SCHEMA_INVALID | Bad record values, duplicate title/slug, dangling or thin groups | page-records-e2e.test.ts negative tests listed in section 9 |

Test paths: `.claude/skills/arch-differentiate-satellite-anatomy/test/`
for question-records and page-records-e2e;
`.claude/skills/arch-plan-satellite-network/test/` for site-draws-preview;
`.claude/skills/arch-discover-providers/test/` for build-pools and pool-parity.
Not every listed test was run. Existing source checks are not new proposed gates.

F17. A sequential best-fit pick can consume a shared PRP/knee record before
another site that uniquely needs it. Current combination search guarantees
feasibility inside one site only. Model ownership must see every site's need
before any site's stock is frozen. Test overlapping themes with scarce shared
records and a feasible alternative, not only three perfectly separate buckets.
Evidence: `previewSiteDraws` config-order loop; `jointSelection` per-site search.

## 6. In flight versus live

F18. The reported network is paused before content-prep according to the brief.
A changed pick moves sitemap routes/titles/subjects and consequently schema,
link eligibility, links, image slots, facts and later writing inputs. Its
previously frozen topic-facts and dilutor fit must be regenerated against the
prospective pages before network-plan accepts them. Reusing recorded fit by
default would prove the old wrong pages, not the new ones.
Evidence: network-plan.ts `planSites` fit gate; topic-facts.ts `boundFactsInput`,
`factsStaleAxis`; site-draws.ts `selectFitSites`, `plannedFitSites`.

F19. The current research instructions already expose `--pages plan` for
prospective selection and default to recorded sitemaps for maintenance.
`build-pools` on a recorded network appends citations only and does not rebuild
pool stock. A new assignment/stock repair route must explicitly work for a
never-deployed recorded network. Merely changing fresh discovery leaves this
report stuck. Do not relax recorded maintenance for live networks to get it.
Evidence: arch-discover-providers/SKILL.md `Process`;
finalize/build-pools-file.md `Procedure`; recorded-plan-fit/CHART.md.

F20. Open `predeploy-replan-route` supplies the one live test, read-only preview,
full fresh plan, withdrawn-link retention and removal of early cycle records.
`content-prep-forecast` supplies the real redo forecast and is marked merged.
`replan-walk` supplies blueprint network-plan entry and later invalidation proof.
These are contracts in open leaves, not all delivered behavior at this HEAD.
The blueprint still omits network-plan from entry_phases.
Evidence: the three briefs `What`, their state.yaml files;
`.claude/workspaces/seo/blueprints/satellite-network-v2.md` frontmatter/Entry.

D6. A topic leaf should consume that route, not invent another reset tool.
For the reporter: retain config and domains, collect/assign adequate stock,
freeze prospective fit/facts, preview, operator starts whole-network replan,
then resume prep and the existing walk. No consumer-repo changes in this map.

F21. Live means any deployed site or unresolved deploy attempt for the whole
network, not only the site being changed. New theme assignment must not be
required to replay a live network's existing update path. Preserve recorded
seeds, personas, titles, sitemap routes, retained slugs and frozen renderer
selection. Existing drip appended-page work continues its current contract.
This chart must not silently redraw old pages or retrofit theme ownership
into live stock while handling a new_article.
Evidence: in-flight-plan-upgrade/CHART.md forks and Off route;
satellite-identity-spread, satellite-page-titles, satellite-binding-seed charts;
site-draws.ts `appendedPages`, `drawSeedHash`, `previewSiteDraws`.
A lifetime policy for future drip topic judgment is a separate scope question,
not an implemented guarantee of the original draw.

## 7. Prior decisions and concurrent leaves

F22. Locks inspected by named `Forks taken` and `Off route` sections:

- K1. in-flight-plan-upgrade permits changed picks before first deploy, full
  network only, preview first, config edit still refused. It already narrows
  the older universal frozen-plan lock. Keep its live boundary and domains.
- K2. network-distinct-values scope 1a keeps draws. Its Off route specifically
  forecloses one helper for all draws. Reopen only theme allocation under
  #583 as a newly shown allocation defect. Do not use this chart to consolidate
  persona, name, contact, slug, design and topic PRNG channels.
- K3. satellite-config-evolution keeps legacy configs loadable and forbids
  injecting defaults into bound config data. The route's explicit config-edit
  lock binds this chart. New optional schema properties do not themselves
  change a hash, but materializing new values does.
- K4. satellite-topic-facts requires captured per-page evidence and refuses
  uncovered topics. Keep it, recompute for changed prospective pages.
- K5. satellite-identity-spread keeps deployed persona bytes and the identity
  draw while changing catalog wording. Do not infer site intent from a newly
  drawn identity or rename sites to match random pages.
- K6. satellite-binding-seed keeps ledger hash as seed of record for updates,
  refuses identity/domain moves, and keeps the first-plan mismatch halt.
- K7. satellite-plan-fit uses one shared read-only draw for plan and checks;
  recorded-plan-fit uses saved pages for maintenance and citations-only
  refresh. Keep both, scope prospective theme work to the predeploy route.
- K8. satellite-page-titles keeps deployed display titles. pool-slug-repeat
  keeps recorded sitemaps while making fresh URL slugs disjoint. Older
  no-repair-before-deploy assumptions need the already approved replan route,
  not a blanket deletion of guards for live sites.
- K9. Closed topical-page-planning/page-records preserves grouped records,
  single network use, counts and peer bytes. Its frozen-network criterion 8
  must be read with the later in-flight-plan-upgrade decision. Theme fit adds
  site ownership above group parenting, not a return to round-robin parents.
- K10. satellite-network-simplify keeps renderer pins per site. No new renderer
  is needed merely to consume a differently selected valid sitemap.

F23. Every currently open leaf is in these two groups. Their brief paths and
state files were inspected. Ordering reflects current files, not a status
query or authority to mutate lifecycle state:

- L1. issues/open/predeploy-replan/content-prep-forecast: merged state,
  touches prepare-briefs.ts, forecast consumed by route.
- L2. issues/open/predeploy-replan/predeploy-replan-route: merge state,
  touches network-plan.ts and shared prospective/recorded selection plumbing.
- L3. issues/open/predeploy-replan/replan-walk: plan.synthesis state,
  touches blueprint entry and later plan/content/build invalidation.
- L4. issues/open/network-distinct-values/network-text-inventory: merged state,
  inventories plan-made sitemap titles, replaces content repeat readers.
- L5. issues/open/network-distinct-values/network-text-gates: check.fix state,
  touches build/review/design consumers, including the same downstream
  rendering boundary. Plan-made text is input only, not a repair refusal.

Only L2 directly owns the core planner route. L1/L3 are integration dependencies,
L4/L5 adjacent consumer overlap. No other brief.md under issues/open was found.
No currently open leaf was found owning generate-sitemap.ts or build-pools.ts.

## 8. Related reports

F24. #68 is delivered by issues/closed/topical-page-planning/page-records.
Its state is merged and names #68. `jointSelection` and the adversarial group
test show the delivered child-to-parent behavior. It fixes parenting, not the
site the section belongs to. Preserve that proof.

F25. #462 is delivered by issues/closed/satellite-sameness/qa-disjoint-draws.
State merged, merge_stamp 2026-10-28T23:05:54.385Z. It makes sibling QA draws
disjoint and research size to their sum. Disjoint wrong topics still pass.
Same draw boundary, separate semantic property.

F26. #512 is delivered by issues/closed/site-identity/working-title-name.
State merged, broadcast pushed 0b131a4f88e7a7cec1ed92fb1cd0280b4a679dc1.
The fresh name now defaults to working_title, keeping recorded names.
#280 is delivered by
issues/closed/satellite-plan-fit/brand-override/brand-override,
state merged, merge_stamp 2026-10-17T21:41:18.256Z.
It forwards explicit business_name_override. Neither assigns topics.
Do not import brand/domain repair into this chart.
These are local delivery records, not a fresh GitHub status check.

## 9. Free proof and model-facing changes

F27. Ran exactly one existing free test file:
`bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`
Exit 0. Seven tests passed, 367 assertions. Includes coherent QA groups,
missing-field refusals, adversarial feasible joint selection and partner-site
byte freeze. The first invocation without leading `./` matched no files and
exited 1. Corrected invocation above is the executed proof.
No whole verify lane ran.

F28. Ran a separate temporary generator probe outside the checkout.
Synthetic medical stock had four hubs per theme and twelve children per hub
for joints, PRP/prolotherapy and spine. Each of three sites used the same
existing persona fixture, separate seeds `theme-probe|site-N`, exclusions
from earlier picks and extra free-text theme fields on the runtime object.
The current generator does not declare or read those extra fields.
Results:

- T1. Joints site: 3 hubs, 7 articles, all three theme subjects present.
- T2. PRP site: 3 hubs, 11 articles, PRP plus joints subjects present.
- T3. Spine site: 4 hubs, 12 articles, all three theme subjects present.

All IDs were disjoint. Repeating the run was identical.
Changing only the ignored theme fields with all actual generator inputs
fixed did not move the sitemap. This does not pretend a real config edit
leaves the config hash fixed. Probe exited 0 and its TemporaryDirectory was
deleted, including script and generated pool files.

D7. Add a slim free integration case using existing page-records-e2e staging
and site-draws-preview parity helpers, not the paid four-site golden fixture:
three info sites with the reported themes and adequate synthetic sourced
record shapes, a recorded model assignment fixture, real shared preview,
runPlan, and prepare-briefs. Assert semantic fixture ownership by record IDs,
matching parent groups, required counts, disjointness, repeatability and
preview/write equality. The assigned medical labels are test data, not a
production keyword matcher. Add an overlap case where a scarce PRP/knee
record must stay available for a sibling, and a deficient stock case.

D8. Deliberate red: bypass ownership and feed all records into the unchanged
jointSelection. The ownership assertions must fail while disjointness still
passes. The existing probe above already exhibits that counterexample.
A second useful structural break is deleting a required assigned hub: existing
capacity refusal must surface through research and plan before plan writes.
Reuse the existing negative cases for dangling group, duplicate title, banned
title, reserved slug, summed shortage and thin group in page-records-e2e.test.ts.

F29. O3/O4 necessarily change a model-facing research instruction and its
recorded judgment inputs. They need a real bounded paid recording of semantic
assignment, with the session's per-call approval and USD 15 total cap observed
by the door/leaf. This slot made no paid or outside call.
Writer wording need not change if subject/title/children contracts stay intact,
but writer inputs change wherever chosen pages move. Changed golden content
units must be re-recorded through the real lane rather than patched.
Do not claim a free ID-ownership test proves the model interprets themes well.
Evidence: signposts.md `Needs`; fixture-network/README.md named re-record
instruction found through the area index; page-brief.ts `pageBrief`.
I did not inventory every recording affected by a chosen implementation.

## 10. Material forks and lifetime pitfalls

Q1. What is authoritative when persona_angle, keywords and name disagree?
Recommend existing prose/keywords with name/domain shown as context, no new
mandatory config field. A practitioner needs the inconsistent-intent remedy
before a leaf can define successful assignment.

Q2. Does the model assign allowed stock or the final selected pages?
Recommend site-owned stock first, retaining existing counts and joint draw.
Exact final pages remove more random machinery but reopen count selection,
PRNG consumption and more fixture expectations. Do not conceal that tradeoff.

Q3. Which kinds are covered: hub/article only, or QA and comparison too?
Recommend one coherent site-intent boundary for content-bearing pool kinds,
with explicit handling of each representation. If scope is narrower, say so
and record the remaining same-class path. Do not promise all pages are fitted.

Q4. On shortage, refuse, off-theme fallback or shrink?
Recommend refuse, gather sourced stock for that site, rerun the same preview.
This is a blocking decision for the operator, not an agent-only guard addition.
State a valid variation: different on-theme records may fill the same counts.

Q5. Where does ownership live and how is it invalidated?
Recommend recorded network research data, bound to original config and pool,
not new config defaults, a live seed rewrite or a per-run model call.
Reuse existing shared preview for feasibility and fit/fact page bindings.
A stale assignment must not quietly behave as an absent optional feature.

Q6. Can one theme span multiple groups, and can one group span multiple themes?
Both are allowed by today's free strings. Tests must include synonyms,
negation, geography-heavy keywords and an overlapping treatment/condition.
Do not encode a medical taxonomy or assume group means a unique section.
Evidence: `$defs.site`; `PageRecord`; fixture repeated Water Heaters group.

R1. Filtering stock changes selections and RNG consumption. Later about slugs
can move even with unchanged seeds because one PRNG drives counts and pool
selection. Preview the whole plan, preserve the live path, and test unrelated
channels for intended stability. Do not solve this by unifying all draws.
Evidence: generate-sitemap.ts `generateSitemap`, `buildPages`, `jointSelection`.

R2. Per-site scoring or locally greedy ownership can strand a later sibling.
Give the judgment the entire network, including need counts, then run the
shared prospective preview. A total count gate alone cannot catch this.
Evidence: build-pools.ts `expectedFiles`; site-draws.ts `previewSiteDraws`.

R3. Research currently freezes stock once and maintenance refreshes citations
only. A policy that covers only new networks does not unblock #583.
A predeploy assignment/stock repair must be explicit while live maintenance
keeps the current contract. Evidence: build-pools-file.md `Procedure`.

R4. A model-generated affinity score does not become trustworthy merely by
freezing it. Prefer explicit ownership/allowed record sets judged in one pass,
without per-word deterministic gates. Keep scripts on function: IDs exist,
site references are valid, ownership is disjoint, counts/groups work.
Evidence: operator signposts `Taken`; existing pool/preview boundaries.

R5. If new judgment files are optional everywhere, a missing file can silently
restore the theme-blind behavior. If mandatory everywhere, live legacy updates
break. Use the already decided whole-network live route to distinguish these
states, not a new config field or a generic compatibility fallback.
The exact boundary/refusal is for Q4/Q5, with live replay evidence.

## 11. Proposed split

D9. One chart is appropriate. The desired outcome is one allocation change
with shared research/plan behavior, not separate scoring, taxonomy, renderer
and rewrite projects. Settle Q1-Q5 before leaf writing. Q4 and any new or
changed blocking checks require the operator's decision under the signposts.
Explicitly scope the reopen of network-distinct-values 1a to topic selection.

A1. Leaf `site-topic-ownership`: existing theme fields into one network-wide
research judgment, sourced stock ownership, recorded input binding, generator
consumption through shared preview, research/plan parity, shortages and free
three-theme proof. Keep producer and consumer together so no leaf leaves an
ignored ownership artifact or a planner requiring unavailable data. Include
one bounded real semantic recording grant, with cost decided before handoff.
No new writer prompt or renderer release unless implementation evidence needs it.

A2. Leaf `predeploy-topic-replan`: consume A1 and the existing
predeploy-replan-route/replan-walk contracts. Prove an initialized, already
planned, never-deployed network receives assignment and any needed new stock,
regenerates prospective fit/facts and rebuilds through prep. Prove the same
live fixture remains on recorded/update behavior. Do not duplicate the general
reset/forecast work or add a consumer-repo operation.

A3. Simpler split if the existing replan leaves already prove every moved input:
one implementation leaf A1 with the predeploy adoption case folded into it,
blocked on that route. Do not create A2 just to repeat its generic walk tests.
The remaining semantic recording belongs to A1, not a new recording framework.

## Limits and completion evidence

No repo mutation except this map. No git write, lifecycle mutation, network,
paid invocation, other agent read or delegation. Existing unrelated working
tree changes were observed and left alone. Temporary probe files were deleted.
No whole verification lane ran. Seven tests passed in one existing file.

Not reached: the real Dream Spine pool/config/ledger, a real model assignment,
a fitted implementation or its paid replay, exhaustive recording impact,
actual open-leaf worktree code, every generator refusal's direct test, and
post-change live/drip execution. Those are not claimed as checked.

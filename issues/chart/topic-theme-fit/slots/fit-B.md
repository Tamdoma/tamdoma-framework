# Slot B: fit fork notes

Blind position, 2026-11-11. Source inspected at HEAD 9844951c89.
Pick: 1a, 2a, 3a, 4a.
The shortage response and paid recording remain for the later fork.
No other slot's notes or map-A were read.

## Sources and evidence tiers

All short source references below expand to these paths and functions.
Source observations are better-than-training, read 2026-11-11.
Operator priorities are operator tier, placed in this brief and the carried
fork/signposts. Proposed function names are explicitly marked proposed.
No practitioner authority is needed for a behavior established in local source.
No model-knowledge claim substitutes for a source check.

- S1: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`,
  GenerateInput, seedDigest, requiredPoolCounts, resolveCounts, buildPages,
  jointSelection, resolveParentUrl.
- S2: `.claude/skills/_shared/scripts/site-draws.ts`, previewSiteDraws,
  peerDrawState, drawSeedHash, selectFitSites, plannedFitSites.
- S3: `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, main,
  buildFiles, planSites, expectedFiles, parityGate, runCheck,
  runRecordedCheck, runRecordedBuild, checkPoolFile.
- S4: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`,
  Procedure; finalize/build-pools-file.md, Procedure; SKILL.md, Process.
  These sections were read in the opening-map exchange and remain in context.
- S5: `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts`,
  networkLiveStatus, deployedSiteIds.
- S6: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`,
  runPlan, planSites, poolHashes; scripts/init.ts, siteSeed.
- S7: `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`,
  boundFitInput, main; scripts/topic-facts.ts, boundFactsInput, factsStaleAxis.
- S8: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`,
  planRun, sitemapFields, briefJson, pruneTargets;
  scripts/page-brief.ts, pageBrief.
- S9: `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`,
  QuestionRecord, slugify, networkPoolPaths;
  schemas/satellite-network-config.schema.json, $defs.site.
- S10: `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`,
  site_types; test/question-records.test.ts;
  `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`;
  `.claude/skills/arch-discover-providers/test/pool-parity.test.ts`.
- S11: issues/open/predeploy-replan/predeploy-replan-route/{brief,design,plan}.md,
  What, Leaf architecture, implementation plan;
  content-prep-forecast/brief.md, What;
  replan-walk/design.md, Leaf architecture.
- S12: issues/chart/topic-theme-fit/forks/fit.md, Question and Carries;
  signposts.md, Taken and Needs, held from the previous exchange;
  issues/chart/in-flight-plan-upgrade/CHART.md, Forks taken and Off route,
  also held from that exchange.

Correction since opening map: predeploy-replan-route and content-prep-forecast
are now marked merged. The route is visible in S6::runPlan and S2::previewSiteDraws.
replan-walk is still plan.synthesis. Its promised blueprint entry and downstream
proof must not be described as delivered. Source: their state.yaml files, today.

## Q1. Who decides fit?

### Pick, reason and cost

D1. Pick 1a. Make the judgment inside S4's pool-search Procedure, after reading
the whole config and gathering sourced stock, before invoking build-pools.
The model sees every site's persona_angle and target_keywords together.
Show working_title and domain as context. Do not ask a script to infer meaning.

The model writes ownership in the same pool-observations.json it already writes.
Add one field, `topic_ownership`, whose literal shape is:

```json
{
  "topic_ownership": [
    {
      "site_id": "site-1",
      "record_ids": ["lumbar-disc-guide", "disc-symptoms"],
      "qa_topics": [],
      "qa_question_slugs": []
    },
    {
      "site_id": "site-2",
      "record_ids": ["joint-pain-guide", "knee-pain"],
      "qa_topics": [],
      "qa_question_slugs": []
    },
    {
      "site_id": "site-3",
      "record_ids": ["prp-guide", "prp-knee-care"],
      "qa_topics": [],
      "qa_question_slugs": []
    }
  ]
}
```

This is the added member of the existing observations object, not a replacement
for its required sourced arrays. The short example illustrates shape, not enough
stock for the real page counts. Every config site has one entry. A site without
these page kinds has empty arrays. record_ids name current record_id values,
which S3::buildFiles derives from observation slugs. qa_topics are exact strings
from the topic pool. Question identity is its existing explicit slug.
Do not create invented record IDs for QA topics or rewrite their source shape.

D2. S3::buildFiles freezes it with the candidate stock into
`00-network/pools/topic-ownership.json`:

```json
{
  "_schema_version": "1.0.0",
  "binding": {
    "config_sha256": "<sha256>",
    "page_records_sha256": "<sha256>",
    "qa_topics_sha256": "<sha256>",
    "qa_questions_sha256": "<sha256>"
  },
  "sites": [
    {
      "site_id": "site-1",
      "record_ids": ["lumbar-disc-guide", "disc-symptoms"],
      "qa_topics": [],
      "qa_question_slugs": []
    }
  ]
}
```

The `sites` array has every config site, as in the first example.
`<sha256>` denotes a computed digest, not text accepted by the schema.
Use the existing canonical config hash and exact candidate frozen-pool bytes.
The fixed four bindings avoid a hash of the assignment file itself or a second
network seed. No timestamp, confidence score, rationale field or config version
is needed for the consumer. A source judgment can explain its reasoning in the
session without turning that prose into another blocking format.

The smallest reusable implementation is a schema plus one library beside
pool-paths.ts, proposed `topic-ownership.ts`. Its proposed parser/loader is
called by S3 at freeze/check and S2 at the external-file boundary. S3 remains
the CLI that freezes and checks, through existing build and --check commands.
Do not add another preview/freeze/check CLI and dispatch step just to mirror
other evidence files. S6::poolHashes already includes every file under pools,
so this location binds plan input without a new bespoke plan-hash reader.

D3. Planner wiring:

- W1. S2::previewSiteDraws uses S5's shared live decision. For a prospective
  not-live plan it loads required, bound ownership once, then supplies the
  relevant site's stock to S1::generateSitemap.
- W2. Add an explicit owned-stock input to S1::GenerateInput. Existing standalone
  callers and the live path retain their existing input. Absence is permitted
  there, but never means optional fit for a not-live network preview.
- W3. S1::buildPages filters recordPool, QA topics and questions to that stock
  before invoking the existing jointSelection. Preserve source-pool order,
  not judgment-array order, so reordering ID lists cannot reseed the result.
- W4. S3::parityGate stages the candidate ownership file with the candidate pools
  in its existing scratch tree and runs the same prospective calculation.
  That proves counts and selected parent groups before committing files.

These are proposed changes, not functions already implemented.
Cost: one research-instruction change and its later recording decision, one
small typed artifact boundary, three ownership filters, and research wiring.
No keyword engine, taxonomy, per-site pool directories or new model service.

D4. Script checks are function only:

- V1. The judgment has valid config site IDs, exactly one row per site, existing
  record/question/topic identifiers, and no duplicate ownership. For QA topics,
  disjointness uses S9::slugify as well as the source string because that is
  the emitted topic identity. Two different strings with the same emitted slug
  cannot be assigned to different sites as supposedly distinct topics.
- V2. The assignment binds the config and topic stock it was judged against.
- V3. Existing shared prospective generation meets seeded counts and makes
  valid selected child/parent groups. Do not reimplement a capacity solver or
  require all surplus assigned children to be drawn. S1 already prevents a
  selected child having no selected matching parent.

No script check says words match a theme, a score clears a threshold, a medical
relationship is correct, or the model used specified wording/order.
The model judges meaning. Existing record/source/schema checks still own
value validity and provenance. Do not duplicate them in ownership validation.

### Rejected options and what each gives up

O1. Reject 1b. Word scores would need synonyms, exclusions and thresholds but
still confuse a condition with a treatment. The operator gives up dependable
meaning judgment and takes on a scoring policy to maintain.

O2. Reject 1c. Pins duplicate the intent already written and tie config authoring
to pool vocabulary. Editing a bound config is refused. The operator gives up
flexible research and must maintain exact topic selections before init.

O3. Reject 1d. It leaves the confirmed defect. The operator gives up fitted pages.

O4. Also reject placing this judgment in a new finalize step beside fit/facts.
S3 currently requires prospective generation to pass before a fresh pool build
commits. Requiring ownership only after that build creates a dependency loop,
or needs a new partial-build mode and another completion step. Gathering stock
and assigning its owners in one research session avoids both.
The operator gives up a separately dispatchable ownership session, which does
not buy a separate product outcome here.

O5. Under 1a the operator gives up a new semantic choice on every plan rerun.
That choice is made once and replayed from recorded ownership.

### Evidence

E1. Operator tier, S12, 2026-11-11: model judgment for meaning, fewer deterministic
constraints, whole failure classes first, unchanged config and live behavior.

E2. Better-than-training, S1::GenerateInput/seedDigest/buildPages/jointSelection
and S2::previewSiteDraws, read 2026-11-11: no theme meaning enters selection.
The opening-map temp probe showed mixed topics despite repeatability and
single-use IDs. No new probe was needed for this fork.

E3. Better-than-training, S3::main/buildFiles/parityGate, read 2026-11-11:
new pools are assembled, staged outside the network, and prospectively drawn
before writes. S7::main shows how an extra finalize judgment would otherwise
rely on an already usable page preview. This is why I choose the search step.

### Pitfalls and what removes each

R1. Missing ownership silently restores random selection. Remove that state
from the not-live plan route: it requires the artifact. Legacy absence remains
an explicit live/standalone contract, not an error recovery fallback.

R2. Build requires ownership before ownership can inspect built files. Keep
judgment in sourced observations and freeze both together. S3 already stages
candidate pool bytes and can include their ownership file.

R3. A script becomes a second semantic judge. Limit it to V1-V3 and leave
meaning to the research model and the later real recording/review.

R4. The model assigns everything to the first plausible site. Give it every
site and its current need together. The shared preview still checks actual
feasibility. No locally greedy word-ranking allocation is added.

### Missing question

Q5. What happens when persona_angle and target_keywords conflict with each
other? I would report the conflict for a meaning decision rather than make
a new implicit precedence rule. Name/domain remain context, not an override.
The fork should state that inconsistent intent has no automatic reconciliation.

## Q2. What gets recorded?

### Pick, reason and cost

D5. Pick 2a. Record stock ownership for sections and children, then keep the
seeded count calculation and joint draw within that stock. This changes the
missing semantic boundary while retaining the current coherent-set machinery.
Cost: recorded unused stock and continued jointSelection complexity. It is
less removal than 2b, but reuses a solver with an existing adversarial proof.

An unowned record remains in the frozen shared pool and is never a candidate
for a fitted site. It need not be deleted, assigned artificially or treated
as a shortage remedy. It can later become owned through another judgment.
A broad-themed site receives its own suitable stock, judged against all peers.
It does not mean “all records minus whatever earlier sites happened to use.”
Research may assign broad stock from several groups, using exact IDs for both
hubs and children. Overlap of meaning is valid. Overlap of ownership is not.
Sources for these identities and filters: S1::buildPages; S9::QuestionRecord.

D6. On the fitted not-live route, cross-site record exclusions and QA question/
topic exclusions have no work left: V1 makes stock disjoint before any draw.
Do not accumulate or apply excluded_record_ids, excluded_qa.question_slugs or
excluded_qa.topic_slugs on that route as a second ownership mechanism.
What catches the repeat is validated disjoint ownership plus selection only
from the owner's stock. The source pool stays shared and unchanged by a draw.

Keep those exclusions on the live legacy route. S2::peerDrawState and current
update draws still need them. Do not remove the APIs globally merely because
a new route cannot use them. A mixed network is live as a whole, including a
never-deployed sibling. It stays on that legacy update behavior.

Keep QA geo-scope exclusions and other URL-slug/neighborhood exclusions on both
routes. Ownership in this fork covers topics, not geography or about/blog/service
slug stock. Keep jointSelection's shortage/group guards and the record/schema
checks. They still prevent real broken plans. S1/S2 establish those distinct
paths, S5 establishes the whole-network live boundary.

### Rejected options and what each gives up

O6. Reject 2b for this fork. Final-page selection could remove the section
combination search on the new route, but it makes the model reproduce seeded
page needs exactly and adds a larger plan-assembly boundary. Count resolution,
other PRNG consumers and live replay still need deliberate handling.
The operator gives up seeded choice within suitable stock and takes on a
larger change than needed to remove theme-blind ownership.
This is a real alternative, not a claim that the current search is sacred.

O7. Reject 2c. Groups are free strings and not unique hub IDs. More than one
hub can have one group, and a broad group can contain children with different
suitability. The operator gives up control over which child subjects belong
and can still get off-theme pages inside an on-theme hub.

O8. Under 2a the operator gives up removing the joint section search and gives
up treating every researched record as available to every site.

### Evidence

E4. Operator tier, S12 `Question`/`Carries`, 2026-11-11: 2a explicitly retains
counts and the seeded draw, and only topic selection is reopened.

E5. Better-than-training, S1::jointSelection and S10 question-records adversarial
test, 2026-11-11: the current solver finds a feasible group set even when a
naive first-N draw misses it. That guarantee still matters inside owned stock.

E6. Better-than-training, fixture-network/homepage-chain/seed/00-network/pools/page-records.json,
inspected in the opening map, 2026-11-11: Water Heaters has two hubs with the
same group. S2 exclusions keep unrelated geography/URL identity properties.

### Pitfalls and what removes each

R5. Duplicate guards remain after their responsibility moved. Do not carry
record and QA topic/question exclusion accumulation into the fitted route.
Retain it only where legacy behavior actually consumes it.

R6. A broad site consumes scarce specialist material. Ownership is global and
explicit before selection. Test a broad site ordered before a narrow peer,
with scarce overlapping stock and another valid broad-site assignment.

R7. Artifact ordering accidentally becomes a new seed. Treat owned ID lists
as membership and retain pool-array order in S1::buildPages.
A function test changes only ownership-array order and gets identical picks.

### Missing question

Q6. Is repeatability from set membership or assignment-list order?
Choose membership. The model should not have to preserve presentation order
for a record to keep the same seeded result. File bytes can change input_hash
without changing the generated plan. That is valid.

## Q3. Which kinds?

### Pick, reason and cost

D7. Pick 3a, covering exactly the three named pairs. Otherwise the same narrow
site can still be misassigned through another topic representation.
The word “every” must be limited to these pairs. This fork does not fit service
slug pools, blog-post slug pools, geography, providers or operational pages.

| Pair | Narrow themes in practice | Existing judgment input | Added cost |
|---|---|---|---|
| topic_hub / article | Joints, PRP/prolotherapy, spine, or a narrow maintenance site | record_id, subject, title, slug, group, page_kind | record-ID ownership filters and unchanged exact-group joint draw |
| topic_cluster / question_detail | A knee-pain question desk versus a spine question desk | Topic strings; questions with question text, slug and group | Topic-string/question-slug ownership, existing slugified group matching and QA count checks |
| topn_list / comparison | A PRP clinic comparison desk versus a spine-provider guide, or water-heater specialists versus drain firms | Same PageRecord fields as hubs/articles | Same record-ID path as hubs/articles, plus comparison-pair fixture proof |

QuestionRecord and record-pool shapes are established by S9 and S1/S3.
The examples are plausible use cases, not claims about the reporter's real
pool. QA questions lack PageRecord subject/title fields but their full question
and group are direct semantic input. Do not add fields to make the representations
look identical. topn_list and comparison already share the record representation.

D8. Top-N list theme changes the list/comparison page subjects and selected
sections. It does not filter providers out of their existing geography's frozen
ranking or change the full-ranking promise. S1::loadProviderOrder/buildPages
and S6::planSites continue that contract. Whether a narrow theme warrants a
separate provider dossier is a separate product question, not hidden in fit.

Leave geo_cluster/geo_scope out because their current input is geographic
coverage, and retain the existing geo-scope exclusion. Leave provider_review
slugs/ranking, service/service_city, blog_post, about/contact/thank-you, persona,
name and contact-profile draws out. They are not one of these three pairs.
Only their existing downstream dependency on a changed page may move.
S10 page-mix tables and S1::buildPages show the separate sources.

### Rejected options and what each gives up

O9. Reject 3b. It fixes the reporter's hubs/articles but leaves a QA site with
the same theme problem. The operator gives up a whole-class fix across the
existing topic-bearing representations.

O10. Reject 3c. Comparisons already use the same PageRecord mechanism, so keeping
them theme-blind saves little while preserving the same defect.
The operator gives up fitted comparison subjects for little implementation saving.

O11. Under 3a the operator gives up the smallest hub-only diff and needs proof
and research judgment for all three pairs.

### Evidence

E7. Operator tier, S12, 2026-11-11: prefer removing the class, topic-only reopen.

E8. Better-than-training, S1::buildPages and S9::QuestionRecord, 2026-11-11:
record kinds already share one joint-pair path; QA uses topic strings and
question records with a group. The schemas need not be redesigned.

E9. Better-than-training, S4 Procedure and S10 page-mix tables, 2026-11-11:
research currently collects generic industry pools for all three kinds,
while site config theme strings are not limited to info_or_blog.

### Pitfalls and what removes each

R8. A semantic matcher is built for every representation. Use the same model
judgment and ownership envelope, with the actual existing identifiers in it.
The script keeps its current per-pair group identity rules.

R9. A themed top-N list is advertised as a newly researched ranking.
Keep provider selection unchanged and state that boundary in the leaf.
Do not claim the selected subject proves the providers specialize in it.

R10. Ownership is mistaken for all page fit. Name exactly the three pairs.
Do not claim service/blog/geographic pages became theme-filtered.

### Missing question

Q7. Must a specialist comparison site also have specialist provider evidence?
If yes, this fork's three-pair allocation is insufficient for that additional
outcome. Do not change rankings under a topic-ownership leaf without that scope.

## Q4. How does an in-flight network get it?

### Pick, reason and cost

D9. Pick 4a. Preserve the config and original seed, refresh stock/ownership on
the prospective not-live research route, then use the existing replan command.
Cost: a narrow recorded-research extension not promised by the replan leaves.
The current “recorded” classification is insufficient to choose mutation policy.
It must use S5::networkLiveStatus as the planner already does.

S3::main currently chooses runRecordedBuild whenever isPlanRecorded is true,
regardless of --pages plan. That function appends citations and writes nothing
else. runRecordedCheck validates citations and fit/facts rather than stock.
S4 explicitly documents that behavior. Changing only the planner cannot repair
the reporter's themed pool or add its ownership judgment.

D10. Keep default recorded maintenance and all live research behavior as today.
Use existing `--pages plan` to identify prospective research. For a recorded
network that is NOT live, that route can add topical stock and freeze ownership.
For a live network it remains today's recorded/update behavior, with no new
ownership requirement or pool rewrite. No new user mode or config flag is needed.

Do not translate frozen records back into fabricated sourced observations.
Read and validate existing frozen stock, validate newly sourced additions,
form the combined candidate arrays, and validate/freeze assignment against that
candidate. Reuse/extract existing record/group checks in S3 rather than duplicate
them. Append new topical values in source order and preserve existing IDs and
relative array order. Do not rebuild name, slug, provider or neighborhood pools.
Existing citations append logic stays in its current owner.
An unchanged repeat of the same sourced additions must leave the same candidate
stock. Conflicting values for an existing identifier must not silently overwrite
it. This is a stock-merge contract, not a new semantic check.

D11. Exact intended route, with placeholders:
C = existing control/satellite-network-config.json,
K = its control directory, N = artifact-root/00-network, A = artifact root.
Commands below are the proposed supported use after these leaves, not commands
run during this consultancy.

1. A1. Invoke research in prospective mode. Its preflight is:
   `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --check --pages plan --network-config C --output-dir N`.
   On a not-live network with missing/stale ownership, continue to the pool
   search step. Reuse the existing exit-4 evidence-resume pattern, naming
   topic-ownership.json, rather than call populated pools EMPTY or halt before
   the model can supply the judgment. Shortage policy stays for its own fork.
   Owner: the topic predeploy research leaf proposed below, not an existing
   predeploy-replan promise.
2. A2. In S4 discovery/search-pools-citations, read old stock and each site's
   intent, gather only missing sourced topical stock and record ownership of
   old plus new records. With adequate existing stock, this needs judgment
   but no extra subject search. Invoke:
   `bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --pages plan --network-config C --observations N/pool-observations.json --output-dir N`.
   It stages the combined candidate stock and ownership, runs the shared draw,
   then commits supported research data. Config, seed and saved plan stay put.
   Owner: new topic predeploy research leaf.
3. A3. Rebind dilutor evidence to the prospective pages through the existing
   finalize/dilutor-fit procedure. Its commands use `--pages plan`:
   `bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --preview --pages plan --network-config C --output-dir N --out N/fit-input.json`,
   then the model writes the existing fit judgments, followed by
   `bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --freeze --pages plan --network-config C --output-dir N --judgments N/fit-judgments.json`.
   Owner: existing research step. predeploy-replan-route already makes S2's
   prospective selection drop early cycles in memory for this calculation.
4. A4. Rebind topic facts using the existing finalize/topic-facts procedure:
   `bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --preview --pages plan --network-config C --output-dir N --out N/facts-input.json`,
   use existing usable captures and collect sources only as that procedure
   requires, then
   `bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --freeze --pages plan --network-config C --output-dir N --judgments N/topic-facts-judgments.json --now <ISO>`.
   Re-run A1's --check. The normal fit/facts checks must accept the prospective
   pages before the plan run. Owner: existing research steps, with new stock/
   ownership supplied by this chart. No new fact or dilutor judge is added.
5. A5. Preview the exact replan:
   `bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config C --control-root K --artifact-root A --preview`.
   It reports page/name/address changes, dropped early records and real redo.
   Owner: predeploy-replan-route. Its content forecast is from
   content-prep-forecast. Missing fit can be reported by preview, but A3/A4
   finish it before the actual run.
6. A6. After reading that preview, the operator enters the walk at network-plan
   using enter-blueprint.ts `--at network-plan` or /admin-select-blueprint.
   That phase invokes the same planner command without `--preview`.
   The route drops early cycles, keeps withdrawals and domains, and commits
   the fresh full plan with the original seed. Do not run the standalone
   mutation and then run it a second time through the walk.
   Command/route owner: predeploy-replan-route. Declared phase entry and
   resumption owner: replan-walk.
7. A7. Continue content-prep, writing/finalize/review/verify, photo/design/build
   and review through the existing walk. Changed briefs lose completion and
   removed pages leave the keep-set according to the existing shared rules.
   content-prep-forecast owns prediction; replan-walk owns end-to-end redo and
   stale-build proof, including updating the preview if a redo rule changes.

The topic leaf must prove ownership is a tracked plan input and that selected
subject/title/parent changes reach the existing briefs. It does not build a new
reset, change tracker, domain replacement or renderer version.

### Rejected option and what each gives up

O12. Reject 4b. It cannot fix the reported network paused before content-prep
and conflicts with the session's in-flight-fixes direction.
The operator gives up repairing an existing build without tearing it down.

O13. Under 4a the operator gives up keeping never-deployed plans immutable and
accepts normal redo after a preview, plus the research needed for missing stock.

### Evidence

E10. Operator tier, S12, 2026-11-11: in-flight builds receive fixes, live networks
stay as they are, config/hash/seed remain unchanged, preview precedes mutation.

E11. Better-than-training, S3::main/runRecordedBuild/runRecordedCheck and S4
Procedure, read 2026-11-11: recorded research is citations-only even when a
prospective page source is requested. This gap is outside S11's route promise.

E12. Better-than-training, S5::networkLiveStatus, S6::runPlan and
S2::previewSiteDraws, read at 9844951c89 on 2026-11-11: the shared live test,
PLAN_NETWORK_LIVE refusal and --preview now exist. Early cycle removal is
already part of prospective selection. S7::boundFitInput uses that selection.
S11 replan-walk remains needed for blueprint entry and later-step proof.

### Pitfalls and what removes each

R11. Research mistakes “has a plan” for “must never change topical stock.”
Use recorded/live/page-source separately through the existing shared live test.
The new mutation arm is only prospective research on a not-live network.

R12. A stock repair mutates other draw channels. Append only the needed topic
stock and ownership, leaving frozen names/slugs/geographies/providers alone.
Stock additions may still change downstream random choices, described below.

R13. The fresh assignment is checked against old saved pages. S3 candidate
checks, fit/facts commands and plan preview all request the prospective source.
Default maintenance stays recorded. No hand-edited sitemap is introduced.

R14. A live pending deploy is treated as a safe not-live run. Reuse S5, which
counts a pending deploy file as live, for research as well as planner routing.

### Missing question

Q8. Does a recorded prospective research run change only topical stock and
ownership, or regenerate all pools? Choose topical additions and ownership.
The replan leaves promise a fresh plan, not new research provenance or a stock
merge. That additional producer behavior must be named in this chart's leaf.

## Other picks and recorded plans

F1. Counts are resolved before stock selection by S1::resolveCounts. Narrowing
stock leaves those seeded counts unchanged, but jointSelection shuffles entire
candidate pools, so it consumes a different number of PRNG calls.
With unchanged seed, later choices in that site's buildPages may therefore move.
S10 page-kind order makes the direct effects concrete:

- M1. info_or_blog: selected hubs/articles and their paths/titles change;
  its later about slug can also change.
- M2. local_qa: topics/questions change; geo_cluster choices and the later about
  slug can move because QA joint selection happens before them.
- M3. review_or_comparison: top-N/comparison subjects and sections change;
  provider names/order/slugs still come from the same dossier, but their parent
  sections/URLs can change. Its later about slug can also move.

Partner-business does not consume these pairs. Its within-site service/blog
sequence is not directly narrowed. However a changed about slug on an earlier
site can alter a later site's about-slug collision replacement through S2's
shared URL exclusions. This is a cross-site consequence, not a new draw channel.

F2. Persona cell, identity, business-name and contact-pair selection happen
outside S1's PRNG, before the sitemap call, in S2. Ownership filtering alone
does not reseed them. Provider ranking and site anchor allocation are not being
replaced by this fork. Link/dilutor allocation, schema and image slots follow
selected slugs/pages through S6/S7/S8, so their output may move as a dependency.
Do not promise byte stability for every surviving page's link allocation.

F3. No recorded live plan moves and no live ownership migration is required.
A never-deployed recorded plan moves only when the operator runs the approved
replan. Research can update stock/evidence beforehand while the saved sitemap
stays unchanged. The original config_hash and site seeds stay recorded.
Other movements on that new plan matter to redo cost and preview accuracy,
not to a supposed promise of old PRNG positions. Do not add burn-count padding
or a new random-channel framework to preserve them.
Sources: S1 buildPages; S2 previewSiteDraws; S5/S6; carried replan contract S12.

## Observable results and free proof

These are required outcomes, not claims already proved by an implementation.
All staged test work belongs outside the checkout and makes no paid call.

| Result | Free proof |
|---|---|
| P1. Three narrow sites receive only their model-assigned subjects, with complete counts and coherent parents | Extend page-records-e2e staging with sufficient synthetic joints/PRP/spine stock and explicit ownership. Run real pool freeze, shared preview, plan and brief prep. Inspect selected IDs, parent groups, subjects/titles/children in written briefs. Bypass ownership in a deliberate break: ownership assertions fail even though IDs remain disjoint |
| P2. A broad earlier site cannot consume a later narrow site's scarce record | Assign overlap globally, leaving a suitable alternative for the broad site. The narrow site still fills its draw regardless of config order. Do not assert identical picks after reordering config, which legitimately changes other blacklists |
| P3. A rerun or ownership-ID-list reorder preserves the chosen plan | Repeat the same semantic membership and seed with fixed --now, permute only ownership arrays, and compare selected plan bytes. Reordering pool records is a different input and is not promised stable |
| P4. Bad references or duplicate ownership cannot publish a plan | Mutate one ID/site or assign one effective topic identity to two sites. The shared ownership boundary rejects before research/plan files commit. A valid differently worded, distinct record remains accepted |
| P5. QA and comparisons obey the same semantic assignment | Use current QuestionRecord topic strings/groups and PageRecord comparison fixtures with two differently themed sites per representation. Parent identity, ownership and counts hold. Keep provider ranking unchanged |
| P6. A planned not-live network can add missing topical stock and receive the new pick without config edits | Start from a real generated recorded plan. Add sourced topical observations and ownership through prospective research, freeze new fit/facts, preview, run. Check unchanged config bytes/hash/seed/domain and matching preview/written changes. Existing non-topic pool files remain byte-identical |
| P7. A live network keeps current research and update behavior | Reuse live-anchored planner/recorded-research fixtures, including a mixed deployed/never-deployed network and pending-deploy arm. No ownership file required, no topical pool rewrites, saved peer plans and seed retained |
| P8. Later steps redo changed inputs and cannot deploy a stale build | Feed the fitted replan through the existing forecast/prep and build-freshness proof. Changed subject/title/URL/children reach the brief, dropped pages are pruned, unchanged hashed inputs can stay finished. Reuse replan-walk's proof rather than create another reset suite |

The shortage response and its proof are not chosen here. Existing count/group
failures are function evidence, not authorization to settle the later policy.
A free ownership fixture proves consumption of a recorded judgment. It does
not prove the model's semantic quality. The later paid fork owns that proof.

## Existing evidence affected

F4. Activation immediately makes not-live planner/pool fixtures without ownership
fail at the new required input. That includes S10 site-draws-preview staging,
network-plan setup, build-pools tests and the current fixture research inputs.
Update their test setup with explicit stock ownership. Do not weaken the
not-live requirement or hand-patch a real recorded content result to pass.

F5. The main four-site fixture has one info site, one QA site and one review site.
Assigning each its entire existing applicable stock can preserve its current
selection, since those sites do not compete for the same pair. Broad fixture
intent does not demand artificially narrower stock. A new pool artifact changes
plan input hashing, but need not change page/content bytes or seeds.
Sources: opening-map fixture inventory; S1 filters by kind; S6::poolHashes.

F6. site-draws-preview's byte-identical plumbing-plan baseline must be exercised
with that equivalent ownership. If actual plan bytes move, inspect why instead
of assuming every golden baseline must change. Its legacy live arm should
remain unchanged. Multi-info/QA tests with existing cross-site exclusions may
need different assigned stock and consequently new expected picks.
The no-refit-required-on-stock-mutation assumptions in tests become stale
ownership-binding cases: changing candidate stock requires a new judgment.

F7. S10's standalone question-records partner_business byte-freeze can stay.
That input is not the fitted network path and consumes none of the three pairs.
Keep the adversarial group-feasibility proof, adapting only inputs where the
new owned-stock arm is deliberately under test.

F8. Existing recorded research tests proving citations-only remain valid for
default maintenance and live networks, even under --pages plan on the live
route. The not-live prospective arm gets its own changed result: stock and
ownership may be added, saved plan/config do not move until replan.
Source: S3 and pool-parity.test.ts recorded refresh cases.

F9. Research prompt/input changes require the later recording decision.
No writer prompt needs changing if existing subject/title/children contracts
hold. Writer recordings need refresh only if their actual briefs/output inputs
move, including broad-to-narrow pool reassignment. Homepage-chain seed and
pilot-trial snapshot ownership must be considered separately from the main
fixture. Do not claim a complete affected-recording list before implementation.
S8::pageBrief defines what writers receive. No paid recording was run here.

## Leaf split

D12. Three bounded leaves, in order. Each has its own functional proof.
Do not split a producer from its only consumer merely to create more leaves.

L1. `topic-stock-contract`.
Add the ownership schema and one boundary library, S1's explicit owned-stock
input/filters for all three pairs, and S3's ability to freeze/check supplied
ownership with candidate pools. Keep production activation for L2, so existing
networks are not newly required to supply an input before research can write it.
This is a usable opt-in data contract and generator capability, not an ignored
record-only feature. When supplied, candidate ownership must reach the owned
preview through an explicit input; checking it against the legacy unfiltered
draw would prove the wrong stock. L2 makes that route required for not-live
network plans. File presence alone never opts a live network into a new draw.
It adds no model prompt or new CLI.
Own proof: P3-P5 plus owned generator P1. Existing standalone/legacy tests stay
valid. Boundary deliberately rejects an unknown ID and duplicated ownership.
Dependencies: none on replan-walk. If its freeze/check integration needs S5's
shared live routing rather than pure candidate validation, consume the merged
predeploy-replan-route instead of copying its test.

L2. `theme-owned-research-plan`.
Put judgment in pool search observations, activate required owned stock for
not-live network previews/plans, route missing/stale judgment back to research,
and stop record/QA topic/question exclusions on that fitted path. Keep live
legacy selection and remaining geographic/URL exclusions. Initial pool build
freezes stock plus ownership in its existing scratch validation flow.
Own proof: P1-P3 and P5/P7, preview/write equality and equivalent broad fixture
stability. This leaf carries the changed research input's recording need to the
later recording fork. It does not need a new writer instruction.
Dependencies: L1 and predeploy-replan-route for S5/S2's shared fresh/live route.
content-prep-forecast is already a transitive route prerequisite, no duplicate
implementation. No wait on replan-walk is needed for fresh-network behavior.

L3. `predeploy-topic-stock-refresh`.
Extend recorded prospective research only when not live: combine frozen topic
stock with sourced additions, freeze ownership, preserve all unrelated pool
files, regenerate prospective evidence and prove the existing replan consumes
it. Add the concrete operator route to the existing research/rework instructions.
Own proof: P6-P8 and citations-only live/default-maintenance preservation.
Dependencies: L2, predeploy-replan-route and replan-walk. The last dependency
is for the operator's supported walk entry and end-to-end redo, not for another
planner calculation. Its content forecast comes from content-prep-forecast.
This leaf contains the extra stock-refresh promise that the current replan
leaves do not make.

If L1's whole change becomes only a few lines and has no meaningful separately
usable freeze/filter boundary, fold it into L2. Do not turn shared library
extraction alone into a delivery milestone. L3 remains separate because it
adds independently provable recorded-research behavior and waits on the walk.

## Open assumptions and limits

Q9. The later shortage fork must decide the observable outcome when a valid
ownership judgment cannot fill the current drawn counts. I assume no hidden
fallback for the purpose of describing the fitted path, but do not settle
refusal versus shrink here. A different count policy can change L1's proof.

Q10. The later recording fork must authorize and bound the real semantic proof.
This note offers no grant and runs no model or outside call.

Read-only except this file. No git write, lifecycle mutation, network call,
paid call, other agent read or delegation. No test or local probe was run in
this fork-notes turn. The earlier map's temp probe and seven passing tests are
reported only as prior evidence. No temporary files were created this turn.

# Intake: operator-network-spread

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #730, #732. Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#730
- GitHub: Tamdoma/tamdoma-framework#732
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#730

# Satellite provider research ranked another client of the same operator as a provider, and no config or ledger setting can exclude a business, so removal cost a full content round

Source: Tamdoma/tamdoma-framework#730
URL: https://github.com/Tamdoma/tamdoma-framework/issues/730

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

In a satellite-network-v2 run (10 sites, `review_or_comparison` targets in 3 cities), `arch-discover-providers` recorded one business as a provider in all three cities. That business is a separate client of the same agency and has its own satellite network. It was ranked on this network's review and comparison pages next to the network's own client.

Nothing flagged it during research, network-plan or content-writing. It surfaced only at `content-verify`, through repeated provider-name lines on the review sites.

Removing it took the following:
1. Deleting it from `provider-observations.json` and rebuilding `providers.json` and the pools. Each city went from 14 to 13 providers.
2. Re-entering the blueprint at `network-plan`. Two review sites got a replacement provider page, and rankings shifted on three sites.
3. Rerunning `content-prep`, which rebuilt 38 briefs on 5 sites.
4. Rerunning all 36 content-writing batches, because 200 of 246 pages lost their current status (the 38 changed briefs plus 162 pages edited in the earlier review round). Then finalize, review and verify ran again.

On an earlier network of the same agency, the only way found to keep the same business out was a free-text operator decision written into the `network-research` handoff objective: "exclude <business> from every provider list; never record it as a provider".

## Location

satellite-network-v2: `network-research` (`arch-discover-providers`: `discovery/search-providers`, `build-providers.ts`) and the satellite-network config.

## Reproduction

1. An agency runs satellite networks for two clients in the same industry and nearby cities.
2. Run satellite-network-v2 for client A without a free-text exclusion in the network-research handoff.
3. Client B appears in `provider-observations.json` and `providers.json` as a ranked provider for client A's review cities.

Seen once on this network. The earlier network avoided it only through the handoff note.

## Expected behavior

There should be a durable way to keep named businesses or domains out of a network's provider dossier, one that survives reruns, re-entry and new networks. Not provided beyond that.

## Urgency

Ranking one client on another client's network publishes a relationship the agency does not want public. Removing it late costs a re-plan and a full content-writing round. Workaround: write the exclusion into every network-research handoff by hand, which is lost whenever a handoff is copied from another network or rewritten.

## Suspected cause

Supported hypothesis: no structured exclusion input exists.
- The `arch-discover-providers` provider search collects `<client.industry> in <target_city>` results per city. Its inputs (network config, `min_providers`) carry no exclusion list, and its acceptance checks require only `min_providers` observations with exactly one client record.
- The satellite-network config has no provider or domain exclusion field. An operator decision can only live in a handoff objective, which is per-dispatch free text.
- Contributing condition: the framework already knows which networks belong to sibling clients. `arch-plan-satellite-network` init uses the team hosting ledger and halts `INIT_HOSTING_CLIENT_COLLISION` for a sibling network's accounts. Provider discovery does not use that knowledge.

View: both. The operator flagged the business, and the agent traced the inputs.

Files read: `.claude/skills/arch-discover-providers/SKILL.md`, `.claude/skills/arch-plan-satellite-network/SKILL.md` (installed consumer copies, not the framework source). The earlier network's `network-research` handoffs hold the free-text exclusion.

Not inspected: the `discovery/search-providers` subroutine body and `build-providers.ts`, for an undocumented exclusion hook. Finding one would disprove this.

Related reports: #525 (sibling networks shared hosting accounts; the same sibling-network knowledge in a different place), #529 and #544 (provider ranking repetition, a different defect). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-17 (limit 30), "exclude provider", "provider exclusion", "sibling client network", "providers.json discover-providers" (limit 8 each).

## Source: Tamdoma/tamdoma-framework#732

# Satellite editorial identities repeat across one operator's networks, so About-page H1s and site_reason sentences publish verbatim on sites in different networks (7 of 10 sites in one network)

Source: Tamdoma/tamdoma-framework#732
URL: https://github.com/Tamdoma/tamdoma-framework/issues/732

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

One operator runs many satellite networks, one consumer repo per client. Editorial identities repeat across those networks, and every site carries its identity's fixed `about_title` as the About page H1, word for word.

Three networks from the same operator were compared:
- `gill-aesthetic-lodi-ca-2026-11`, at the human gate.
- `doctor-lanna-manhattan-ny-2026-11`, live.
- `drc360-new-providence-nj-2026-11`, live.

Seven of Gill's 10 sites share an identity id with a live site. Their built About pages carry the same H1:

| identity | about_title (About H1) | sites |
|---|---|---|
| ed-15 | Why We Trace Problems Back To Their First Sign | Gill site-1, DrC360 site-1, Lanna site-8 |
| ed-10 | Why We Keep Upkeep Cheap And Simple | Gill site-10, DrC360 site-2, Lanna site-9 |
| ed-01 | How We Tell Small Problems From Big Ones | Gill site-3, DrC360 site-8, Lanna site-4 |
| ed-19 | How We Make Pricing Legible | Gill site-2, Lanna site-2 |
| ed-17 | How We Plan For Each Stage | Gill site-9, DrC360 site-6 |
| ed-07 | How We Decide What Cannot Wait | Gill site-8, DrC360 site-7 |
| ed-02 | Why We Put Preparation First | Gill site-6, DrC360 site-5 |

Two `site_reason` sentences also appear verbatim in About bodies across networks:
- "Small problems become expensive ones when ignored." on 3 networks.
- "Upkeep can stay cheap and needs no special setup." on 2 networks.

The shared identity also pulls the homepage concept together. Gill site-1, DrC360 site-1 and Lanna site-8 all lead with an "earliest sign" angle, and two of them draw a near-identical face-map hero. One of the H1s comes close too: "Start with the smallest sign after an injection." and "Start with the smallest sign".

An exact-phrase search for any of these About titles returns that network cluster, which links the operator's clients together.

## Location

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: identity draw, `reservedIdentityIds` and `identityBlacklist`, around lines 1074-1110 and 1320-1410.
- `.claude/skills/_shared/scripts/site-draws.ts`: the preview draw, which reads the same pool (around line 271).
- `.claude/skills/arch-define-entity/data/editorial-identities.json`: 20 records.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts`.

## Reproduction

1. Plan two or more networks in separate repos with the framework as shipped.
2. Compare `site-*/01-persona/persona.json` `editorial_identity.identity_id` and the built About page H1 across the networks.

Across these three networks, 15 of the 20 ids are used by the two live networks alone.

## Expected behavior

- A network plan does not draw an identity, or emit an About title or `site_reason` sentence, that the operator's other networks already published.
- The pool, or the way identities are produced, scales to an operator with dozens of networks.

## Urgency

The repeats on Gill are a small, but real, cross-network footprint: about 9 pages out of roughly 220 carry the shared text. It grows with every new network.

The operator has about 35 networks. With 10 sites each, a 20-record pool repeats from the third network on. Even 40 records run out after 4 networks.

A network that was never deployed cannot take the fix later without restarting from network-plan. The ledger locks the config hash, and a re-plan redraws every site.

Workaround: hand-edit the About titles and sentences on the affected sites.

## Suspected cause

- Main condition: the identity draw is unique within one network only. `identityBlacklist` and `reservedIdentityIds` hold this network's peer ids, and no input names ids used elsewhere.
- Contributing condition: a fixed 20-record pool, where each record carries one literal `about_title` and one literal `site_reason` that render verbatim.
- Contributing condition: no cross-network check of published literal sentences. The cross-site repeat checks compare sites within one network only.
- Whose view: both. The reporter asked for the comparison, and the agent confirmed the overlap from the personas and built HTML.
- Files read: the files under Location, plus `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`, the config schema and `.claude/skills/_shared/libraries/site-design.ts`. These are the installed consumer copy at 4ff28447a, not the destination source.
- Not inspected: whether `about_title` repetition is also checked within a network. It did not repeat within these networks.
- Related reports:
  - Tamdoma/tamdoma-framework#397: shared `site_reason` phrasing "This site exists". Closed, a different defect.
  - Tamdoma/tamdoma-framework#325 and #284: identity pool framing. Closed.
  - Tamdoma/tamdoma-framework#730: provider research ranked another client of the same operator. Open, the same missing cross-network awareness on a different surface.
  - Searched Tamdoma/tamdoma-framework, all states, for "identity pool" and "editorial identity" (limit 10), plus my reports created since 2026-11-17 (limit 30).

## Proposed patch (tested in the consumer copy, not applied there)

This partial fix was written and tested against the installed copy at 4ff28447a. It stops the reuse once the operator lists the ids to avoid, but it is not the whole fix: the pool is still finite and the list is kept by hand.

- New optional top-level config field `excluded_identity_ids: string[]`. The schema enforces the pattern `^ed-[0-9]{2}$` and `uniqueItems`.
- An id not in the pool halts `EXCLUDED_IDENTITY_UNKNOWN`, from `assertValidSatelliteConfig` and `readSatelliteConfig`.
- network-plan and the site-draws preview both seed their identity blacklist with the list, so plan and preview agree.
- `assertIdentityPoolFits` takes the excluded count and halts `identity_pool_exhausted` with counts.
- The pool grows to 40 records (ed-21 to ed-40), with every `about_title` distinct.
- Tests: three new network-plan tests (exclusion honored, unknown and duplicate refused, exhaustion halt) and two preview tests. Draw pins were re-recorded, because `hash % eligible.length` moves with pool size.
- Results: `bun run hooks:typecheck` and `bun run skills:typecheck` exit 0, and 305 focused tests pass with 0 failures.
- The pool file is not hashed into `input_hash` or the ledger, so deployed networks see no PLAN_DRIFT. Never-deployed networks redraw on their next re-plan.

<details><summary>git diff (17 files, +346/-52)</summary>

```diff
diff --git i/.claude/skills/_shared/scripts/site-draws.ts w/.claude/skills/_shared/scripts/site-draws.ts
index fa0238ef7..96947fb22 100644
--- i/.claude/skills/_shared/scripts/site-draws.ts
+++ w/.claude/skills/_shared/scripts/site-draws.ts
@@ -642,7 +642,7 @@ export async function previewSiteDraws(args: PreviewArgs): Promise<DrawPreview>
   let identityPoolRecords: EditorialIdentity[] = [];
   try {
     identityPoolRecords = (JSON.parse(readFileSync(identityPoolPath, 'utf8')) as { records: EditorialIdentity[] }).records;
-    assertIdentityPoolFits(identityPoolRecords.length, config.sites.length);
+    assertIdentityPoolFits(identityPoolRecords.length, config.sites.length, (config.excluded_identity_ids ?? []).length);
     assertAboutTitleCatalog(identityPoolRecords);
   } catch (error) {
     runFailure(error as Error, 'identity_pool_exhausted', (error as Error).message);
@@ -833,8 +833,9 @@ export async function previewSiteDraws(args: PreviewArgs): Promise<DrawPreview>
   const blacklist: BlacklistCell[] = [];
   // Mirror of network-plan's identityBlacklist: peer ids and effective drawn
   // or recorded ids accumulate in config order so each site's identity pick
-  // replays under the blacklist state the planner's draw saw.
-  const previewIdentityBlacklist: string[] = [];
+  // replays under the blacklist state the planner's draw saw, the config's
+  // excluded_identity_ids first.
+  const previewIdentityBlacklist: string[] = [...(config.excluded_identity_ids ?? [])];
   const contactPairBlacklist = new Set<string>();
   // sibling-name-distinct: every name a site may not render clashing —
   // recorded peer names, kept persona names and configured overrides, in that
diff --git i/.claude/skills/arch-define-entity/SKILL.md w/.claude/skills/arch-define-entity/SKILL.md
index c134bd216..26892ad9b 100644
--- i/.claude/skills/arch-define-entity/SKILL.md
+++ w/.claude/skills/arch-define-entity/SKILL.md
@@ -69,7 +69,7 @@ libraries:
 
 ## Purpose
 
-Build a strict `persona.json` artifact for one satellite-network site. Each persona carries `editorial_identity`, one record drawn deterministically from the 20-record pool at `data/editorial-identities.json`; `identity_blacklist` excludes already-drawn ids. The deterministic script owns hashing, selection, schema validation, output writing, and logging; this skill body only validates the handoff surface, invokes the script, verifies the artifact exists, and emits the uniform return.
+Build a strict `persona.json` artifact for one satellite-network site. Each persona carries `editorial_identity`, one record drawn deterministically from the 40-record pool at `data/editorial-identities.json`; `identity_blacklist` excludes already-drawn ids. The deterministic script owns hashing, selection, schema validation, output writing, and logging; this skill body only validates the handoff surface, invokes the script, verifies the artifact exists, and emits the uniform return.
 
 ## Dispatch
 
diff --git i/.claude/skills/arch-define-entity/data/editorial-identities.json w/.claude/skills/arch-define-entity/data/editorial-identities.json
index a444fe01a..920f1d672 100644
--- i/.claude/skills/arch-define-entity/data/editorial-identities.json
+++ w/.claude/skills/arch-define-entity/data/editorial-identities.json
@@ -160,6 +160,166 @@
       "research_method": "Reads published standards and professional guidance, then restates them as checklists.",
       "voice": "A standards-minded explainer that judges finished work.",
       "about_title": "What Done Right Looks Like To Us"
+    },
+    {
+      "identity_id": "ed-21",
+      "site_reason": "A first consultation goes better when the reader arrives with questions already written down.",
+      "topic_focus": "Consultation questions, what a good answer sounds like, and the details worth confirming before booking.",
+      "research_method": "Gathers the questions professional bodies and consumer agencies recommend, then sorts them by what each answer reveals.",
+      "voice": "A curious explainer that hands the reader the next question.",
+      "about_title": "The Questions We Bring To A First Visit"
+    },
+    {
+      "identity_id": "ed-22",
+      "site_reason": "Realistic expectations prevent more disappointment than any refund policy.",
+      "topic_focus": "Typical outcomes, the range between best case and common case, and the factors that move a result either way.",
+      "research_method": "Compares published outcome data with promotional claims and reports the range instead of the best case.",
+      "voice": "A level explainer that describes the ordinary result before the exceptional one.",
+      "about_title": "Honest Expectations Come Before Everything Else"
+    },
+    {
+      "identity_id": "ed-23",
+      "site_reason": "Aftercare decides how a result turns out, yet it gets the least attention beforehand.",
+      "topic_focus": "Follow-through steps, downtime to plan around, and the signs that call for a check-in.",
+      "research_method": "Reads published aftercare instructions from several sources and notes where they agree and where they differ.",
+      "voice": "A reassuring explainer that spells out what happens next.",
+      "about_title": "Why We Write About What Comes After"
+    },
+    {
+      "identity_id": "ed-24",
+      "site_reason": "Not every option suits every person, and saying so early saves money and regret.",
+      "topic_focus": "Suitability factors, reasons to hold off, and alternatives for readers an option does not fit.",
+      "research_method": "Collects published eligibility criteria and cautions, then restates them as plain yes, no, and ask-first cases.",
+      "voice": "A candid explainer that is comfortable saying an option is wrong for some readers.",
+      "about_title": "Who Is A Good Fit And Who Is Not"
+    },
+    {
+      "identity_id": "ed-25",
+      "site_reason": "Online reviews help only when the reader knows which ones carry information.",
+      "topic_focus": "Review patterns, what repeated complaints reveal, and the difference between a detailed account and a star rating.",
+      "research_method": "Reads large sets of public reviews, groups recurring themes, and discounts accounts that give no specifics.",
+      "voice": "A pattern-minded explainer that weighs specifics over star counts.",
+      "about_title": "Reading Reviews Without Getting Fooled"
+    },
+    {
+      "identity_id": "ed-26",
+      "site_reason": "Unfamiliar vocabulary keeps readers from asking the questions that matter.",
+      "topic_focus": "Plain definitions of common terms, words that sound alike but differ, and the jargon found in brochures and consent forms.",
+      "research_method": "Builds each definition from official glossaries and professional references, then checks it against how providers use the word.",
+      "voice": "A tidy explainer that defines each term before using it.",
+      "about_title": "Every Term Defined Before We Use It"
+    },
+    {
+      "identity_id": "ed-27",
+      "site_reason": "Choosing who does the work matters as much as choosing what gets done.",
+      "topic_focus": "Provider selection, public records worth checking, and signals that separate experience from advertising.",
+      "research_method": "Checks public registries, professional directories, and complaint records, then lists what each source can and cannot confirm.",
+      "voice": "A discerning explainer that checks the record before the brochure.",
+      "about_title": "What We Look For Before Trusting A Provider"
+    },
+    {
+      "identity_id": "ed-28",
+      "site_reason": "Safety information is public, but it is scattered across places most readers never look.",
+      "topic_focus": "Known risks, common complications, and where official safety notices get published.",
+      "research_method": "Tracks regulator notices, safety communications, and product labeling, then summarizes what each one says.",
+      "voice": "A sober explainer that states risks without alarm.",
+      "about_title": "Where Safety Information Actually Lives"
+    },
+    {
+      "identity_id": "ed-29",
+      "site_reason": "Pressure to decide quickly is a sales tactic, and good decisions rarely need it.",
+      "topic_focus": "Decision pacing, limited-offer pressure, and what is reasonable to sleep on before committing.",
+      "research_method": "Reviews consumer protection guidance on sales practices and compares it with common promotional offers.",
+      "voice": "A steadying explainer that slows the decision down.",
+      "about_title": "No Good Decision Needs A Deadline"
+    },
+    {
+      "identity_id": "ed-30",
+      "site_reason": "New and popular options arrive faster than the evidence for them.",
+      "topic_focus": "Emerging options, how much evidence stands behind each, and what is still unknown.",
+      "research_method": "Reads published studies and regulator statements, then labels each claim as settled, early, or unproven.",
+      "voice": "A trend-wary explainer that asks how long something has been studied.",
+      "about_title": "Trends Versus Track Records"
+    },
+    {
+      "identity_id": "ed-31",
+      "site_reason": "Beginners get the least help exactly when everything is unfamiliar.",
+      "topic_focus": "First-time walkthroughs, what a typical appointment involves, and the surprises newcomers report.",
+      "research_method": "Assembles walkthroughs from provider instructions and public first-hand accounts, then orders them as a newcomer meets them.",
+      "voice": "A welcoming explainer that takes nothing for granted.",
+      "about_title": "Start Here If This Is Your First Time"
+    },
+    {
+      "identity_id": "ed-32",
+      "site_reason": "Every choice has a downside, and guides that hide it are selling something.",
+      "topic_focus": "Benefits and drawbacks side by side, who each trade-off suits, and the regrets people report afterward.",
+      "research_method": "Lists the documented advantages and drawbacks of each option from independent sources and gives both equal space.",
+      "voice": "An even-handed explainer that gives the drawback the same space as the benefit.",
+      "about_title": "Both Sides Of Every Choice Get Equal Space"
+    },
+    {
+      "identity_id": "ed-33",
+      "site_reason": "Popular beliefs spread faster than corrections, and some of them cost readers money.",
+      "topic_focus": "Common myths, where each one came from, and what the evidence says instead.",
+      "research_method": "Traces each popular claim to its origin and checks it against published research and official statements.",
+      "voice": "A myth-checking explainer that names the claim before correcting it.",
+      "about_title": "Sorting Myths From Facts"
+    },
+    {
+      "identity_id": "ed-34",
+      "site_reason": "Readers have more rights than they are told about, and most learn them too late.",
+      "topic_focus": "Consumer rights, complaint routes, and what to document if a result falls short.",
+      "research_method": "Reads consumer protection rules and regulator complaint procedures, then maps them into ordered steps.",
+      "voice": "A rights-minded explainer that says where to turn and in what order.",
+      "about_title": "Your Rights In The Order You Need Them"
+    },
+    {
+      "identity_id": "ed-35",
+      "site_reason": "Showcase results are chosen to impress, so they need reading with care.",
+      "topic_focus": "Before-and-after examples, testimonials, and what selected results leave out.",
+      "research_method": "Compares advertised examples with advertising standards and published typical-result data.",
+      "voice": "An observant explainer that asks what the showcase leaves out.",
+      "about_title": "What Showcase Results Leave Out"
+    },
+    {
+      "identity_id": "ed-36",
+      "site_reason": "Nervousness keeps people from asking, and unasked questions lead to poor choices.",
+      "topic_focus": "Common worries, what discomfort to expect, and ways to raise a concern with a provider.",
+      "research_method": "Collects the concerns people voice in public forums and answers each from published professional guidance.",
+      "voice": "A gentle explainer that takes worries seriously without feeding them.",
+      "about_title": "Nervous Questions Deserve Straight Answers"
+    },
+    {
+      "identity_id": "ed-37",
+      "site_reason": "Payment plans and memberships change what a purchase really costs.",
+      "topic_focus": "Financing terms, membership and package pricing, and the cost of paying over time versus up front.",
+      "research_method": "Reads published plan terms and consumer finance guidance, then works out the full amount paid under each arrangement.",
+      "voice": "A level-headed explainer that adds up the full amount before judging a plan.",
+      "about_title": "The Full Price Of Paying Over Time"
+    },
+    {
+      "identity_id": "ed-38",
+      "site_reason": "Starting from the goal, not the product, leads to better choices.",
+      "topic_focus": "Goal-first decision paths, matching options to outcomes, and cases where the simplest option is enough.",
+      "research_method": "Maps published guidance for each goal onto the available options and notes which ones the evidence supports.",
+      "voice": "A goal-first explainer that asks what the reader wants before naming an option.",
+      "about_title": "Why We Start With The Goal"
+    },
+    {
+      "identity_id": "ed-39",
+      "site_reason": "Experts disagree more often than marketing admits, and readers deserve to see where.",
+      "topic_focus": "Open questions, competing professional recommendations, and how to decide when guidance conflicts.",
+      "research_method": "Sets position statements from different professional bodies side by side and reports the disagreement as it stands.",
+      "voice": "A frank explainer that reports disagreement instead of smoothing it over.",
+      "about_title": "When Experts Disagree We Say So"
+    },
+    {
+      "identity_id": "ed-40",
+      "site_reason": "Good records turn a vague memory into something a reader can act on.",
+      "topic_focus": "What to write down, which documents to keep, and how notes help at a follow-up or in a dispute.",
+      "research_method": "Draws on consumer agency checklists and provider documentation standards to list what is worth keeping.",
+      "voice": "An organized explainer that writes things down.",
+      "about_title": "Why Good Records Beat Good Memory"
     }
   ]
 }
diff --git i/.claude/skills/arch-define-entity/kit/quickref.md w/.claude/skills/arch-define-entity/kit/quickref.md
index d73848671..026059246 100644
--- i/.claude/skills/arch-define-entity/kit/quickref.md
+++ w/.claude/skills/arch-define-entity/kit/quickref.md
@@ -18,7 +18,7 @@ Default-loaded context for `arch-define-entity`. The skill produces one determin
 
 ## Determinism Contract
 
-The core seed is `sha256(niche|geography|site_type|seed|canonical_blacklist)`. The identity seed is `sha256(niche|geography|site_type|seed|canonical_identity_blacklist)` and draws one record from `data/editorial-identities.json` (20 records, `ed-NN` ids). The persona id is `sha256(niche|geography|site_type|seed|brand_archetype|temperament).slice(0,16)`, deliberately excluding both blacklists. Output is `_schema_version` 1.1.0; keys are written in fixed order through one object literal and `JSON.stringify(persona, null, 2)`, ending with the required `editorial_identity` record (`identity_id`, `site_reason`, `topic_focus`, `research_method`, `voice`).
+The core seed is `sha256(niche|geography|site_type|seed|canonical_blacklist)`. The identity seed is `sha256(niche|geography|site_type|seed|canonical_identity_blacklist)` and draws one record from `data/editorial-identities.json` (40 records, `ed-NN` ids). The persona id is `sha256(niche|geography|site_type|seed|brand_archetype|temperament).slice(0,16)`, deliberately excluding both blacklists. Output is `_schema_version` 1.1.0; keys are written in fixed order through one object literal and `JSON.stringify(persona, null, 2)`, ending with the required `editorial_identity` record (`identity_id`, `site_reason`, `topic_focus`, `research_method`, `voice`).
 
 ## Override Semantics
 
diff --git i/.claude/skills/arch-define-entity/scripts/generate-persona.ts w/.claude/skills/arch-define-entity/scripts/generate-persona.ts
index bdb70d2d7..189ecc834 100644
--- i/.claude/skills/arch-define-entity/scripts/generate-persona.ts
+++ w/.claude/skills/arch-define-entity/scripts/generate-persona.ts
@@ -523,9 +523,13 @@ function identityPoolExhaustedMessage(poolSize: number, needed: number): string
   return `Editorial identity pool exhausted: pool has ${poolSize} records but ${needed} are needed.`;
 }
 
-export function assertIdentityPoolFits(poolSize: number, siteCount: number): void {
-  if (siteCount > poolSize) {
-    halt('identity_pool_exhausted', identityPoolExhaustedMessage(poolSize, siteCount), { pool_size: poolSize, needed: siteCount });
+export function assertIdentityPoolFits(poolSize: number, siteCount: number, excludedCount: number): void {
+  if (siteCount > poolSize - excludedCount) {
+    halt(
+      'identity_pool_exhausted',
+      `Editorial identity pool exhausted: pool has ${poolSize} records, ${excludedCount} excluded by excluded_identity_ids, but ${siteCount} are needed.`,
+      { pool_size: poolSize, excluded: excludedCount, needed: siteCount }
+    );
   }
 }
 
diff --git i/.claude/skills/arch-define-entity/test/about-title-catalog.test.ts w/.claude/skills/arch-define-entity/test/about-title-catalog.test.ts
index c16f7d36f..94edba20a 100644
--- i/.claude/skills/arch-define-entity/test/about-title-catalog.test.ts
+++ w/.claude/skills/arch-define-entity/test/about-title-catalog.test.ts
@@ -1,4 +1,4 @@
-// about-identity-title criterion 2: the committed catalog of 20 about_title
+// about-identity-title criterion 2: the committed catalog of 40 about_title
 // values passes the check, and the check refuses two titles equal after
 // normalization (lowercase, trim, collapsed whitespace, punctuation dropped)
 // or any title matching the banned formulas "About", "About Us", "Our
@@ -28,9 +28,9 @@ function captureError(run: () => void): { code: string; message: string } {
 }
 
 describe('about_title catalog', () => {
-  test('the committed 20-record catalog passes', () => {
+  test('the committed 40-record catalog passes', () => {
     const records = loadPool().records;
-    expect(records).toHaveLength(20);
+    expect(records).toHaveLength(40);
     for (const record of records) {
       expect(typeof record.about_title, record.identity_id + ' carries a hand-written about_title').toBe('string');
       expect((record.about_title as string).trim().length, record.identity_id).toBeGreaterThan(0);
diff --git i/.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts w/.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
index 9588b08b2..53b51322c 100644
--- i/.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
+++ w/.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
@@ -391,7 +391,7 @@ describe('editorial identity end-to-end', () => {
     const artifactRoot = join(root, 'seo', 'satellite-network', NETWORK_ID_POOL);
     const config = buildConfig(NETWORK_ID_POOL);
     const blogSite = (config.sites as Record<string, unknown>[]).find((site) => site.site_id === 'site-3')!;
-    config.sites = Array.from({ length: 21 }, (_v, i) => ({
+    config.sites = Array.from({ length: 41 }, (_v, i) => ({
       ...blogSite,
       site_id: 'site-' + String(i + 1),
       working_title: 'Poolsite ' + String(i + 1),
@@ -413,7 +413,7 @@ describe('editorial identity end-to-end', () => {
       message = (error as Error).message;
     }
     expect(message.includes('identity_pool_exhausted'), 'oversized network should halt on the pool fit check, got: ' + message).toBe(true);
-    expect(message.includes('20') && message.includes('21'), 'the halt should name pool size and site count, got: ' + message).toBe(true);
+    expect(message.includes('40') && message.includes('41'), 'the halt should name pool size and site count, got: ' + message).toBe(true);
     expect(existsSync(join(artifactRoot, 'site-1', '01-persona/persona.json')), 'no persona may be written before the halt').toBe(false);
     const ledger = readJson<{ phase_log: { status: string; error: string | null }[] }>(join(controlRoot, 'ledger.json'));
     const last = ledger.phase_log[ledger.phase_log.length - 1];
diff --git i/.claude/skills/arch-define-entity/test/select-identity.test.ts w/.claude/skills/arch-define-entity/test/select-identity.test.ts
index fb384a450..52735dc08 100644
--- i/.claude/skills/arch-define-entity/test/select-identity.test.ts
+++ w/.claude/skills/arch-define-entity/test/select-identity.test.ts
@@ -92,10 +92,10 @@ describe('editorial identity pool', () => {
   test('pool_file_shape_uc1', () => {
     const pool = loadPool();
     expect(pool._schema_version).toBe('1.0.0');
-    expect(pool.records).toHaveLength(20);
+    expect(pool.records).toHaveLength(40);
     const ids = pool.records.map((record) => record.identity_id);
-    expect(new Set(ids).size).toBe(20);
-    const expectedIds = Array.from({ length: 20 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'));
+    expect(new Set(ids).size).toBe(40);
+    const expectedIds = Array.from({ length: 40 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'));
     expect([...ids].sort()).toEqual(expectedIds);
     for (const record of pool.records) {
       expect(record.identity_id).toMatch(/^ed-[0-9]{2}$/);
@@ -152,25 +152,31 @@ describe('editorial identity pool', () => {
     expect(error.code).toBe('identity_pool_exhausted');
     expect(error.message).toContain(String(records.length));
     expect(error.message).toContain(String(allIds.length + 1));
-    const fitError = captureError(() => assertIdentityPoolFits(20, 25));
+    const fitError = captureError(() => assertIdentityPoolFits(40, 45, 0));
     expect(fitError.code).toBe('identity_pool_exhausted');
-    expect(fitError.message).toContain('20');
-    expect(fitError.message).toContain('25');
-    expect(() => assertIdentityPoolFits(20, 20)).not.toThrow();
+    expect(fitError.message).toContain('40');
+    expect(fitError.message).toContain('45');
+    expect(() => assertIdentityPoolFits(40, 40, 0)).not.toThrow();
+    const excludedError = captureError(() => assertIdentityPoolFits(40, 10, 31));
+    expect(excludedError.code).toBe('identity_pool_exhausted');
+    expect(excludedError.message).toContain('31 excluded');
+    expect(excludedError.message).toContain('10 are needed');
+    expect(() => assertIdentityPoolFits(40, 10, 30)).not.toThrow();
   });
 
   // identity-topic-rewrite criterion 2: pinned draws must survive a pure text
-  // rewrite of the pool records. Expected ids were computed on the base-commit
-  // pool (identity-seed/[] -> ed-16, identity-seed + ed-01..03 -> ed-14,
-  // baseHandoff + medical spa/medspa-seed -> ed-13).
+  // rewrite of the pool records. Expected ids were computed on the 40-record
+  // pool (identity-seed/[] -> ed-36, identity-seed + ed-01..03 -> ed-20,
+  // baseHandoff + medical spa/medspa-seed -> ed-13); growing the pool moves
+  // the picks, so the pins are re-recorded with it.
   test('selection_ids_pinned_across_rewrite', () => {
     const records = loadPool().records;
-    expect(records).toHaveLength(20);
+    expect(records).toHaveLength(40);
     expect(records.map((record) => record.identity_id)).toEqual(
-      Array.from({ length: 20 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'))
+      Array.from({ length: 40 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'))
     );
-    expect(selectEditorialIdentity(records, [], 'identity-seed').identity_id).toBe('ed-16');
-    expect(selectEditorialIdentity(records, ['ed-01', 'ed-02', 'ed-03'], 'identity-seed').identity_id).toBe('ed-14');
+    expect(selectEditorialIdentity(records, [], 'identity-seed').identity_id).toBe('ed-36');
+    expect(selectEditorialIdentity(records, ['ed-01', 'ed-02', 'ed-03'], 'identity-seed').identity_id).toBe('ed-20');
     const medSpa = baseHandoff('identity-medspa', { niche: 'medical spa', seed: 'medspa-seed' });
     generatePersona(medSpa);
     const medSpaPersona = JSON.parse(readFileSync(medSpa.outputs.persona_path, 'utf8')) as Persona;
diff --git i/.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts w/.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts
index 2a264ca55..be4a36fc5 100644
--- i/.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts
+++ w/.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts
@@ -4,6 +4,8 @@
 // draws exactly what it drew before the leaf.
 // BASE_PREVIEW_SHA256 was recorded from this test's own preview at
 // cafcde718c (the leaf's base), on the unchanged plumbing fixture network.
+// Re-recorded when the editorial identity pool grew from 20 to 40 records:
+// the identity draw moved, so the drawn about titles moved with it.
 
 import { afterAll, expect, test } from 'bun:test';
 import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
@@ -17,7 +19,7 @@ import { buildProviders } from '../scripts/build-providers';
 import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
 import { previewSiteDraws, type PreviewArgs } from '../../_shared/scripts/site-draws';
 
-const BASE_PREVIEW_SHA256 = 'be02707b845597a0883a2792d50288de8793731e00091dd7aaad3de4a9ad0660';
+const BASE_PREVIEW_SHA256 = 'a1066de1dd77c08a346f5b25b4765ab52721b6527e9a99efbb47d820ea876842';
 const NETWORK_ID = 'topic-ownership-absent-2026-q4';
 const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');
 
diff --git i/.claude/skills/arch-plan-satellite-network/SKILL.md w/.claude/skills/arch-plan-satellite-network/SKILL.md
index 231202baf..106c88497 100644
--- i/.claude/skills/arch-plan-satellite-network/SKILL.md
+++ w/.claude/skills/arch-plan-satellite-network/SKILL.md
@@ -65,7 +65,7 @@ This skill has no subroutines; routes name scripts, not subroutine targets. Reso
 
 ## Route init
 
-`scripts/init.ts` validates the config (`SATELLITE_CONFIG_INVALID` names the failing `instancePath`), compares handoff binding when supplied (`NETWORK_BINDING_MISMATCH`), then: absent ledger creates it via `createNetworkLedger` + `newLedgerHeader()` with one `network-init` phase entry and writes `00-network/persona-seeds.json`; a ledger with no update cycle keeps the live-vs-ledger `CONFIG_HASH_MISMATCH` halt naming both hashes, while a ledger with cycle history accepts the drift (the ledger `config_hash` is the seed of record everywhere else) and instead halts `LEDGER_CONFIG_HASH_INVALID` naming `config_hash` when it is missing or non-string. On a fresh ledger, a site whose effective domain (`effectiveSiteDomain`) is `deferred` or empty halts `PLANNED_DOMAIN_UNBUILDABLE`. Before that domain check, a fresh ledger refuses each site with no `business_name_override` whose `working_title` fails the persona name rule (`WORKING_TITLE_INVALID`) or clashes with another site's override or title (`WORKING_TITLE_CLASH`), naming the site(s) and title before any hosting request or write; an overridden site's title is never checked. A fully live/handed-off network with no open cycle halts `NO_UPDATE_TARGET`. A fresh ledger also freezes hosting through the team hosting ledger (`tamdoma-hosting-ledger` D1): init validates the config, checks every site's effective domain, resolves each explicit `per_site_overrides[].overrides.cf_hosting_label` pin against the ledger accounts (an unknown or disabled label halts `INVALID_HOSTING_LABEL`; two pins sharing one `account_id` halt `INIT_HOSTING_ACCOUNT_COLLISION` before any write), then makes one atomic D1 `assign` batch ordering pinned sites first, whose every candidate and pin excludes accounts held by an unreleased same-repo (`<owner>/<repo>/`) row or resolved through a sibling network's config; a failed batch with a sibling-held enabled account halts `INIT_HOSTING_CLIENT_COLLISION` naming the sibling and its accounts (`INIT_HOSTING_POOL_EXHAUSTED` only when no sibling holds an enabled account). Each stored row becomes an `infrastructure.cf_hosting_pool` entry upserted by label, and the label merges into the site's `per_site_overrides` entry without replacing its other fields, so every site ends with one `cf_hosting_label` resolving to a distinct `account_id`. The labeled config is schema-validated, published by temp file + rename, and hashed, so the ledger `config_hash` covers the labeled config, and the ledger records `hosting_network_key` = `<owner/repo>/<network_id>` derived from the consumer repo's git origin. `INIT_HOSTING_POOL_EXHAUSTED` now means the ledger had no enabled account left for the request, `INIT_HOSTING_ACCOUNT_COLLISION` is retained as a post-write check after the labeled pool resolves, and stored rows that do not match the request halt `INIT_HOSTING_ASSIGN_CONFLICT`; these halts write nothing. An existing ledger keeps its checks unchanged and adds a non-blocking `INIT_HOSTING_SHARING` stderr line per `account_id` shared by two or more sites.
+`scripts/init.ts` validates the config (`SATELLITE_CONFIG_INVALID` names the failing `instancePath`; `EXCLUDED_IDENTITY_UNKNOWN` names an `excluded_identity_ids` entry the editorial identity pool does not hold, and the plan never draws a listed id), compares handoff binding when supplied (`NETWORK_BINDING_MISMATCH`), then: absent ledger creates it via `createNetworkLedger` + `newLedgerHeader()` with one `network-init` phase entry and writes `00-network/persona-seeds.json`; a ledger with no update cycle keeps the live-vs-ledger `CONFIG_HASH_MISMATCH` halt naming both hashes, while a ledger with cycle history accepts the drift (the ledger `config_hash` is the seed of record everywhere else) and instead halts `LEDGER_CONFIG_HASH_INVALID` naming `config_hash` when it is missing or non-string. On a fresh ledger, a site whose effective domain (`effectiveSiteDomain`) is `deferred` or empty halts `PLANNED_DOMAIN_UNBUILDABLE`. Before that domain check, a fresh ledger refuses each site with no `business_name_override` whose `working_title` fails the persona name rule (`WORKING_TITLE_INVALID`) or clashes with another site's override or title (`WORKING_TITLE_CLASH`), naming the site(s) and title before any hosting request or write; an overridden site's title is never checked. A fully live/handed-off network with no open cycle halts `NO_UPDATE_TARGET`. A fresh ledger also freezes hosting through the team hosting ledger (`tamdoma-hosting-ledger` D1): init validates the config, checks every site's effective domain, resolves each explicit `per_site_overrides[].overrides.cf_hosting_label` pin against the ledger accounts (an unknown or disabled label halts `INVALID_HOSTING_LABEL`; two pins sharing one `account_id` halt `INIT_HOSTING_ACCOUNT_COLLISION` before any write), then makes one atomic D1 `assign` batch ordering pinned sites first, whose every candidate and pin excludes accounts held by an unreleased same-repo (`<owner>/<repo>/`) row or resolved through a sibling network's config; a failed batch with a sibling-held enabled account halts `INIT_HOSTING_CLIENT_COLLISION` naming the sibling and its accounts (`INIT_HOSTING_POOL_EXHAUSTED` only when no sibling holds an enabled account). Each stored row becomes an `infrastructure.cf_hosting_pool` entry upserted by label, and the label merges into the site's `per_site_overrides` entry without replacing its other fields, so every site ends with one `cf_hosting_label` resolving to a distinct `account_id`. The labeled config is schema-validated, published by temp file + rename, and hashed, so the ledger `config_hash` covers the labeled config, and the ledger records `hosting_network_key` = `<owner/repo>/<network_id>` derived from the consumer repo's git origin. `INIT_HOSTING_POOL_EXHAUSTED` now means the ledger had no enabled account left for the request, `INIT_HOSTING_ACCOUNT_COLLISION` is retained as a post-write check after the labeled pool resolves, and stored rows that do not match the request halt `INIT_HOSTING_ASSIGN_CONFLICT`; these halts write nothing. An existing ledger keeps its checks unchanged and adds a non-blocking `INIT_HOSTING_SHARING` stderr line per `account_id` shared by two or more sites.
 
 After hosting assignment and in-memory labeled-config validation, fresh init checks every assigned account's token before any Registrar call, then checks the new-mode planned names. A missing token, rejected name, failed call, or unreadable reply halts `EARLY_CHECK_FAILED` before the labeled config, persona seeds, or ledger are written. The halt lists the problems, including each missing variable's account label and sites. Add missing tokens and rerun init. For a rejected name, edit the site's config `preferred_name` and rerun init. The hosting assignments remain held, and the rerun adopts the same accounts.
 
diff --git i/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts w/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
index 8ce00bcdf..70c50ddbe 100644
--- i/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
+++ w/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
@@ -1092,7 +1092,7 @@ async function planSites(
   // Every config site draws an editorial identity; refuse to start when the
   // pool cannot cover the network (halt names pool size and site count).
   const identityPool = readJsonFile<{ records: EditorialIdentity[] }>(join(entitySkillData, 'editorial-identities.json'), 'PLAN_IDENTITY_POOL_MISSING');
-  assertIdentityPoolFits(identityPool.records.length, config.sites.length);
+  assertIdentityPoolFits(identityPool.records.length, config.sites.length, (config.excluded_identity_ids ?? []).length);
   const identityPoolIds = new Set(identityPool.records.map((record) => record.identity_id));
 
   // A network larger than the contact profile catalog can never allocate;
@@ -1324,8 +1324,9 @@ async function planSites(
 
   // Fed in config order like the persona blacklist so each site redraws under
   // the blacklist state its original draw saw; reservedIdentityIds still guards
-  // picks against trailing peers through the retry below.
-  const identityBlacklist: string[] = [];
+  // picks against trailing peers through the retry below. The operator's
+  // excluded_identity_ids lead the list so no affected site draws one.
+  const identityBlacklist: string[] = [...(config.excluded_identity_ids ?? [])];
   for (const configSite of config.sites) {
     const siteId = configSite.site_id;
     if (!affectedSet.has(siteId)) {
diff --git i/.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json w/.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json
index b5eefc7bc..a78f589fd 100644
--- i/.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json
+++ w/.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json
@@ -1,5 +1,5 @@
 {
-  "_note": "Normalized sha256 of every file under the artifact root after one fitted network-plan run on fixture-network-2026-q1 (pilot-trials snapshot, real research pools, dilutor-eligibility.json + topic-facts.json seeded via writeAllEligible). Re-recorded on the renderer-package-cutover branch after the chrome-plan output was retired and upstream edits landed: 03-ia/chrome-plan.json left the file set and link-plan anchor draws shifted. The artifact/control root path is normalized to ROOT before hashing because persona-log.json embeds absolute paths; ledger.json is excluded because its output_hash digests the unnormalized root and its own test asserts the completed entry instead. Capture: stage snapshot, seed eligibility, runPlan, sha256 each artifact file. Re-recorded on the contact-form-profiles leaf after the draw keyed on field_profile: the catalog doubled to 16 profiles, so site-1/2/3 drawn contact_pairs moved (split_message:two-column, detailed:stacked, full:two-column); only the contact_pair fields drifted. Re-recorded on the working-title-name leaf: the pilot snapshot is a pre-plan ledger whose four working_titles pass the persona name rule, so each site now plans under its working_title; only the files carrying the business name moved.",
+  "_note": "Normalized sha256 of every file under the artifact root after one fitted network-plan run on fixture-network-2026-q1 (pilot-trials snapshot, real research pools, dilutor-eligibility.json + topic-facts.json seeded via writeAllEligible). Re-recorded on the renderer-package-cutover branch after the chrome-plan output was retired and upstream edits landed: 03-ia/chrome-plan.json left the file set and link-plan anchor draws shifted. The artifact/control root path is normalized to ROOT before hashing because persona-log.json embeds absolute paths; ledger.json is excluded because its output_hash digests the unnormalized root and its own test asserts the completed entry instead. Capture: stage snapshot, seed eligibility, runPlan, sha256 each artifact file. Re-recorded on the contact-form-profiles leaf after the draw keyed on field_profile: the catalog doubled to 16 profiles, so site-1/2/3 drawn contact_pairs moved (split_message:two-column, detailed:stacked, full:two-column); only the contact_pair fields drifted. Re-recorded on the working-title-name leaf: the pilot snapshot is a pre-plan ledger whose four working_titles pass the persona name rule, so each site now plans under its working_title; only the files carrying the business name moved. Re-recorded when the editorial identity pool grew from 20 to 40 records: the identity draw indexes the pool, so site-2/3/4 drew new identities; only their persona, sitemap and schema files and the two network files that hash the about titles (dilutor-eligibility.json, topic-facts.json) moved.",
   "hashes": {
     "00-network/captures/021421db630577edef23c26f78284e13c4d6f7d6960076f8d7bc95051b0c1cff.json": "ea1f51edd4129dd9db212da569c9bcf5d486ee221bcccb67a826e0b667d1b14d",
     "00-network/captures/0b0c1d4c5697b518db9e53dde82378b9fdec1875fecf0395834f5e4eaf47f378.json": "b53952536f87547fab30bc2a7dacad2c662f7c061ab88064cf565002671cfd2d",
@@ -196,8 +196,8 @@
     "00-network/provider-observations.json": "3ad5ef205fe5fc45739dda6752b325da31ceec90f9f0d8f68f0ad092211d6496",
     "00-network/providers.json": "57e9b15448703f7fdebafe242eef4f0c70009cebe653ebd95d5d4273bd88a31d",
     "00-network/topic-facts-judgments.json": "d9b39a35b47a35b4de4e1eee001d7a8cb66bfb90d0a15ab7c401f00faf7e6c56",
-    "00-network/dilutor-eligibility.json": "8baddc0b9e3121c01eb95f8584bc77f83c7b4ce624e2cc85f1babd00d6dc2e8c",
-    "00-network/topic-facts.json": "68a278563dc31cc28dc187b6fe77ed555f4d17b1ce70974c9684fc457cab6a1e",
+    "00-network/dilutor-eligibility.json": "807553b312d8222465c4a8bdc1a8e42f99e5ba36303851ac1647fb96a955ecbd",
+    "00-network/topic-facts.json": "d40a54035fdbade4a7f01306fe369144bbb330a4475aa532854fd66a6474d1d6",
     "site-1/01-persona/persona.json": "3f2c43053dba072f3aff00c5d815ee61df2ca0357de562b934db926c2160561c",
     "site-1/01-persona/persona-log.json": "96ccb82c727aba3d2d91f0bb41dc2262b9051139b1d50a279bedadac86631b05",
     "site-1/03-ia/sitemap.json": "9896c71c817cb6e71db08cd9475a382760ae8167f1cf7c3109d51c0a8167eb5e",
@@ -205,24 +205,24 @@
     "site-1/04-content/link-plan.json": "c89407915f692228a0124876acd03e8b74397b6268c54bfa59f8f8699282f774",
     "site-1/04-content/dilutors.json": "ae984951f9fb6b93f2bbac3691772e111b3e96f4d6fb961345cf89cd8bbad899",
     "site-1/06-images/slot-plan.json": "0ecf019ab975d7c0ef85e9b9f9cba9224d4b25b8b2fae53d3a5e027715a96e7c",
-    "site-2/01-persona/persona.json": "1e2a577872942b6057f107e4b5d0ea2d31a0c2decf021d6457604a5b5599697a",
+    "site-2/01-persona/persona.json": "7c10cd4885c7c18ccea29707451e45a755ee0b04e7c4e85975ef931f7c6592c3",
     "site-2/01-persona/persona-log.json": "86a03ae1f81c94d93531bd2af064bc65da1d171173bf52fb1ba8a229704f5e74",
-    "site-2/03-ia/sitemap.json": "392ce2063d34ee16e187bcc45c0d9c317c8ecf853cf1f55ec9c1f5e52abc46f5",
-    "site-2/02-schema/schema.json": "de96b3d6eaeaeeb91d97687a8bd378ddfc93d07698d8b8d4c830c49e87cbe058",
+    "site-2/03-ia/sitemap.json": "309fd9762e0c9720f7926cb050243509d8a1ec83c1e038fe06a698c07be400c2",
+    "site-2/02-schema/schema.json": "b76ff5130764575c00321f6c31e1d5f11d0289403b12b8bfee8317fe9a5ac51f",
     "site-2/04-content/link-plan.json": "b8c9ffe9dd5c16b64513b5bec5c1c327ea54d2f0fb281bec13b3cf686bff97ff",
     "site-2/04-content/dilutors.json": "ea9ad81e681e22cb375d4608946d6d29474debc8d28848e50add6c314206fda1",
     "site-2/06-images/slot-plan.json": "a7f1c29d89b8f6ad3dad1eab7ee5dffebc4d698b764e62db873f927a0124eaa4",
-    "site-3/01-persona/persona.json": "1fc802590f8c7d534cc5e832e523427c77e57b24b008bda4e3c587ced23a2e14",
+    "site-3/01-persona/persona.json": "6fe5f38e62a7de0a26ac0f5252f26120e53bca74e9a091262fdba9049b500b5b",
     "site-3/01-persona/persona-log.json": "da228d606a4d8f4928696b0eb95506d591e999ff23e867413fc829428eafd788",
-    "site-3/03-ia/sitemap.json": "0447493d2e9d05dbaead48758058540bf0a3d85bf2d8c74177341442472c98db",
-    "site-3/02-schema/schema.json": "06accb16c0a5f823531cd9911dab9a37028d656aac917e57f796c172408cf10d",
+    "site-3/03-ia/sitemap.json": "eec71fabc1bfcbaf2d3fa1639c85e4733f5c52b9ed792e4fa70fd2f5b473baad",
+    "site-3/02-schema/schema.json": "2a2a5a86744e4bb9730dd85b99e548fc71f178a12fa283a4e19abc22dc8be1cd",
     "site-3/04-content/link-plan.json": "b8947a12b7440c6fb16516a82f9653df268115eddbf8eb334cd1b4f1e5e9d848",
     "site-3/04-content/dilutors.json": "e5b9d54c9cb11386724e460e2de7dae270b221178316612487a0f060e696f595",
     "site-3/06-images/slot-plan.json": "6b03ac2acabbe0c555879c463f1019e6dcb901619acf09378ef9707d20a1d39d",
-    "site-4/01-persona/persona.json": "e284eba052987ac732f05fbfdcc8c3a78f53f57cac30346a1f8f2724f5d98314",
+    "site-4/01-persona/persona.json": "bd199c6261c237f1183e3da9571600b9bd2c505773a5bbcb96b83b483aa74a2c",
     "site-4/01-persona/persona-log.json": "5dd744644e77ddca64a27aeeeaf9f38a87147ebcab4f7b983b39bbf3d31b1c4c",
-    "site-4/03-ia/sitemap.json": "b946adcf77b7e19679a2abc2c4ba30d579fe7d4ea96c021c1dd300baf5d82689",
-    "site-4/02-schema/schema.json": "82e1e48899eb51987bd37a03dd59f4266aedcc5e3d114347cd5f76f2f97178ed",
+    "site-4/03-ia/sitemap.json": "781a027058baa3bb424cf3612881593a80be4e46010a8315d3b41f0bbd63d2c6",
+    "site-4/02-schema/schema.json": "5987480464eb22f81b9f3892d584e7967195eea98c0fe7101d51e773edd469b4",
     "site-4/04-content/link-plan.json": "8050c3d5440cc67a2af2602bf56677ae383a2056da413e7efa895c7c25385f44",
     "site-4/04-content/dilutors.json": "13390f1dec8cda69d0636564423f32ca7aeaedf9a85a8087c76f9f47c30dca43",
     "site-4/06-images/slot-plan.json": "fcf2371f3996205fac9561d6f6cde43601968a43003ff6faacf5071e77936fa9"
diff --git i/.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts w/.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
index 67c350920..e063bb6f0 100644
--- i/.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
+++ w/.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
@@ -2493,11 +2493,11 @@ test('an affected site that would draw a reserved trailing-peer identity redraws
 
 test('a network larger than the identity pool halts before any write naming both counts', async () => {
   resetRoots();
-  const config = testConfig(Array.from({ length: 21 }, (_v, i) => testSite('site-' + String(i + 1), 'info_or_blog', 'Chicago')));
+  const config = testConfig(Array.from({ length: 41 }, (_v, i) => testSite('site-' + String(i + 1), 'info_or_blog', 'Chicago')));
   const configPath = join(project.root, 'config-oversized.json');
-  // init requires one distinct hosting account per site, so a 21-site
-  // oversized network needs a 21-account pool to reach the plan halt.
-  config.infrastructure!.cf_hosting_pool = Array.from({ length: 21 }, (_v, i) => ({
+  // init requires one distinct hosting account per site, so a 41-site
+  // oversized network needs a 41-account pool to reach the plan halt.
+  config.infrastructure!.cf_hosting_pool = Array.from({ length: 41 }, (_v, i) => ({
     cf_hosting_label: 'cf-pool-' + String(i + 1),
     account_id: '000000000000000000000000000000' + String(i + 1).padStart(2, '0'),
     account_id_env: 'CF_POOL_' + String(i + 1) + '_ACCOUNT_ID',
@@ -2509,7 +2509,7 @@ test('a network larger than the identity pool halts before any write naming both
   await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
   const error = await planError(configPath);
   expect(error.message.includes('identity_pool_exhausted'), 'an oversized network should halt on the pool fit check, got: ' + error.message).toBe(true);
-  expect(error.message.includes('20') && error.message.includes('21'), 'the halt should name the pool size and the site count, got: ' + error.message).toBe(true);
+  expect(error.message.includes('40') && error.message.includes('41'), 'the halt should name the pool size and the site count, got: ' + error.message).toBe(true);
   const strayTemps = [...artifactBytes().keys()].filter((rel) => rel.endsWith('.plan-tmp'));
   expect(strayTemps.length === 0, 'no .plan-tmp files should exist after the halt, got ' + JSON.stringify(strayTemps)).toBe(true);
   expect(existsSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json')), 'no persona should be written').toBe(false);
@@ -2517,6 +2517,72 @@ test('a network larger than the identity pool halts before any write naming both
   expect(entry.status === 'failed' && entry.error !== null && entry.error.includes('identity_pool_exhausted'), 'the failed entry should carry the pool halt').toBe(true);
 });
 
+function identityIds(from: number, to: number): string[] {
+  return Array.from({ length: to - from + 1 }, (_v, i) => 'ed-' + String(from + i).padStart(2, '0'));
+}
+
+// The exclusions leave exactly three pool ids for three sites, so the drawn
+// set is known whatever the seed; a completed run also proves the shared
+// preview drew the same ids (PLAN_DRAW_MISMATCH otherwise).
+test('excluded_identity_ids never reach a site and the plan draws only the ids left in the pool', async () => {
+  const config = testConfig([
+    testSite('site-1', 'info_or_blog', 'Chicago'),
+    testSite('site-2', 'review_or_comparison', 'Evanston'),
+    testSite('site-3', 'info_or_blog', 'Naperville')
+  ]);
+  config.excluded_identity_ids = identityIds(1, 37);
+  const configPath = await setupNetwork(config);
+  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
+  const drawn = ['site-1', 'site-2', 'site-3'].map((siteId) =>
+    (JSON.parse(readFileSync(join(artifactRoot, siteId, '01-persona', 'persona.json'), 'utf8')) as Persona).editorial_identity.identity_id);
+  expect([...drawn].sort()).toEqual(identityIds(38, 40));
+  expect(lastPlanEntry().status === 'completed', 'the excluded run should complete').toBe(true);
+});
+
+test('an excluded_identity_ids entry outside the pool halts init naming the id, and a duplicate fails the schema', async () => {
+  resetRoots();
+  const config = testConfig([testSite('site-1', 'info_or_blog', 'Chicago')]);
+  const configPath = join(project.root, 'config-excluded.json');
+  const initError = async (excluded: string[]): Promise<string> => {
+    writeJson(configPath, { ...config, excluded_identity_ids: excluded });
+    try {
+      await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
+    } catch (error) {
+      return (error as Error).message;
+    }
+    return 'init completed';
+  };
+  const unknown = await initError(['ed-01', 'ed-99']);
+  expect(unknown.includes('EXCLUDED_IDENTITY_UNKNOWN') && unknown.includes('"ed-99"'), 'the halt should name the unknown id, got: ' + unknown).toBe(true);
+  const duplicate = await initError(['ed-01', 'ed-01']);
+  expect(duplicate.includes('SATELLITE_CONFIG_INVALID') && duplicate.includes('/excluded_identity_ids'), 'a duplicate id should fail the schema, got: ' + duplicate).toBe(true);
+  expect(existsSync(ledgerPath), 'no ledger should be written').toBe(false);
+});
+
+test('exclusions that leave fewer pool ids than sites halt identity_pool_exhausted naming the counts', async () => {
+  resetRoots();
+  const config = testConfig([
+    testSite('site-1', 'info_or_blog', 'Chicago'),
+    testSite('site-2', 'review_or_comparison', 'Evanston'),
+    testSite('site-3', 'info_or_blog', 'Naperville')
+  ]);
+  config.excluded_identity_ids = identityIds(1, 38);
+  const configPath = join(project.root, 'config-excluded.json');
+  writeJson(configPath, config);
+  writeProviders(config);
+  writeCitations();
+  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
+  const error = await planError(configPath);
+  expect(error.message.includes('identity_pool_exhausted'), 'the exclusions should exhaust the pool, got: ' + error.message).toBe(true);
+  expect(
+    error.message.includes('40 records') && error.message.includes('38 excluded') && error.message.includes('3 are needed'),
+    'the halt should name the pool size, the excluded count and the site count, got: ' + error.message
+  ).toBe(true);
+  expect(existsSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json')), 'no persona should be written').toBe(false);
+  const entry = lastPlanEntry();
+  expect(entry.status === 'failed' && entry.error !== null && entry.error.includes('identity_pool_exhausted'), 'the failed entry should carry the pool halt').toBe(true);
+});
+
 test('the CLI entry runs a full plan and exits 0', async () => {
   const configPath = await setupNetwork(twoCityConfig);
   const result = spawnSync(process.execPath, [
diff --git i/.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts w/.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts
index c65a74bab..c201859ac 100644
--- i/.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts
+++ w/.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts
@@ -641,6 +641,33 @@ test('F1: every new site draws the contact page at /contact and a missing contac
   }
 });
 
+function excludeIdentities(count: number): string[] {
+  const excluded = Array.from({ length: count }, (_v, i) => 'ed-' + String(i + 1).padStart(2, '0'));
+  writeFileSync(configPath, JSON.stringify({ ...configRaw(), excluded_identity_ids: excluded }, null, 2) + '\n');
+  own();
+  return excluded;
+}
+
+test('excluded_identity_ids: the preview draws only the ids the config leaves in the pool', async () => {
+  stage();
+  excludeIdentities(36);
+  const result = await preview(null);
+  expect(result.run_failures).toEqual([]);
+  const drawn = ['site-1', 'site-2', 'site-3', 'site-4'].map((siteId) => siteEntry(result, siteId).identity_id);
+  expect([...drawn].sort()).toEqual(['ed-37', 'ed-38', 'ed-39', 'ed-40']);
+});
+
+test('excluded_identity_ids: exclusions that leave fewer ids than sites refuse the preview with the counts', async () => {
+  stage();
+  excludeIdentities(37);
+  const result = await preview(null);
+  const failure = result.run_failures.find((entry) => entry.code === 'identity_pool_exhausted');
+  expect(failure, 'the preview should refuse the exhausted pool, got ' + JSON.stringify(result.run_failures)).toBeDefined();
+  expect(failure!.detail).toContain('40 records');
+  expect(failure!.detail).toContain('37 excluded');
+  expect(failure!.detail).toContain('4 are needed');
+});
+
 afterAll(() => {
   rmSync(controlRoot, { recursive: true, force: true });
   rmSync(artifactRoot, { recursive: true, force: true });
diff --git i/.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json w/.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json
index 08dd7a8d0..9060e144e 100644
--- i/.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json
+++ w/.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json
@@ -438,6 +438,15 @@
         "minLength": 1
       }
     },
+    "excluded_identity_ids": {
+      "description": "Editorial identity ids (ed-NN) the operator's other networks already use. The plan never draws them for this network. Config loading halts EXCLUDED_IDENTITY_UNKNOWN on an id the pool does not hold.",
+      "type": "array",
+      "uniqueItems": true,
+      "items": {
+        "type": "string",
+        "pattern": "^ed-[0-9]{2}$"
+      }
+    },
     "infrastructure": {
       "type": "object",
       "additionalProperties": false,
diff --git i/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts w/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
index 4879ec60f..0d61d47b8 100644
--- i/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
+++ w/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
@@ -164,6 +164,7 @@ export interface SatelliteNetworkConfig {
     };
   }>;
   network_concurrency_cap?: number;
+  excluded_identity_ids?: string[];
   [key: string]: string | number | boolean | null | object | undefined;
 }
 
@@ -333,6 +334,7 @@ type SatelliteConfigValidator = ((data: unknown) => boolean) & { errors?: { inst
 let satelliteConfigValidate: SatelliteConfigValidator | null = null;
 
 const satelliteConfigSchemaPath = fileURLToPath(new URL('../schemas/satellite-network-config.schema.json', import.meta.url));
+const editorialIdentityPoolPath = fileURLToPath(new URL('../../../../skills/arch-define-entity/data/editorial-identities.json', import.meta.url));
 
 function satelliteConfigValidator(): SatelliteConfigValidator {
   if (!satelliteConfigValidate) {
@@ -373,6 +375,20 @@ function assertClientTargetOrigins(config: { client: { primary_site?: unknown };
   }
 }
 
+// excluded_identity_ids names editorial identities the operator's other
+// networks already use. The schema cannot see the pool, so both shared
+// readers refuse an id the pool does not hold before any draw reads it.
+function assertExcludedIdentityIds(config: { excluded_identity_ids?: string[] }, configPath: string): void {
+  if (config.excluded_identity_ids === undefined) return;
+  const pool = JSON.parse(readFileSync(editorialIdentityPoolPath, 'utf8')) as { records: Array<{ identity_id: string }> };
+  const poolIds = new Set(pool.records.map((record) => record.identity_id));
+  for (const identityId of config.excluded_identity_ids) {
+    if (!poolIds.has(identityId)) {
+      throw new Error('HALT: EXCLUDED_IDENTITY_UNKNOWN: ' + configPath + ': excluded_identity_ids: "' + identityId + '" is not in the editorial identity pool');
+    }
+  }
+}
+
 export function assertValidSatelliteConfig(config: unknown, configPath: string): asserts config is PlanConfig {
   const validate = satelliteConfigValidator();
   if (!validate(config)) {
@@ -382,6 +398,7 @@ export function assertValidSatelliteConfig(config: unknown, configPath: string):
     throw new Error('HALT: SATELLITE_CONFIG_INVALID: ' + configPath + ': ' + failingPath + ': ' + message);
   }
   assertClientTargetOrigins(config as { client: { primary_site?: unknown }; sites?: unknown }, configPath);
+  assertExcludedIdentityIds(config as { excluded_identity_ids?: string[] }, configPath);
 }
 
 export async function readSatelliteConfig(networkId: string): Promise<SatelliteNetworkConfig> {
@@ -398,6 +415,7 @@ export async function readSatelliteConfig(networkId: string): Promise<SatelliteN
     );
   }
   assertClientTargetOrigins(parsed as unknown as { client: { primary_site?: unknown }; sites?: unknown }, configPath);
+  assertExcludedIdentityIds(parsed, configPath);
   return parsed;
 }
 
diff --git i/.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts w/.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts
index 6687bb8e2..deda84770 100644
--- i/.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts
+++ w/.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts
@@ -168,7 +168,7 @@ describe('fixture-network-bookstore', () => {
         brand_archetype: 'pragmatic',
         temperament: 'warm',
         persona_id: '5ec50c9ae87816e8',
-        identity_id: 'ed-04'
+        identity_id: 'ed-20'
       },
       {
         site_id: 'site-3',
@@ -176,7 +176,7 @@ describe('fixture-network-bookstore', () => {
         brand_archetype: 'eco',
         temperament: 'neutral',
         persona_id: '1c74c62124bc332a',
-        identity_id: 'ed-17'
+        identity_id: 'ed-02'
       },
       {
         site_id: 'site-4',
@@ -184,7 +184,7 @@ describe('fixture-network-bookstore', () => {
         brand_archetype: 'master_practitioner',
         temperament: 'sharp',
         persona_id: '849435d0f98fd2b5',
-        identity_id: 'ed-12'
+        identity_id: 'ed-32'
       }
     ]);
   });
```

</details>

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.

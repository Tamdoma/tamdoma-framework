# Intake: satellite-plan-fit

## Scope
A satellite network plan produces sites that fit their niche and pass their own checks: brand names match domains, personas pass their schema, identities and writing templates fit the niche, each page cites on-topic dilutors, hub pages link their child pages, and build-pools --check fails exactly when network-plan's draws would fail.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): new chart for #280, #281, #282, #284, #285, #292 and #294 (A,B). #289 went to check-accuracy (B agreed in rebuttal R10) and #279 to satellite-hosting-assignment (rebuttal R9).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#280
- GitHub: Tamdoma/tamdoma-framework#281
- GitHub: Tamdoma/tamdoma-framework#282
- GitHub: Tamdoma/tamdoma-framework#284
- GitHub: Tamdoma/tamdoma-framework#285
- GitHub: Tamdoma/tamdoma-framework#292
- GitHub: Tamdoma/tamdoma-framework#294
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#280
# Satellite network: generated site brand name is not aligned with the configured domain

Source: Tamdoma/tamdoma-framework#280
URL: https://github.com/Tamdoma/tamdoma-framework/issues/280

Unverified intake.

## Observation
The domain and the visible brand name of each satellite site come from two places that never meet:

- The domain comes from `sites[].domain.preferred_name` in the network config. It is used only as the site base URL (`network-plan.ts:221`, `network-plan.ts:1079`, `render-sites.ts:137`).
- The brand name is generated during network-plan by `renderBusinessName` (`.claude/skills/arch-define-entity/scripts/generate-persona.ts:548`) from per-type templates, for example "{geo} {topic} Journal", "{descriptor} {topic} Notes" or "{stem} {topic} Ratings".
- `sites[].working_title` is in the config but no script reads it.

So a site named "Clear Skin Notes" can end up on a domain like complexionlog.com. The framework also gives no guidance on domain naming. Its example config uses a single town-plus-topic pattern for every site.

## Location
satellite-network-v2, `network-plan` phase (persona generation), and the network config `sites[].domain.preferred_name` / `sites[].working_title`.

## Reproduction
1. Write a network config with domains that read as brand names.
2. Run foundation-init and network-plan.
3. Compare each site's generated business name in `01-persona/persona.json` with its domain.

Frequency: every network where domains are chosen before network-plan.

## Expected behavior
Not provided.

## Urgency
A site whose brand and domain don't match looks less credible to readers, and domains are bought later from the same config, so a mismatch is permanent. Workaround: none known. The operator can't see the brand names until after foundation-init has locked the domains through the config hash.

## Source: Tamdoma/tamdoma-framework#281
# network-plan fails with persona_schema_invalid: local_qa tone_of_voice template exceeds 200-char cap

Source: Tamdoma/tamdoma-framework#281
URL: https://github.com/Tamdoma/tamdoma-framework/issues/281

Unverified intake.

## Observation
`network-plan` (arch-plan-satellite-network) halted with `persona_schema_invalid`: `data/tone_of_voice must NOT have more than 200 characters` for a `local_qa` site. `generate-persona.ts` fills `tone_of_voice_template` from `.claude/skills/arch-define-entity/data/archetypes.json` with business name, niche and geography. The local_qa templates are the longest, and with niche "Medical Spa & Longevity Clinic" plus geography "Long Island City, New York" the rendered string passes the 200-character cap in `persona.schema.json`.

Local workaround: removed "confidently " and " questions" from the `tone_of_voice_template` strings in `archetypes.json`. The next framework update will overwrite this.

## Location
satellite-network-v2 blueprint, phase `network-plan`. Files: `.claude/skills/arch-define-entity/scripts/generate-persona.ts:427`, `.claude/skills/arch-define-entity/data/archetypes.json`, `persona.schema.json`.

## Reproduction
Run `network-plan` for a network with a `local_qa` site whose niche and geography are long (example above). Fails on every run with that input.

## Expected behavior
Every rendered archetype template fits the schema cap for any valid niche and geography, or the cap and templates agree.

## Urgency
Blocks the network-plan phase. Workaround is a local edit to `archetypes.json` that framework updates overwrite.

## Source: Tamdoma/tamdoma-framework#282
# build-pools --check passes when citations are too few for network-plan dilutor allocation

Source: Tamdoma/tamdoma-framework#282
URL: https://github.com/Tamdoma/tamdoma-framework/issues/282

Unverified intake.

## Observation
`build-pools.ts --check` (arch-discover-providers) reported `OK` with 18, then 119 citations in `00-network/citations.json`. `network-plan` then halted with `INSUFFICIENT_AUTHORITIES` both times (needed 49 available 18 at site-1, then needed 127 available 119 at site-8). `allocateDilutors` (`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:190`) draws 2 to 4 dilutors per page (`dilutor_count_range`), unique within one site, so a site needs up to 4 × pages distinct citations.

Measured need for a 10-site network (pages × dilutors): site-1 49, site-2 42, site-3 56, site-4 45, site-5 53, site-6 59, site-7 60, site-8 127, site-9 113, site-10 146. The local_qa sites need far more than the rest. Passing required 168 citations.

## Location
satellite-network-v2 blueprint, phases `network-research` (build-pools.ts --check) and `network-plan` (link-allocator.ts:190).

## Reproduction
Freeze a citation set smaller than the largest site's dilutor need, run `build-pools.ts --check` (passes), then run `network-plan` (fails). Reproduced 2 times.

## Expected behavior
Not provided.

## Urgency
Each shortfall costs a full network-plan run and a manual citation hunt. Workaround: add citations to `pool-observations.json` and rebuild until the largest site fits.

## Source: Tamdoma/tamdoma-framework#284
# arch-define-entity editorial identity pool and 4 archetype writing templates ship home-services copy into non-trade satellite networks

Source: Tamdoma/tamdoma-framework#284
URL: https://github.com/Tamdoma/tamdoma-framework/issues/284

Unverified intake.

## Observation
On a `satellite-network-v2` run for a "Medical Spa & Longevity Clinic" client (network `apollo-house-nyc-2026-q4`, 10 sites), every persona's `editorial_identity` carried home-services copy. Examples from `site-N/01-persona/persona.json`:

- site-3: topic focus on "energy upgrades, realistic payback windows, and rebate program fine print"
- site-4: "how homes age and which systems demand attention at each stage"
- site-8: safety guidance "from trade associations with insurer guidance"

All 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` are home-services copy (repairs, building codes, permits, contractor quotes, moisture damage, home projects). The pool has no niche dimension and no operator input selects or replaces it. `network-plan` draws one record per site from it.

`content-prep` copies the identity into every brief and into `chrome.json`, so all 36 content-writing batches would have been framed as home-services sites. The content-prep agent noticed this and only noted it in its log. Nothing failed or warned, and every schema and phase check passed.

The same class of data also appears in `.claude/skills/arch-define-entity/data/archetypes.json`: 4 `writing_instructions_template` cells (`master_practitioner/warm`, `patient_teacher/warm`, `field_veteran/warm`, `methodical_diagnostician/warm`) say "help a homeowner understand what matters next". site-10 (`field_veteran/warm`) received that wording.

Related closed issues on the same class: #36 (voice-pool transitions), #39 (name-pool topics). The identity pool was added through #82, which was also reported from a medical aesthetics network.

## Location
`arch-define-entity` data pools (`editorial-identities.json`, `archetypes.json`), consumed by `arch-plan-satellite-network` `network-plan` and then `write-satellite-content` `content-prep`. Framework release 25048091e6a1cf237acd91baa88b9d5c2293351b.

## Reproduction
1. Run `satellite-network-v2` with any non-home-services `client.industry`.
2. After `network-plan`, read `editorial_identity` in any `site-N/01-persona/persona.json`.
3. After `content-prep`, read any brief under `site-N/04-content/briefs/`.

Every run, every site.

## Expected behavior
Persona identity and writing instructions fit the client niche, or at least stay niche-neutral, so briefs for a non-home-services network do not carry home-services framing.

## Urgency
High for any non-home-services network: the wrong framing reaches every brief before the most expensive phase (content-writing), with no check that catches it. Workaround: hand-edit both data files locally and rerun `network-plan` and `content-prep`. The next framework update overwrites the edit.

## Source: Tamdoma/tamdoma-framework#285
# build-pools --check passes when topic_hub groups are too few or too small for network-plan sitemap draws (PAGE_RECORD_GROUP_CAPACITY)

Source: Tamdoma/tamdoma-framework#285
URL: https://github.com/Tamdoma/tamdoma-framework/issues/285

Unverified intake.

## Observation
`build-pools.ts --check` (arch-discover-providers) reported `OK 22 files pass` with 111 page_records (15 topic_hub, 57 article, 12 topn_list, 27 comparison). `network-plan` then halted on site-4 with `PAGE_RECORD_GROUP_CAPACITY` (page_kind article, need 11, have 10), thrown at `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:397`.

Replaying the sitemap planning for the 6 info_or_blog sites gave these needs: site-1 4 hubs/8 articles, site-2 3/11, site-3 2/7, site-4 2/11, site-5 2/7, site-6 3/7. That is 16 topic_hubs needed in total against 15 in the pool, and topic groups held only 3 to 6 articles each. A site draws whole groups, so a site that needs 11 articles from 2 groups fails when it draws small groups, even though the total article count was enough. The check only validates total page_record counts. It does not validate per-kind totals across sites or per-group article capacity.

The pool passed after raising it to 16 topic_hub groups with 6 articles each.

Related: #282 (same gap for citations / INSUFFICIENT_AUTHORITIES).

## Location
satellite-network-v2 blueprint, phases `network-research` (build-pools.ts --check) and `network-plan` (generate-sitemap.ts:397).

## Reproduction
Network config with 10 sites (6 info_or_blog, 4 local_qa, 0 review_or_comparison). Freeze page_records with 15 topic_hub groups of 3 to 6 articles each. Run `build-pools.ts --check` (passes), then run `network-plan.ts` (halts PAGE_RECORD_GROUP_CAPACITY). Happened once.

## Expected behavior
Not provided.

## Urgency
Each shortfall costs a failed network-plan run, plus a manual replay of the sitemap draw to learn how many hubs and articles per group are actually needed. The halt names only the first failing site. Workaround: add topic_hub groups and articles to `pool-observations.json` and rebuild until every site fits.

## Source: Tamdoma/tamdoma-framework#292
# network-plan deals dilutors without regard to page topic, so most pages link unrelated authorities

Source: Tamdoma/tamdoma-framework#292
URL: https://github.com/Tamdoma/tamdoma-framework/issues/292

Unverified intake.

## Observation
`allocateDilutors` (`arch-plan-satellite-network/scripts/link-allocator.ts:176-216`) deals each site's dilutors from the network citation pool in seeded hash order. It never looks at the page the links go on. On a `satellite-network-v2` run for a medical spa and longevity clinic (network `apollo-house-nyc-2026-q4`, 10 sites, 247 pages, 750 dilutor slots, 168-citation pool), most pages got outside links unrelated to their subject:

- "Is there a right age to start getting Botox?" got a foot-and-ankle physical therapy outcomes study and a vitamin D deficiency page.
- "Can laser treatment get rid of acne scars?" got a neck-pain outcome-measures review and a compounded GLP-1 explainer.
- "Can Botox treat jaw clenching or TMJ?" got ACOG menopause guidance, while the HRT pages on the same site got unrelated links.

The pool held fitting citations for most of these pages. The deal placed them elsewhere.

Writers cannot correct this. Every planned dilutor must appear on its page: verify raises `dilutor_link_missing`, and the review lane says to keep every dilutor link target. So workers wrote bridge sentences such as "It is not about skin, but…". In one batch, a worker refused 14 of 23 dilutors as off-topic. In another, a worker passed all 23 with a generic rationale, about 14 of which were off-topic on inspection.

Per-site uniqueness makes this worse. A 49-page site needs 146 distinct citations from a 168-citation pool, so it has to take nearly every citation, including off-niche ones (chiropractic, kidney diet, neck-pain PT).

## Location
`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`allocateDilutors`), called from `network-plan.ts` (`allocateSiteLinks` and appended pages). Framework release 25048091e6a1cf237acd91baa88b9d5c2293351b.

## Reproduction
1. Run `network-plan` for any network.
2. For any site, compare each page's `display_title` in `03-ia/sitemap.json` with its entries in `04-content/dilutors.json`.

Every run. The deal ignores topic by construction.

## Expected behavior
Each page's dilutors fit its subject, or at least the site niche. Allocation should rank fitting citations per page, for example from a judged fit list or topic tags on pool entries. It should allow a citation on more than one page of a site when the pool is too small for unique fitting links.

## Urgency
Medium to high. Off-topic outbound links on most pages of every site read as low-quality or manipulative link patterns. Fixing it after content-writing means re-planning and rewriting link paragraphs across the network.

## Source: Tamdoma/tamdoma-framework#294
# Satellite hub pages (topic_hub, topic_cluster) do not link their child pages: briefs carry no child list and nothing injects or checks the links

Source: Tamdoma/tamdoma-framework#294
URL: https://github.com/Tamdoma/tamdoma-framework/issues/294

Unverified intake.

## Observation
In a 10-site satellite-network-v2 run, 26 of 31 hub pages link none of their child pages, and 3 more link only some of them. A child page is a sitemap page whose `parent_url_path` equals the hub's `url_path`. Every `topic_cluster` page links 0 children, including clusters with 9 to 14 children each. Only two site-5 `topic_hub` pages link their children.

- Briefs from `write-satellite-content/scripts/prepare-briefs.ts` have no field listing child pages.
- `subroutines/targeted/page-kind-topic_hub.md` asks for a `linked-subtopic-list` of "supplied subtopics", but no subtopics are supplied, and `next-steps` says "without inventing links".
- `page-kind-topic_cluster.md` has a `question-list` section with no rule to link the `question_detail` children.
- The `dev-render-satellite` nav lists only the top-level section roots, and breadcrumbs show only ancestors.
- `finalize-network.ts` and `verify-network.ts` neither add nor check hub-to-child links.

As a result, child pages are reachable only through the sitemap.

## Location
write-satellite-content (prepare-briefs.ts, page-kind-topic_hub.md, page-kind-topic_cluster.md, finalize/verify routes) and dev-render-satellite navigation; satellite-network-v2 content-prep through content-verify.

## Reproduction
Run content-prep and content-writing for a network whose sitemaps contain `topic_hub` or `topic_cluster` pages with children. Then compare each hub's `04-content/pages/<slug>.md` links against its sitemap children. Seen on all 10 sites of one run.

## Expected behavior
Each hub page links to its child pages, either written from a supplied child list or injected deterministically, and the verify phase reports a hub with missing child links.

## Urgency
Medium to high. Hubs exist to pass link equity and readers to their children. Without those links, deep pages are orphaned in internal linking. Workaround: add the links by hand to the bodies and reassemble.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #282, #285 (A,B): `build-pools --check` compares totals (`build-pools.ts:338`, `:354`, `:689-717`) while network-plan draws per page (`link-allocator.ts:190-193`, `generate-sitemap.ts:385-398`). Leaning: the check runs the planner's own draw functions.
- #292 (A,B): dilutors are dealt without regard to page topic. Quota loop (B): site-wide uniqueness and count quotas push more citations, poorer fit, filler and rewrites (`link-allocator.ts:185`). Leaning: judged fit per page with deterministic selection and reuse across pages (B). Open question: are 2 to 4 citations per page and site-wide uniqueness real requirements (B)?
- #281 (A,B after rebuttal R7): templates interpolate the business name, niche and geography before the 200-character validation (`arch-define-entity/scripts/generate-persona.ts:420-432`, `arch-define-entity/data/persona.schema.json:57`). First establish whether any reader needs the cap, then adjust the cap or bound the inputs, and test the shipped templates against that decision.
- #284: the editorial identity pool and archetype templates ship home-services copy. A niche filter (A) or niche-neutral identities with niche context (B).
- #280 (B): the brand and domain pair is set before config hashing, through `business_name_override`.
- #294 (A,B): hub briefs carry no child list and nothing injects or checks the links. No sensor exists.
- Dependency (A,B after rebuttal R1): a leaf that changes a reader or writer of sitemap, persona, link plan or dilutors is blocked-by new-rules-pilot, which adds their loaders (`issues/open/agent-latitude/new-rules-pilot/brief.md:22`). Inside this chart, citation fit and count policy come before the capacity check (B).

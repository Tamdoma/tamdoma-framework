# Map A: topic-theme-fit

Slot A, 2026-11-11, HEAD `f754f69c54`. Own reads are marked "read". Lines marked "helper" come from read-only fact helpers and were spot-checked only where a pick depends on them.

## 1. Mechanism today

- The report's cause is confirmed. `generate-sitemap.ts` `seedDigest` hashes `persona_id|niche|city|region|seed` (read, :241). `jointSelection` shuffles the section pool and the child pool with that PRNG and takes the first section combination whose group-matched children cover the child count (read, :424). No argument carries a theme.
- The pool is one file for the whole network, `page_records_path`, split by `page_kind`. Records another site already drew are removed through `excluded_record_ids` before the draw (read, `buildPages` :584, `site-draws.ts` :1089). Sites draw in config order, so the first site takes hubs at random and later sites get what is left.
- The same joint draw serves `topic_hub`/`article` (info_or_blog), `topn_list`/`comparison` (review_or_comparison) and `topic_cluster`/`question_detail` (local_qa, `ensureQaJoint`, read :606).
- `persona_angle` and `target_keywords` are required in the config schema (`$defs.site.required`, read) and read by nothing outside the schema, two example configs and tests (grep over `.claude`, read). `working_title` is read by `site-draws.ts` for the name only (helper).
- Counts per site: info_or_blog 2 to 4 hubs and 7 to 12 articles (`data/page-mix-tables.json`, read).

## 2. The pool

- Research gathers page records once per network with the query `<industry> <page_kind> subjects`. It reads `client.industry` and the site geographies only (`subroutines/discovery/search-pools-citations.md` steps 1 and 2, read). It never sees a site's theme.
- A record is `{record_id, subject, title, slug, group, page_kind, route_key}` (`lib/page-records.ts`, read). The research model sets `group`. An article names the group of a hub. `build-pools.ts` `GROUP_MINIMUMS` requires 3 articles per hub group (read, :152).
- So two things are missing, not one: research does not gather subjects for each site's theme, and the draw does not prefer them. A fitted draw over a pool with no knee or hip hub still gives the joints site nothing on theme.
- The reported network is not on this machine (helper: `find` under /home/ivan/Work returned nothing). Whether its frozen pool holds a knee, hip or shoulder hub is unchecked. Its drawn slugs show spine, neck, elbow, PRP and prolotherapy hubs, and no knee or hip hub by name.
- Fixture pool: 45 records, 4 hubs, 29 articles, all plumbing (helper, `test/fixture-network/homepage-chain/seed/00-network/pools/page-records.json`). The fixture's `pool-observations.json` is recorded research (fixture README :58, read).

## 3. The theme signal

- `persona_angle` (free text) and `target_keywords` (list of free text) already state the theme, and the operator already writes them for every site. Using them needs no config change, so the config hash and every seed stay as they are. This matters for the reported network: a config edit halts `CONFIG_HASH_MISMATCH` (in-flight-plan-upgrade Off route, read).
- A new per-site pin field would not reach a network already planned, for the same reason.
- Free text against a hub name is a question of meaning ("PRP" against "platelet-rich-plasma-injections", "joint" against "knee"). A word match misses these.

## 4. Shapes

- S1 script scores records against the existing fields. Free, repeatable. Brittle on meaning, and it invites a growing synonym list. Fixes this case at best.
- S2 operator pins topics per site. New schema field, does not reach planned networks, and the operator restates what `persona_angle` already says.
- S3 a model assigns hubs to sites once, and the script only uses and checks the result. Precedent: the judged finalize steps `dilutor-fit` and `topic-facts`, where the script owns draw, coverage and binding and the model owns the judgment (`subroutines/finalize/dilutor-fit.md` Purpose, read). Removes the class for the draw. Adds one model step and its recording.
- S4 research gathers records per site theme and marks each hub with the site it was gathered for. The draw for a site then reads only its own hubs. Siblings are disjoint by construction for these kinds, so `excluded_record_ids` has nothing left to do for them. This fixes both missing things from section 2 in the step that already has the model and the sources. It changes the research instruction, which is a model-facing input.
- S5 record only.
- My position: S4 is the simplest whole fix for new networks, since the model that names the hub is the one that knows why it searched for it. S3 is S4's second half run alone, and it is what a network with a frozen pool needs. The question for the fork is whether the assignment lives inside research (one place) or as its own small step that research and the replan both call.

## 5. Properties the draw holds today

- Disjoint siblings: `excluded_record_ids`, `excluded_qa` (read). A per-site assignment keeps it.
- Repeatable: the seed. An assignment written to a file and frozen with the pool keeps it. The draw inside a site's own hubs stays seeded.
- Count coverage and refusals: `PAGE_RECORD_POOL_TOO_SMALL`, `PAGE_RECORD_GROUP_CAPACITY`, `QA_TOPIC_POOL_TOO_SMALL`, `QA_QUESTION_POOL_TOO_SMALL`, `QA_TOPIC_GROUP_CAPACITY` (read), and at pool build `POOL_COUNT_INSUFFICIENT`, `FROZEN_POOLS_INVALID`, `POOL_DRAWS_FAILED` (research subroutine step 3, read). Tests not listed by me.
- Too few on-theme records for a site. Three answers: refuse with the existing code and remedy (more sourced entries), fill from off-theme records, or shrink the site. A refusal here stops plans that pass today. Under the session's direction a change to what blocks is the operator's decision. Filling silently is the bug again. This is a material fork.

## 6. In flight and live

- Live networks keep recorded sitemaps. Stored plan values are drift-locked (`PLAN_DRIFT`, LESSONS line 268, helper). Nothing here may change a live site's pages.
- A planned, never deployed network gets a new pick only through the replan route of in-flight-plan-upgrade (open leaves `predeploy-replan-route`, `replan-walk`, `content-prep-forecast`). Its contract already allows it: "a replan may change what today's planner picks, shown in the preview, and never a domain" (replan-contract 2a). Its Off route says "a topic fix reaches new plans directly. Bringing it into an already planned network uses this chart's route."
- For the reported network the assignment must be producible on a frozen pool without a config edit. If its pool holds no hub for a theme, it needs a pool top-up for that theme, which is research for that site. "Without re-running research" in the report then holds only when the pool already covers the theme. Unchecked for that network.
- Update cycles on a live network draw new pages later. Whether a fitted pick applies to drip pages of a live network is a question for the fork. The session rule says a live network stays as it is.

## 7. Earlier decisions

- Locks that stand: config bytes, config hash and seeds do not change (in-flight-plan-upgrade address fork, satellite-binding-seed, helper). No config edit before first deploy. A live network stays as it is (signposts 6).
- network-distinct-values scope 1a "the draws stay" was that chart's scope answer about duplicate text, and its Off route rejects one helper for all draws because it drifts networks in flight. It did not decide theme fit. A fitted pick changes which records a new plan draws, which that chart avoided. This chart has to say so openly: new plans and replans draw differently, recorded plans do not move.
- satellite-identity-spread identity-fit 1a rejected a model contract for identity fit (helper, autopilot pick, not read by me). It is about names, not topics, but it is the nearest earlier answer on model versus script and B should weigh it.
- pool-slug-repeat: a draw change was accepted when sites with no collision draw as today (helper). Not available here, since every themed site's pick changes.
- Open leaves on the same code: `issues/open/predeploy-replan/*` (plan route), `issues/open/network-distinct-values/*` (text checks, not the draw).

## 8. Related reports

- #68, #462, #512, #280: no seed files by those numbers (helper). #462 is in satellite-sameness (disjoint QA draws). Status of the others not checked by me.
- #603 calls #583 "a different pipeline" (e-commerce IA). No conflict: different lane.

## 9. Proof

- Free part: a three-theme fixture pool and config through the real pool build and `generateSitemap`, asserting each site's hubs are the ones assigned to it, and one deliberate break (assignment ignored) turning it red. Existing generator tests: `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`, `acceptance.test.ts`.
- Paid part: S3 and S4 both change or add a model-facing input. The fixture's recorded research would be stale under the recorded-output rule, and a new judged step needs one recording. That is one small paid model session under N1, named to the operator before it runs. The door runs none without approval.

## 10. Forks, practitioner questions, pitfalls

- F-a Who decides fit, and where: research marks hubs per site (S4), a separate judged step (S3), a script score (S1), an operator pin (S2).
- F-b Too few on-theme records: refuse, fill off theme and say so, or shrink.
- F-c Which draws: topic hubs and articles only, or also local_qa topics and questions and review lists.
- F-d Reach: new plans and replans only (live untouched), and what the reported network needs.
- Pitfalls: a theme shared by two sites (both want the knee hub) needs a tie rule the assigner owns. A hub that fits no site stays unassigned and must not be drawn by a themed site. A site with a broad theme ("plumbing guide") must still get enough hubs. An assignment that names a hub not in the pool, or a site not in the config, must fail the existing schema check, not a new one. A mandatory writer instruction that restates the fit as wording rules would bring the brittleness back.
- A practitioner would ask: does each site's name and domain match what it publishes, and can a person see the assignment before pages are written. The replan preview and the plan output already show the picks.

## 11. Split

- One issue, two or three leaves: (1) research gathers and marks hubs per site theme, with the pool build accepting and freezing the mark, (2) the draw reads a site's own hubs, with the refusal decision from F-b, (3) if needed, the assignment as a step that runs on a frozen pool so a planned network gets it through the replan route.
- Decisions needed before any leaf: F-a, F-b, F-c. F-b may be the operator's because it changes what blocks.
- One chart is the right container. Simpler plan if the evidence allows: S4 alone, with planned networks getting it by re-running research before the replan.

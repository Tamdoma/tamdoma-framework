# Fork notes A: fit

Slot A, 2026-11-11. Written before reading slots/fit-B.md.

## Q1 Who decides

Pick 1a, placed as its own judged finalize step after the pool build, not inside the search step.

- Reason: the question is one of meaning, and research is where the model and the sources already are. A separate step leaves `subroutines/discovery/search-pools-citations.md` byte-identical, so the fixture's recorded research (`test/fixture-network/README.md` lines 44 to 47: "a live research recording", replayed into the real build) stays valid and nothing downstream goes stale. It also runs on a frozen pool, which is what a planned network has.
- Order in `arch-discover-providers/SKILL.md` Process: providers, pools, the new step, then `dilutor-fit` and `topic-facts`, because those two bind to the pages the plan will emit (`--pages plan`) and those pages now depend on ownership.
- The step's shortfall message names site, kind, need and have. The remedy is the existing one: more sourced records in `pool-observations.json`, now for that site's theme, then rebuild and judge again.
- Cost: one more model step per network research, one new recorded judgment in the fixture, and a search-then-shortfall loop for narrow themes because the search step still searches by industry first.
- Rejected 1b: a word score misses meaning and grows a synonym list. Rejected 1c: a filled field changes the config hash and seeds, and a planned network cannot edit its config. Rejected 1d: #583 stays.
- Evidence (better-than-training, read 2026-11-11): `generate-sitemap.ts` `seedDigest`, `jointSelection`, `buildPages`; `search-pools-citations.md` Procedure; `finalize/dilutor-fit.md` Purpose; fixture README lines 44 to 58. Practitioner tier: a web search on rule-based against model classification found company write-ups only (GetYourGuide's product categorisation, a competitor-classification write-up with a 4.4% regex hit rate); they agree a word rule fails on meaning and that one bounded judgment per item works. They changed nothing in the pick.
- Pitfall: marking ownership inside the search step would change a recorded model stage and force a fresh research recording, which changes the whole fixture pool and every recording after it. The separate step removes it.
- Pitfall: a judgment that is optional lets a new plan fall back to the theme-blind pick without anyone seeing it. The live test of the replan route separates the two states: not live requires the judgment, live keeps today's path.

## Q2 What is recorded

Pick 2a: per site, the ids it may draw from, sections and children both.

- Reason: the page counts, the seeded draw and the group search keep their existing proofs (signposts 3a). The script only filters the pool to the site's ids before `jointSelection`.
- A record no site owns is not drawn on a new plan. A site with a broad theme owns broadly. That is the model's call.
- `excluded_record_ids` and the QA exclusions stay. They still serve the live update path, where no ownership exists. No guard is removed.
- Rejected 2b: the model would also have to pick counts and exact pages, which reopens the count draw and most generator expectations for no gain in fit. Rejected 2c: several hubs can share a group and a broad hub can hold off-theme children (map-merged M6).
- Script checks of function only: every id exists in the frozen pool, every site id is in the config, no id has two owners, and the shared prospective draw fills each site's counts from its own ids.

## Q3 Which kinds

Pick 3a: hubs and articles, QA topics and questions, top-N lists and comparisons.

- Reason: one class (signposts 1a). A review site and a QA site can be as narrow as an info site, and all three use the same joint draw.
- Cost: the artifact holds three id forms: record ids, QA topic strings, question slugs.
- Rejected 3b and 3c: they leave the same mix-up reproducible on the other site types.

## Q4 Planned networks

Pick 4a.

- Today research on a recorded network (ledger has a completed `network-plan`, `site-draws.ts` `isPlanRecorded`) checks and appends citations only (`finalize/build-pools-file.md` Procedure, `build-pools.ts` `runRecordedCheck`, `runRecordedBuild`). No path adds page records to a planned network.
- Needed: for a network that is recorded and not live, research may rebuild the pool from added observations and write the judgment. Live keeps citations only. The live test is the one the replan route leaf delivers (any deployed site or a pending deploy file).
- Then the open replan route gives the fresh plan and its preview, and replan-walk redoes later steps. Facts and dilutor fit are judged again for the new pages.
- Rejected 4b: the reported network stays stuck, against signposts 6.
- Unchecked: whether the reported network's pool already holds a hub for each theme.

## Other points

- Other picks of a new plan can move because a smaller pool uses the random sequence differently. Nothing recorded moves. A new plan has nothing to compare with, and a replan shows the change in its preview.
- Fixture: one new committed judgment recording beside `topic-facts-judgments.json`. If the fixture's single info, review and QA sites each own their whole kind, the fixture's picks stay as they are and no other recording goes stale. If the real judgment leaves records unowned, picks move and later recordings go stale. The leaf must say which happened.
- Split: leaf 1 holds the judgment step, its artifact and the draw inside owned stock, with the free three-theme proof and the one paid recording. Producer and consumer stay together because the step's own check is the fitted draw. Leaf 2 lets a recorded, not-live network rebuild its pool and take the judgment, blocked by leaf 1 and by `predeploy-replan-route`.
- Assumed about the later fork: a site short of on-theme stock is refused with the existing codes. If the operator picks a fill instead, the draw gets a second stage and the artifact stays the same.

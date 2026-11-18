# Slot A notes: read-scope (blind, written before reading B, C, D)

Measured base (worktree fixture `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`, read 2026-11-16): 3 offices x 12 services = 36 service reads, plus 24 town reads (term "pest control"), plus the homepage. 60 reads x 2 pages = about 120 loads. Niagara Falls and Sanborn service volumes are almost all 10 or unknown; Buffalo office: bed-bugs 390, rodents 260, cockroaches 260, ants 170, mice 90, bees 70, mosquitoes 70, wasps 70, rats 50, fleas 30, flies 10, ticks 10. Google blocks this Chrome after 28-46 loads (report.md attempts 3, 7-9).

## Q1 searches per service
- Pick: one read per service, the existing form (bare head term at the office city place-name uule + pws=0). With the place-name uule the bare term already is a local-intent search for that city (P29, page-selection Taken E10b), so "<service> <city>" or "near me" asks Google the same question and mostly returns the same pack and organic list. Cost: none new.
- Page 2 only where a consumer needs it: S3 merges and S7 town decisions compare top-10 overlap, so they need page 1 only. Page 2 is used only by wireframe-evidence's punish rule (5+ usable page-2 pages). Keep page 2 for read services, drop it for town reads.
- Rejected: 2 phrases per service (operator). Doubles loads for near-duplicate lists; the near-me and city forms hit the same local intent. Rejected: drop page 2 everywhere; the punish rule then always returns inconclusive and serp-wireframing's drop decision dies.
- Evidence: better-than-training, P29 and E10b in forks/page-selection.md Taken; wireframe-evidence brief (punish defaults); model-knowledge for "near me" and city-modifier SERP overlap (no search run yet; B/C/D may find practitioner data).
- Pitfall: a head term that is not local intent (fixture has "mosquito mosquito control", "bee exterminator near me"). Removed by keyword-research's existing head-term pick, not by adding phrases.

## Q2 how many services, who picks
- Pick: one read per service per site at the main office city (not per office), capped at 10 services, in volume order, using the existing S9 limit mechanism (settings key, unread logged). The cap list is shown to the operator for confirmation at the existing keyword-research output (a blueprint checkpoint on that phase, the framework's standard stop), operator may swap services.
- Rejected: per-office reads. Offices 2 and 3 read terms of volume 10 or unknown, and S3 already applies one merge decision site-wide. Rejected: no operator check; the operator asked for it and the top-10 by volume can miss the client's money service.
- Pitfall: S3 says "merged only when every office city's read meets the band". Removed by changing S3 to the main office read (lock change, named).

## Q3 unread services
- Pick: no new inference mechanism. The framework already does this at template level: unread services keep their default page (S9); in serp-wireframing every service page shares the `service` stem whose section list is pooled from the read pages, and an unread page gets a facts-only brief (wireframe-skill-revamp K1/B3). That is the operator's "inferred by similarity", done by the template. No merge for unread services (keep separate pages, E19 default).
- Rejected: per-service similarity inference (bed bugs from cockroaches). It is a new model judgment with no check, invents a mechanism (operator rule), and gives page-specific topics that no evidence backs. Cost of my pick: unread pages have no service-specific SERP topics.
- Optional cheaper variant if the operator wants per-page evidence: unread services may borrow the read of a named similar service under the existing borrowed-read label pattern (design L-c fill: a borrowed read keeps its real query and place). Not recommended.

## Q4 towns and other offices
- Pick: town reads capped at 5 per site (by town population or the homepage term volume, settings key), page 1 only. Second and third offices get no service reads; their location pages and city service pages exist anyway (E19) and use the stem.
- Rejected: drop towns entirely (S7 then has no evidence, town pages default to none); keep 24 (48 loads, 40% of today's run).

## Q5 criterion 2 and pacing
- Pick: keep the stability proof but shrink it: two back-to-back reads of 5 service phrases, page 1 only (10 loads), 7 of top 8 shared. A full run is then separate and single. Pause stays 30 s (settings).
- Load count: 10 services x 2 pages + 5 towns x 1 + homepage 1 = 26 loads, about 19 minutes at 30 s + 13 s per load; the stability pair adds 10 loads, about 7 minutes. Both under the 28-46 block band only with the pause.
- Rejected: drop criterion 2 (Google variance is the property under test, design S18). Rejected: two full runs back to back (52 loads, over the block band).

## Q6 local only
- Pick: local only. National and e-commerce reads already use one country location and are about 10 loads per run (report attempts 1-3).

## Q7 changed leaves
- competition-read-skill: settings (service read limit 10 site-wide, main office only, town cap 5, page 2 for services only), criterion 2 shrunk, Buffalo recording re-made (one run). Grants already fit.
- keyword-research-skill: emits the ranked list with the cap; checkpoint for operator confirmation (blueprint field, existing pattern). Leaf is in check.repair now.
- ia-skill-revamp: S3 reads one main-office read; S7 uses the capped town reads; unread services logged.
- serp-wireframing: Buffalo scope becomes the pages of the 10 read services plus pages with no read; wireframe-evidence parse counts shrink (fits grant); no design change in wireframe-skill-revamp (unread pages already get facts-only briefs).

## Questions the fork does not ask
- Is the operator confirmation a new stop or folded into the IA stop? Reads must run before IA, so it has to be its own checkpoint after keyword research.
- Should a CAPTCHA mid-run resume automatically after a cool-down instead of the operator starting a rerun (S21)?

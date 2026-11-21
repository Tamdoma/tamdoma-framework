# Map A: live-site-audit (#782)

Written blind, before reading map-B.md or map-D.md. 2026-11-21.

## Outcome

An operator on a framework project with a live local-business site selects one seo-workspace blueprint and gets a fix list in three groups (phrases where others outrank the site, pages that miss their phrase, facts that differ between Google listing, site and records), each item naming the saved answer file it rests on. Paid calls run only after the operator approves the task files and a `--max-cost` cap at a checkpoint. The analysis is committed scripts plus one recorded model choice, so it repeats.

## Inspected surfaces

- `integrations/dataforseo/commands/*.ts`, `shared.ts` `runPaidBatch`: task-field allowlists, `--max-cost`, fingerprint reuse at $0, manifest per invocation. `serp` allows `resolve_goto_urls` and `device`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` frontmatter: setup (checkpoint) / pull / analysis / manual review, one skill with routes. The pattern a new blueprint copies.
- `.claude/skills/arch-research-keywords/subroutines/discovery/keyword-volume.md`: the existing producer of phrases and volumes (keyword-ideas, cut-ideas.ts, search-volume), with `max_cost_usd_per_call` in `data/settings.yaml`. Its output `phrases.yaml` maps head terms to pages and offices.
- `.claude/workspaces/website/blueprints/local-business-website.md` step "Write one `business-info` task per office": records already hold `facts/gbp-profiles.yaml` with `place_id` per office, and later re-reads use `place_id:<id>`.
- `.claude/hooks/validation/business-write-gate.ts` `resolveBusinessPhasePermission` / `decideBusinessWrite`: business writes open only in info-gathering, project-init, or as a skill's declared business output. `admin-add-business-records` is the create-only declared route.
- Prior real observations on this account: issues/chart/dataforseo-integration/forks/integration-shape.md P1-P6 (user_data, locations, serp with and without `resolve_goto_urls`, content-parsing, business-info by `cid:`), issues/chart/ia-revamp/forks/page-selection.md P22-P24 (serp, `resolve_goto_urls: true`, 48-61 s per task). Buffalo Exterminators `.spec/shared/dataforseo/business-info/` holds real answers: brand keyword answered 20000, one `cid:` keyword failed 40102.

## Forks

1. Shape under 7a. 1a one new blueprint `live-site-audit` plus one new skill with setup/pull/analysis routes and a manual review phase, copying technical-seo-audit's pattern; nothing new in the runner. 1b a subroutine on an existing skill and no blueprint (fails the seed's "select a blueprint"). 1c full discovery blueprint (7b). Lean 1a: the blueprint is the seed's asked outcome; 7a's "smallest" cuts what it re-derives, not the blueprint.
2. Where phrases and volumes come from. 2a reuse the project's `phrases.yaml` (head term per page and office, volumes already read); refuse loud when absent, naming arch-research-keywords. 2b the audit reruns keyword-ideas and search-volume itself (duplicates arch-research-keywords' cut rules; brings the null city-volume trap back). Lean 2a: removes two paid commands and the null-volume problem class.
3. Own-page content source. 3a `content-parsing` per sitemap page (observed P5; cents). 3b plain GET of the live HTML and a local heading extractor (free, new parsing code). 3c reuse a technical-seo-audit crawl export. Lean 3a.
4. SERP host identity. 4a the task builder always writes `resolve_goto_urls: true`, and rank reads resolved `domain`. 4b also refuse analysis when any organic `url` is a `google.com/goto` wrapper. Question: does 4b add a check 4a already makes impossible? Operators can hand-edit approved task files, so the builder alone does not catch it.
5. Device. Mobile was used in the seed; only the desktop default is observed on this account (P3, P4, P24). `device: mobile` cannot be observed at charting (no paid call). Either cut to the observed default or carry mobile unproven (refused by the proof rule).
6. GBP identity. 6a `place_id:` from `facts/gbp-profiles.yaml` (removes the share.google trap); `place_id:` keyword is unobserved on this account. 6b brand + city keyword (observed in Buffalo answers, can match the wrong listing). 6c `cid:` (observed P6, but one Buffalo `cid:` failed 40102).
7. Who decides fix items. Rank position and host match have one right answer (script). "Page misses a high-volume phrase" and "fact differs" are model choices under standing-design: inflected languages break literal phrase matches (Croatian "autoservis Zagreb" vs "autoservisu u Zagrebu"), and address or hours formats differ without differing. Scripts compute side-by-side evidence; the model writes each fix item with reason and source file; the record takes function checks only.
8. Business-record write-back. 8a out of scope: fix items about records name the record file, and the operator routes it through info-gathering or admin-add-business-records; the hook is untouched. 8b give the audit skill a declared business output (widens a create-only lane into edits). Lean 8a.

## Pitfalls

- P1 goto wrappers make every phrase "not ranking": fork 4.
- P2 null Ads volume at city level read as zero: removed by 2a, or under 2b by a rule that null is "no data", never low.
- P3 wrong GBP listing: fork 6, identity from records.
- P4 paid spend creep: each paid route behind a checkpoint approving task files and cap; fingerprint reuse makes a rerun $0 (existing).
- P5 `resolve_goto_urls` turnaround up to 260 s per task (docs, P4): `REQUEST_TIMEOUT_MS` is 300 s; 15 tasks at about 50 s each is about 13 minutes serial (`CONCURRENCY = 1`). Cost, stated.
- P6 a model choice judged by keyword match: fork 7.
- P7 fixtures with real client review text: business-info answers carry rating and counts; fixtures strip reviews and names per hard limit.

## Proofs

Reachable without a paid call: user_data, locations (free); serp desktop with `resolve_goto_urls` (P4, P24), content-parsing (P5), business-info by brand keyword (Buffalo answer) and `cid:` (P6). Not reachable: serp `device: mobile`, business-info `place_id:`. Leaf done-criteria run on recorded answers (5a): committed scrubbed fixtures built from real answers.

## Needs

None at charting beyond signposts N5 (a live run needs target site, listing, scope and cap approvals); no leaf done-criterion needs a live call.

## Split

One blueprint-plus-skill outcome. Task builder and analysis are one product; the blueprint file depends on the skill existing. One leaf, or two with blocked-by only if the blueprint can be checked alone.

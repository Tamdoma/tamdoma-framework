---
leaf: network-distinct-slugs
slot: A
phase: plan.synthesis
written: 2026-11-09
---

# Plan: network-distinct-slugs

Cross-site URL-slug exclusion in the shared draw preview, plus summed pool sizing at pool build. No repair for recorded networks; dr-v-wellness-2026-11 keeps repeated slugs and needs an operator re-plan (decision 3a, recorded in the pass-end line).

## Read-first

- `issues/open/network-distinct-slugs/network-distinct-slugs/brief.md`, `design.md` (binding decisions 1a/2a/3a, the kind-set clarification, F1/F2)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `GenerateInput`, `validateInput`, `needsFromCounts`, `buildPages` (the `slugs` IIFE at ~line 619, the `serviceCities` draw at ~line 631, `assertPoolSize` ~326)
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws` (peer loop ~819, `generateSitemap` call ~1026, exclusion accumulation ~1073), `peerDrawState` (~303), `previewFailure` (~258)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles` (~317), `runCheck` size gate (~895), `main` `POOL_COUNT_INSUFFICIENT` loop (~1085)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` preview consumption (~799), `checkDrift`, `preservedDilutors`, `collectSwaps` (criterion 6 consumers; read only, no edit expected)
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — `stage`, `cloneSites`, `preview`, `written`, criterion-3 pattern, contact-pair criterion-5 update-cycle pattern
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`, `writeSizedPools`, `pushCycle`, `publishAll`, `planError`, the about-identity-title describe (~about pool 3-slug test)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — `planQaNeeds` (~145), `buildOnceWith`, `check`, fixture `test/fixtures/observations-pools.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/00-network/pool-observations.json` and `appended-page-records-e2e.test.ts` `partnerSlugEntries` (about supply must reach the summed need)
- `learnings/LESSONS.md` 2026-09-28 (seed-fed blacklist: draw under the unfiltered pool, retry on collision — the same rule 1a's draw mechanics restate) and 2026-10-24 (staged pool bytes drift sibling draws: tests that rewrite pool files must stage fresh or restore)

## Interface and decisions

`GenerateInput` gains one optional field beside `excluded_record_ids`:

```ts
excluded_url_slugs?: { [kind in PageKind]?: readonly string[] };
retained_url_slugs?: { [kind in PageKind]?: readonly string[] };
```

- **D1** — Held set: `previewSiteDraws` keeps `heldUrlSlugs: Map<key, Set<string>>` accumulating in config order, scoped per page kind — the brief's "same page kind" — and, for `service_city`, per geography file key `service_city/<geoKey>` because neighborhood files are discovered and sized per geography. A re-planned site’s own recorded slugs are subtracted at draw time (F2). Sources: every recorded peer's `03-ia/sitemap.json` pages (via `PeerDrawState.urlSlugs` plus its `geo`), every affected site's recorded sitemap reserved before the draw loop (F1 repair, snapshot-first/artifact-second precedence), and each drawn site's pages plus appended pages after its draw. Only kinds in `URL_SLUG_POOL_KINDS` plus `service_city` contribute or consume.
- **D2** — `URL_SLUG_POOL_KINDS = ['service', 'about', 'blog_post']` defined once in `generate-sitemap.ts` and exported; `build-pools.ts` imports it for `expectedFiles`. Only these kinds' pool values become URL slugs verbatim. `service_city`'s slug-pool draw and `geo_cluster`'s are discarded (their URL slugs come from neighborhoods and geo scopes) so they stay out of the set; `service_city`'s held values are its drawn neighborhood names slugified.
- **D3** — Draw mechanics (binding): the draw runs exactly as today over the full pool, then each emitted pick that the held set contains is replaced by `drawWithoutReplacement` over `pool minus held minus already-picked` — `takenSlugs`/`takenCities` is seeded from the whole `picked`/`drawn` set so a held pick's replacement cannot land on a picked-but-not-yet-emitted value. Pool is never filtered before the draw (2026-09-28 lesson; design draw mechanics). The `slugs` IIFE applies the held-check only when `URL_SLUG_POOL_KINDS.has(entry.page_kind)` (the drawn values are discarded for other kinds); `serviceCities` applies it only on `service_city` entries, keyed on the neighborhood name against the recorded `page.slug`. Snapshot-covered sites additionally carry `retained_url_slugs` (ordered per kind, `page.city` for `service_city`): each drawn position emits the recorded slug verbatim, so a recorded page survives a replan even when exclusion would move the fresh pick.
- **D4** — Exhaustion and file naming: if `available` after removing held+picked is shorter than needed mid-map, `SLUG_POOL_TOO_SMALL` / `NEIGHBORHOOD_POOL_TOO_SMALL` with `attempted_path` added to details (the two existing `assertPoolSize` calls get `attempted_path` too). `site-draws.ts`'s sitemap catch extends the detail-append from `details.path` to `details.attempted_path`, so the preview failure names the file. `network-plan.ts`'s `failedDraw` throw sets the thrown error's message to `site_id + ': ' + failure.detail` when the detail already starts with the failure code, else `site_id + ': ' + code + ': ' + detail` — keeping `.code`/`.details` on the same error object — so the plan halt names the file and the code (criterion 3's "naming the file").
- **D5** — Validation: `validateInput` checks `excluded_url_slugs` and `retained_url_slugs` keys are `PageKind`s restricted to `URL_SLUG_POOL_KINDS` ∪ `{service_city}`, values arrays of strings; violations `INVALID_INPUT`.
- **D6** — Recorded-exemption (F2) plus retention: the exclusion set for site S is `heldUrlSlugs[kind] minus S's recorded slugs of that kind` (for `service_city`, `heldUrlSlugs[service_city/<geoKey>]` minus S's service_city slugs); `retained_url_slugs` carries S's recorded slugs ordered per kind so each drawn position emits the recorded value verbatim (for `service_city` the entry is `page.city`, the neighborhood name). S's own appended pages' slugs are added to `heldUrlSlugs` *after* its draw under the appended page's kind key. A re-planned site whose recorded slug a peer also holds keeps its slug; `checkDrift` sees identical bytes; `preservedDilutors`/`collectSwaps` apply normally. `network-plan.ts` needs no edit beyond D4's message.
- **D7** — Comparison key: for `service_city`, `slugify(neighborhoodName)` compared against the peer's recorded `page.slug`; for slug-pool kinds, pool values are already slugs so compare directly. One definition (`URL_SLUG_POOL_KINDS` + the service_city rule) used by both the draw and `build-pools.ts`.
- **D8** — `expectedFiles`: `slug`-pool entries whose `page_kind` is in `URL_SLUG_POOL_KINDS` and `neighborhoods` entries accumulate per-file with `current.need + need.count` (the `qa_questions` pattern), replacing `put`'s max. `service_city`, `geo_cluster`, `topic_cluster`, `question_detail`, record kinds and `name_topics` keep today's accumulation (their pool values never become URL slugs).
- **D9** — Fit path: `plannedFitSites`/`selectFitSites`/`previewFitInput` all read draws through `previewSiteDraws` (verified: `fit-helpers.ts` and `site-draws.ts` call it directly); no second exclusion path exists.
- **D10** — Doc surface: no SKILL.md or subroutine wording changes. `search-pools-citations.md` already documents summed sizing for shared pools; the design's exclusions say no instruction change. `audit-core.ts` `url_slug_jaccard` unchanged.

### Brief vs design

No disagreement; design's 2026-11-09 clarification narrows the summed set to URL-slug kinds (D2), and F2 adds the recorded-exemption (D6).

### Open questions in design, answered

- "The recorded peer source for held slugs": `peerDrawState` (it already loads each peer's `03-ia/sitemap.json`) extended with `urlSlugs`; plus per-site growth from drawn+appended pages (D1).
- "How a re-planned site's recorded picks are told apart from fresh picks": `recordedSitemap` is already loaded per site before `generateSitemap`; its slugs are subtracted from the exclusion set for that site (D6).
- "Confirm `plannedFitSites` and dilutor fit read draws through `previewSiteDraws`": confirmed (D9).

## File/criterion checklist

### Wave 1 — serial (shared boundary `generate-sitemap.ts` + `site-draws.ts`; also `build-pools.ts` `expectedFiles` is one function — same edit session)

- **U1 — `generate-sitemap.ts` + `site-draws.ts` exclusion and `build-pools.ts` summing.**
  Owns: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`GenerateInput.excluded_url_slugs`, `URL_SLUG_POOL_KINDS` export, `validateInput` check, `buildPages` replacement logic + `attempted_path` on the two existing asserts), `.claude/skills/_shared/scripts/site-draws.ts` (`PeerDrawState.urlSlugs`, `heldUrlSlugs` accumulation in the config-order loop, the `recordedSitemap` self-exemption, the `generateSitemap` call arg), `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`expectedFiles` summed accumulation for `slug` and `neighborhoods`, import of `URL_SLUG_POOL_KINDS` for the slug branch).
  Fixtures/test resources touched by the same unit's test commit (below).

### Wave 2 — tests (committed before product code per plan-issue; same wave only because every unit shares no path — actually serial, since the criterion tests in `site-draws-preview.test.ts` and `network-plan.test.ts` each stage the same temp roots, and per plan-issue tests land before code; implement-issue owns ordering)

Tests land first as one commit, then U1 code. The units below name the files and their staged resources:

- **T1 — `site-draws-preview.test.ts`** (temp root per `stage()`; pilot-trials snapshot):  - C1 real-size: `cloneSites(10)` + ledger `config_hash` rebind, then `preview` then `runPlan`; assert every (page_kind, slug) pair across the 10 written sitemaps is unique among URL-slug kinds, and preview entries equal written pages modulo the home retitle. Red at base when about pool has 22 slugs for 10 sites — wait: the fixture pool must be shrunk so the property bites. Stage: rewrite `pools/slug-pools/about/default.json` to exactly 10 entries (summed need) so the pass requires exclusion; then `cloneSites(10)`.
  - C3 both halves: (a) shrink `about/default` to 9 with `cloneSites(10)` → `preview` site-10 `status:'failed'` code `SLUG_POOL_TOO_SMALL`, `failure.detail` names `slug-pools/about/default.json`, `runPlan` throws the code. (b) `cloneSites(5)`, read site-1's service_city count `n` from a first preview, rewrite `neighborhoods/tucson-az.json` to `n` entries, re-preview: site-5 `failed` `NEIGHBORHOOD_POOL_TOO_SMALL` naming the file; sites after are `blocked`. Restores staging per 2026-10-24 lesson (each `stage()` recopies).
  - Criterion 2 byte-identical is already covered by existing criterion 1 (unchanged test stays green).
- **T2 — `network-plan.test.ts`** (temp root per `setupNetwork`):
  - Update `writeSizedPools` slug+neighborhood accumulation to summed (matching `expectedFiles`; keeps `count + 4` / `count + 2` slack).
  - Update the about-identity-title describe: pool to 10 slugs for the 10-site pass case (the #537 title guard still asserts distinct identity titles; add the slug-distinctness assertion) and add a second test shrinking to 9 expecting `runPlan` to halt `SLUG_POOL_TOO_SMALL` naming `about/default`.
  - C6: reuse the dilutor-fit criterion-5a pattern — stage the 4-site plumbing fixture, `runPlan`, `publishAll` all four, plant site-2's recorded `about` slug into site-1's sitemap (also update site-1's `dilutors.json`/`link-plan.json` entries so drift stays consistent — check `checkDrift`'s compare set first; if it diffs only staged bytes vs snapshot, the planted page lands in both staged and snapshot sides so the swap and drift stay consistent; worker verifies the exact compare during implementation), delete site-2's `03-ia/sitemap.json`, `pushCycle` with a `dilutor_refresh` on site-2's about page plus empty ideas for the other three, `runPlan` again. Assert: site-2's `about` page keeps the planted slug, the swap URL landed, sites 1/3/4 keep their recorded pages verbatim, and site-2's next fresh pick (or its emitted blog_post set) avoids peers' held slugs. No `PLAN_DRIFT`.
- **T3 — `build-pools.test.ts`** (fixture `observations-pools.json` + `config-pools.json`):
  - Resize fixture: `about/default` 1 → 3 entries, `neighborhoods` already sufficient (tucson-az 3 ≥ sum 3), check every other slug-pool file against summed need (`service/family_owned` 4 ≥ 4, `blog_post/family_owned` 4 ≥ 4, `service_city/family_owned` 3 ≥ 3 — but `service_city`'s slug file is never read; the summed need in `expectedFiles` applies only to `URL_SLUG_POOL_KINDS` and neighborhoods, so only `about` must grow; verify with a scratch expectedFiles run).
  - C4/C5 test A: rewrite the fixture's `about` entries to 2 (sum−1) in a temp clone, `build` → `POOL_COUNT_INSUFFICIENT` naming `about` with `have 2 need 3`; then `--check` on a built pool dir with `about` truncated to 2 → `FROZEN_POOLS_INVALID` `size 2 below need 3`.
  - C4 test B (neighborhoods summed): custom config 2× `partner_business` in Tucson; per-site service_city counts via the `planQaNeeds`-style cell probe; tucson neighborhoods supply = site-1's count → `POOL_COUNT_INSUFFICIENT` naming `neighborhoods tucson-az` `have c1 need c1+c2`. Red at base (max passes).
  - C4 test C (keep-max): custom config 2× `local_qa`; `topic_cluster/default` slug entries sized to the larger single-site need → build exits 0. Red only under a sum-everything `expectedFiles` (temp edit at planning).
- **T4 — `appended-page-records-e2e.test.ts` + fixture `pool-observations.json` (page-records)**: `partnerSlugEntries` `about` 4 → 5 (5 sites draw 1 each); `service_city` per-archetype supply already covers site-5's need (verify count via a scratch `requiredPoolCounts` on the cloned config; bump tucson-az neighborhoods if its service_city count exceeds 2).
- **T5 — e2e fixture `page-records/pool-observations.json`**: `about` already 5 = summed need 5; no resize. Verified in the scratch pass.

Shared test resources: the pilot-trials snapshot (T1, T2-C6 stage copies — serial per `stage()` reset), `observations-pools.json` (T3), `page-records` fixture (T4/T5). No live accounts, no paid runs, no env values (readiness `env_names: []`).

## Criterion → observation map

| # | Boundary | Before → after | Failure caught | Proof command | Size | Rerun trigger |
|---|----------|----------------|----------------|---------------|------|---------------|
| 1 | `previewSiteDraws` + `runPlan` over the staged 10-site plumbing clone | about pool = summed need (10), all sites draw | repeat URL slug across sites on a deployed network | `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` (new criterion test) | minutes | any edit to `site-draws.ts`, `generate-sitemap.ts`, mix tables, or the snapshot pools |
| 2 | same file, existing criterion 1 unchanged | baseline bytes identical | sequence-consumption drift (pre-filtered pool) | same file | minutes | same |
| 3 | same file, new criterion tests | pool one short of summed need in both pool families | repeat instead of halt; halt detail missing the file (base carries no `attempted_path`) | same file | minutes | same |
| 4 | `build-pools.ts` main + `--check` over cloned fixture observations | `about` at sum−1 | max-sizing regression; build passing a short pool | `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` | seconds | `expectedFiles`, fixture observations |
| 5 | same test (the sum−1 case is the #564 shape: under-summed about pool halts at build) | as above | #564 repeat | same | seconds | same |
| 6 | `network-plan.test.ts` update-cycle test | recorded repeats planted, one recorded sitemap removed, one swap recorded | a re-planned recorded page losing its slug; `PLAN_DRIFT`; pool-size halt on excluded-but-recorded values | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | minutes | `site-draws.ts`, `network-plan.ts`, `update-cycle.ts` |

`checks.cheap` (`bun run framework:verify:cheap`) runs as the leaf's cheap gate; the file-level bun tests above are the criterion proofs. No `merge_checks` beyond the brief.

## Condition checks per decision (red proofs at planning)

- **D3 draw mechanics / criterion 2**: violation = filtering the pool before the draw. Temporary edit: in `buildPages`, filter `pool`/`neighborhoods` by held before `drawWithoutReplacement`. Existing criterion-1 test goes red (baseline bytes differ). Case lives in the same process.
- **D6 recorded exemption / criterion 6**: violation = crude exclusion without self-recorded exemption. Temporary edit: pass `heldUrlSlugs` unadjusted. The T2-C6 test goes red (`PLAN_DRIFT` or a replaced slug on site-2). 
- **D1 held-set source / criterion 1**: violation = replacement drawing from `pool minus picked` only (held allowed). Temporary edit: drop `held` from the replacement candidate filter. T1's distinctness assertion goes red whenever a collision exists; with about pool = 10 for 10 sites at base the first site consumes exactly 10, site-2+ have 0 unheld available and the red run shows repeats where the implementation lets held through — deterministic at pool = summed need − 0 slack only if collisions occur, so use pool = 10 with 10 sites where the first site's `about` pick is guaranteed distinct (one pick each): force a collision by shrinking to 9? That halts instead. The discriminating red: keep pool = 10, 10 sites; base repeats are not guaranteed. Instead the red run uses the criterion-3 slug case minus the `attempted_path` detail (T1-C3a red at base on the missing `attempted_path` in `failure.detail`), plus D6-exemption red for T2-C6, plus the sum-everything red for T3. C1's distinctness at 10 sites needs a guaranteed base collision: plant it by making site-1's artifact sitemap record an `about` slug that equals one pool value site-2 will draw — determinism comes from staging a *post-plan* artifact (T1-C6 style update run): run plan, record site-2's about slug, overwrite site-1's about page slug in its artifact sitemap, open an update cycle on all four + 6 clones? Simpler deterministic form (chosen): T1 runs `cloneSites(10)` on the *update path* — stage, run plan once, then clone? Clones have no artifacts; update mode needs cycles. Cleanest deterministic C1: keep the fresh-path `cloneSites(10)` with about pool = 10; compute site order's about picks at base from a scratch run once at planning to confirm at least one collision exists (the #564 fixture history shows the 22-slug pool repeated; with 10 entries the chance a later site's `hashIndex` lands on a held value is high but must be confirmed empirically). Worker confirms at implementation by running the test at base once; if green by luck, shrink pool to 9 → guaranteed `SLUG_POOL_TOO_SMALL` at site-N where N = first collider — but that's the C3 shape. Fallback if no base collision at 10: use about pool = 2 (the literal #564 shape) and assert that after exclusion the run *halts* rather than repeats — which is C5 at draw. For a positive distinctness proof without relying on collision luck, assert the property holds *and* assert at least two sites drew *different* about slugs while site-1's about slug equals its pool pick — the discriminating red then needs a planted peer: the update-cycle variant (T2-C6) already proves peer-held exclusion deterministically via the planted `slug-pool-1`. So T1's fresh-run distinctness is the property check; the deterministic red for the held-set comes from T2-C6 and T1-C3a. This stays honest: plan records which case discriminates which decision.
- **D8 summed sizing / criterion 4**: violation = today's max-sizing. Temporary edit: none needed — the sum−1 `about` fixture is red at base (`have 2 need 1` passes at base, fails summed). Also the sum-everything temp edit makes the keep-max assertion red.
- **D7 comparison key / criterion 1 service_city**: violation = comparing raw names vs slugs (breaks only when names differ post-slugify; the fixture's names slugify cleanly). Traced reason this cannot break silently: `slugify` is idempotent on pool slugs and is the same function `rawSlug` uses, so key mismatch is impossible by construction; no separate case.
- **D5 validation**: malformed `excluded_url_slugs` is dead input (only caller is `previewSiteDraws` which builds it correctly); the validator is cheap defense, no red case beyond a unit-shape check folded into T1 (skip a dedicated test — traced: the only producer builds it from `Set<string>`).
- **Criterion 3 neighborhoods half**: red at base — `NEIGHBORHOOD_POOL_TOO_SMALL` already fires today but *without* `attempted_path`; the test asserting the file name in `failure.detail` is red at base (detail lacks the path; details carry `geography_key` only). Discriminates D4.

## Verification

- Per-criterion: `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`, `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`.
- Neighbor suites that consume the same fixtures: `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/` (page-records e2e), `bun test --isolate ./.claude/skills/arch-discover-providers/test/` (pool-parity, fixture-network-bookstore), `bun run test:satellite-network` (fixture-network pool build through `execPoolBuild`), `bun run test:satellite-network-plan`.
- Cheap gate: `bun run framework:verify:cheap`.
- Tests committed before product code; commits adding cases to existing test files carry `Test-Change` trailers (`test-files.ts` matches `test/` segments and `*.test.*`).

## Docs

No agent or human doc changes. `search-pools-citations.md` Procedure stays as written (design exclusion); `arch-discover-providers/SKILL.md` and `arch-plan-satellite-network/SKILL.md` unchanged; `audit-core.ts` unchanged.

## Non-goal recorded for the operator

dr-v-wellness-2026-11 keeps its repeated about slugs; the operator re-plans or hand-edits it (decision 3a). This line repeats in the completion broadcast.

## Implementation notes

- 2026-11-09, check.repair B, F1: reserve affected sites' recorded pool-drawn slugs before the first fresh draw, using the existing snapshot-first/artifact-second sitemap source. Brief criterion 1 requires newly drawn pages to exclude recorded peers, and criterion 6 requires recorded pages to retain their slugs even during an affected-site replan.

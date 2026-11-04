# Blind Map — Seat D (`recorded-plan-fit` / `recorded-fit`)

## Code Establishments

1. **What a recorded plan holds per page that fit needs (`slug`, `display_title`, `page_kind`, `subject`, dilutor `count`) and whether `count` is recoverable without a draw**
   - `FitPage` (`fitInput` in `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`) requires per page: `site_id`, `slug`, `display_title`, `page_kind`, optional `subject`, and `count`. `pagesHash` hashes `[{ site_id, pages: [{ slug, display_title, page_kind }] }]`.
   - Every recorded `<site_id>/03-ia/sitemap.json` (`Sitemap` / `SitemapPage` in `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, validated by `loadSitemap` in `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`) persists `site_id`, `seed` (`siteSeed(seedHash, site_id)`), and `pages[]` carrying `slug`, `display_title`, `page_kind`, and `subject` (for all record-backed kinds `article`, `topic_hub`, `topn_list`, `comparison`, plus appended `new_article` pages).
   - `boundFactsInput` (`.claude/skills/arch-discover-providers/scripts/topic-facts.ts`) derives `topic_pages` directly from `boundFitInput` by filtering `TOPIC_PAGE_KINDS.has(page.page_kind)` and reading `{ site_id, slug, display_title, page_kind, subject }`.
   - **Dilutor `count` is 100% recoverable without a pool draw** via two agreeing sources:
     1. Recorded `<site_id>/04-content/dilutors.json` (`DilutorsFile` in `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`) stores `pages: Array<{ slug: string; dilutors: DilutorEntry[] }>`, where `page.dilutors.length` is the exact drawn count for every planned page.
     2. The deterministic count formula in `previewSiteDraws` (`.claude/skills/_shared/scripts/site-draws.ts`) and `allocateDilutors` / `allocateEligibleDilutors` (`link-allocator.ts`) depends only on `page.slug`, `siteSeed(seedHash, site_id)` (also stored as `sitemap.seed`), and `config.dilutor_count_range`:
        `digestMod(page.slug + '|' + siteSeed(seedHash, site_id), range.max - range.min + 1) + range.min`
        (with `recordedFit.length` overriding for any pending `new_article` carrying `dilutor_fit` in `drip-proposal.json` via `readRecordedDilutorFits`).

2. **What marks a network as planned (`ledger`, `phase_log`, `sitemaps`) and how a partial plan shows**
   - `runInit` (`.claude/skills/arch-plan-satellite-network/scripts/init.ts`) writes `ledger.json` before `network-plan.ts` ever runs, initializing every site with `current_state: 'planned'` and appending `{ phase: 'network-init', site_id: null, status: 'completed' }` to `ledger.phase_log`. Therefore `site.current_state === 'planned'` does **not** distinguish an initialized-only network from a planned network.
   - `planSites` and `runPlan` (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`) stage 7 per-site artifacts in memory (`01-persona/persona.json`, `01-persona/persona-log.json`, `03-ia/sitemap.json`, `02-schema/schema.json`, `04-content/link-plan.json`, `04-content/dilutors.json`, `06-images/slot-plan.json`), write `<absPath>.plan-tmp` and rename to `<absPath>` across `config.sites` in Pass 2 Phase B, and then append `{ phase: 'network-plan', site_id: null, status: 'completed' }` to `ledger.phase_log` (or `status: 'failed'` on a draw/allocation halt).
   - How each state shows on disk across `config.sites`:
     - **Unplanned (fresh pre-plan)**: 0 configured sites have `<site_id>/03-ia/sitemap.json` (and 0 have `<site_id>/04-content/dilutors.json`), no `.plan-tmp` files exist, and `ledger.phase_log` has no `{ phase: 'network-plan', status: 'completed' }` entry.
     - **Planned (recorded plan)**: all configured sites in `config.sites` have a schema-valid `<site_id>/03-ia/sitemap.json` (via `loadSitemap`) and `<site_id>/04-content/dilutors.json`, no `.plan-tmp` file exists, and the latest `network-plan` entry in `ledger.phase_log` (when present) is not `status: 'failed'`.
     - **Partial plan**: `1 .. config.sites.length - 1` configured sites have `03-ia/sitemap.json`, or a site has `03-ia/sitemap.json` without `04-content/dilutors.json` (or vice versa), or any `.plan-tmp` file remains, or `ledger.phase_log` records a completed `network-plan` entry while any configured site lacks `03-ia/sitemap.json`.

3. **Whether the `network-research` citations step can add citations to a planned network without rebuilding or re-checking the other frozen pools**
   - Today it **cannot**: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` writes `00-network/pool-observations.json` and dispatches `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`, which runs `.claude/skills/arch-discover-providers/scripts/build-pools.ts` in build mode (`--observations`) and then `--check` (`.claude/skills/arch-discover-providers/SKILL.md` Steps 6–8).
   - Both modes in `build-pools.ts` unconditionally call `planSites(config, seedHash)` → `expectedFiles(outputDir, plans)` (sizing every pool against current `requiredPoolCounts` in `generate-sitemap.ts`) and `parityGate` → `previewSiteDraws`. On a planned network sized under older draw rules:
     - `--check` halts `FROZEN_POOLS_INVALID: qa-questions.json: size 52 below need 64` (at `checkMode`), and even if pool counts matched, `parityGate` halts `POOL_DRAWS_FAILED: site-9: QA_TOPIC_POOL_TOO_SMALL` in `previewSiteDraws`.
     - `--observations` halts `POOL_COUNT_INSUFFICIENT` on `pool-observations.json`, and if observations were padded, it would overwrite all `00-network/pools/**` files—violating `build-pools-file.md`'s own rule ("Frozen pools are never regenerated from a new draw because that would move planned slugs").

4. **Whether the swap's scarcity comes from the cap, the all-citing-pages intersection, or reserving every candidate in the tally**
   - The acute, inescapable scarcity in `#523` (and in `rebalance-dilutors.ts` whenever an over-cap URL sits on $\ge 7$ sites) comes from **reserving every candidate in `ctx.tally` before the next site**:
     - In `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`) and `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (`main`), each site computes `candidates` (all citation URLs eligible on its citing pages and currently under the 3-site cap), puts the **entire unfiltered `candidates` list** into `idea.candidate_urls`, and immediately executes `admitDilutorUrls(ctx.tally, siteId, candidates)`.
     - Although each `dilutor_refresh` idea will ultimately pick only **1** `dilutor_url` in `dilutor-choice`, `admitDilutorUrls` reserves **100% of `candidates`** on `siteId`.
     - Consequently, when a dead dilutor sits on 7 sites (`site-1, site-2, site-5, site-6, site-8, site-9, site-10` in `#523`), the first 3 sites (`site-1, site-2, site-5`) add themselves to `ctx.tally` for **every shared eligible URL in the citation pool**. By the 4th site (`site-6`), every shared URL has `ctx.tally.get(url).size === 3` (`DILUTOR_MAX_SITES_PER_URL`), so `canTakeDilutorUrl(ctx.tally, 'site-6', url)` returns `false` for all of them—even if 500 new eligible citations are added to `00-network/citations.json`.
   - By contrast, the all-citing-pages intersection (`citingSlugs.every(...)`) is a single-page check on pre-fit networks because `allocateDilutors` (`link-allocator.ts`) drew each URL at most once per site (`usedOnSite`), so `citingSlugs.length === 1` per site; and the 3-site cap (`DILUTOR_MAX_SITES_PER_URL = 3`) only requires $\lceil 7 / 3 \rceil = 3$ distinct replacement URLs across 7 sites once each site reserves a bounded slice instead of the whole pool.

---

## Q1: Recorded-Plan Pages Binding and Partial-Plan Guard

**Question**: For a network whose plan is already recorded, which pages does dilutor fit bind (`dilutor-fit.ts` `boundFitInput`, shared by `--preview`, `--freeze`, `--check` and `topic-facts.ts`), and what marks the plan as recorded so a partial plan cannot pass as one?

### 1. Pick, Reason, and Cost
- **Pick**:
  1. **Bind recorded `03-ia/sitemap.json` pages when planned**: In `boundFitInput` (`.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`, which also feeds `boundFactsInput` in `topic-facts.ts`), detect whether the network plan is recorded across `config.sites`. When recorded, load each site's `<site_id>/03-ia/sitemap.json` via `loadSitemap` (`sitemap-contract.ts`) in `config.sites` order instead of calling `previewSiteDraws`. If an update cycle is open (`affectedSites !== null`), pass each affected site's loaded sitemap through `appendUpdatePages` (`site-draws.ts`) so pending `new_article` ideas are included alongside recorded pages. Recover each page's dilutor `count` without a draw: use `recordedFit.length` for any pending `new_article` with a bound `dilutor_fit` in `drip-proposal.json`, otherwise the page's recorded `dilutors.length` from `<site_id>/04-content/dilutors.json` (which matches `digestMod(page.slug + '|' + siteSeed(seedHash, site.site_id), range.max - range.min + 1) + range.min`).
  2. **Recorded-plan marker and partial-plan refusal**: Classify plan state across `config.sites` by checking `<site_id>/03-ia/sitemap.json`, `<site_id>/04-content/dilutors.json`, `.plan-tmp` staging files, and `ledger.phase_log`:
     - **Unplanned**: 0 sites have `03-ia/sitemap.json`, 0 sites have `04-content/dilutors.json`, no `.plan-tmp` files exist, and `ledger.phase_log` has no `{ phase: 'network-plan', status: 'completed' }` entry → run `previewSiteDraws`.
     - **Planned (recorded)**: all `config.sites` have valid `03-ia/sitemap.json` and `04-content/dilutors.json`, no `.plan-tmp` files exist, and the last `network-plan` entry in `ledger.phase_log` (if any) is not `status: 'failed'` → bind recorded sitemaps.
     - **Partial / inconsistent**: any other combination (`1 .. N-1` sitemaps present, sitemap without `dilutors.json` or vice versa, leftover `.plan-tmp` file, or a completed `network-plan` ledger entry with missing sitemaps) → halt `DILUTOR_FIT_PREVIEW_FAILED` naming the missing/partial site artifacts.
- **Reason**:
  - `loadSwapContext` in `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (shared by `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts`) already computes `pagesHash` from on-disk `03-ia/sitemap.json`. Making `boundFitInput` read the same `03-ia/sitemap.json` files unifies the producer (`dilutor-fit.ts`) and consumer (`dilutor-opener.ts`) on one source of truth, eliminating both the `QA_TOPIC_POOL_TOO_SMALL` redraw failure on pre-#462 networks (#510) and the `home` `display_title` mismatch (`'Home'` in `previewSiteDraws` vs `persona.business_name` in post-2026-10-21 `03-ia/sitemap.json` vs `'Home'` in pre-2026-10-21 `03-ia/sitemap.json` on #510 and #523).
  - Checking all `config.sites` for `03-ia/sitemap.json` + `04-content/dilutors.json` (while rejecting `.plan-tmp` and ledger mismatches) catches a mid-rename crash in `network-plan.ts` Pass 2 Phase B while remaining compatible with sandbox tests that stage sitemaps with `phase_log: []`.
- **Cost**:
  - ~45 lines in `dilutor-fit.ts` (or a shared helper in `site-draws.ts` / `dilutor-contract.ts`) plus 1 line in `network-plan.ts` (`assertFitCurrent` accepting `pagesHash(driftPreview)` when re-planning an already-planned network, as in `arch-plan-satellite-network/test/dilutor-fit.test.ts`).

### 2. Rejected Options
- **Rejected 1A: Keep calling `previewSiteDraws` in `boundFitInput`, and change `previewSiteDraws` to load existing `01-persona/persona.json` and `03-ia/sitemap.json` whenever they exist on disk (even when `affectedSites === null` or when a site is in `affectedSites`).**
  - *Reason*: `network-plan.ts` (`runPlan`) calls `previewSiteDraws` and then runs `checkDrift(options.artifactRoot, driftPreview, ...)` to verify that a fresh draw matches existing on-disk files on re-runs and update runs. If `previewSiteDraws` always echoed on-disk `sitemap.json` back to `network-plan.ts`, `checkDrift` in `network-plan.ts` would compare on-disk files against themselves, silently disabling `PLAN_DRIFT` detection.
- **Rejected 1B: Gate recorded-plan detection solely on `site.current_state === 'planned'` in `ledger.json`.**
  - *Reason*: `runInit` (`init.ts`) sets `current_state: 'planned'` for every site before `network-plan.ts` has run; using `current_state === 'planned'` would misclassify every freshly initialized, unplanned network as already planned and fail on missing `03-ia/sitemap.json`.
- **Rejected 1C: Gate recorded-plan detection solely on `ledger.phase_log` containing `phase: 'network-plan', status: 'completed'`.**
  - *Reason*: In unit/sandbox tests (`predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts`), staged planned networks initialize `ledger.phase_log` as `[]` while writing `03-ia/sitemap.json` and `04-content/dilutors.json` for every site. Requiring `phase_log` alone would break staged test networks, whereas requiring all `config.sites` to have `03-ia/sitemap.json` + `04-content/dilutors.json` (and no `status: 'failed'` `network-plan` entry or `.plan-tmp` file) works in both production and staged tests.

### 3. Evidence
- `[measured]` `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`boundFitInput`) — always calls `previewSiteDraws(configRaw, artifactRoot, seedHash, affected, ledger, ledgerPath)`, which redraws every site when `affected === null` (2026-11-02).
- `[measured]` `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (`loadSwapContext`) — loads `<site_id>/03-ia/sitemap.json` via `loadSitemap` and passes `pagesHash(sitemapInputs)` to `assertFitCurrent` (2026-11-02).
- `[measured]` `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`runPlan`, `planSites`) — `assertFitCurrent` hashes `preview.sites` (where `home.display_title` is `'Home'`), then lines 933–940 rewrite `home.display_title` to `personaDoc.business_name` in `03-ia/sitemap.json` before renaming `.plan-tmp` files and appending `phase: 'network-plan', status: 'completed'` to `ledger.phase_log` (2026-11-02).
- `[measured]` `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`runInit`) — initializes every site in `ledger.json` with `current_state: 'planned'` during `network-init` prior to planning (2026-11-02).

### 4. Pitfalls and What Removes Each
- **Pitfall 1 (`home.display_title` divergence between pre-plan freeze and post-plan `loadSwapContext`)**: Since commit `df769aaf2d` (2026-10-21), `network-plan.ts` rewrites `home.display_title` from `'Home'` to `persona.business_name` when writing `03-ia/sitemap.json`, AFTER checking `assertFitCurrent` against `preview.sites` (`'Home'`). Conversely, pre-2026-10-21 networks (`#510`, `#523`) have `'Home'` in `03-ia/sitemap.json`.
  - *What removes it*: Having `boundFitInput` read `03-ia/sitemap.json` on planned networks matches `loadSwapContext` on both pre-2026-10-21 (`'Home'`) and post-2026-10-21 (`business_name`) planned networks; and in `network-plan.ts` (`runPlan`), allowing `assertFitCurrent` to accept `pagesHash(driftPreview)` when all sitemaps are already recorded on disk keeps re-runs (`arch-plan-satellite-network/test/dilutor-fit.test.ts`: `a repeated finalize judgment changes the recorded fresh-plan input identity`) aligned.
- **Pitfall 2 (Open update cycle with pending `new_article` ideas)**: If `dilutor-fit.ts` or `topic-facts.ts` runs during an open update cycle that adds a `new_article`, reading raw `03-ia/sitemap.json` alone would omit the pending `new_article` page because `03-ia/sitemap.json` is not updated until `network-plan.ts` runs.
  - *What removes it*: Calling exported `appendUpdatePages(sitemap.pages, site.site_id, ledger, controlRoot, recordedFits)` (`site-draws.ts`) on loaded sitemaps when `affectedSites !== null` includes pending `new_article` pages while leaving `dilutor_refresh` cycles untouched.

### 5. Unasked Peer Question
- **Why does `network-plan.ts` mutate `home.display_title` to `persona.business_name` after `assertFitCurrent` instead of `previewSiteDraws` setting it (or `loadSwapContext` normalizing it), given that every freshly planned network immediately becomes `DILUTOR_FIT_STALE (pages)` to `predeploy-dilutor-swap.ts` the instant `network-plan.ts` writes `03-ia/sitemap.json`?**

---

## Q2: Refreshing Citations on a Planned Network

**Question**: When the remedy needs new citations (runbook `rebalance_dilutors` paragraph: "widen fit first ... with its network-research citations step first when the citation pool is short"), how do citations get refreshed on a planned network whose frozen pools were sized under older draw rules (`build-pools.ts` rebuilds every pool and checks each against `requiredPoolCounts`, then runs `parityGate` over `previewSiteDraws`)?

### 1. Pick, Reason, and Cost
- **Pick**: Make `.claude/skills/arch-discover-providers/scripts/build-pools.ts` automatically plan-aware using the same recorded-plan check as `boundFitInput`:
  1. **In build mode (`--observations`) on a recorded plan**: Validate and write **only** `00-network/citations.json` (running `assertCitationsAccepted(observations.citations, ...)` and `assertPoolsSmellClean([citationsOutPath])`), leaving `00-network/pools/**` untouched on disk and skipping `planSites` / `expectedFiles` pool-count checks for already-consumed anatomy/persona/QA pools.
  2. **In `--check` mode on a recorded plan**: Check `00-network/citations.json` (existence, `checkPoolFile` against `minCitations`, and `assertPoolsSmellClean([citationsFile.path])`) while skipping `expectedFiles` size re-checks on `00-network/pools/**`.
  3. **In `parityGate` (shared by build and `--check`) on a recorded plan**: Do not call `previewSiteDraws` to redraw sitemaps/personas from `00-network/pools/**`; instead, construct the site page inputs from the recorded `03-ia/sitemap.json` files (plus `appendUpdatePages` if an update cycle is open, exactly as `boundFitInput` does) and run `evidenceVerdict` and `factsVerdict` against those recorded pages.
  4. **In `.claude/skills/arch-discover-providers/SKILL.md` (`## Input Rules`)**: Clarify that when a recorded plan exists and citations are being refreshed, Steps 6–8 (`search-pools-citations.md` → `build-pools-file.md` → `dilutor-fit.md`) run without regenerating `00-network/pools/**`.
- **Reason**:
  - Directly enforces `build-pools-file.md`'s stated invariant ("Frozen pools are never regenerated from a new draw because that would move planned slugs") in code rather than only in prose.
  - Removes both false refusals on legacy planned networks (`FROZEN_POOLS_INVALID` on `qa-questions.json` / `qa-topics.json` and `POOL_DRAWS_FAILED: QA_TOPIC_POOL_TOO_SMALL` in `parityGate`) without introducing a new CLI flag or duplicate workflow branch. Every existing caller (`SKILL.md` Steps 1, 7, 8 and `runbook.md` `rebalance_dilutors`) continues to invoke `build-pools.ts --observations` and `build-pools.ts --check` unchanged.
- **Cost**:
  - ~40 lines in `build-pools.ts` (`main`, `checkMode`, `parityGate`) + 1 sentence in `.claude/skills/arch-discover-providers/SKILL.md`, plus tests in `arch-discover-providers/test/pool-parity.test.ts`.

### 2. Rejected Options
- **Rejected 2A: Add a `--citations-only` CLI flag to `build-pools.ts` and require callers to pass it during post-plan repair.**
  - *Reason*: Adds a duplicate command path while leaving `build-pools.ts --check` (which `arch-discover-providers/SKILL.md` runs unconditionally in Step 1 and Step 8) broken on planned networks whose frozen pools were sized under older draw rules.
- **Rejected 2B: Require `network-research` to top up `qa_questions` and `qa_topics` in `pool-observations.json` and rebuild all `00-network/pools/**` files.**
  - *Reason*: Rewriting `00-network/pools/**` after planning violates `build-pools-file.md` and `learnings/history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md`; changing frozen pool contents causes `network-plan.ts` `checkDrift` to halt with `PLAN_DRIFT` against recorded `03-ia/sitemap.json`.
- **Rejected 2C: Have the agent edit `00-network/citations.json` directly instead of running `build-pools.ts`.**
  - *Reason*: Bypasses `assertCitationsAccepted` (domain exclusions against client/competitors/providers/satellites, HTTP status 200 check, `authority_type` validation, duplicate URL refusal, `minCitations` floor) and `assertPoolsSmellClean`, and still fails `build-pools.ts --check` in Step 8.

### 3. Evidence
- `[measured]` `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`checkMode`, `parityGate`, `main`) — `checkMode` checks every file in `expectedFiles(outputDir, plans)` against current `requiredPoolCounts` (halting `FROZEN_POOLS_INVALID`), `main` rebuilds and overwrites every pool file in `00-network/pools/**`, and `parityGate` calls `previewSiteDraws` (halting `POOL_DRAWS_FAILED`) (2026-11-02).
- `[measured]` `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` (`## Invariants`) — states: "Frozen pools are never regenerated from a new draw because that would move planned slugs" (2026-11-02).
- `[measured]` `.claude/skills/arch-discover-providers/SKILL.md` (`## Input Rules`, `## Process`) — Step 1 and Step 8 run `build-pools.ts --check`; Step 6 (`search-pools-citations.md`) feeds Step 7 (`build-pools-file.md`) (2026-11-02).

### 4. Pitfalls and What Removes Each
- **Pitfall 1 (Partial plan misdetected as recorded plan in `build-pools.ts`)**: If `build-pools.ts` treated a partial plan as recorded, it could skip building `00-network/pools/**` on a half-planned network.
  - *What removes it*: Reusing Q1's exact 3-state detector (`unplanned` / `planned` / `partial` halt) so `build-pools.ts` only enters the recorded-plan path when all `config.sites` have valid `03-ia/sitemap.json` and `04-content/dilutors.json`.
- **Pitfall 2 (`topic-facts.json` staleness when `citations.json` is left untouched vs modified)**: `boundFactsInput` (`topic-facts.ts`) binds `pages_sha256` and `captures_sha256`, NOT `citations_sha256`. Adding citations to `citations.json` does not invalidate `topic-facts.json`, whereas changing `pages_sha256` (from `previewSiteDraws` to recorded `03-ia/sitemap.json` on post-2026-10-21 networks) would report `STALE topic-facts.json (pages)` in `factsVerdict` if `topic-facts.json` was frozen against `'Home'`.
  - *What removes it*: On pre-2026-10-21 networks (`#510`, `#523`), `topic-facts.pages_sha256` covers only `TOPIC_PAGE_KINDS` (`home` is excluded from `TOPIC_PAGE_KINDS` in `topic-facts.ts` line 25!), and `topicPagesHash` hashes only `topic_pages` (`article`, `topic_hub`, `topn_list`, `comparison`, `service_detail`, `category_page`, `blog_post`). Because recorded `03-ia/sitemap.json` holds the exact drawn topic pages that `topic-facts.json` was frozen against, `topicPagesHash` from recorded `03-ia/sitemap.json` matches existing `00-network/topic-facts.json` without needing to re-run `topic-facts.ts`!

### 5. Unasked Peer Question
- **When an update cycle later runs `network-plan.ts` (`runPlan` with `affectedSites !== null`, e.g., to append a `new_article` on `site-8` of a pre-#462 network), `previewSiteDraws` still redraws `affectedSites` from `00-network/pools/**` and will halt `QA_TOPIC_POOL_TOO_SMALL`; should `previewSiteDraws` also load existing base sitemaps for `affectedSites` when `03-ia/sitemap.json` is already on disk?**

---

## Q3: Predeploy Swap and Rebalance Candidate Scarcity

**Question**: When a dead dilutor on a never-deployed network still has no replacement after fit is widened (`predeploy-dilutor-swap.ts` `main`: one URL eligible on every citing page, not already linked, under the 3-site cap, every candidate reserved in the tally before the next site), what does the swap do?

### 1. Pick, Reason, and Cost
- **Pick**: Fix the false-scarcity bug in candidate reservation shared by `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` and `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (extracting a shared selector into `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`):
  1. **Rank takeable candidates least-used first**: For each site needing a swap, filter `ctx.citationUrls` by the existing rules (`url !== failedUrl`, `!existingUrls.has(url)`, `canTakeDilutorUrl(ctx.tally, siteId, url)`, and `citingSlugs.every((slug) => eligibleFor(ctx.eligibility, siteId, slug)?.has(url) === true)`), then sort takeable URLs by ascending carrier count in `ctx.tally` (`ctx.tally.get(url)?.size ?? 0`, preferring URLs already carried on `siteId` if any, then 0-carrier, 1-carrier, 2-carrier URLs) with a deterministic tie-break (`hashOrder` seeded by `siteId + '|' + failedUrl`).
  2. **Bound `candidate_urls` before `admitDilutorUrls`**: Slice the ranked list to a small per-idea budget `k` before recording `candidate_urls` and calling `admitDilutorUrls(ctx.tally, siteId, selectedCandidates)`—specifically, cap `k` so a single site cannot lock out the remaining sites in the loop (e.g., `k = Math.min(3, Math.max(1, Math.floor((takeableSlotCapacity) / remainingSiteReplacements)))`, or simply `k = 1` when remaining takeable capacity across `remainingSiteReplacements` is tight and up to `3` when headroom permits).
  3. **Keep `PREDEPLOY_NO_CANDIDATES` / `REBALANCE_NO_CANDIDATES` halt on true zero-candidate exhaustion**, enriched to report how many eligible URLs on the citing pages were skipped because of the 3-site cap (`at_cap`) vs already on the site (`on_site`) vs ineligible (`ineligible`), matching `allocateEligibleDilutors`'s diagnostic clarity.
- **Reason**:
  - **Proves why widening fit alone fails today**: In `predeploy-dilutor-swap.ts` line 76 (`admitDilutorUrls(ctx.tally, siteId, candidates)`) and `rebalance-dilutors.ts` line 127, passing the **entire** `candidates` array into `admitDilutorUrls` reserves *every* eligible URL in the citation pool for each of the first 3 citing sites (`site-1, site-2, site-5` in `#523`). By the 4th citing site (`site-6`), every shared eligible URL in `citations.json` has `tally.size === 3` and is rejected by `canTakeDilutorUrl`—even if 500 eligible citations are added!
  - Bounding `candidate_urls` per idea to a small least-used slice means 7 citing sites reserve at most $7 \times k$ site-slots (needing as few as $\lceil 7 / 3 \rceil = 3$ eligible URLs when $k = 1$), while preserving `dilutor-overlap` locked decisions K2 and K7 (`projectedDilutorTally` still reserves every URL in `idea.candidate_urls` so parallel `dilutor-choice` units cannot collide and breach `DILUTOR_SITE_OVERLAP`).
  - Consolidating the candidate filter + rank + slice into `dilutor-opener.ts` removes duplicate logic between `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts`.
- **Cost**:
  - ~35 lines in `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`, replacing duplicate loops in `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts`, plus unit tests in `predeploy-dilutor-swap.test.ts` and `rebalance-dilutors.test.ts` covering a dead/over-cap URL across 7 sites.

### 2. Rejected Options
- **Rejected 3A: Keep reserving the full `candidates` array in `ctx.tally` and rely solely on widening fit / adding citations.**
  - *Reason*: Mathematically impossible when $\ge 4$ sites share the same eligible pool (such as `#523`, where `endocrine.org` sits on 7 sites, or `rebalance-dilutors.ts` when a URL sits on $\ge 7$ sites so $\ge 4$ sites must swap). Any citation marked eligible for all 7 sites is reserved by the first 3 sites in `admitDilutorUrls(ctx.tally, siteId, candidates)` and hits `DILUTOR_MAX_SITES_PER_URL = 3` before the 4th site is reached, regardless of pool size.
- **Rejected 3B: Stop calling `admitDilutorUrls(ctx.tally, siteId, ...)` in the opener (only count applied outcomes after `dilutor-choice`).**
  - *Reason*: Violates `dilutor-overlap` K2/K7 (`projectedDilutorTally` in `dilutor-contract.ts`). Because `dilutor-choice` units for all sites in an open cycle run in parallel before `update-units.ts` records outcomes, unreserved `candidate_urls` let parallel workers choose the same replacement URL on $>3$ sites, causing `verify-network.ts` to halt with `DILUTOR_SITE_OVERLAP`.
- **Rejected 3C: Drop/unlink the dead dilutor from the citing pages when no candidate is available.**
  - *Reason*: `.claude/skills/write-network-link-plan/dilutors.schema.json` enforces `minItems: 1` per page and `dilutor_count_range` is enforced by `prepare-briefs.ts` and `content-weaver-contract.ts`; moreover, `assemble-page.ts --refresh` performs URL substitution on existing Markdown links (`swapContexts`) and cannot rewrite prose sentences to remove an inline `[anchor](url)` without invalidating `anchor_judgments`, `claim_bindings`, and `body_sha256`.
- **Rejected 3D: Bypass the 3-site cap (`DILUTOR_MAX_SITES_PER_URL = 3`) in `predeploy-dilutor-swap.ts`.**
  - *Reason*: `verify-network.ts` (`checkNetwork` / `DILUTOR_SITE_OVERLAP`) unconditionally refuses any dilutor URL appearing on $>3$ sites.

### 3. Evidence
- `[measured]` `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`, lines 50–77) — computes `candidates = ctx.citationUrls.filter(...)` and calls `admitDilutorUrls(ctx.tally, siteId, candidates)` with the entire unfiltered `candidates` list (2026-11-02).
- `[measured]` `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` (`main`, lines 101–128) — identical unfiltered `admitDilutorUrls(ctx.tally, siteId, candidates)` call (2026-11-02).
- `[measured]` `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` (`projectedDilutorTally`, `admitDilutorUrls`, `canTakeDilutorUrl`) — reserves every URL in `entry.idea.candidate_urls` toward `DILUTOR_MAX_SITES_PER_URL = 3` (2026-11-02).
- `[measured]` `issues/chart/recorded-plan-fit/INTAKE.md` (`#523`) — `https://www.endocrine.org/patient-engagement/endocrine-library/menopause` was drawn on 7 sites (`site-1, site-2, site-5, site-6, site-8, site-9, site-10`); `site-1, site-2, site-5` reserve all shared eligible URLs, starving `site-6, site-8, site-9, site-10` (2026-11-02).

### 4. Pitfalls and What Removes Each
- **Pitfall 1 (Greedy reservation within a multi-site loop when `k > 1` exhausts remaining capacity for later sites)**: Even with a fixed slice size like `k = 3`, if 7 sites each reserve 3 URLs (21 site-slots) when only 4 eligible URLs (12 site-slots) exist, the first 4 sites consume all 12 slots and the 5th site gets 0.
  - *What removes it*: Computing remaining takeable slot capacity across remaining sites in the loop (or allocating 1 primary candidate per site in pass 1 and only adding up to 2 extra candidates per site in pass 2 from leftover takeable capacity). A two-pass allocation over the citing sites guarantees that **every** citing site gets at least 1 reserved candidate whenever total takeable slot capacity $\ge$ citing site count, while still giving `dilutor-choice` up to 3 candidates when headroom exists!
- **Pitfall 2 (Order bias across sites when tie-breaking equal-tally URLs)**: Sorting only by `ctx.citationUrls` index would hand the same URLs to the first 3 sites.
  - *What removes it*: Sorting primarily by ascending `ctx.tally.get(url)?.size ?? 0` (so 0-carrier and 1-carrier URLs are preferred over 2-carrier URLs) and tie-breaking with `hashOrder` seeded by `siteId + '|' + failedUrl`.

### 5. Unasked Peer Question
- **Why do `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts` duplicate the candidate filtering and tally reservation loop instead of calling a single two-pass candidate allocator in `dilutor-opener.ts`?**

---

## Q4: Pre-#462 Shared-QA Stock Scope (#510)

**Question**: Does this chart change the pre-#462 shared-QA stock itself (#510's shared `topic_cluster` and `question_detail` slugs across `local_qa` sites), or only the repair route?

### 1. Pick, Reason, and Cost
- **Pick**: Change **only the repair route** (Q1–Q3) and **leave the recorded pre-#462 shared-QA `03-ia/sitemap.json` stock in place** on already-planned networks. State explicitly in the chart resolution that `#510`'s recorded `site-8`, `site-9`, and `site-10` sitemaps in `apollo-house-nyc-2026-q4` remain as planned (legacy exception per `2026-10-29-drift-locked-plan-values-fix-at-consumer.md`).
- **Reason**:
  - In `apollo-house-nyc-2026-q4` (#510, planned 2026-10-16 before `#462` added cross-site `excluded_qa` accumulation in `site-draws.ts`), `03-ia/sitemap.json`, `04-content/link-plan.json`, `04-content/dilutors.json`, `00-network/topic-facts.json`, `00-network/dilutor-eligibility.json`, page briefs, and woven `page.md` / `weave-manifest.json` files are all drift-locked to the recorded `topic_cluster` and `question_detail` slugs.
  - Under `learnings/history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md` and `learnings/history/2026-10-29-veto-recovery-illegal-after-advance.md`, drift-locked plan values cannot be remediated by re-running the planner after downstream phases have advanced.
  - Nothing refills this stock: `#462` (`excluded_qa` in `site-draws.ts`) already enforces disjoint QA topics and questions on every new plan, and no downstream gate in `verify-network.ts` refuses shared QA slugs across `local_qa` sites.
- **Cost**:
  - Zero code cost beyond Q1–Q3; one explicit scope note on `#510` when closing the seed.

### 2. Rejected Options
- **Rejected 4A: Expand `qa-topics.json` and `qa-questions.json` on `apollo-house-nyc-2026-q4` and re-plan `site-8`, `site-9`, and `site-10` to replace their shared QA slugs.**
  - *Reason*: Violates `2026-10-29-drift-locked-plan-values-fix-at-consumer.md` and `2026-10-29-veto-recovery-illegal-after-advance.md`; `network-plan.ts` `checkDrift` halts with `PLAN_DRIFT` if recorded slugs change, and wiping/rewriting `site-8..10` would destroy woven pages, briefs, link plans, and review evidence.
- **Rejected 4B: Add a post-plan migration script to rename shared `topic_cluster` and `question_detail` slugs in-place across sitemaps, link plans, briefs, and woven pages.**
  - *Reason*: High-risk surgery across 7+ bound artifact types (`sitemap.json`, `schema.json`, `link-plan.json`, `dilutors.json`, `topic-facts.json`, `dilutor-eligibility.json`, `page.md`, `weave-manifest.json`, internal links in prose) for a finite legacy stock of networks planned before 2026-10-18.

### 3. Evidence
- `[measured]` `issues/seeds/510-a-network-planned-before-the-462.md` — documents that `apollo-house-nyc-2026-q4` was planned 2026-10-16 before `#462` (2026-10-18) and reached `verify-network.ts` with all 10 sites woven before `DILUTOR_SITE_OVERLAP` triggered `rebalance-dilutors.ts` (2026-11-02).
- `[measured]` `learnings/history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md` — establishes: "Drift-locked plan values cannot be remediated by re-running the planner; fix at the consumer or carry as legacy exception" (2026-11-02).
- `[measured]` `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`checkDrift`) — halts `PLAN_DRIFT` if any recorded sitemap page slug or `display_title` changes (2026-11-02).
- `[measured]` `issues/chart/satellite-walk-unblock/forks/scope-split.md` — grouped `#510` and `#523` into `recorded-plan-fit` specifically to unblock the recorded-plan fit/swap repair route (2026-11-02).

### 4. Pitfalls and What Removes Each
- **Pitfall 1 (Future update cycle on a pre-#462 `local_qa` site triggering `previewSiteDraws` redraw)**: If `apollo-house-nyc-2026-q4` is later deployed and opens a post-deploy update cycle (`write-satellite-publish-cadence`) that includes `site-8`, `site-9`, or `site-10` in `affectedSites`, `network-plan.ts` calls `previewSiteDraws` (`site-draws.ts` line 661), which currently only loads on-disk `sitemap.json` for `!affectedSites.has(site.site_id)` and redraws `affectedSites` from `00-network/pools/**`—which would halt `QA_TOPIC_POOL_TOO_SMALL` on `site-8..10`.
  - *What removes it*: During an update run (`affectedSites !== null`), if `<site_id>/01-persona/persona.json` and `<site_id>/03-ia/sitemap.json` already exist on disk for an affected site, `previewSiteDraws` can load the recorded base persona and sitemap from disk and apply `appendUpdatePages` on top (instead of redrawing base pages from `00-network/pools/**`), which also satisfies `pool-parity.test.ts` and prevents post-deploy update cycles on pre-#462 networks from crashing.

### 5. Unasked Peer Question
- **Should `previewSiteDraws` during an open update cycle (`affectedSites !== null`) also read the recorded base `01-persona/persona.json` and `03-ia/sitemap.json` for `affectedSites` before calling `appendUpdatePages`, so post-deploy `new_article` updates on pre-#462 `local_qa` sites don't hit `QA_TOPIC_POOL_TOO_SMALL` later?**

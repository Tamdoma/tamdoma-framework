# Territory Map: ranked-opening-run (Seat D)

## Systems Lens (Stock, Flows, Broken Loop)
- **Stock**: Upstream per-city earned `ranking.order` in `00-network/providers.json` (`buildProviders` in `build-providers.ts`, default 12+ providers per review city) and downstream `<ol>` runs printed across `topn_list` pages (and `comparison` tables). In `dr-v-wellness-2026-11`, three review cities share the top four providers with the client at rank 1.
- **Flows**: `planSitePlacements` (`network-plan.ts`) assigns `site_placement: 'rank'` and one `rank_topn_slug` to every `review_or_comparison` site; `briefJson` (`prepare-briefs.ts`) emits full `provider_context` and `planned_topn_slug` with no window assignment; unit writers follow `page-kind-topn_list.md` in isolation; `assemble-page.ts`, `verify-network.ts`, and `evaluateClientLinkPlan` (`link-payload-core.ts`) validate output.
- **Broken Loops**: (1) *Rule forcing sameness on `planned_topn_slug`*: `assemble-page.ts` requires a contiguous `ranking.order` slice AND `ranked_list_excludes_client` (`clientRank` inside `[start, start + items.length)`). When `clientRank === 1`, any contiguous slice containing rank 1 mathematically forces `start = 1`, so every review site's `planned_topn_slug` prints `1. Client, 2. Second, ...`. (2) *Uncoordinated writer default*: #544 permitted windows but no producer assigns them, so isolated writers default to `start = 1`, and `verify-network.ts` (`checkPage`) never calls `rankedListItems` despite listing `ranked_list_*` in `REPAIR_CODE_SUBROUTINE`.

## 1. Material Forks
- **Fork 1: Breaking the rank-1 opening lock on `planned_topn_slug` when `clientRank === 1` across shared-head cities (never reordering earned ranks)**
  - **1a (Pick) — Scope `<ol>` client inclusion to windows covering `clientRank`; allow `client_link` in methodology/intro prose when the assigned window starts past `clientRank`**:
    - *Reason*: `page-kind-topn_list.md` already requires a methodology note naming `ranking.label` and the client's evidence (`assertMethodologyNote`), and `assertPageLinks` (`content-weaver-contract.ts`) already allows `clientUrl` in body prose outside rank items. Only one `planned_topn_slug` per shared `ranking.order` head gets a window covering rank 1 (linking inside its `<ol>` item); other `planned_topn_slug` pages get windows starting at rank $\ge 2$ and place `[[BODY_LINK_HOST]]` on the client mention in methodology/intro prose. Removes the constraint forcing `start = 1`.
    - *Cost*: Updates `page-kind-topn_list.md`, `repair-links.md`, `assemble-page.ts` (`main`), `link-payload-core.ts` (`evaluateClientLinkPlan`), `check-link-payload.md`, and `one-client-link-e2e-runner.ts` (`main`) so `rank` placement accepts the client anchor in `items[clientRank - start]` when `clientRank` is in `[start, start + items.length)` or in body prose outside `<footer>` when the window excludes `clientRank`.
  - **1b — Keep `ranked_list_excludes_client` and contiguity on all `planned_topn_slug` pages; vary run length $L$ only**:
    - *Reason*: Leaves `evaluateClientLinkPlan` and `<ol>` item-link rules untouched while giving non-link pages `start >= 2` and `planned_topn_slug` pages distinct lengths (`1..2`, `1..3`, `1..5`).
    - *Cost*: Every `planned_topn_slug` with `clientRank === 1` still opens at rank 1 and shares at least the opening pair `1. Client, 2. Second` (and `1..3` once $\ge 3$ review sites share a head).
  - **1c — Relax `<ol>` contiguity to a stepped increasing subsequence (e.g. ranks 1, 3, 5)**:
    - *Reason*: Keeps `clientRank = 1` inside `<ol>` while varying item 2 across sites.
    - *Cost*: Broken by CommonMark/`markdown-it` (`html: false` in `assemble-page.ts`): `<ol start="1">` numbers `<li>` elements `1, 2, 3` consecutively regardless of Markdown source prefixes (`1.`, `3.`, `5.`), rendering false ranks in HTML and breaking `k - ranked.start` indexing.
  - **1d — Cap `site_placement: 'rank'` in `planSitePlacements` (`network-plan.ts`) to one site per shared ranking head**:
    - *Reason*: Prevents multiple `planned_topn_slug` pages on shared-head cities at plan time.
    - *Cost*: Violates signpost 7a on already-planned networks with frozen `04-content/link-plan.json` and alters `home`/`footer` anchor-mix capacity.

- **Fork 2: Producer window assignment vs. writer choice**
  - **2a (Pick) — Deterministic `ranked_window` (`{ start, length }`) assigned in `prepare-briefs.ts` and `verify-network.ts` via a shared helper**:
    - *Reason*: `prepare-briefs.ts` (`briefJson`) holds all sites, `dossier.geographies`, and `planned_topn_slug`. Deterministically Stepping `(start, length)` across `topn_list` (and `comparison`) pages across the network removes writer guessing and guarantees distinct opening runs on first write.
    - *Cost*: Adds optional `ranked_window` to `page-brief.schema.json`, `prepare-briefs.ts` (`briefJson`), `verify-network.ts` (`repairBrief`), `page-kind-topn_list.md`, and `page-kind-comparison.md`.
  - **2b — Keep window choice with isolated writers; add a cross-site duplicate-run gate in `verify-network.ts` only**:
    - *Reason*: Avoids brief schema addition.
    - *Cost*: Violates 1a/5a; isolated writers still default to rank 1 and collide again during blind repair rounds.
  - **2c — Slice `providers` per `topn_list` page in `03-ia/sitemap.json` during `site-draws.ts`**:
    - *Reason*: Stores slice in IA artifact.
    - *Cost*: Breaks signpost 7a (frozen `sitemap.json`), violates `arch-differentiate-satellite-anatomy` (`topn_list.providers` is full `ranking.order`), and corrupts `evaluateClientLinkPlan` (`rankRow.providers.indexOf` would return window offset instead of true rank `k`).

- **Fork 3: Rerun verification and repair path (Signpost 7a)**
  - **3a (Pick) — Run ranked-list window and cross-page opening-run checks in `verify-network.ts` (`checkPage` + cross-site pass) and stamp `ranked_window` in `repairBrief`**:
    - *Reason*: `verify-network.ts` already maps `ranked_list_*` to `'links'` in `REPAIR_CODE_SUBROUTINE` but `checkPage` never runs `rankedListItems`. Running it in `verify-network.ts` and stamping `ranked_window` into `04-content/briefs/repairs/<slug>.json` lets `dr-v-wellness-2026-11` repair on `content-verify` rerun without a new command.
    - *Cost*: Shares check logic between `assemble-page.ts` and `verify-network.ts` and adds window/opening-run mismatch routing to `repair-links.md`.
  - **3b — Check ranked windows only in `assemble-page.ts`**:
    - *Reason*: Single enforcement point.
    - *Cost*: Fails 7a; already-assembled networks with matching `body_sha256` pass `verify-network.ts` unflagged.

## 2. What Each Option Could Break or Invite Later
- **1a** relaxes `evaluateClientLinkPlan`'s strict `<li>`-descendant check when `clientRank` is outside `[start, start + items.length)`; if unscoped, writers could drop the client link into prose even when the client IS in the `<ol>` window (prevent by requiring the link inside `items[clientRank - start]` whenever `clientRank` is in the window, and in prose only when `clientRank` is outside the assigned window).
- **1b** invites another operator rejection whenever $\ge 2$ review sites share a `clientRank = 1` ranking head, because every `planned_topn_slug` still opens `1. Client, 2. Second`.
- **1c** silently misnumbers providers in rendered HTML (`<ol start>` increments by 1 per `<li>`).
- **2a / 3a** will break small unit-test fixtures (`assemble-page.test.ts`, `verify-network.test.ts`, `one-client-link-e2e.test.ts`) where `ranking.order` has only 2–3 providers if window stepping does not clamp `(start, length)` to `ranking.order.length` or if legacy briefs without `ranked_window` are not accepted when their opening run is unique.

## 3. Practitioner Questions, Pitfalls, and External Operations
- **Pitfall — Small `ranking.order` in fixtures vs. 12+ in production**: Window assignment must wrap/clamp within `ranking.order.length` and vary `(start, length)` when `topn_list` page count exceeds `order.length / minWindowLen`.
- **Pitfall — `assertNumberCoverage` on intro rank range**: `page-kind-topn_list.md` requires stating the displayed rank range in words ("third through sixth") because digits in prose trigger `CLAIM_BINDING_MISSING` if they match a dossier number; brief instructions for `ranked_window` must keep the word-form requirement.
- **Pitfall — Update cycles & read-only peers**: In `prepare-briefs.ts` and `verify-network.ts`, window assignment/collision checks must account for read-only peer sites' existing `topn_list` runs so an update cycle never assigns a window already printed on a deployed peer.
- **External operations**: None (pure local TypeScript/JSON/Markdown pipeline; proven via `bun test` and `verify-network.ts` / `assemble-page.ts` execution).

## 4. Evidence
- `issues/chart/ranked-opening-run/INTAKE.md` (sections `Observation`, `Expected behavior`, `Suspected cause`) — **operator / practitioner**, read 2026-11-05.
- `issues/chart/ranked-opening-run/forks/signposts.md` (sections `Findings`, `Taken`) & `issues/chart/ranked-provider-lists/forks/ranked-data.md` (section `Taken`) — **practitioner**, read 2026-11-05.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (`LLM Template`, `Validation`), `page-kind-comparison.md` (`LLM Template`), `repair-links.md` — **better-than-training**, read 2026-11-05.
- `.claude/skills/_shared/libraries/ranked-list.ts` (`rankedListItems`, `itemProvider`) — **better-than-training**, read 2026-11-05.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`main`), `verify-network.ts` (`REPAIR_CODE_SUBROUTINE`, `checkPage`, `repairBrief`, `main`), `prepare-briefs.ts` (`siteInputs`, `briefJson`, `main`), `content-weaver-contract.ts` (`rankItems`, `assertClaimBindings`, `assertPageLinks`, `runReviewPageChecks`) — **better-than-training**, read 2026-11-05.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`) & `subroutines/validation/check-link-payload.md` — **better-than-training**, read 2026-11-05.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`planSitePlacements`), `link-allocator.ts` (`allocateSiteLinks`), `anchor-allocation.md` (`One Link Per Site`) — **better-than-training**, read 2026-11-05.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`rankGeography`, `rankWithOverride`, `buildProviders`) — **better-than-training**, read 2026-11-05.

## 5. Fog
- Whether `comparison` tables in `dr-v-wellness-2026-11` also repeated `1..4` provider rows across sites or whether `ranked_window` assignment should bind `comparison` briefs alongside `topn_list` briefs.

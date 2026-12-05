# Fork notes: stops (slot C, 2026-12-05)

Chart: `lean-astro-lane` — fork `stops.md` (*Which astro and emdash gates still stop a build*).

Evidence tiers used below:
- **Tier 1:** Primary repository code, tests, gate manifests, and locked chart decisions inspected on 2026-12-05 (cited by path and function/check/heading, never line numbers).
- **Tier 2:** Upstream tool specifications and practitioner engineering sources (Aug–Dec 2026 where outside practice bears on the question, naming author, credibility, date, and finding).
- **Tier 3:** Verbatim operator intake and session signposts (`framework-lean/INTAKE.md`, `lean-astro-lane/INTAKE.md`, `signposts.md`, `semi-signposts.md`).

---

## 1. Main build `lighthouse-floor` (score 85, best of 3, no review reads it)

### (1) Pick, reason, and cost

**Pick:** **(a) Delete the run, its script (`scripts/verify-lighthouse-floor.js`), its `verification-gates.json` entry, its browser exception, its tests and fixtures, its recovery/checklist rows, and the false `gtm.md` LCP line.**

**Reason:**
- Locked by `lean-check-classes/forks/classes.md` `## Taken` 3a: for a quality-scoring check, the stop goes together with the skill text's fix-rerun-HALT line, and the number stays **only when an existing review step reads it**; otherwise it is deleted. Direct inspection of `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (`## Step 1: Capture`, `## Step 2: Judge`) confirms `finished-site-review` reads `capture-manifest.json`, scrolled 360/1440 PNG tiles, and `REVIEW_EVIDENCE_FIELDS` (`section_surfaces`, `action_inventory`, `first_screen`, `images`, `cards`, `timings`) — it reads zero Lighthouse scores or reports.
- Locked by `lean-check-classes/forks/named-checks.md` `## Taken` 2a: the satellite Lighthouse run was deleted whole on the exact same basis (no review reads scores, `classes.md` 3a), and the literal `FLOOR = 85` in `verify-lighthouse-floor.js` has no operator source (under `standing-design.md` model-choice line and semi-autopilot, A cannot supply a floor the operator never gave).
- Mechanically unsound as a local build gate: `verify-lighthouse-floor.js` (`decidePageRun`, `runSampledPages`) runs up to `MAX_PAGE_RUNS = 3` best-of-three simulated-throttling mobile runs per page across up to `PAGE_LIMIT = 5` pages on loopback HTTP. Taking the best of 3 cherry-picks optimistic outliers rather than controlling variance (contradicting upstream Lighthouse guidance to take the median of ~5 runs), while loopback simulated throttling ignores CDN/edge transport and still burns up to 15 Lighthouse CLI launches (timeout 600s) and forces a bespoke Chromium exception outside `browser-owner`/`blepsis`.
- Concrete causes of poor LCP remain directly guarded by deterministic, objective checks: `first-paint` (first-viewport visibility and site-media smaller-candidate `srcset`), `architecture-compliance` Check 20 (no CSS `@import url()` font chains), Check 21 (built-output font delivery), Check 29 (same-site rasters optimized via media pipeline or emitted `webp`/`avif`), and `finished-site-review` (`image-delivery`, `first-screen`, and `timings`).

**Cost:**
- No local synthetic Lighthouse mobile performance score or `render-blocking-resources` list is computed during `build-verify`. A regression in JS execution weight or an inline blocking script that leaves first-viewport content visible and image candidates valid will not trip a local build stop; it relies on `finished-site-review` and post-deploy field telemetry unless the operator later specifies a sourced performance budget.

### (2) Rejected options and reasons

- **(b) Stop goes, run stays once per walk and writes its numbers for `finished-site-review`:** Violates `classes.md` 3a ("the number stays only when an existing review step reads it, else it is deleted") and `lean-astro-lane` Off route (`finished-site-review` internals are outside this chart; wiring a new reader adds machinery instead of removing it). Worse, upstream Lighthouse variability documentation explicitly warns that a single run sits on a wide variance distribution with double-digit swings, so keeping one run pays Chromium/Lighthouse runtime and preserves the `default-browser-policy.ts` exception to write an unreliable number nobody currently consumes.
- **(c) Keep the stop only with an operator-named floor:** The operator supplied no performance floor, and under semi-autopilot no floor may be invented. Even if an operator floor existed, best-of-three composite-score gating on localhost is still noisy and indirect; if the operator ever asks for a hard performance budget later, explicit per-metric ceilings (or real field CWV) should be introduced cleanly from that explicit requirement rather than keeping the current script alive on standby.

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (`FLOOR`, `PAGE_LIMIT`, `MAX_PAGE_RUNS`, `decidePageRun`, `runSampledPages`, `main`) — inspected 2026-12-05: hardcoded `FLOOR = 85`, best-of-3 retry policy, loopback static HTTP, `throttling=simulate`, standalone Lighthouse CLI spawn.
- **Tier 1:** `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (`## Step 1: Capture`, `## Step 2: Judge`) — inspected 2026-12-05: closed judgment table (`REVIEW_JUDGMENTS`) reads no Lighthouse output.
- **Tier 1:** `.claude/hooks/infrastructure/default-browser-policy.ts` and `.claude/docs/browser-default.md` (`#### Lighthouse floor gate`) — inspected 2026-12-05: bespoke browser exception solely for `verify-lighthouse-floor.js`.
- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (`### Immediate start`) — inspected 2026-12-05: claims "`lighthouse-floor` guards LCP", which becomes false on deletion.
- **Tier 1:** `issues/chart/lean-check-classes/forks/classes.md` (`## Taken` 3a), `issues/chart/lean-check-classes/forks/named-checks.md` (`## Taken` 2a), and `standing-design.md` (`### Standing design lines`, model-choice line) — locks active 2026-12-05.
- **Tier 2:** Google Chrome Lighthouse documentation, `GoogleChrome/lighthouse` `docs/variability.md` (upstream tool specification, current as of 2026) — documents that single Lighthouse runs suffer large variance from CPU/browser nondeterminism and recommends taking the median of multiple runs (typically 5, via `computeMedianRun`), not single runs or best-of-three.

### (4) Pitfalls and what removes each

- **Orphaned browser-policy exception left in hooks/docs:** `.claude/hooks/infrastructure/default-browser-policy.ts` and `.claude/docs/browser-default.md` (`#### Lighthouse floor gate`) list `verify-lighthouse-floor.js`. *Removal (part of option + done-criterion):* remove both exception entries in the same leaf; done-criterion verifies `rg verify-lighthouse-floor` returns zero live hits outside historical recordings and chart notes.
- **False LCP claim left in `gtm.md` and shadow rows in `post-build-gate.md` / `whole-skill-default.md`:** `subroutines/analytics/gtm.md` (`### Immediate start`) cites `lighthouse-floor`, and `subroutines/phases/post-build-gate.md` (`### Gate 3`, `## Output`, `## Failure Recovery`) carries the 85 floor, `PASS/FAIL` row, and four `LIGHTHOUSE_*` recovery rows. *Removal (part of option):* edit `gtm.md` to state that immediate GTM start holds and LCP is protected through hero-image/font contracts (`first-paint`, Check 20/21/29, `finished-site-review`), and delete every Lighthouse bullet, checklist row, and recovery row in the same leaf (`cleanup.md` Q4).
- **Broken `package.json` verify alias and hook tests:** `package.json` wires `test:lighthouse-floor` into `framework:verify:rest-d`, and `.claude/hooks/tests/gate-route-binding-replay.test.ts` names `scripts/verify-lighthouse-floor.js`; `.claude/skills/_shared/libraries/route-verdicts/index.cjs` mentions `lighthouse-floor` in its header comment. *Removal (part of option + done-criterion):* delete `test/lighthouse-floor.test.ts` and `test/lighthouse-floor/`, remove `test:lighthouse-floor` from `package.json` (`framework:verify:rest-d`), update `gate-route-binding-replay.test.ts` and `verify-aliases.test.ts` expectations, and run `bun run framework:verify`.
- **Consumer repos holding cached `node_modules/.cache/route-verdicts/v1/lighthouse-floor.json`:** *Removal (none needed — verified harmless):* cache files are keyed by checker name and ignored when no checker opens them.

### (5) Questions the fork should ask and does not

- **Should the pinned `"lighthouse": "12.8.2"` dependency in root `package.json` be removed once both satellite (`named-checks.md` 2a) and main-build (`stops.md` Q1) Lighthouse gates are gone?** Probe `rg -n "lighthouse" package.json .claude/` before handoff; if zero live callers remain, removing the dependency eliminates a large unused package tree and lockfile surface.
- **Should `.claude/skills/dev-build-astro/libraries/performance-checklist.md` (`### Lighthouse`) be stripped of manual Lighthouse CI instructions in the same leaf** so agents do not treat it as an implicit build gate?

---

## 2. Visual proxies, decided together (`first-paint`, `parity` 1 px layout box diff, `motion-coverage` source analysis)

### (1) Pick, reason, and cost

**Pick (decided as one coupled visibility/layout/motion system):**
1. **`first-paint` (`scripts/verify-first-paint.js`): Keep whole** (both Pass A vs Pass B first-viewport visibility across all intersecting candidates at `412x823` and `1440x900`, and `FIRST_PAINT_CANDIDATE_MISSING`).
2. **`parity` (`scripts/verify-variant-parity.ts`): Cut the 1 px horizontal layout box diff (`layout-360` / `layout-1440` `diffBoxes` / `sectionBoxes` and its `BOX_TOLERANCE_PX = 1` check); keep `code-selectors`, `scenario:<s>/<id>`, `reduced-motion-visibility`, and `js-off-visibility` across both `native` and `forced-fallback` modes.**
3. **`motion-coverage` (`scripts/verify-motion-coverage.js` + `_shared/libraries/motion-vocabulary/index.js`): Nominate the 1,074-line static source-analysis engine (`analyzeAstroSource`) under `classes.md` 2a, replacing its protection with a small rendered browser reveal check (scrolling through `[data-animate]` elements in headless Chromium and asserting none stays hidden after settle), proven with one planted stuck-hidden defect before cutting `analyzeAstroSource`.**

**Reason:**
- **Why `first-paint` stays whole:** With `lighthouse-floor` gone (Q1), `first-paint` is the sole deterministic first-screen browser check. Crucially, `verify-first-paint.js` is **not** a subjective visual proxy or unsourced threshold: it checks two binary objective facts (`signposts.md` 4a) that settled screenshots in `finished-site-review` physically cannot see: (i) `FIRST_PAINT_HIDDEN` — an element intersecting the first viewport whose opacity product is `0` or visibility is non-visible in frozen Pass A (before `IntersectionObserver` or animations run) yet becomes visible in Pass B (the exact above-the-fold blank-hero bug); and (ii) `FIRST_PAINT_CANDIDATE_MISSING` — an `<img>` using a candidate-bearing `site-media-map.json` photo while offering zero smaller candidates in `src`/`srcset`/`<picture><source>` (pure exists/doesn't-exist fact, never reading `currentSrc` or `sizes`). Narrowing `first-paint` to only explicitly tagged `data-lcp` elements would let untagged hero headings, CTAs, or hero media ship invisible on first paint. It already caches passes per route via `route-verdicts` and runs 4 viewport pairs concurrently (~1.3s/route uncached, 0s reused).
- **Why `parity` cuts 1 px `diffBoxes` and keeps selectors/scenarios/visibility:** `BOX_TOLERANCE_PX = 1` in `verify-variant-parity.ts` (`diffBoxes`) has no operator source and is a classic brittle geometry proxy: font metric swaps between mockup fonts and local Fontsource/fallback renders, sub-pixel antialiasing, or minor container adjustments trip 1–2 px x/width failures and trigger wasted agent repair loops. Furthermore, `diffBoxes` internally contradicts the script's own header contract ("It does not check... the section set") by failing on `missing [data-section]` when a later composition intentionally changed the section set (`composition-coverage` already owns section presence). Visual layout alignment is already judged on 360 and 1440 rendered captures alongside `section_surfaces` bounds in `finished-site-review`. In contrast, the kept `parity` checks (`code-selectors`, `scenario:*` with `native` + `forced-fallback` `CSS.supports` override, `reduced-motion-visibility`, and `js-off-visibility`) are objective runtime behavior and accessibility facts (`signposts.md` 4a) that `finished-site-review` does not run.
- **Why `motion-coverage` source analysis is nominated under `classes.md` 2a with a rendered probe:** `_shared/libraries/motion-vocabulary/index.js` is 1,074 lines of static source-form analysis (including a hand-ported Biome `JsScanner` frontmatter lexer, PostCSS selector-subsumption solver, and Babel AST alias/mutation tracer). Rewriting equivalent working JS or CSS (e.g., passing an element through a two-argument helper, importing a helper across modules, or using non-`const` bindings) flips the check to `MOTION_DRIVER_UNVERIFIABLE` or `MOTION_HIDE_WITHOUT_DRIVER` while runtime behavior is identical — the exact `classes.md` 2a cut rule. Meanwhile, the real user defect (a `[data-animate]` element hidden by CSS that never reveals on scroll) is a yes/no runtime fact provable directly in a browser pass (e.g., scrolling `[data-animate]` elements into view in `first-paint` Pass B and checking computed visibility after `SETTLE`) across any authoring style, aligning with the operator's `4a` correction ("fewer key e2e headless tests that are fast and cheap to prove something").

**Cost:**
- Keeping `first-paint` retains one Playwright Chromium browser gate on `build-verify` (and its `browser-default.md` exception until `blepsis-browser-owner` migrates it).
- Cutting `parity`'s 1 px `layout-360`/`layout-1440` diff means a genuine horizontal width/x drift on a carried variant section is no longer caught by a 1 px build stop; it is caught visually by `finished-site-review` (or in direct builds by the recorded likeness check).
- Replacing `motion-coverage` source analysis with a rendered scroll probe adds a small scroll loop over `[data-animate]` nodes in Chromium (negligible when folded into Pass B's existing page visit) and shifts detection from static source time to built-HTML time.

### (2) Rejected options and reasons

- **Narrow `first-paint` to only declared first-screen elements (`data-lcp` / explicit allowlist):** Creates a silent gap whenever a hero headline, subheading, CTA, or SVG lacks an explicit tag, leaving no check that above-the-fold content actually paints before JS/IO fires (especially dangerous once `lighthouse-floor` is removed).
- **Keep `parity`'s 1 px layout box diff (`layout-360` / `layout-1440`):** Preserves an unsourced 1 px numeric tolerance that violates `standing-design.md` model-choice line and creates false-positive agent repair churn on harmless sub-pixel/font-metric shifts, duplicating visual layout review already performed by `finished-site-review`.
- **Cut `parity` entirely:** Drops the only automated runtime proofs of Firefox scroll-timeline fallback (`forced-fallback`), interactive motion scenarios (`scenario:*`), carried CSS/JS selector survival (`code-selectors`), `prefers-reduced-motion: reduce`, and `javascriptEnabled: false` content visibility.
- **Keep `motion-coverage`'s 1,074-line static source analyzer unchanged:** Maintains a fragile hand-ported compiler/CSS/AST approximation that rejects valid refactored JS/CSS (violating `classes.md` 2a) instead of testing actual rendered visibility in the browser we already launch.

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` (`READ_CANDIDATES`, `passA`, `passB`, `reportMissing`, `checkPair`) — inspected 2026-12-05: checks binary hidden-in-Pass-A / shown-in-Pass-B visibility and binary presence of a smaller site-media candidate URL; uses `route-verdicts` caching and `PARALLEL_PAIRS = 4`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (`BOX_TOLERANCE_PX`, `sectionBoxes`, `diffBoxes`, `runScenario`, `hiddenContent`, `runParity`) — inspected 2026-12-05: hardcodes `BOX_TOLERANCE_PX = 1` on `x`/`width` and fails `missing [data-section]` despite header comment disclaiming section-set checks; separately runs `code-selectors`, `scenario:*`, `reduced-motion-visibility`, and `js-off-visibility` in `native` and `forced-fallback`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` (`verifyProject`) and `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`scanFrontmatterBody`, `extractCssEvidence`, `collectVariableEvidence`, `analyzeAstroSource`) — inspected 2026-12-05: 1,074-line static source-form analyzer over frontmatter, CSS, and Babel AST.
- **Tier 1:** `.claude/skills/dev-build-emdash/verification-gates.json` — inspected 2026-12-05: EmDash currently runs `motion-coverage` but does NOT run `first-paint`.
- **Tier 2:** Peter Albert (`@peter_albert_`, engineering practitioner shipping high-volume agentic PRs, X post 2026-12-01, verbatim in `framework-lean/INTAKE.md`) — finding: testing real user-level behavior in realistic headless E2E environments catches production breaks far more reliably than brittle low-level checks, while keeping UI tests focused on client-side behavior that cannot be proven otherwise.
- **Tier 3:** `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` 4a and 2026-12-03 eleventh-message correction) and `lean-check-classes/forks/classes.md` (`## Taken` 2a).

### (4) Pitfalls and what removes each

- **EmDash loses reveal protection if `motion-coverage` is deleted without an EmDash counterpart:** `dev-build-emdash/verification-gates.json` includes `motion-coverage` (pointing at `../dev-build-astro/scripts/verify-motion-coverage.js`) but has no `first-paint` entry. *Removal (probe before handoff + part of option):* verify whether EmDash conversion keeps the already-verified static `motion-observer.js` + components and whether `emdash-compare` + `kit/emdash/pattern-emdash-layout.astro` tests suffice, OR add the lightweight rendered reveal check / `first-paint` to `dev-build-emdash/verification-gates.json` in the same leaf so EmDash never loses reveal coverage (`map-merged.md` Pitfall #3).
- **`verify-variant-parity.ts` `selfTest` and `test/variant-parity-fixtures/fail-layout-box/` pin the 1 px layout failure:** `selfTest` (CLI matrix case `(c)`) explicitly tests `fail-layout-box` expecting `variant=` / `dist=` layout failure. *Removal (part of option):* update `selfTest` case `(c)` to use one of the kept failure fixtures (e.g., missing `code-selector` or failed `scenario` / `js-off-visibility`) and delete `fail-layout-box` in the same leaf.
- **Planted-defect proof for replacing `motion-coverage` source analysis:** *Removal (probe / done-criterion):* before cutting `analyzeAstroSource` (with one operator yes on the `classes.md` 2a member table), prove on a fixture site with a broken/disconnected `[data-animate]` reveal (hidden below fold at `opacity: 0` with no observer driver) that the rendered browser probe fails non-zero, and that a refactored valid reveal driver (which tripped `MOTION_DRIVER_UNVERIFIABLE` statically) passes exit 0.
- **`dev-create-pitch` also imports `_shared/libraries/motion-vocabulary` (`package.json` `test:sb-motion-pitch`):** *Removal (probe before handoff):* do not delete `_shared/libraries/motion-vocabulary` until `lean-check-classes` (`named-checks.md` `## Taken` — pitch motion source-form branches nominated under `classes.md` 2a) finishes its cut; delete `dev-build-astro`'s caller and `test:sb-motion-astro` first, leaving the shared library only if `dev-create-pitch` still imports it.

### (5) Questions the fork should ask and does not

- **Should `verify-variant-parity.ts` also drop its unread `layout-*-notes` and `code-selectors-skipped` note output (under `classes.md` 1a/3a) since no downstream review reads `parity-report.json`?**
- **Once `motion-coverage` moves from source analysis to a rendered check, should `dev-build-emdash` run `first-paint` (with the below-fold `[data-animate]` scroll check included) on `dist-emdash`, or rely on static-build `first-paint` + `emdash-compare`?**

---

## 3. Text-match branches (`markdown-leak-dist` lexeme list, `SECTION_DISCLAIMER_IN_NARRATIVE`, `emdash-queries`)

### (1) Pick, reason, and cost

**Pick:**
1. **`markdown-leak-dist` (`_shared/constants/authoring-lexeme-denylist.json`, consumed by `_shared/libraries/markdown-leak-walker/index.js`):**
   - **Keep as blocking stops:** all 9 structural syntax leak patterns (`bold-leak`, `italic-leak`, `markdown-link-leak`, `heading-leak`, `inline-code-leak`, `image-leak`, `table-leak`, `blockquote-leak`, `html-comment-leak`) PLUS the **10 unambiguous internal authoring/filler tokens** that never belong in public copy: `citation nugget`, `schema guidance`, `schema markup notes`, `developer handoff`, `lorem`, `draft note`, `draft-only`, `note to editor`, and case-sensitive `TODO`, `FIXME`.
   - **Remove completely from the denylist (do NOT emit as unread reviewer-evidence lines):** the **4 ambiguous ordinary-English / public-copy tokens**: `placeholder`, `component:`, `DRAFT`, `TBD`.
2. **`SECTION_DISCLAIMER_IN_NARRATIVE` (`scripts/lib/composition/section-contract.js` `validateSectionContentPurity`, invoked by `verify-composition-coverage.js`):**
   - **Cut completely (agreed)** — delete `validateSectionContentPurity`, `isFullyParenthesized`, `containsDisclaimerPhrase`, `DISCLAIMER_PHRASES`, `NARRATIVE_FIELD_PATHS_BY_ROLE`, `scripts/verify-section-content-purity-fixtures.js`, `test/section-content-purity/`, and its `package.json` `test:section-content-purity` alias.
3. **`emdash-queries` (`scripts/verify-emdash-queries.ts`):**
   - **Cut the import-blind name and control-flow heuristics:** delete `FETCH_IN_LOOP`, `CACHE_SET_OUTSIDE_ROUTE`, and `SHARED_LOADER_WITHOUT_HINT`.
   - **Keep the 4 proven EmDash SDK / runtime limits, tightened to actual `emdash` imports / `Astro.locals.emdash` chains:** `LOCALS_DB_READ` (`Astro.locals.emdash.db`), `SITE_SETTINGS_BATCH_READ` (`getSiteSettings` / `getSiteSettingsWithCacheHint` imported from `emdash`), `ID_ARRAY_FILTER` (`where:` carrying an array ONLY inside an `emdash`-imported query call, not on arbitrary objects across `src/`), and `UNBOUNDED_LISTING` (`getEmDashCollection` imported from `emdash` with no options/limit argument — allowing a bound const options object as well as an inline object literal).

**Reason:**
- **`markdown-leak-dist`:** Structural markdown tokens (`**bold**`, `[text](/url)`, `<!--`) and internal Tamdoma workflow strings (`citation nugget`, `schema markup notes`, `developer handoff`, `note to editor`, `lorem`, `TODO`, `FIXME`) are literal P11/contract defects with one right answer. By contrast, `placeholder` ("temporary placeholder crown"), `component:` ("Component: compressor"), `DRAFT` (all-caps brewery/HVAC/design headings), and `TBD` (legitimate event schedule entries) are real public-copy words whose presence requires semantic judgment (`signposts.md` 4a). Turning removed words into stdout "reviewer evidence" when no review step reads `verify-markdown-leak.js` output violates `classes.md` 1a/3a ("evidence nobody reads is a deleted check with extra cost"); `finished-site-review` already inspects rendered page copy directly, and `metadata-boundary` (P11) catches leaked writer metadata blocks.
- **`SECTION_DISCLAIMER_IN_NARRATIVE`:** Directly inspected `validateSectionContentPurity` (`section-contract.js`): it blocks on `isFullyParenthesized(value)` (rejecting ANY parenthesized narrative sentence) or substring match against `DISCLAIMER_PHRASES` — pure prose-wording policing barred by `signposts.md` 4a and `classes.md` 2a.
- **`emdash-queries`:** Direct inspection of `verify-emdash-queries.ts` (`checkProject`) exposes severe import-blind false-positive mechanisms:
  - `ID_ARRAY_FILTER` fires on ANY `where:` object property containing an array anywhere in `src/**/*.ts`/`.astro`, even outside EmDash calls.
  - `SHARED_LOADER_WITHOUT_HINT` matches any function named `getMenu` or `getSiteSetting` regardless of import source, and together with `CACHE_SET_OUTSIDE_ROUTE` forbids factoring `Astro.cache.set` into a shared helper (pure `classes.md` 2a source-shape restriction; meanwhile `verify-first-boot.ts` Check 3 verifies real served cache headers).
  - `FETCH_IN_LOOP` rejects bounded loops (e.g., `Promise.all(twoSlugs.map(...))`) while missing helper-wrapped calls inside loops.
  - Scoping the 4 proven SDK limits (`LOCALS_DB_READ`, `SITE_SETTINGS_BATCH_READ`, `ID_ARRAY_FILTER`, `UNBOUNDED_LISTING`) to actual `emdash` imports preserves every real SDK/runtime boundary without breaking unrelated code or valid refactors.

**Cost:**
- Removing `placeholder`, `component:`, `DRAFT`, and `TBD` from `authoring-lexeme-denylist.json` means an accidental standalone `DRAFT` or `TBD` surviving writer review will not trip a deterministic build stop (relying on writer discipline and `finished-site-review`).
- Removing `SECTION_DISCLAIMER_IN_NARRATIVE` means disclaimer copy accidentally left in a narrative field will not fail `composition-coverage` mechanically (caught in writer review / `finished-site-review`).
- Removing `FETCH_IN_LOOP`, `CACHE_SET_OUTSIDE_ROUTE`, and `SHARED_LOADER_WITHOUT_HINT` from `verify-emdash-queries.ts` means a hand-written EmDash route that omits `Astro.cache.set` or runs an N+1 query loop is no longer stopped statically at `convert` (relying on kit-generated EmDash route patterns in `kit/emdash/pattern-emdash-*.astro` and live cache verification in `verify-first-boot.ts` Check 3).

### (2) Rejected options and reasons

- **Keep all 14 `authoring-lexeme-denylist.json` words as blocking stops:** Keeps false stops on ordinary domain copy (`placeholder`, `component:`, `DRAFT`, `TBD`), violating `signposts.md` 4a.
- **Demote removed lexemes to non-blocking reviewer-evidence lines:** Violates `classes.md` 1a/3a; `finished-site-review` does not read `verify-markdown-leak.js` stdout, creating dead output and extra noise with zero reader.
- **Cut `authoring-lexeme-denylist.json` completely:** Drops deterministic P11 protection against unambiguous internal workflow leaks (`citation nugget`, `developer handoff`, `schema markup notes`, `note to editor`, `lorem`, `TODO`, `FIXME`).
- **Keep `verify-emdash-queries.ts` unchanged (import-blind heuristics intact):** Retains false hits on unrelated `where: [...]` objects, generic `getMenu`/`getSiteSetting` names, bounded `.map()` loops, and valid helper refactors (`classes.md` 2a).
- **Cut `verify-emdash-queries.ts` completely:** Drops deterministic enforcement of real EmDash SDK/runtime limits (`Astro.locals.emdash.db`, unsupported array `where` filters, batch settings reader, unbounded collection listings) that can break runtime queries or exhaust limits.

### (3) Evidence

- **Tier 1:** `.claude/skills/_shared/constants/authoring-lexeme-denylist.json` and `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (`LEAK_PATTERNS`, `LEXEME_RULES`, `collectPatternFindings`) — inspected 2026-12-05: lists all 14 lexemes and 9 structural patterns; also consumed by `.claude/skills/dev-create-pitch/verification-gates.json`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`isFullyParenthesized`, `containsDisclaimerPhrase`, `validateSectionContentPurity`) — inspected 2026-12-05: blocks on parenthetical prose and `DISCLAIMER_PHRASES` substrings.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts` (`checkProject`, `hasLiteralLimit`, `insideIteration`, `containsProhibitedArray`) — inspected 2026-12-05: header explicitly states "imports are never resolved"; `where:` check runs across all AST `PropertyAssignment` nodes regardless of enclosing call.
- **Tier 1:** `.claude/skills/write-content/kit/contracts.md` and `.claude/docs/validation.md` — inspected 2026-12-05: both still document `SECTION_DISCLAIMER_IN_NARRATIVE` as a blocking build halt.
- **Tier 3:** `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` 4a), `lean-check-classes/forks/classes.md` (`## Taken` 1a, 2a, 3a), `lean-check-classes/forks/named-checks.md` (`## Taken` 3a).

### (4) Pitfalls and what removes each

- **Shared consumer `dev-create-pitch` reads the same `authoring-lexeme-denylist.json`:** *Removal (probe + part of option):* update `dev-create-pitch/verification-gates.json` description, `dev-build-astro/verification-gates.json` description, `_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`, and `markdown-leak` fixtures in the same leaf so docs, fixtures, and denylist agree (one rule definition per `standing-design.md`).
- **Stale `SECTION_DISCLAIMER_IN_NARRATIVE` halt claims in writer contracts and docs:** `.claude/skills/write-content/kit/contracts.md`, `.claude/docs/validation.md`, and `dev-build-astro/verification-gates.json` (`composition-coverage` description) still promise a build halt. *Removal (part of option + done-criterion):* remove the claim in all three files and remove `test:section-content-purity` from `package.json` (`framework:verify:rest-a`) in the same leaf; done-criterion greps zero live hits for `SECTION_DISCLAIMER_IN_NARRATIVE`.
- **Re-exported or aliased `emdash` imports in `verify-emdash-queries.ts`:** If a project imports `getEmDashCollection` via namespace import (`import * as emdash from 'emdash'`) or alias (`import { getEmDashCollection as list }`), naive name-matching misses it. *Removal (part of option):* resolve import specifiers from `'emdash'` / `'emdash/*'` in the single-file TypeScript AST (`ts.isImportDeclaration`), handling both named aliases and namespace member calls (`emdash.getEmDashCollection`), and prove with one positive + one unrelated-local-helper negative case in existing emdash-kit tests.

### (5) Questions the fork should ask and does not

- **Does `markdown-leak-walker`'s `italic-leak` (`*...*`) or `blockquote-leak` (`> "`) regex produce false hits on legitimate mathematical/comparison punctuation in client sites** (e.g., `3 * 4 * 5` or `A > "B"`)? Worth checking against consumer fixtures while editing `markdown-leak-walker`.
- **Because `dev-build-emdash` writes all EmDash routes from `kit/emdash/pattern-emdash-*.astro`, are any EmDash query calls ever hand-authored outside kit patterns**, or is `emdash-queries` primarily guarding project overrides and future custom SSR routes?

---

## 4. `architecture-compliance` and the other mixed gates

### (1) Pick, reason, and cost

**Pick:**
1. **Decision mechanism:** Split every mixed gate strictly by branch under the locked `lean-check-classes` rules:
   - **Delete outright under `classes.md` 1a** (warn-only / informational / unread review lines — zero blocking effect today, each naming what still catches the defect).
   - **Keep outright under `signposts.md` 4a** (objective built-output facts and deterministic build/plugin/CSS-cascade failures).
   - **Nominate under `classes.md` 2a** (source-shape, byte-copy, and built-output-duplicated checks) in one member table naming each branch and "what still catches it", verified by a second agent and presented for **one operator yes at handoff review** before deletion.
   - **Proof calibration (per `standing-design.md` proof-order line & `signposts.md`):** Do **not** add permanent per-cut unit tests (signposts explicitly gives up new permanent tests per cut). Prove each nominated cut via a recorded run showing that for each real defect class behind the cut branch, the surviving check named in the "what still catches it" column fails when that defect is planted, while a refactored-but-valid source file (which tripped the cut source-shape check) passes!
2. **Exact branch table for `architecture-compliance` (`scripts/verify-astro-architecture.js`):**
   - **Delete under `classes.md` 1a (warn-only / informational — never block):**
     - **Check 5** (`checkLiteralTextInPages` — always `ok: true, isWarning`): caught by `composition-coverage` + `finished-site-review`.
     - **Check 6** (`checkSuspiciousTagsInPages` — always `ok: true, isWarning`): caught by `astro build` + `finished-site-review`.
     - **Check 7** (`checkComponentCoverage` — always `ok: true`, prints ratio only): 80% floor already removed; composition coverage owns section coverage.
     - **`.render-coverage-report.json` re-read / 5-minute staleness warning block inside `verify-astro-architecture.js`**: `composition-coverage` already runs and blocks directly in the same gate set (`verify-composition-coverage.js` still writes `.render-coverage-report.json` because `test-verify/subroutines/verify/image-coverage.md` and `admin-client-handover` read/archive it, so only architecture's redundant consumer/warning block goes!).
   - **Keep as objective built-output / deterministic build-break facts (9 checks):**
     - **Check 8** (`checkNestedParagraphSetHtml` — invalid `<p set:html={md(...)}>` HTML nesting).
     - **Check 14** (`checkRuntimeScripts` — `package.json` defines `dev`, `build`, `preview` for Astro projects).
     - **Check 15** (`checkTypographyPluginSetup` — catalogued Tailwind plugin installed and registered when component map uses its prefix).
     - **Check 19** (`checkCascadeLayerDiscipline` — Tailwind v4 unlayered first-party CSS silently overrides utilities).
     - **Check 20** (`checkExternalFontImports` — `@import url()` silently dropped by Tailwind v4).
     - **Check 21** (`checkFontDeliveryEvidence` — built `dist/` satisfies `font-delivery.json`).
     - **Check 22** (`checkGlobalCssImportMethod` — `BaseLayout.astro` imports global CSS in frontmatter rather than `<style>@import`).
     - **Check 29** (`checkRasterImages` — built `dist/**/*.html` same-site rasters are published `site-media-map.json` URLs or build-emitted `webp`/`avif`; internals Off route under `astro-output-gates`).
     - **Check 31** (`checkFooterOffices` — recorded office addresses present verbatim in built `<footer>`).
   - **Nominate under `classes.md` 2a (14 source-shape / byte-copy / duplicate checks):**
     - **Check 1** (`checkProhibitedFiles`): source filename denylist; duplicates already-cut `data-granularity`; caught by `composition-coverage` + `page-map` + `astro build`.
     - **Check 2** (`checkInlineHtmlInPages`): source tag denylist in `src/pages/*.astro`; identical `dist/` flips if markup sits in a page vs tiny wrapper; caught by `composition-coverage` + `finished-site-review` + `convert-fit.ts` (for EmDash).
     - **Check 3** (`checkPageImports`): one `.json` import per static page file; equivalent TS/helper import flips it; caught by `page-map` + `composition-coverage` + `astro build`.
     - **Check 4** (`checkIndexReexports`): regex for `export * from` in `src/data/**/index.*`; caught by `astro build` / `composition-coverage`.
     - **Check 9** (`checkRichBlocksRemoved`): obsolete removed-module name check; `astro build` / `astro check` fails on missing import.
     - **Check 16** (`checkCompositionParity`): `.astro` source AST/regex parsing of component imports & render order; valid layout/wrapper refactoring flips it while built HTML is identical; caught by `composition-coverage` + `thin-state` + `finished-site-review` (`rhythm`/`shape-fit`).
     - **Check 17** (`checkOverflowCompliance`): source regex for `<details>`/`<summary>`/toggle markup; caught by `finished-site-review` (`rhythm`/`shape-fit`/`missing-action`).
     - **Check 18** (`checkCustomPageFileStrategy`): requires dedicated static `.astro` per CUSTOM composition; static `dist/` is identical either way, and EmDash runs its own `scanRouteFamilies` inside `convert-fit.ts` before conversion.
     - **Check 23** (`checkMotionMount`): source regex pinning exact `import { initMotion, teardownMotion }` / `window.addEventListener` spelling; caught by `first-paint`, `parity` (`reduced-motion`/`js-off`), the Q2 rendered reveal probe, and `convert-fit.ts` (`astro:transitions` refusal). *(Note: if the operator wants the one binary MPA-router ban `ViewTransitions`/`ClientRouter` kept statically, keep only that 2-line forbidden-import check and cut the rest of Check 23.)*
     - **Check 25** (`checkHeadSlotCarrier`): source regex for `<slot name="head" />` in `BaseLayout.astro`; every real consumer of head tags already has a built-output gate (`sitemap-shape` `HEAD_TAG_MISSING`, `archetype-intent`, `default-404`, `schema-conformance`, `form-declarations`, Check 21).
     - **Check 26** (`checkSitemapFinalizer`): byte-copy + config AST check; built-output `sitemap-shape` catches every sitemap defect (`SITEMAP_NOINDEX_LISTED`, `SITEMAP_DIRTY_LOC`, parity). **Module retention required:** see cross-skill probe below (`deploy-core.ts` still imports `sitemap-finalizer-check.js`!).
     - **Check 27** (`checkSiteUrl`): byte-copy + config AST check; `astro build` (`SITE_URL_MISSING`) and `sitemap-shape` (`SITEMAP_ORIGIN_*`, `SITEMAP_DIRTY_LOC`, `HEAD_TAG_MISMATCH`) catch every real URL failure.
     - **Check 28** (`checkHelperLoading`): AST check for `createRequire(import.meta.url)` form; `astro build` fails immediately if Vite/Node cannot load a `.cjs` helper. **Module probe completed below!**
     - **Check 30** (`checkMarkdownGuard`): byte-copy of `src/utils/markdown-guard.ts` + TS import check; `markdown-leak-dist` + Check 8 catch every real leaked-markdown / nested-`<p>` failure in built output.
3. **Other mixed gates (outside `architecture-compliance`):**
   - **`sitemap-shape` (`scripts/verify-sitemap.js`):** keep all blocking checks; **cut unread review-only lines** `SITEMAP_UNNECESSARILY_SPLIT` and `SITEMAP_MULTIPLE_ARTIFACTS` under `classes.md` 1a (nothing in Astro reads them; `dev-cf-workers-deploy/scripts/deploy-core.ts` separately halts on live HTTP `SITEMAP_MULTIPLE_ARTIFACTS`).
   - **`schema-conformance` (`scripts/verify-schema-conformance.js`):** keep all blocking entity/`@id`/relationship/token checks; **cut unread review-only lines** `SCHEMA_REVIEW:DOUBLE_JSONLD` and `SCHEMA_REVIEW:GRAPH_PACKAGING` under `classes.md` 1a.
   - **`consent-lifecycle` (`scripts/verify-consent-lifecycle.js`):** keep all blocking Consent Mode v2 checks; **cut unread review-only line** `CONSENT_ACCEPT_MARKER_MISSING` under `classes.md` 1a (`script-execution` already fails closed when `[data-consent-accept]` is missing on deny-first `simple_banner` builds).
   - **`composition-coverage` (`scripts/verify-composition-coverage.js`):** keep all blocking coverage/binding/orphan/required-field checks and `.render-coverage-report.json` output; **cut `SECTION_DISCLAIMER_IN_NARRATIVE`** (Q3) and audit/cut unread `[TELEMETRY]` / `--no-strict` warning-only branches (`classes.md` 1a).
4. **Probe result for `convert-fit.ts`'s import of Check 28's module (and sibling cross-skill imports discovered in code):**
   - `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`importedNames`) imports **only `HELPER_SPECS`** (`['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs']`) from `dev-build-astro/scripts/lib/architecture/helper-loading-check.js`.
   - **Additional live cross-skill import discovered:** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertSitemapFinalizerPair`) imports `{ checkSitemapFinalizer, EXPECTED_FINALIZER_CONTRACT_VERSION }` from `dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js`, AND BOTH `sitemap-finalizer-check.js` and `site-url-check.js` import `analyzeHelperLoading` from `helper-loading-check.js`!
   - **Additional live intra-skill imports discovered:** `generate-status-pages.mjs` and `verify-href-gate.js` import `scan-helpers.js` (`splitFrontmatter`, `findFirstDisallowedHtmlTag`); `site-capture.ts`, `verify-thin-state.js`, `verify-composition-coverage.js`, `verify-page-map.js`, `check-extracted-entries.js`, and `design-create-compositions/scripts/check-candidate-bindings.js` import `composition-page-map-resolver.js`.
   - **Resolution:** Cutting Checks 26, 27, 28 (and Checks 1–4, 16–18) from `verify-astro-architecture.js` **stops calling them as Astro build gates**, while keeping `sitemap-finalizer-check.js`, `helper-loading-check.js` (or extracting `HELPER_SPECS` if `deploy-core.ts` later drops `assertSitemapFinalizerPair`), `scan-helpers.js`, and `composition-page-map-resolver.js` on disk as shared helper modules until their other consumers drop or relocate them!

**Reason:**
- Moves `architecture-compliance` from a 26-check monolith dominated by brittle source-shape regexes and byte-copy pins to 9 crisp, objective checks (built-output facts + silent-failure build rules), while eliminating every unread review/warning line across `sitemap-shape`, `schema-conformance`, and `consent-lifecycle` under `classes.md` 1a/2a — without breaking `dev-build-emdash` (`convert-fit.ts`), `dev-cf-workers-deploy` (`deploy-core.ts`), or `test-verify` (`image-coverage.md`, `site-capture.ts`).

**Cost:**
- Source-level drifts (e.g., byte-copy drift in `sitemap-finalizer.cjs` / `markdown-guard.ts`, or a CUSTOM page moved into a dynamic route) are caught later at build/built-output verification or at `dev-build-emdash` `convert-fit` / `dev-cf-workers-deploy` preflight rather than as an immediate Check 18/26/27/28/30 source failure.
- Keeps `sitemap-finalizer-check.js` and `helper-loading-check.js` on disk as library modules (not dead code, since `deploy-core.ts` and `convert-fit.ts` import them) until those sibling skills change.

### (2) Rejected options and reasons

- **Keep byte-copy checks (26, 27, 30) and source-shape checks (1–4, 16–18, 23, 25, 28) in `architecture-compliance`:** Directly violates `classes.md` 2a (a trivial whitespace or formatting edit in a consumer helper or a valid component refactor flips the gate while built `dist/` is identical) and duplicates built-output gates (`sitemap-shape`, `markdown-leak-dist`, `first-paint`, `composition-coverage`).
- **Delete `architecture-compliance` (`verify-astro-architecture.js`) altogether:** Drops 9 objective checks that have no other built-output substitute — most notably Check 15 (missing Tailwind plugins silently break typography), Check 19/20/22 (silent Tailwind v4 CSS/font drops), Check 21 (built font delivery), Check 29 (unoptimized public rasters), and Check 31 (missing footer office addresses).
- **Delete `helper-loading-check.js` and `sitemap-finalizer-check.js` files when cutting Checks 26 and 28:** Immediately breaks `dev-build-emdash/scripts/lib/convert-fit.ts` (`HELPER_SPECS`) and `dev-cf-workers-deploy/scripts/deploy-core.ts` (`checkSitemapFinalizer`, `EXPECTED_FINALIZER_CONTRACT_VERSION`).
- **Keep unread review-only lines in `sitemap-shape`, `schema-conformance`, and `consent-lifecycle`:** Violates `classes.md` 1a (warn-only checks nothing reads are deleted with their tests).

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`main`, `runSourceChecksSelfTest`) and all modules under `.claude/skills/dev-build-astro/scripts/lib/architecture/` (`structure-checks.js`, `rendering-checks.js`, `project-setup-checks.js`, `composition-checks.js`, `css-checks.js`, `motion-check.js`, `head-slot-check.js`, `sitemap-finalizer-check.js`, `site-url-check.js`, `helper-loading-check.js`, `markdown-guard-check.js`, `raster-image-check.js`, `footer-offices-check.js`, `scan-helpers.js`) — inspected 2026-12-05.
- **Tier 1:** `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`importedNames`, `replacedFileFindings`) — inspected 2026-12-05: imports `HELPER_SPECS` from `helper-loading-check.js`.
- **Tier 1:** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertSitemapFinalizerPair`) — inspected 2026-12-05: imports `checkSitemapFinalizer` and `EXPECTED_FINALIZER_CONTRACT_VERSION` from `sitemap-finalizer-check.js`, which in turn imports `analyzeHelperLoading` from `helper-loading-check.js`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`, `verify-schema-conformance.js`, `verify-consent-lifecycle.js`, `verify-composition-coverage.js`, and `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — inspected 2026-12-05: confirmed zero non-test readers for `SITEMAP_UNNECESSARILY_SPLIT`, `SITEMAP_MULTIPLE_ARTIFACTS` (in Astro), `SCHEMA_REVIEW:*`, `CONSENT_ACCEPT_MARKER_MISSING`, while confirming active readers for `.render-coverage-report.json`.
- **Tier 1:** `issues/chart/lean-check-classes/forks/classes.md` (`## Taken` 1a, 2a) and `standing-design.md` (`### Standing design lines`, proof-order line).

### (4) Pitfalls and what removes each

- **Hidden cross-skill module imports broken on file deletion:** `deploy-core.ts` imports `sitemap-finalizer-check.js` -> `helper-loading-check.js`; `convert-fit.ts` imports `HELPER_SPECS` from `helper-loading-check.js`; `generate-status-pages.mjs` and `verify-href-gate.js` import `scan-helpers.js`; `site-capture.ts` and `design-create-compositions` import `composition-page-map-resolver.js`. *Removal (probe before handoff + done-criterion):* before deleting any file under `scripts/lib/architecture/`, run `rg --glob '!*.jsonl' "lib/architecture/<file>" .claude` and require zero callers; keep shared library modules or relocate `HELPER_SPECS` with all importers updated in the same leaf.
- **Breaking `image-coverage.md` or `admin-client-handover` by deleting `.render-coverage-report.json`:** *Removal (part of option):* keep `.render-coverage-report.json` emission in `verify-composition-coverage.js` (removing only `verify-astro-architecture.js`'s redundant re-read/staleness warning and its `artifacts` dependency in `verification-gates.json`).
- **Breaking `schema-spine.test.ts` or `verify-sitemap.js` / `verify-schema-conformance.js` self-tests when cutting unread review lines:** `schema-spine.test.ts` explicitly asserts `SCHEMA_REVIEW:DOUBLE_JSONLD` exit 0, and `verify-sitemap.js` self-tests assert `SITEMAP_UNNECESSARILY_SPLIT` / `SITEMAP_MULTIPLE_ARTIFACTS`. *Removal (part of option):* update those assertions in the same leaf (verifying double JSON-LD / split sitemap simply pass exit 0 with no unread review noise) and keep `dev-cf-workers-deploy`'s own live HTTP `SITEMAP_MULTIPLE_ARTIFACTS` halt untouched.
- **Skipping operator approval on `classes.md` 2a cuts:** *Removal (operator step):* emit the full 14-branch `classes.md` 2a member table (branch, check function, why form/shape/duplicate, surviving check that still catches the real defect, recorded planted-defect proof) for one operator yes at handoff review before removing any 2a branch.

### (5) Questions the fork should ask and does not

- **Should `dev-cf-workers-deploy/scripts/deploy-core.ts` (`assertSitemapFinalizerPair`) also stop byte-checking `sitemap-finalizer.cjs` in a follow-up leaf (or own its own copy)** so `dev-build-astro` is not forced to keep `sitemap-finalizer-check.js` and `helper-loading-check.js` alive solely for deploy preflight?
- **Should the 9 surviving `architecture-compliance` checks be split into two crisp route-aligned scripts — fast source/config checks (8, 14, 15, 19, 20, 22) vs built-output checks (21, 29, 31)** — instead of one script with `--strict` / `[SKIP]` modes (see `runs.md` Q3)?

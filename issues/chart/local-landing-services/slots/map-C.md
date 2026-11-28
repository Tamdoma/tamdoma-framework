# Territory map, slot C: local-landing-services (#936)

Inspected on `main` (`7197f08c06`). All target files named in `#936` exist; no lock clash blocks building items 1–4. Item 5 (Yale guarantee wording) is consumer-record context only per `forks/signposts.md` `## Taken` (4a).

---

## 1. Current state on `main` and smallest change per decision item

### Item 1: Mobile competition reads
- **Main state** (observed: code on main):
  - `.claude/agents/arch-competition-reader/agent.md` (`## First Principles`, frontmatter `tools`) and `.claude/skills/arch-extract-competition-data/SKILL.md` drive the operator's Chrome via `mcp__claude-in-chrome__*` (`tabs_context_mcp`, `tabs_create_mcp`, `browser_batch`, `navigate`, `javascript_tool`, `tabs_close_mcp`) — no DevTools emulation MCP tool exists. `agent.md` forbids changing browser settings and reading browser profile files. `.claude/workflow/orchestrator.md` (browser policy section) grants `arch-competition-reader` the sole subagent exception to `pretool-personal-browser.ts:16`.
  - `.claude/skills/arch-extract-competition-data/scripts/serp-js.ts:14-30` extracts `#rso a h3` and `#footcnt` across 4 IIFEs with FNV-1a checksum `c` (max ~1,000–1,300 chars per tool output). Captures no viewport width.
  - `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts:120,322-367,376-396` (`RAW_SHAPE`, `parseRaw`, `pageOutcome`, `buildRead`) and `save-page.ts:41-71` have no mobile check (`NOT_MOBILE`) and keep all page-2 results verbatim without deduplicating page-1 `host/path` pairs.
- **Smallest change**:
  - Add `.claude/skills/arch-extract-competition-data/scripts/mobile-hold.ts` (holds the CDP WebSocket session with `Emulation.setDeviceMetricsOverride` iPhone 16 `393x852` dpr `3` `mobile:true`, `Emulation.setUserAgentOverride`, `Emulation.setTouchEmulationEnabled` so emulation persists across navigations) and `emulate-mobile.ts` (start/check/stop controller for `mobile-hold.ts`).
  - Add `w: innerWidth` to line 1 of `CITY_JS` and `AREA_JS` in `serp-js.ts:26-30` (covered by existing checksum `c`, +~8 bytes).
  - In `competition-reads.ts` (`RAW_SHAPE`, `pageOutcome`, `buildRead`) and `save-page.ts`: refuse missing or `w > 500` with `NOT_MOBILE` (before writing pending/read), and drop page-2 entries whose normalized `host/path` already appeared on page 1 when building the saved read.
  - Carve out `emulate-mobile.ts` / `mobile-hold.ts` as the single allowed browser-settings change in `agent.md`, `SKILL.md`, `read-google.md`, and `orchestrator.md`.

### Item 2: Local landing/home services section + landing signal + `comp-section-services-directory`
- **Main state** (observed: code on main):
  - **IA (`arch-create-ia`)**: `scripts/ia-plan.ts:75` `MARK_CLASSES` has `['competitor', 'directory', 'marketplace', 'article', 'local', 'other']` (no `landing`). `PLAN_ENTRY_SHAPE` (`ia-plan.ts:103-119`) has no `landing_services`. `competitorIndexes` (`ia-plan.ts:228-229`) checks `=== 'competitor'` only; `wireframe-evidence.ts:155` (`buildParseList`) also hardcodes `=== 'competitor'`. Merge thresholds live in `.claude/skills/arch-research-keywords/data/settings.yaml:24-30` (`merge_min_shared: 3`, `keep_max_shared: 1`, `model_decides_shared: 2`).
  - **Wireframe (`arch-create-wireframe`)**: `scripts/plan-units.ts:56-72` writes `route-facts.yaml` without `landing_services`. `scripts/verify-section-traceability.ts:44-56,181-182` enforces `AREA_SECTION_MISSING` for `local-area`, but has no `SERVICES_SECTION_MISSING` for local `gbp_landing_page` / plain local `home` stems. `libraries/section-patterns.md` (`## Services Sections`) already defines `services-grid`, and `## Child Pages` defines opt-in `child-links`.
  - **Write content (`write-content`)**: `scripts/carry-wireframe-briefs.ts:43,118-131` already builds script-owned `inputs.internal_links` rows for `child-links`; has no services-directory link builder and no `--business` flag (categories live in business `services/` markdown H2/H3 headings, not in `page-plan.yaml`).
  - **Components & compositions (`design-create-components`, `design-create-compositions`)**: `libraries/canonical-sections/` has `client-gallery.md`, `service-area-grid.md`, `comp-section-note.md`, `comp-section-text-units.md` (no `services-directory.md`). `kit/contracts.md` local-business table has 2 rows (`comp-section-client-gallery`, `comp-section-service-area-grid`), both triggered on `SERVICE`. **Blocker/trap found on main**: `scripts/verify-local-business-coverage.ts:59-62,143` hardcodes `localBusinessComponentIds` to those 2 IDs AND hardcodes `normalizePageType(row.pageTypeTrigger) === "service" && pageTypes.has("service")` — any `HOME|LOCATION` row is silently ignored unless line 143 is generalized! Also `_shared/schemas/section-shape-contract.ts:325-366` defines `child-listing` with `groups[].heading` + `groups[].items[].{title, content, href}`, but `required_fields: ['items']` (line 351) and `dev-build-astro/scripts/lib/composition/section-contract.js:226` omits `groups[].items[].content` from `NARRATIVE_FIELD_PATHS_BY_ROLE['child-listing']`.
  - **Writing verify (`test-verify`)**: `scripts/check-writing-pages.ts:11,46,123-128,315-327` checks `structure`, `section-missing`, `authoring-label-leak`, `proper-noun-source`, and reads only `spec.inputs.sections` and `spec.inputs.reviews` (never reads `spec.inputs.internal_links`).
- **Smallest change**:
  - **IA**: Add `'landing'` to `MARK_CLASSES` (`ia-plan.ts:75`). Export one helper `isCompetitorMark(c) = c === 'competitor' || c === 'landing'` and use it in `ia-plan.ts:229` AND `wireframe-evidence.ts:155` so service pages lose nothing and merge bands stay identical. Add `landingServices(inputs)` in `ia-plan.ts` reusing `inputs.bands` (`>= merge_min_shared` → `landing`, `<= keep_max_shared` → `keep`, else `model`), surface it in `plan-pages.ts`, add `landing_services: optional(list(text))` to `PLAN_ENTRY_SHAPE`, and validate it in `checkPagePlan` (`LANDING_SERVICES_MISMATCH`). Update `arch-create-ia` `kit/contracts.md`, `SKILL.md`, `detection/competitors.md`, `mapping/local-pages.md`.
  - **Wireframe**: Add `SERVICES_SECTION_MISSING` to `verify-section-traceability.ts:44-56,181-182` (refusing any local `gbp_landing_page` or plain local `home` stem missing the services section), update `libraries/section-patterns.md`, `kit/contracts.md`, `finalize/pool-stems.md`, `finalize/section-traceability.md`.
  - **Keywords → Write content → Verify**: Export `offeringCategories(business, route, settings)` in `arch-research-keywords/scripts/keyword-research.ts` (reading existing `services/` category headings). In `write-content/scripts/carry-wireframe-briefs.ts`, add `serviceRows` (mirroring `child-links`) emitting grouped rows (each service linked to its `city_service` route for that office when present, else its `service` route, with `category` and `featured: true|false` from `landing_services`). In `test-verify/scripts/check-writing-pages.ts`, add `'services-links'` to `WritingPageCheck` verifying every script-built service link `href` from the spec appears in the services section of the written page.
  - **Design**: Add `libraries/canonical-sections/services-directory.md` (`comp-section-services-directory`, `consumes_shape: ["child-listing"]`), add the `PLB|SAB | Any | HOME|LOCATION` row to `design-create-components/kit/contracts.md`, generalize `rowIsSatisfied` page-type matching in `verify-local-business-coverage.ts:143` + add `comp-section-services-directory` to `localBusinessComponentIds`, update `design-create-compositions/kit/contracts.md` and `local-business-coverage` fixtures, and align `child-listing` `groups[]` handling in `_shared/schemas/section-shape-contract.ts` + `section-contract.js:226`.

### Item 3: Keyword research input
- **Main state** (observed: code on main):
  - `.claude/skills/arch-research-keywords/scripts/keyword-research.ts:209,235-266` (`bullets`, `namedOfferings`): reads every `- ` line in list files (`categories.md`, `overview.md`) verbatim, so `- **Ant Control**: description` or names with `(` / `,` pass straight into `plan.yaml` and `ideas-tasks.json` and fail at DataForSEO.
  - `keyword-research.ts:383-420` (`localPlan`) always includes all offerings; `buildPhrases` (`keyword-research.ts:761`) loops `for (const office of plan.offices) for (const offering of plan.offerings) requiredVolume(...)`, so a homepage-only walk cannot build `phrases.yaml` without paying for every offering's volume.
- **Smallest change**:
  - In `namedOfferings()` (`keyword-research.ts:235-266`), validate every extracted offering name with file path + 1-based line number before returning: refuse DataForSEO-invalid characters (`(`, `)`, `,`, `:`, `;`, `*`, etc.) and bold-bullet inline descriptions (`**Name**: ...` / `**Name** — ...`) with a clear `KeywordResearchError` before any file write or paid call — never strip silently.
  - Add `--scope homepage` (optional; default full) to `plan-keywords.ts` / `Plan` (`scope?: 'homepage'`), where homepage scope plans only the office/homepage term (skipping offering `ideasTasks` and skipping the `plan.offerings` loop in `buildPhrases:761` and `localPlan` city_phrases).

### Item 4: Walk friction (`batch-lane.ts`, `phase-sequence`, `geo-areas.md`)
- **Main state** (observed: code on main):
  - `.claude/skills/_shared/scripts/batch-size-fit.ts:67-74` (`batchHandoffJson`) hardcodes `mode: 'blueprint'`, `blueprint: normalizeHandoffBlueprint(f.blueprint)`, `phase: f.phase`.
  - `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:30,48` skips `mode: 'direct'` handoffs; `.claude/hooks/validation/validate-phase-sequence.ts:199-207` blocks any handoff carrying `blueprint` or `phase` while canonical state is in Direct mode (`admin-mini-blueprint` walk).
  - Four readers already assume `locations/<office>/geo-areas.md`: `keyword-research.ts:361`, `arch-create-wireframe/kit/contracts.md:201` + `verify-section-traceability.ts:140-152`, `write-content/subroutines/prep/extract-unit-specs.md`, and `write-research-voc/libraries/local-facts.md`. Meanwhile `.claude/skills/admin-add-business-records/SKILL.md` (`facts/gbp-profiles.yaml` section) mentions `business/locations/<name>/` without requiring or checking `geo-areas.md` at intake, so a flat `locations/<office>.md` fails only at wireframe finalize (`SOURCE_UNRESOLVED`).
- **Smallest change**:
  - Add walk/direct support to `batchHandoffJson` (`batch-size-fit.ts:67-74`) and `batch-lane.ts` (`create`/`fit`/`rewrite`/`repair`): when emitting for a direct/walk lane, set `mode: 'direct'` and omit `blueprint` and `phase`.
  - Fix the `geo-areas.md` mismatch at one shared home (see Open Fork F5).
  - *(Observation-only note, not in decision items)*: `#936` `## Observation` also notes a finalize r2 log written under `.spec/architecture/logs` instead of the workspace; check `logDirRel` validation in `batch-lane.ts:87` during F5 rather than expanding scope.

---

## 2. Open forks (only what `#936` leaves open)

### F1. CDP attach path for `emulate-mobile.ts` / `mobile-hold.ts` (Item 1)
- **Question**: How does `mobile-hold.ts` find and attach to the operator's Chrome tab without violating `arch-competition-reader/agent.md` ("Never read browser profile files")?
- **Options**:
  - **F1a (pick)**: Connect via HTTP CDP discovery on `CHROME_CDP_URL` (default `http://127.0.0.1:9222/json/list`, no profile files touched), match the reader's tab by URL/target ID (e.g., blank/new tab or `google.com`), hold the WebSocket open with `Emulation.setDeviceMetricsOverride` (`393x852`, dpr `3`, `mobile: true`), `Emulation.setUserAgentOverride` (iPhone 16 iOS Safari/Chrome UA), `Emulation.setTouchEmulationEnabled`, and exit loudly with `CDP_UNAVAILABLE` (naming the `--remote-debugging-port` prerequisite) if unreachable.
  - **F1b**: Also fall back to reading Chrome's `DevToolsActivePort` file inside `~/.config/google-chrome/` (Chrome 136+ `chrome://inspect/#remote-debugging` mode) and carve out `DevToolsActivePort` in `agent.md`.
- **Why F1a**: Zero browser profile reads (keeps `agent.md` security boundary intact), works identically against a mock local WebSocket/HTTP server in deterministic tests, and fails cleanly instead of scraping profile paths.
- **What each could break later**: F1a requires the operator's Chrome to launch with `--remote-debugging-port` (needs one-line operator setup check at charting — if Ivan's Omarchy Chrome uses Chrome 136+ `DevToolsActivePort` without port 9222, F1b becomes necessary; observe once at charting). F1b weakens the "never touch profile dir" invariant.

### F2. Services-section ID, band config, and category-data plumbing (Item 2)
- **Question**: (a) What wireframe section ID is enforced by `SERVICES_SECTION_MISSING`? (b) Does `landing_services` reuse `settings.yaml` `merge_bands` or add a new config block? (c) How do service categories reach `carry-wireframe-briefs.ts`?
- **Options**:
  - **F2a (pick)**:
    - Section ID: `services-directory` (or accept `services-directory` and map existing fixed homepage `services-grid` → `services-directory` in `section-patterns.md` so there is one canonical services section ID on local landing/home pages, avoiding two competing IDs).
    - Band config: reuse `settings.yaml` `merge_bands` (`merge_min_shared: 3`, `keep_max_shared: 1`, `model_decides_shared: 2`) — matches the decision literally ("banded like merges: 3+ landing, 2 model, else keep"), zero new config keys.
    - Categories to `carry-wireframe-briefs.ts`: add optional `--business <dir>` to `carry-wireframe-briefs.ts` (reading `offeringCategories()` from `keyword-research.ts`, one home per fact) rather than duplicating category headings into `page-plan.yaml`.
  - **F2b**: Keep `services-grid` as the ID and add a separate `landing_bands` block in `settings.yaml` + stamp categories onto `page-plan.yaml`.
- **Why F2a**: One home per fact (`services/` record owns categories; `merge_bands` owns the 3/2/1 thresholds), and one unambiguous section ID (`services-directory`) matches `comp-section-services-directory` cleanly without overloading legacy `services-grid` specs.
- **What each could break later**: F2a requires updating existing `home` fixed-list fixtures/tests if `services-grid` is replaced (or accepting `services-directory` on local landing/home stems while leaving non-local `services-grid` intact — safer!). F2b duplicates category state into `page-plan.yaml` so record edits drift until IA reruns.

### F3. `child-listing` schema fit and `verify-local-business-coverage.ts` trigger (Item 2)
- **Question**: How does `comp-section-services-directory` satisfy `_shared/schemas/section-shape-contract.ts` (`child-listing`) and `verify-local-business-coverage.ts` without breaking existing fixtures or EmDash text-only carving?
- **Options**:
  - **F3a (pick)**:
    - Keep `child-listing` role in `section-shape-contract.ts` unchanged in shape, relax its unbound required-collection rule so *either* `items` or `groups` satisfies it (matching existing `groups[].items[]` already in lines 334–337), add `groups[].items[].content` to `NARRATIVE_FIELD_PATHS_BY_ROLE['child-listing']` in `section-contract.js:226`, and encode featured-card vs plain-pill by presence of `content` (featured cards have icon/name + one-line `content`; plain pills have `title` + `href` only — zero new role fields, EmDash `generate-emdash-block-map.ts` stays compatible).
    - In `design-create-components/kit/contracts.md`, trigger `comp-section-services-directory` on `PLB|SAB | Any | HOME|LOCATION`; generalize `verify-local-business-coverage.ts:143` to match `|`-separated `pageTypeTrigger` tokens against `pageTypes`; add a dedicated positive fixture (with `HOME` or `LOCATION` page) and keep `plb-pest-control-positive` (`pageType: "CUSTOM"` for `/`) clean or update it to `HOME` with `expected.json` updated.
  - **F3b**: Add explicit `featured: boolean` and `icon: string` fields to `child-listing` in `section-shape-contract.ts`, `block-map.json`, and `generate-emdash-block-map.ts`.
- **Why F3a**: Avoids cascading schema/EmDash block-map churn while honoring the decision's `child-listing` binding; `comp-section-services-directory` already knows featured items carry a one-line description (`content`) + icon, while plain links are pills (`title` + `href`).
- **What each could break later**: F3a cannot represent a featured card with an empty description or a plain link with a description (not requested by the decision, which specifies featured = icon+name+one line, rest = plain links). F3b touches EmDash block-map generation and every `child-listing` consumer test.

### F4. Homepage-only keyword scope & service-name character gate (Item 3)
- **Question**: (a) What exact character rule does `plan-keywords` enforce? (b) How is homepage-only walk scope passed?
- **Options**:
  - **F4a (pick)**:
    - Character gate in `namedOfferings()` (`keyword-research.ts:235-266`): refuse any offering name containing characters Google Ads/DataForSEO rejects (`[(),;:*_~`[\]{}|<>!@#$%^&+=\\/?"]` or `**` bold markers / `:` inline descriptions) — exact allowed set verified once against DataForSEO docs/probe — printing `<file>:<line>: invalid service name "<raw>"` before any write/API call.
    - Homepage scope: `--scope homepage` on `plan-keywords.ts` (persisted as `scope: homepage` in `plan.yaml`), where `ideasTasks` emits only homepage/region tasks (or none if already pinned) and `buildPhrases` skips offering volume checks (`keyword-research.ts:761`) and produces `pages: [{page: 'home', ...}, {page: 'city/<c>', ...}]` only.
  - **F4b**: Infer homepage-only scope implicitly when `services/` is empty or `volume-tasks` has no offering rows.
- **Why F4a**: Explicit `--scope homepage` never silently skips missing volumes on a full-site run; refusing at `namedOfferings()` catches bad names across every route (`local`, `national`, `ecommerce`) with file:line provenance.
- **What each could break later**: F4a's character allowlist must allow valid symbols Google Ads accepts (e.g., `-`, `'`, `&`? — verify `&` and `/` in DataForSEO probe!). F4b would turn genuine missing-volume bugs on full runs into silent homepage-only runs.

### F5. Walk-mode handoffs in `batch-lane.ts` & `geo-areas.md` single home (Item 4)
- **Question**: (a) How does `batch-lane.ts create` choose `mode: 'direct'` vs `mode: 'blueprint'`? (b) Should `geo-areas.md` be read from `locations/<office>.md` as a fallback, or enforced at intake?
- **Options**:
  - **F5a (pick)**:
    - `batch-lane.ts`: detect walk/direct mode from a single source — either `--mode direct` flag on `create`/`fit`/`rewrite`/`repair` (or `mode: direct` in the manifest, omitting `blueprint` requirement in `blueprintOf` when `mode === 'direct'`), emitting `mode: 'direct'` without `blueprint`/`phase` in `batchHandoffJson` (`batch-size-fit.ts:67-74`). Prefer **auto-reading active canonical state** (`findStateFile()` in Direct mode) ONLY as a guard, and driving emission from explicit `--mode direct` (or manifest `mode: direct`) so `batch-lane.ts` stays deterministic and pure in tests without ambient `.spec/` state!
    - `geo-areas.md`: **one home (`locations/<office>/geo-areas.md`) enforced early at intake** (`admin-add-business-records` `check-business-facts.ts` checks local offices for `locations/<office>/geo-areas.md`, naming flat `locations/<office>.md` as misplaced when found) — OR one shared `resolveGeoAreasPath(business, office)` helper in `business-facts.ts` used by all 4 readers (`keyword-research.ts:361`, `verify-section-traceability.ts:140`, `write-content`, `write-research-voc`). **Pick: enforce `locations/<office>/geo-areas.md` at intake (`check-business-facts.ts`)** (delete the ambiguity instead of maintaining two paths across 4 skills + prompt docs).
  - **F5b**: Auto-switch `batch-lane.ts` purely from `.spec/orchestrator/state.md` on disk, and add `locations/<office>.md` fallback to all 4 `geo-areas.md` readers.
- **Why F5a**: Keeps `batch-lane.ts` pure/testable (no hidden global state coupling in `batch-lane-fixtures.test.ts`), and upholds "one home per fact" for `geo-areas.md` instead of multiplying two-path lookup rules across 4 skills and their prose contracts.
- **What each could break later**: F5a's explicit `--mode direct` requires mini-blueprint walk callers to pass it (document in `admin-mini-blueprint/SKILL.md` / `batch-lane.ts` usage; add a refusal if state is Direct mode and `--mode blueprint` is passed? Even better: `phase-sequence` already refuses it). F5a's intake check won't silently accept legacy flat `locations/<office>.md` files without moving them (acceptable under signposts 4a: new walks only).

---

## 3. Proof per done-clause & required charting observations

### Cheapest deterministic proof per "Done when:" clause
1. **"mobile reads saved" (`NOT_MOBILE`, iPhone 16 emulation, page-2 dedup)**:
   - Unit/boundary test against `save-page.ts`, `competition-reads.ts`, `serp-js.ts`: replay signed raw lines with `w: 393` (pass), `w: 1280` (exit 1 `NOT_MOBILE`), missing `w` (exit 1 `NOT_MOBILE`), and page-2 containing a page-1 `host/path` (dropped from saved `results`).
   - Local mock CDP HTTP + WebSocket server test for `emulate-mobile.ts` + `mobile-hold.ts`: asserts `Emulation.setDeviceMetricsOverride` (`393x852`, dpr `3`, `mobile: true`), `Emulation.setUserAgentOverride`, `Emulation.setTouchEmulationEnabled` are sent and held open until `stop`.
   - Reuse/extend `.claude/hooks/tests/ia-spine.test.ts` (stage 3 reads).
2. **"location/home wireframe with the grouped services section, featured cards for landing services"**:
   - Extend `.claude/hooks/tests/ia-spine.test.ts` with a local fixture containing `landing`-marked page-1 results across bands (3+ → `landing`, 2 → `model`, ≤1 → `keep`): proves `plan-pages.ts` emits `landing_services`, `check-page-plan.ts` enforces `LANDING_SERVICES_MISMATCH`, and merge bands + service-page `buildParseList` are unchanged.
   - Extend `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` (and `test/section-traceability/`): local `gbp_landing_page` and plain local `home` stems pass with `services-directory` and fail `SERVICES_SECTION_MISSING` without it.
   - Run `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` + `.claude/hooks/tests/extract-template-family-spine.test.ts` with a grouped `child-listing` services-directory fixture proving `comp-section-services-directory` triggers on `PLB|SAB` `HOME|LOCATION` and extracts cleanly.
3. **"script-built links that pass the services-links check"**:
   - Extend `.claude/hooks/tests/check-writing-pages.test.ts` + a `carry-wireframe-briefs.ts` boundary test: proves `carry-wireframe-briefs.ts` writes grouped service links (preferring `city_service` route for that office over `service` route, tagging featured from `landing_services`), and `check-writing-pages.ts` passes when all links are present in the services section and fails `services-links` when one is dropped.
4. **"no manual handoff edits" + keyword input + geo-areas**:
   - Extend `.claude/hooks/tests/batch-lane-fixtures.test.ts`: `batch-lane.ts create --mode direct` emits a `mode: 'direct'` handoff (no `blueprint`/`phase`) that passes `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` under a Direct-mode state fixture.
   - Unit test on `plan-keywords.ts` / `build-phrases.ts`: bad service names (`(`, `,`, `**Bold**: desc`) exit 1 naming `file:line` before writing `ideas-tasks.json`; `--scope homepage` builds `phrases.yaml` without offering volumes.
   - Unit test on `check-business-facts.ts` (intake): local office missing `locations/<office>/geo-areas.md` (including flat `locations/<office>.md`) fails at intake with actionable path message.

### External operations needing ONE read-only observation at charting (signposts 5a)
1. **Browser mobile emulation + live Google mobile SERP DOM** (zero paid cost):
   - Smallest call: verify how the operator's Chrome exposes CDP on this machine (`http://127.0.0.1:9222/json/version` or `DevToolsActivePort`), attach one CDP iPhone 16 emulation session on a single Google query (e.g. `pest control`), and observe: (a) `window.innerWidth` (`393`), (b) whether `#rso a h3` and `#footcnt` match organic results and location footer on **mobile** Google SERP (or what mobile selector `serp-js.ts` needs!), and (c) whether Google serves mobile SERP markup under iPhone 16 UA + metrics.
2. **DataForSEO Google Ads invalid-character behavior** (cheapest read-only check; check docs/recorded error first, 1 tiny live call under standing 3b only if docs leave `&`/`/`/`-` ambiguous):
   - Confirm exact character class rejected by `keywords_data/google_ads/keywords_for_keywords/live` and `search_volume/live` (specifically `(`, `)`, `,`, `:`, `*`, `&`, `/`) so `namedOfferings()` neither under-rejects nor false-positives valid names like `heating & cooling`.

---

## 4. Proposed leaf split (independently checkable, real dependencies only)

1. **`mobile-competition-reads`** (Item 1): `emulate-mobile.ts`, `mobile-hold.ts`, `serp-js.ts` (`w` width + verified mobile selector), `competition-reads.ts` + `save-page.ts` (`NOT_MOBILE` + page-2 dedup), `agent.md`, `SKILL.md`, `read-google.md`, `orchestrator.md`. *Deps: none (needs charting probe #1).*
2. **`keyword-input-and-homepage-scope`** (Item 3 + `offeringCategories` export): `namedOfferings` bad-name refusal (`file:line`), `offeringCategories` helper in `keyword-research.ts`, `--scope homepage` in `plan-keywords.ts` + `build-phrases.ts`. *Deps: none (needs charting probe #2).*
3. **`walk-batch-and-geo-areas`** (Item 4): `batch-lane.ts` + `batch-size-fit.ts` direct/walk handoff mode (verified against `phase-sequence.ts`), `check-business-facts.ts` intake gate for `locations/<office>/geo-areas.md`. *Deps: none.*
4. **`local-landing-services-pipeline`** (Item 2 — IA → Wireframe → Write → Verify): `landing` mark + `isCompetitorMark` + `landingServices` + `LANDING_SERVICES_MISMATCH` (`arch-create-ia` + `wireframe-evidence.ts`), `SERVICES_SECTION_MISSING` (`arch-create-wireframe`), script-built grouped `serviceRows` (`write-content/scripts/carry-wireframe-briefs.ts`), `services-links` check (`test-verify/scripts/check-writing-pages.ts`). *Deps: `blocked-by: keyword-input-and-homepage-scope` (imports `offeringCategories` from `keyword-research.ts`).*
5. **`services-directory-component-contract`** (Item 2 — Design + Composition contract): `libraries/canonical-sections/services-directory.md`, `design-create-components/kit/contracts.md`, `verify-local-business-coverage.ts` (`HOME|LOCATION` trigger + fixtures), `design-create-compositions/kit/contracts.md`, `_shared/schemas/section-shape-contract.ts` + `section-contract.js` (`child-listing` `groups[]`). *Deps: none (can run in parallel with Leaf 4 once F2/F3 lock the section ID and `child-listing` `groups[]` contract).*

---

## 5. Pitfalls over the work's lifetime and what removes each

1. **Mobile Google SERP DOM differs from desktop `#rso a h3` / `#footcnt`**: Desktop selectors can return 0 results (`EMPTY`) or miss the mobile footer (`FOOTER_MISMATCH`) once DevTools iPhone 16 emulation is active. *Removed by*: charting probe #1 verifying exact mobile SERP selectors before locking `serp-js.ts`.
2. **`landing` marks accidentally shrinking service-page competitor counts**: `ia-plan.ts:229` and `wireframe-evidence.ts:155` both check `=== 'competitor'`. Forgetting either site breaks merge bands, thin-read detection, title suggestions, or wireframe parse lists. *Removed by*: one exported `isCompetitorMark()` helper in `ia-plan.ts` reused in `wireframe-evidence.ts` + regression assertions in `ia-spine.test.ts` that `landing`-marked results keep identical merge bands and parse lists.
3. **Orphaned `mobile-hold.ts` CDP process / lost emulation mid-run**: If the reader crashes or forgets `stop`, a background `mobile-hold.ts` leaks; if it dies early, reads silently revert to desktop. *Removed by*: PID file with idle timeout in `mobile-hold.ts`, mandatory `NOT_MOBILE` gate (`w > 500` or missing) in `save-page.ts` so desktop reads can never save silently, and `stop` in `read-google.md` exit/halt steps.
4. **`verify-local-business-coverage.ts` silently ignoring `HOME|LOCATION` triggers**: Line 143 hardcodes `=== "service"`; without fixing it, a new contract table row passes all existing tests while never firing in production. *Removed by*: generalizing `rowIsSatisfied` to match any `|`-separated `pageTypeTrigger` token + positive/negative `HOME` and `LOCATION` fixtures.
5. **Unbound `child-listing` `SECTION_FIELD_EMPTY` on grouped services directory**: `section-shape-contract.ts:351` requires flat `items`, whereas a grouped directory emits `groups[].items[]`. *Removed by*: updating `child-listing` required-collection check and `NARRATIVE_FIELD_PATHS_BY_ROLE` in Leaf 5, proven through `extract-template-family-spine.test.ts`.
6. **Silent stripping or over-strict regex in `plan-keywords`**: Stripping punctuation hides dirty business records (violating decision item 3); an untested regex rejects valid service names with `&` or `-`. *Removed by*: refusing with `file:line` in `namedOfferings()` using the exact verified DataForSEO character rule.
7. **Existing `ia-spine` / `wireframe` / `batch-lane` fixtures breaking on new mandatory fields**: `save-page` fixtures lack `w`, existing `gbp_landing_page` wireframe fixtures may lack `services-directory`, and `plb-pest-control-positive` has `pageType: "CUSTOM"` on `/`. *Removed by*: explicitly auditing and updating committed fixtures inside each leaf's own boundary test rather than adding silent backward-compat bypasses (per signposts 1a/4a: new walks only, truthful gates).

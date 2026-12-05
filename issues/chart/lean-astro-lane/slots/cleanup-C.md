# Fork notes: cleanup (slot C, 2026-12-05)

Chart: `lean-astro-lane` — fork `cleanup.md` (*Checkers, routes and dead parts inside the lane*).

Evidence tiers used below:
- **Tier 1:** Primary repository code, tests, fixtures, byte/packet measurements, and locked chart decisions inspected on 2026-12-05 (cited by path and function/heading, never line numbers).
- **Tier 2:** Upstream specifications / practitioner evidence where relevant.
- **Tier 3:** Verbatim operator intake, chart destination, and session signposts (`CHART.md`, `signposts.md`, `semi-signposts.md`).

---

## 1. Offer-lane `check-extracted-entries.js`: trim to facts; website derivation stays

### (1) Pick, reason, and cost

**Pick:** **Adopt whole — trim `scripts/check-extracted-entries.js` on the offer lane to objective facts only (data file exists and parses, required keys / `binding.shown` not blank, no placeholder tokens or placeholder hosts in targets, route/media references resolve, manifest/log unit existence), delete its heuristic prose matchers (`synthesize`, `auditCoverage`, and the two-pass `EVIDENCE` / `--coverage-log` loop) together with `test/check-extracted-entries/` (775 fixture files) and `scripts/verify-check-extracted-entries-fixtures.ts`; keep website scripted derivation (`derive-page-data.ts`, `extract-template-family.ts`, `lib/page-data/`) untouched; defer any model-extraction comparison trial to a later measured question.**

**Reason:**
- **Biggest maintenance hotspot in the entire lane:** Direct history/map facts show `check-extracted-entries.js` plus its tests accounted for 31–41 unique fix commits since 2026-10-03 and ballooned to 1,296 lines of code plus **775 fixture files** (`test/check-extracted-entries/`). Almost all of that churn sits inside `synthesize()` and `auditCoverage()` — 350+ lines of fragile heuristics (`norm`, `stripInline`, `sourceFitsValue`, `pricePartner`, `captionPartner`, `table-row-part`, `h3Root`, `collectValues`) attempting to reverse-engineer whether extracted JSON fields match writer markdown prose.
- **Direct violation of `signposts.md` 4a:** Guessing prose equivalence and table/caption pairing in deterministic JS is the textbook anti-pattern the operator banned; by contrast, the 4 surviving checks are pure binary/exists facts (`readJson` valid JSON, `blankShownCovered` / required fields non-blank, `PLACEHOLDER_TOKENS`/`PLACEHOLDER_HOSTS` on link targets in `leafTargetVerdict`, and `leafMediaResolves` + `routes.has(...)` reference resolution).
- **Website lane is unaffected:** Confirmed in code that `check-extracted-entries.js` runs ONLY on the offer lane (`subroutines/finalize/coverage.md` `#### Offer lane`), while the website lane already runs scripted derivation (`prep/derive-page-data` → `derive-page-data.ts` + `extract-template-family.ts`) and closes `development-data-extraction` on an empty manifest (admitted by `lean-walk-control/forks/advance.md` 2a). Leaving website derivation untouched keeps this chart focused and avoids unmeasured churn.

**Cost:**
- On the offer lane (`advertising-landing-page`), an extracted JSON file that parses validly, populates required keys, contains no placeholder targets, and resolves every asset/route reference, yet silently omits an optional secondary writer paragraph, will no longer emit an `EVIDENCE unbound-unit` line during `data-extraction-finalize`; content completeness rests on the extraction model and downstream `finished-site-review` (`shape-fit` / `missing-action`).

### (2) Rejected options and reasons

- **Keep `check-extracted-entries.js` heuristic matchers and 775 fixtures:** Preserves the lane's single largest fix-commit sink and 775 fixture files solely to maintain a brittle prose-matching engine barred by `signposts.md` 4a.
- **Delete `check-extracted-entries.js` completely with no offer-lane fact check:** Leaves the offer lane (which bypasses website `derive-page-data.ts`) with no early mechanical check against broken JSON, blank required fields, placeholder URLs (`example.com`, `tbd`, `#`), or broken local asset/route refs before page assembly.
- **Replace website scripted derivation (`lib/page-data/derive.ts`, `item-grammar.ts`) with model extraction inside this chart:** Unmeasured architectural rewrite outside the converged destination; website derivation landed recently (2026-11-24/25, with 16 of its 28 commits in its landing week) and any switch requires a separate paired bench trial.

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`synthesize`, `auditCoverage`, `sourceFitsValue`, `leafMediaResolves`, `leafTargetVerdict`, `checkLeafTargets`, `checkSecondaryUnit`, `main`) — inspected 2026-12-05: 1,296 lines; heuristic writer-prose matching lives in `synthesize`/`auditCoverage`, separable from JSON parse, `blankShownCovered`, `PLACEHOLDER_TOKENS`/`PLACEHOLDER_HOSTS`, and target/media resolution.
- **Tier 1:** `.claude/skills/dev-build-astro/test/check-extracted-entries/` — measured 2026-12-05: **775 files**; wired via `package.json` `test:check-extracted-entries` (`framework:verify:rest-c`).
- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (`#### Website lane`, `#### Offer lane`) — inspected 2026-12-05: confirms `check-extracted-entries.js` runs only on the offer lane and drives the two-pass `--coverage-log` `EVIDENCE-CHOICE` loop.
- **Tier 1:** `issues/chart/lean-astro-lane/slots/map-merged.md` (`## After rebuttals` E1, E2) and `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` 4a).

### (4) Pitfalls and what removes each

- **Stale two-pass `--coverage-log` / `EVIDENCE-CHOICE` prose left in `finalize/coverage.md`:** Once `auditCoverage` goes, nothing emits `EVIDENCE ... unbound-unit`, so instructing the finalize model to write `EVIDENCE-CHOICE` lines and rerun with `--coverage-log` becomes dead/confusing instructions. *Removal (part of option):* simplify `finalize/coverage.md` `#### Offer lane` in the same leaf to one pass of the trimmed fact checker, keeping `producerOf` routing for real fact findings.
- **Orphaned helper `checkCoverageChoices` in `design-create-compositions/scripts/lib/candidate-binding.js`:** `check-extracted-entries.js` imports `{ buildInventory, checkBinding, checkCoverageChoices, isLandingCopyMarkdown, EXTERNAL_SCHEME, ASSET_EXT }` from `candidate-binding.js`. *Removal (probe before handoff):* grep `.claude/` for `checkCoverageChoices` and `isLandingCopyMarkdown`; delete any helper that has zero remaining callers outside `check-extracted-entries.js` (keeping `buildInventory`/`checkBinding` for `design-create-compositions/scripts/check-candidate-bindings.js`).
- **Breaking `package.json` `test:check-extracted-entries` / `framework:verify:rest-c` and `verify-aliases.test.ts`:** *Removal (part of option + done-criterion):* replace the 775-file fixture suite with one compact objective-fact test (covering missing/malformed JSON, blank required key, placeholder target/host, unresolved route/media ref, and one clean pass) under `standing-design.md` proof-order, updating `package.json` and keeping `verify-aliases.test.ts` green.
- **Accidental deletion of `PLACEHOLDER_TOKENS` for URL targets vs prose:** `PLACEHOLDER_TOKENS` includes `'test'` and `'example'`, which are legitimate in prose but invalid as bare URL targets (`href="example"`). *Removal (part of option):* keep `PLACEHOLDER_TOKENS` / `PLACEHOLDER_HOSTS` scoped strictly to link/target fields (`leafTargetVerdict`), never running on prose strings.

### (5) Questions the fork should ask and does not

- **Should the offer lane (`advertising-landing-page`) eventually migrate onto `derive-page-data.ts` (one derivation implementation per `signposts.md` 8a) instead of maintaining a separate extraction + checker pipeline?** Defer explicitly alongside the model-extraction trial, since the offer lane reads `landing-page.md` rather than website `manifest.yaml`.

---

## 2. `verify-mockup-fidelity.js` survivors and where likeness judgment is recorded (including direct builds)

### (1) Pick, reason, and cost

**Pick:**
1. **Script survivors (`verify-mockup-fidelity.js` trimmed to objective facts only, registered on `component-build` and `default` per `runs.md` Q3):**
   - When `component_library_path` is bound, verify `_component-map.json` exists, parses as JSON, carries `$schema === "component-map-v1"`, and every entry has valid `status` (`matched | inline | needs-creation`, refusing `needs-creation`), valid `source` (`variant | content | ia`), valid `category` (when present, in `ALLOWED_CATEGORIES`), and valid `consumes_shape` roles against `SECTION_SHAPE_BY_ROLE` (via `componentRequiresShape`).
   - Verify every `matched` `comp-*` entry declares a non-empty `astroComponent` whose file **actually exists on disk** under `<project>/src/components/` (or `<project>/src/offers/<slug>/components/` when `--offer-slug` is bound).
   - **Delete** `--mockup-path` requirement, `extractMarkers`, `extractDataSections`, `stripSectionPadding`, `normalizeClassTokens`, `compIdToRoot`, tag/id/class string comparisons, and duplicate/dynamic `data-section` checks.
2. **Where the model's likeness judgment is recorded:**
   - **Before `layouts` (blueprint `component-build` route -> `phases/fidelity-gate.md`):** Recorded in `fidelity_report` inside `handoff.outputs.log_path` (the execution log the `component-build` worker already writes): per component, record choice (`match | adapted | gap`), reason, and the evidence weighed (library `comp-*` / mockup section and built `.astro` file).
   - **On direct builds with no later `test-verify` / `finished-site-review` (`default` route or standalone invocation — D M2):** Recorded in a `## Fidelity / Likeness Judgment` section inside `build_report` in `handoff.outputs.log_path` (the execution log `phases/build-verify` already writes), naming choice, reason, evidence weighed, and explicitly stating what stays unproven when no headless browser screenshots were captured.

**Reason:**
- Follows `standing-design.md` model-choice line verbatim: deterministic code checks only the one-right-answer schema and file-existence facts (closing an existing gap — today `verify-mockup-fidelity.js` does NOT even check whether `entry.astroComponent` exists on disk, and skips itself completely whenever `mockup_path` is absent!), while the model records its likeness judgment, reason, and evidence in the exact artifact the work already writes (`handoff.outputs.log_path`), with zero new files and zero wording checks.
- On blueprint walks, `finished-site-review` performs rendered screenshot judgment after `build-verify`, while the pre-layout `fidelity_report` record catches component omissions before `layouts` and parallel `page-assembly` fan out. On direct builds with no later `test-verify`, recording the judgment inside `build_report` closes D M2 without spawning an extra review session or inventing a new artifact.

**Cost:**
- Class-token differences and root-tag differences between `_component-library.html` and `.astro` component source files no longer halt `verify-mockup-fidelity.js` mechanically; likeness relies on the component-build model's recorded check and (on blueprint walks) `finished-site-review`'s rendered captures.

### (2) Rejected options and reasons

- **Keep `verify-mockup-fidelity.js --strict` tag/id/class string matching:** Classic `classes.md` 2a form-over-function check requiring padding-stripping regexes, sorted class-token sets, multi-specimen fallbacks, and `-image` alias heuristics — and still skipped itself whenever `mockup_path` was absent.
- **Delete `verify-mockup-fidelity.js` entirely:** Drops deterministic schema/`consumes_shape` validation and `comp-*` -> file-existence verification before `page-assembly` batches fan out.
- **Create a separate `likeness-report.json` file or run `finished-site-review` on every direct build:** Adds new artifact schemas or heavy browser review sessions to direct builds, violating `standing-design.md` ("in an artifact the work already writes") and operator values (simplicity, speed, price).

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (`stripSectionPadding`, `normalizeClassTokens`, `compIdToRoot`, `extractMarkers`, `extractDataSections`, `main`) — inspected 2026-12-05: requires `--mockup-path`, compares stripped class strings, and checks `entry.astroComponent` non-empty string only — never `fs.existsSync` for the mapped `.astro` file.
- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (`outputs: fidelity_report`, `### Gate 1: Mockup Fidelity Check`) and `build-verify.md` (`outputs: build_report`) — inspected 2026-12-05: both already write reports into `handoff.outputs.log_path`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` — inspected 2026-12-05: imported by `lib/architecture/composition-checks.js` (`scanElements`), so deleting `verify-mockup-fidelity.js`'s HTML scanning does not imply deleting `comp-section-scan.js` while Check 16 still uses it.
- **Tier 1:** `standing-design.md` (`### Standing design lines`, model-choice line).

### (4) Pitfalls and what removes each

- **Cross-skill docs still claiming `verify-mockup-fidelity.js` enforces `compIdToRoot` / duplicate `data-section`:** Found in `design-create-components/kit/contracts.md`, `design-create-components/libraries/naming-convention.md`, `dev-build-astro/kit/pattern-thin-note.md`, `kit/pattern-section-container.astro`, and `subroutines/phases/component-library-analysis.md`. *Removal (part of option):* update those docs in the same leaf so writer/producer docs match the surviving checker contract (standing design: writer and checker share one rule definition).
- **Existing tests asserting old tag/class mismatch behavior:** `.claude/hooks/tests/internal-gate-function.test.ts`, `wireframe-readers-move.test.ts`, `fidelity-role-source.test.ts`, `shape-membership-contract.test.ts`, and `.claude/workflow/scripts/run-internal-gate-function-proof.ts` reference `verify-mockup-fidelity.js --mockup-path ... --strict`. *Removal (part of option):* keep `fidelity-role-source.test.ts` (tests `consumes_shape` against `SECTION_SHAPE_BY_ROLE`), update `internal-gate-function.test.ts` / `wireframe-readers-move.test.ts` to test the surviving `_component-map.json` schema + missing-file refusal, and update `shape-membership-contract.test.ts`.
- **Offer builds (`offer_slug`) resolving components in the wrong directory:** *Removal (part of option):* pass `--offer-slug` / resolve component root to `src/offers/<slug>/components/` when bound, else `src/components/`.
- **Non-blocking `no category assigned` warning left in `verify-mockup-fidelity.js`:** *Removal (part of option, per `classes.md` 1a):* drop the unread `warnings.push(... has no category assigned)` line; keep only the invalid-category blocking check when `entry.category` is present.

### (5) Questions the fork should ask and does not

- **When `component_library_path` is passed as a directory (as blueprints pass `component_library_path: /.spec/.../components/[project]/`) vs a file (`_component-library.html`), does the trimmed `verify-mockup-fidelity.js` accept both cleanly?** Today `verify-mockup-fidelity.js` expects a file (`absLibrary`) and reads `path.dirname(absLibrary)/_component-map.json`, whereas blueprints pass the directory — resolving directory-or-file (exact same pattern as `verify-variant-parity.ts` `--library`) prevents an immediate `EISDIR` crash once registered in `verification-gates.json`!

---

## 3. `default` route as a `routes:` list of phased subroutines and deleting `whole-skill-default.md`

### (1) Pick, reason, and cost

**Pick:** **Adopt the architecture (`default` becomes a `routes:` list of the phased subroutines in order, deleting `phases/whole-skill-default.md`), BUT gate the actual replacement and file deletion on a hard `checkFit` packet-size proof (<= 10 pages / 278,710 chars in `context-pages.ts`), sequenced with `lean-skill-text` (semi-signposts 3a). Strip all shadow thresholds and dead gate text from `whole-skill-default.md` immediately in this chart's gate-cut leaves so zero shadow vetoes survive even if deletion waits for `lean-skill-text`.**

**Reason:**
- **Empirical packet-size blocker measured directly on this checkout (2026-12-05):**
  - `.claude/skills/_shared/scripts/context-pages.ts` enforces a hard ceiling of `PAGE_COUNT = 10` pages x `PAGE_USABLE = 27,871` chars = **278,710 characters** (`checkFit` hard-refuses with `reason=context-over-limit`).
  - Running `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <handoff> default` TODAY outputs **232,915 characters (9 of 10 pages — only 45,795 chars of headroom)** when `default` loads `phases/whole-skill-default.md` (63,816 bytes) + kit (`quickref.md` + `contracts.md` = 28,385 bytes) + 12 libraries.
  - Summing the existing 23 phased subroutines (`environment-check` through `post-build-gate`) equals **246,627 bytes of subroutine prose ALONE** (almost 4x `whole-skill-default.md`!). Combined with kit (28,385 bytes) and the union of those subroutines' libraries (~140,000 bytes), a naive `routes.default` list today produces **~415,000 characters (~15 pages) — a GUARANTEED `context-over-limit` hard failure!**
  - Even a stripped 16-subroutine core list (`176,308` bytes of subroutines + `28,385` kit + ~125,000 libraries = **~330,000 characters, ~12 pages**) STILL exceeds the 278,710-char ceiling BEFORE `lean-skill-text` (3a) trims subroutine prose and library headers!
- **Why the goal still stands:** Keeping `whole-skill-default.md` (1,302 lines) permanently violates `signposts.md` 8a (one implementation per job) and creates a second drifting copy of every build phase and gate. Deleting it **only after** (1) mapping inputs, outputs, order, and side effects (especially the orphan inline phases 11–14/17 that lack standalone files), AND (2) measuring `inject-context.ts dev-build-astro <handoff> default` passing `checkFit` (exit 0, <= 10 pages) after `lean-skill-text` trims subroutines/libraries (or slimming the phased files to fit) delivers one implementation without breaking `default`.

**Cost:**
- Deleting `whole-skill-default.md` cannot land in an early leaf of `lean-astro-lane` ahead of prose/library trimming unless the phased subroutines + libraries shrink by >= ~140 KB first; if sequenced after `lean-skill-text`, `lean-astro-lane` must edit `whole-skill-default.md` cleanly in the interim to strip shadow thresholds and dead gate prose.

### (2) Rejected options and reasons

- **Replace `default` with all phased subroutines and delete `whole-skill-default.md` immediately without fitting under `PAGE_COUNT = 10`:** Empirically proven above to break `inject-context.ts` immediately with `reason=context-over-limit` (~330–415 KB vs 278,710-char hard limit).
- **Raise `PAGE_COUNT` above 10 in `context-pages.ts` to absorb a 415 KB `default` packet:** Directly opposes the operator's core goal (cutting context bloat, speed, and token price — 415 KB is >100k input tokens before any work starts).
- **Keep `whole-skill-default.md` forever:** Perpetuates dual maintenance and drift across 15+ phases and 4 gate subroutines, violating `signposts.md` 8a.

### (3) Evidence

- **Tier 1:** `.claude/skills/_shared/scripts/context-pages.ts` (`PAGE_SIZE = 28000`, `PAGE_COUNT = 10`, `PAGE_USABLE = 27871`, `checkFit`, `formatRefusal`) — inspected 2026-12-05: hard refusal above 278,710 characters.
- **Tier 1 (empirical measurement, 2026-12-05):** `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <handoff> <route>` measured on HEAD:
  - `default`: 232,915 chars (9 pages)
  - `page-assembly-prep`: 207,007 chars (8 pages)
  - `page-assembly-finalize`: 200,103 chars (8 pages)
  - `build-verify`: 177,090 chars (7 pages)
  - `data-extraction-prep`: 174,717 chars (7 pages)
  - `data-extraction-finalize`: 154,572 chars (6 pages)
  - `component-build`: 136,222 chars (5 pages)
- **Tier 1 (empirical byte sum, 2026-12-05):** `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` = 63,816 bytes; 23 phased subroutines = 246,627 bytes; 16 core phased subroutines = 176,308 bytes; `kit/quickref.md` + `kit/contracts.md` = 28,385 bytes; all 18 files in `libraries/` = 169,192 bytes.
- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (`## Bundled Phase Order`, `### Phase 11: Middleware`, `### Phase 12: SEO`, `### Phase 13: Optimize`, `### Phase 14: Testing`, `### Phase 17: Document`) — inspected 2026-12-05: five bundled phases have no matching `phases/*.md` subroutine file.
- **Tier 3:** `issues/chart/framework-lean/forks/semi-signposts.md` (`## Taken` 3a) and `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` 8a).

### (4) Pitfalls and what removes each

- **`context-over-limit` hard crash on `default` route:** *Removal (probe before handoff + done-criterion):* run `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <fixture-handoff> default --page 1` through `--page 10` and assert exit 0 with `pages_needed <= 10` and total chars <= baseline (232,915 chars) before deleting `whole-skill-default.md`; if `lean-skill-text` (3a) must land first to meet that budget, record that dependency explicitly in the leaf order.
- **Silent loss of behavior unique to `whole-skill-default.md` (Phases 11–14, 17, or `site_url` -> `.env.production`):** *Removal (probe before handoff):* map every input, output, order step, and side effect of `whole-skill-default.md` against the phased subroutines (`setup.md`, `environment-check.md`, `layouts.md`, `page-assembly.md`, `build-verify.md`, `post-build-gate.md`) before deletion; confirm any genuinely needed step (e.g., `site_url` handling, `middleware`/`testing` optional guidance via libraries) already has one home.
- **Merge conflict with `lean-skill-text` (3a) editing `SKILL.md` `context_loading` and subroutine headers:** *Removal (part of option):* do not rewrite `context_loading` / `libraries:` headers in `lean-astro-lane`; sequence the `whole-skill-default.md` deletion after `lean-skill-text` (or let one leaf own it after 3a lands) while removing shadow thresholds from `whole-skill-default.md` immediately in this chart.
- **Pinned test references:** `.claude/hooks/tests/one-gate-path.test.ts` and `.claude/hooks/tests/context-loading-coverage.md` name `whole-skill-default.md`. *Removal (part of option):* update both in the deleting leaf.

### (5) Questions the fork should ask and does not

- **Because no blueprint invokes `default` and a monolithic single-session full build naturally approaches the 10-page context limit, should direct full-site builds invoke the existing phased routes sequentially (`data-extraction-prep` → `component-build` → `page-assembly-prep` → `page-assembly` → `build-verify`) rather than stuffing 20+ subroutines into one `default` context packet?** That would shrink direct-build context dramatically and eliminate the packet-size collision altogether.

---

## 4. Shadow thresholds deleted in the same leaf as the gate they shadow

### (1) Pick, reason, and cost

**Pick:** **Adopt whole — every shadow threshold, duplicate manual gate table, `PASS/FAIL` report template, and rerun/HALT prose line MUST be deleted in the exact same leaf as the gate or check cut it shadows (atomic cut, never deferred to a later cleanup leaf).**

Exact live shadow locations verified in this checkout that must travel with their owning gate cuts:
- **`components >= 0.8 x mockup sections`:** `subroutines/phases/pre-page-gate.md` (`### Gate 2: Pre-Page Assembly` manual checklist row 4) and `subroutines/phases/whole-skill-default.md` (`### CHECKPOINT GATE: Pre-Page Assembly`) — shadows already-removed Check 7 80% floor.
- **`>= 95% mockup coverage`:** `subroutines/phases/build-verify.md` (`### Step 4: Verify Mockup Coverage`, `## Output`, `## Validation`, `## Failure Recovery`) and `subroutines/phases/whole-skill-default.md` (`### Phase 16: Verify Mockup`) — unsourced percentage floor.
- **Manual `PASS/FAIL` verification report templates & dead-check bullets:** `subroutines/phases/post-build-gate.md` (`### Gate 3`, `## Output` `POST-EXECUTION VERIFICATION REPORT` — which STILL carries a shadow bullet for already-deleted Check 12 `proseClasses`!), `subroutines/phases/build-verify.md` (`## Output` `Status: [PASS/FAIL]`), and `subroutines/phases/whole-skill-default.md` (`### Phase 18`).
- **Second Lighthouse text & recovery rows:** `subroutines/phases/post-build-gate.md` (`### Gate 3` item 3 `lighthouse-floor`, `## Output` `lighthouse-floor [PASS/FAIL]`, `## Failure Recovery` 4 `LIGHTHOUSE_*` rows), `subroutines/analytics/gtm.md` (`### Immediate start`), and `libraries/performance-checklist.md` (`### Lighthouse` manual CI instructions).
- **Other shadowed cuts found in inspection:** `post-build-gate.md` `## Failure Recovery` rows for `data-granularity` (`Large JSON`, `Centralized bundles`), `SITEMAP_UNNECESSARILY_SPLIT`/`SITEMAP_MULTIPLE_ARTIFACTS`, `CONSENT_ACCEPT_MARKER_MISSING`; `write-content/kit/contracts.md` and `.claude/docs/validation.md` `SECTION_DISCLAIMER_IN_NARRATIVE` halt claims; `dev-build-astro/SKILL.md` `## Prohibited Operations` / `## Universal Rules` rows naming deleted Checks 1/2/`data-granularity`.

**Reason:**
- Locked by `classes.md` 3a ("the stop goes together with the skill text's fix-rerun-HALT line") and `standing-design.md` ("Writer and checker of a mechanical rule share one rule definition").
- Proven live failure mode in this repo today: Check 12 (`contentArea.proseClasses`) was already removed from `verify-astro-architecture.js` (`runSourceChecksSelfTest`), yet `phases/post-build-gate.md` (`### Gate 3` item 5 and `## Output`) STILL instructs workers to fail on it! Leaving shadow prose in a separate future leaf causes agents to self-halt or burn repair rounds on deleted checks and contaminates the before/after `build-verify` bench.

**Cost:**
- Each gate-cut leaf edits 2–5 extra markdown files alongside its script/manifest cut, slightly increasing diff surface and requiring surgical edits (deleting only shadowed lines, not general prose rewrites belonging to `lean-skill-text`).

### (2) Rejected options and reasons

- **Defer shadow-threshold cleanup to `lean-skill-text` or a separate trailing cleanup leaf:** Leaves phantom halts (`>= 0.8`, `>= 95%`, `lighthouse-floor`, `PASS/FAIL` manual gates) active in live skill text after the gate cuts land, violating `classes.md` 3a and invalidating `build-verify` bench runs.

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (`### Gate 2: Pre-Page Assembly`), `build-verify.md` (`### Step 4`, `## Output`, `## Validation`, `## Failure Recovery`), `post-build-gate.md` (`### Gate 3`, `## Output`, `## Failure Recovery`), `whole-skill-default.md` (`### CHECKPOINT GATE`, `### Phase 16`, `### Phase 18`), `analytics/gtm.md` (`### Immediate start`), `libraries/performance-checklist.md` (`### Lighthouse`), and `SKILL.md` (`## Universal Rules`, `## Prohibited Operations`) — all inspected 2026-12-05.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runSourceChecksSelfTest`: Check 12 removed; `runRasterGateSelfTest`: asserts exact Check 29 substrings in `SKILL.md` and `libraries/prohibitions.md`) — inspected 2026-12-05.
- **Tier 1:** `issues/chart/lean-check-classes/forks/classes.md` (`## Taken` 3a) and `standing-design.md` (`### Standing design lines`, writer-and-checker rule).

### (4) Pitfalls and what removes each

- **Breaking `runRasterGateSelfTest` doc assertions when trimming `SKILL.md` or `libraries/prohibitions.md`:** `verify-astro-architecture.js` (`runRasterGateSelfTest`) asserts that `SKILL.md` `## Prohibited Operations` contains `built HTML` and `site-media-map.json` and `libraries/prohibitions.md` contains `site-media-map.json`. *Removal (done-criterion):* keep the Check 29 raster row untouched and run `bun run test:sb-arch-selftests` on every leaf touching `SKILL.md` or `prohibitions.md`.
- **Missing a shadow twin in `whole-skill-default.md`, `libraries/`, `write-content/`, or `.claude/docs/`:** *Removal (done-criterion):* every gate-cut leaf runs `rg --glob '!*.jsonl'` across `.claude/skills/dev-build-astro/`, `.claude/skills/dev-build-emdash/`, `.claude/skills/write-content/`, and `.claude/docs/` for every deleted check ID, script name, and numeric threshold (`0.8`, `95%`, `lighthouse-floor`, `SECTION_DISCLAIMER_IN_NARRATIVE`, `data-granularity`, `proseClasses`) and confirms zero live hits outside historical recordings.
- **Overlap with `lean-skill-text` (3a) prose shortening:** *Removal (part of option):* delete only shadowed check/threshold/recovery blocks; leave general prose condensation and `libraries:` header migration to `lean-skill-text`.

### (5) Questions the fork should ask and does not

- **Should `phases/post-build-gate.md` itself be deleted or collapsed into `phases/build-verify.md` once its manual `PASS/FAIL` template, duplicate gate summaries, and deleted recovery rows are removed?** Once `verification-gates.json` owns gate descriptions and `advance` owns execution, `post-build-gate.md` (currently 30,353 bytes — mostly restating `verification-gates.json` and `PASS/FAIL` checkboxes!) reduces to a short recovery lookup table that inflates `build-verify`'s packet by ~30 KB.

---

## 5. Dead parts (`state-machine.json`, `verify-nonindexable-archetypes.js`, and consumer search before `version-migration`, `build-mockup`, `mockup-analysis`)

### (1) Pick, reason, and cost

**Pick:**
1. **Delete immediately (proven zero code readers in this repo):**
   - `.claude/skills/dev-build-astro/state-machine.json`: Confirmed **zero references anywhere in `.claude/`** — correction to the question premise: even dead `validate-state-transition.ts` reads `.claude/workflow/state-machine.json`, NEVER `.claude/skills/dev-build-astro/state-machine.json`! Delete outright.
   - `.claude/skills/dev-build-astro/scripts/verify-nonindexable-archetypes.js` plus `scripts/fixtures/nonindexable-archetypes/` and `package.json` `test:nonindexable-archetypes` (in `framework:verify:rest-c`): Confirmed **only self-test references itself** (zero production callers). **Keep `kit/nonindexable-archetypes.json`**, which IS actively read by `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`ARCHETYPE_KIT_PATH`) and `finalize/page-assembly-finalize.md` Step 7!
2. **Keep `phases/version-migration` (do NOT treat as dead unrouted code unless a consumer audit proves zero legacy Astro repos remain):**
   - **Important code-probe finding:** `phases/version-migration.md` (backed by `scripts/migrate-to-baseline.js` and `test/version-migration/`) is **NOT dead or unreachable**! It is actively entered from `phases/environment-check.md` (which runs on every blueprint's `data-extraction-prep` and `offer-data-extraction-prep` routes on the existing-project branch) AND explicitly named by `dev-build-emdash/scripts/lib/convert-fit.ts` (`replacedFileFindings`) and `convert-fit.test.ts` as the remediation path for stripping `astro:transitions` on legacy Astro projects before EmDash conversion! Under `semi-signposts.md` Q2 ("anything a consumer can call stays and is trimmed inside; only code nothing can reach is deleted with a restore tag"), `version-migration` stays unless GitHub consumer search confirms zero consumer repos remain on pre-baseline Astro configs or `astro:transitions` AND `environment-check.md` + `convert-fit.ts` are updated together.
3. **Run GitHub code search across consumer repos before cutting `phases/build-mockup` and `phases/mockup-analysis`:**
   - Neither is called by any blueprint route in this repo (`inject-context.test.ts` explicitly asserts `mockup-analysis` never enters any blueprint route).
   - Search GitHub consumer repos (per operator's `n4` — consumer repos are updated on GitHub — and `semi-signposts.md` Q2):
     - If **unused** in consumers: delete `phases/build-mockup.md` (together with `transform-mockup-prefix.js`, `verify-mockup-prefix.js`, `scripts/lib/mockup-prefix/`, `scripts/fixtures/mockup-prefix/`, `package.json` `test:mockup-prefix`) and/or `phases/mockup-analysis.md` (cleaning stale `component_map` input descriptions across subroutines and `SKILL.md` local-planning examples), recording a git **restore tag** and a clear removal message (`semi-signposts.md` 7a) if any consumer skill/script invokes the removed path.
     - If **used** in consumers: keep and trim inside (`semi-signposts.md` Q2), binding `build-mockup` to an explicit route (`runs.md` Q3).

**Reason:**
- Separates provably dead files (`dev-build-astro/state-machine.json`, `verify-nonindexable-archetypes.js`) from actively wired migration infrastructure (`version-migration`, reachable from `environment-check.md` and `convert-fit.ts`) and externally callable subroutines (`build-mockup`, `mockup-analysis`) that must pass the `semi-signposts.md` Q2 consumer check before deletion.

**Cost:**
- Keeping `version-migration` retains `subroutines/phases/version-migration.md`, `scripts/migrate-to-baseline.js`, and `test/version-migration/` (101 fixture files — subject to `lean-tests` trimming) while legacy Astro consumers still migrate onto the baseline or EmDash.
- Running a GitHub consumer search before deleting `build-mockup` and `mockup-analysis` adds one quick pre-handoff probe step.

### (2) Rejected options and reasons

- **Delete `version-migration` blindly as "unrouted":** Breaks live branches in `phases/environment-check.md` (on active `data-extraction-prep` / `offer-data-extraction-prep` routes), breaks `dev-build-emdash/test/convert-fit.test.ts` (`replaced-file findings name version-migration`), and violates `semi-signposts.md` Q2 for existing Astro consumer repos.
- **Delete `build-mockup` and `mockup-analysis` without a GitHub consumer code search:** Risks breaking consumers on GitHub that this local checkout cannot see, violating `semi-signposts.md` Q2 and ignoring operator `n4`.
- **Keep `dev-build-astro/state-machine.json` and `verify-nonindexable-archetypes.js`:** Both have zero production callers anywhere in the repository; keeping them leaves stale documentation (`state-machine.json` still lists obsolete `pageType` branching and `View Transitions verified`) and a vanity self-test wired into `framework:verify:rest-c`.

### (3) Evidence

- **Tier 1:** Repo-wide grep (excluding `*.jsonl`, 2026-12-05):
  - `.claude/skills/dev-build-astro/state-machine.json` — zero hits anywhere in `.claude/`; `.claude/hooks/validation/validate-state-transition.ts` reads `.claude/workflow/state-machine.json`, not `dev-build-astro/state-machine.json`.
  - `.claude/skills/dev-build-astro/scripts/verify-nonindexable-archetypes.js` — only hits are its own `--self-test` usage line and `package.json` `test:nonindexable-archetypes`; meanwhile `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` IS read by `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`ARCHETYPE_KIT_PATH`) and `finalize/page-assembly-finalize.md` Step 7.
  - `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — explicitly routes existing Astro projects into `phases/version-migration` before Step 2B/3B/3C.
  - `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`replacedFileFindings`) and `test/convert-fit.test.ts` — explicitly direct `astro:transitions` router removal to `dev-build-astro phases/version-migration`.
  - `.claude/hooks/tests/inject-context.test.ts` — asserts `phases/mockup-analysis` never loads in `data-extraction-prep`, `component-build`, `data-extraction-finalize`, `page-assembly-prep`, or `page-assembly-finalize`.
- **Tier 3:** `issues/chart/framework-lean/forks/semi-signposts.md` (`## Taken` Q2, 7a) and `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` `n4`).

### (4) Pitfalls and what removes each

- **Accidentally deleting `kit/nonindexable-archetypes.json` alongside `verify-nonindexable-archetypes.js`:** Breaks `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`MISSING_INPUT` halt) and `page-assembly-finalize.md` Step 7. *Removal (part of option + done-criterion):* delete ONLY `scripts/verify-nonindexable-archetypes.js`, `scripts/fixtures/nonindexable-archetypes/`, and `package.json` `test:nonindexable-archetypes` (`framework:verify:rest-c`); verify `kit/nonindexable-archetypes.json` stays intact and `validators:verify-render-coverage-fixtures` stays green.
- **Breaking `validate-handoff-schema.test.ts` or `context-loading-coverage.md` when deleting `mockup-analysis` / `build-mockup`:** Both files name `phases/mockup-analysis` (e.g., `validate-handoff-schema.test.ts` explicitly lists `{ skill: 'dev-build-astro', subroutine: 'phases/mockup-analysis' }`). *Removal (part of option):* update those test lists, `SKILL.md` (`context_loading`, `## Subroutines`, `## Dispatch and Local Planning` example), `kit/ownership-record.md`, and stale input descriptions in the same deleting leaf.
- **No recovery path if an unseen consumer calls a deleted subroutine:** *Removal (part of option, per `semi-signposts.md` Q2 & 7a):* record a git restore tag before deletion, and ensure invoking a removed route/subroutine emits one clear message naming what was removed.
- **Incomplete GitHub consumer search (searching only local checkouts):** Operator `n4` warned consumer repos are outdated locally and updated on GitHub. *Removal (probe before handoff):* run `gh search code` across the org's consumer repos on GitHub for `build-mockup`, `mockup-analysis`, `version-migration`, `verify-mockup-prefix`, and `verify-lighthouse-floor` before opening any deletion leaf.

### (5) Questions the fork should ask and does not

- **Are there other dead or test-only scripts under `dev-build-astro/scripts/` (e.g., `prune-sitemap-noindex.js` — note `phases/build-verify.md` explicitly says "The `astro:build:done` sitemap finalizer is the only post-build sitemap mutator... Do not run a second prune command" — and `dev-build-astro/scripts/verify-astro-data-granularity.js` once `data-granularity` is cut)?** Probe callers of `prune-sitemap-noindex.js` and `sitemap-slice.js` before handoff so dead sibling scripts do not survive cleanup unnoticed.

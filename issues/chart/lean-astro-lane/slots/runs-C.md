# Fork notes: runs (slot C, 2026-12-05)

Chart: `lean-astro-lane` — fork `runs.md` (*Where and how often the kept gates run*).

Evidence tiers used below:
- **Tier 1:** Primary repository code, blueprints, extensions, tests, gate manifests, and locked chart decisions inspected on 2026-12-05 (cited by path and function/route/heading, never line numbers).
- **Tier 2:** Practitioner engineering sources from Aug–Dec 2026 (naming author, why worth hearing, date, and finding).
- **Tier 3:** Verbatim operator intake, chart destination, and session signposts (`CHART.md`, `signposts.md`, `semi-signposts.md`).

---

## 1. Built-output gates: bind `build-verify` only (dropping `page-assembly-finalize`) vs keep both runs

### (1) Pick, reason, and cost

**Pick:** **Bind built-output gates to `build-verify` (and `default` for direct non-blueprint builds) only; drop the `page-assembly-finalize` binding from `dev-build-astro/verification-gates.json`, and remove `phases/build-verify` and `phases/post-build-gate` from `dev-build-astro/SKILL.md` `routes.page-assembly-finalize` (leaving `page-assembly-finalize` as `[finalize/page-assembly-finalize]` alone).**

**Reason:**
- Every website and landing blueprint (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `_template.md`) sequences `development-page-assembly-finalize` → `development-forms-declaration` → `development-build-verify` back-to-back. Today both `page-assembly-finalize` and `build-verify` execute `phases/build-verify` (full `build-entry.ts`: media map/publish → page-data derivation → CSP compile → `npm run build`) and `phases/post-build-gate` plus 20 overlapping verification gates including headless Chromium runs (`first-paint`, `script-execution`) — running the entire build and gate suite twice one phase apart.
- Direct code verification confirms **nothing between `development-page-assembly-finalize` and `development-build-verify` reads `dist/` or `.page-map.json`**:
  - `development-forms-declaration` (`subroutines/finalize/forms-declaration.md` → `scripts/declare-forms.ts` `declareForms`) reads ONLY `form-keys.yaml`, `/.spec/shared/business/integrations/formspark.yaml`, `forms.yaml`, and `offers.yaml` — never `dist/` or `.page-map.json`.
  - The optional `redirect-continuity` extension attached at `after_phase: development-page-assembly-finalize` (`extensions/redirect-continuity/extension.yaml`) runs `redirect-map-proposal` over `pages_root: website/src/pages`, emits `website/public/_redirects`, runs its own `redirect-rebuild` (`dev-build-astro` route `rebuild`), and verifies `dist_root` after that rebuild — it does not depend on `page-assembly-finalize` building `dist/`.
- Running built-output gates at `page-assembly-finalize` is also structurally premature: `forms.yaml` does not exist yet there, forcing `form-declarations`, `csp-freshness`, and `parity` to wait for `build-verify` anyway, and causing an active prose contradiction between `finalize/page-assembly-finalize.md` (claiming `forms.yaml` feeds the CSP compile before the build) and `phases/post-build-gate.md` (stating `forms.yaml` does not exist yet at `page-assembly-finalize`).
- Directly satisfies `CHART.md` `## Destination` ("each kept gate runs once per walk at the real build boundary") and operator values (simplicity, speed, price, removing over adding).

**Cost:**
- Build or built-output defects introduced during `page-assembly` / `page-assembly-finalize` surface one phase later at `development-build-verify` instead of during `development-page-assembly-finalize` (delayed only by `declare-forms.ts`, a sub-second deterministic script).
- A direct standalone dispatch of route `page-assembly-finalize` outside a blueprint will write finalize source artifacts (`404.astro`, `robots.txt`, status pages, `.indexability-intent.json`, `.page-bindings.json`, `page-map-writer.cjs`, `src/utils/section-content.ts`) without running a build; callers needing a build dispatch `build-verify` (or `default`).

### (2) Rejected options and reasons

- **Keep both `page-assembly-finalize` and `build-verify` runs:** Pays two full `build-entry.ts` chains (media publish, derivation, CSP compile, `npm run build`) and two full passes of ~18 built-output gates (including Chromium browser launches) on every walk for zero consumer between them, while keeping the split gate set (incomplete CSP/forms on run 1, complete on run 2).

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/scripts/declare-forms.ts` (`declareForms`, `parseFormKeys`, `reservedOffers`) and `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — inspected 2026-12-05: reads only `form-keys.yaml`, Formspark receipt, `forms.yaml`, and `offers.yaml`; zero `dist/` or `.page-map.json` reads.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/build-entry.ts` (`main`) — inspected 2026-12-05: takes optional `--forms` forwarded to `write-policy.ts` before `npm run build`.
- **Tier 1:** `.claude/skills/dev-build-astro/SKILL.md` (`routes.page-assembly-finalize`, `routes.build-verify`, `## Final Verification`) and `.claude/skills/dev-build-astro/verification-gates.json` — inspected 2026-12-05: 20 gates bind both `page-assembly-finalize` and `build-verify`; 3 (`form-declarations`, `csp-freshness`, `parity`) bind `build-verify` only.
- **Tier 1:** `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, and `.claude/extensions/redirect-continuity/extension.yaml` — inspected 2026-12-05: `redirect-continuity` reads `website/src/pages` and runs its own `rebuild` phase before `redirect-continuity-verify`.
- **Tier 3:** `issues/chart/lean-astro-lane/CHART.md` (`## Destination`).

### (4) Pitfalls and what removes each

- **Prose contradiction & stale gate-input declarations in finalize/post-build docs:** `finalize/page-assembly-finalize.md` declares gate-only required inputs (`project_path`, `component_library_path`, `composition_maps_path`, `analytics_config_path`) and Step 9 claims a build runs after finalize on this route; `finalize/forms-declaration.md` (`## When to Use`) and `SKILL.md` (`## Subroutines`) say "Page-assembly finalize has built the site"; `phases/post-build-gate.md` (`## When to Use`) names `page-assembly-finalize`; `phases/build-verify.md` (`### Step 1`) names both routes. *Removal (part of option):* update all five docs in the same leaf; keep `schema_recommendations_path` on `page-assembly-finalize.md` because Step 8 (`generate-status-pages.mjs --schema-facts`) actually consumes it.
- **Pinned gate-route tests:** `.claude/hooks/tests/gate-route-binding-live-list.test.ts`, `gate-route-binding-replay.test.ts`, `verification-gates.test.ts`, and `one-gate-path.test.ts` assert `routes` includes `page-assembly-finalize`. *Removal (part of option + done-criterion):* update those assertions in the same leaf and pass `bun run hooks:test`.
- **Hidden `dist/` or `.page-map.json` read inside `dev-build-redirects` scripts (not only prose):** *Removal (probe before handoff):* grep `.claude/skills/dev-build-redirects/scripts/` for `dist` and `page-map` before handoff to verify `redirect-map-proposal` and `redirect-map-emission` read only `src/pages` and approved redirect inputs.
- **Blueprint handoff schema checks on `development-page-assembly-finalize`:** *Removal (done-criterion):* run `validate-handoff-schema.test.ts` and `gate-input-sources.test.ts` after removing `phases/build-verify` and `phases/post-build-gate` from `routes.page-assembly-finalize` so no blueprint phase passes rejected or missing required inputs.

### (5) Questions the fork should ask and does not

- **Does `default` (direct builds without a blueprint) remain bound to all kept built-output gates alongside `build-verify`?** It must stay bound (as `routes: ["default", "build-verify"]`) so direct builds do not lose built-output verification; `runs.md` Q1's wording ("bind `build-verify` only") should explicitly clarify `build-verify` + `default` (not dropping `default`).

---

## 2. Emdash gates: rebind to `convert` and share one runner vs keep `run-gates.ts` alone

### (1) Pick, reason, and cost

**Pick:** **Rebind `dev-build-emdash/verification-gates.json` from dead `"phases": ["development"]` to `"routes": ["convert"]`, extract/use ONE shared gate-execution core shared by `.claude/hooks/infrastructure/verification-gates.ts` and a thin `dev-build-emdash/scripts/run-gates.ts` CLI wrapper, keep pre-export execution in `convert.md` step 6 (BEFORE step 7 `export.ts`), and fail closed (exit 1) on any missing kept script (deleting `run-gates.ts`'s silent-skip branch).**

**Reason:**
- **Eliminates dead binding + honors `advance.md` item 3:** Today all 17 entries in `dev-build-emdash/verification-gates.json` bind `"phases": ["development"]`, which matches no phase in `extensions/emdash-cms/extension.yaml` (`emdash-convert`, `route: convert`). Direct inspection confirms every placeholder used in `dev-build-emdash/verification-gates.json` (`${project_path}`, `${dist_root}`, `${composition_maps_path}`, `${analytics_config_path}`) is already declared in `dev-build-emdash/SKILL.md` `inputs:`. Rebinding to `"routes": ["convert"]` makes `advance` (`lean-walk-control/forks/advance.md` `## Taken` item 3) and `run-verification-gates.ts` recognize and enforce `emdash-convert`'s gates at phase close.
- **Honors `signposts.md` 8a (one implementation per job) AND closes the silent-skip hole:** Today `dev-build-emdash/scripts/run-gates.ts` re-implements `verification-gates.json` parsing, `${key}` substitution, and `spawnSync` separately from `.claude/hooks/infrastructure/verification-gates.ts`, AND silently skips missing gate scripts with exit 0 (`verdict: "skip"`). Sharing one execution core between `verification-gates.ts` and thin `run-gates.ts` puts script resolution, fail-closed missing-script refusal, substitution, and timeout handling in exactly one place.
- **Protects `export.ts` (pre-effect protection):** In `dev-build-emdash/subroutines/convert.md` (steps 5 → 6 → 7) and `scripts/spine.ts` (`CONVERSION_STEPS`), `crawl-compare.ts` writes `dist-emdash` and `.build-published.json`, then gates run BEFORE `export.ts` packages `.emdash/site-package.emdash` and writes `conversion-receipt.json` (which embeds `readStepRecords(projectPath)` including `run-gates`). Running gates ONLY after `convert` returns (at `advance`) would let `export.ts` package a broken site and write a green conversion receipt before any gate ran — directly violating pre-effect protection (`advance.md` item 3).
- **Preserves `spine.ts` and standalone CLI/test execution without hook state:** `run-verification-gates.ts` requires either a live `skill_dispatches` record (`--handoff`) or an explicit attempt selector (`--step/--session/--window/--opened_at`). `scripts/spine.ts` (Stage 1 conversion on a scratch fixture in `/tmp`) and `test/gates/run-gates.test.ts` / `simple-banner.test.ts` / `route-fidelity.test.ts` run with no hook state or handoff. A thin `run-gates.ts` calling the shared core + `recordStep("run-gates", ...)` keeps both standalone/spine runs and blueprint `convert` runs on the exact same engine. On blueprint dispatches, step 6 can invoke `run-verification-gates.ts --handoff <path>` (or `run-gates.ts --handoff <path>` delegating to `executeVerificationGates`) before `export.ts` so `advance` sees current passed `GateRun` records and reuses them without double-running Chromium (`script-execution`).

**Cost:**
- Retains a thin CLI wrapper (`dev-build-emdash/scripts/run-gates.ts`, ~40–60 lines calling the shared core + `recordStep`) rather than deleting the file outright, and requires extracting a small shared gate-runner helper importable by both `.claude/hooks/infrastructure/verification-gates.ts` and `dev-build-emdash/scripts/run-gates.ts`.

### (2) Rejected options and reasons

- **Keep `run-gates.ts` as the only runner and drop the dead manifest binding:** Violates `lean-walk-control/forks/advance.md` `## Taken` item 3 (`advance` runs kept gates declared in `verification-gates.json`) and `signposts.md` 8a (maintains a second gate executor with diverging arg-binding and fail-open skip semantics). Also makes `emdash-convert` phase close unverified if an agent omits step 6.
- **Delete `run-gates.ts` completely and run gates only at `advance` (after `convert` finishes):** Lets `export.ts` build `.emdash/site-package.emdash` and `conversion-receipt.json` from a failing `dist-emdash` before any gate checks it; breaks `scripts/spine.ts` Stage 1 conversion (which runs without hook state or handoff files); and breaks `run-gates.test.ts`, `route-fidelity.test.ts`, and `simple-banner.test.ts`.

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-emdash/verification-gates.json` and `.claude/skills/dev-build-emdash/SKILL.md` (`inputs:`, `routes:`, `lane: script`) — inspected 2026-12-05: all 17 gates declare dead `"phases": ["development"]`; all four arg placeholders (`project_path`, `dist_root`, `composition_maps_path`, `analytics_config_path`) are already declared in `SKILL.md` `inputs:`.
- **Tier 1:** `.claude/extensions/emdash-cms/extension.yaml` (`emdash-convert`, `route: convert`), `.claude/skills/dev-build-emdash/subroutines/convert.md` (steps 5–7), `.claude/skills/dev-build-emdash/scripts/run-gates.ts` (`runGate` missing-script silent `skip`), `.claude/skills/dev-build-emdash/scripts/export.ts` (`main`, `readStepRecords`), and `.claude/skills/dev-build-emdash/scripts/spine.ts` (`CONVERSION_STEPS`) — inspected 2026-12-05.
- **Tier 1:** `.claude/hooks/scripts/run-verification-gates.ts` (`parseArgs`, `main`) and `.claude/hooks/infrastructure/verification-gates.ts` (`resolveGateApplicability`, `executeVerificationGates`) — inspected 2026-12-05: `executeVerificationGates` fails closed on missing script (`Gate script not found`), whereas `run-gates.ts` returns `verdict: "skip"`.
- **Tier 1:** `issues/chart/lean-walk-control/forks/advance.md` (`## Taken` item 3) and `issues/chart/lean-astro-lane/forks/signposts.md` (`## Taken` 8a).

### (4) Pitfalls and what removes each

- **Silent skip on missing gate script survives:** `run-gates.ts` (`runGate`) currently returns `verdict: "skip"` with exit 0 if a shared astro script moves or is deleted. *Removal (part of option + done-criterion):* remove the `skip` branch in the shared core so any missing blocking script exits 1 (`GATE_SCRIPT_MISSING`); prove with one deliberate break test pointing a temp gate at a missing script -> exit 1.
- **Double execution on `emdash-convert` (once pre-export, once at `advance`) paying a second Chromium `script-execution` boot:** *Removal (probe before handoff + part of option):* verify `export.ts` writes only `.emdash/site-package.emdash` and `<evidence_dir>/conversion-receipt.json` (never modifying `dist-emdash`, `src/`, or any gate input); when `convert.md` step 6 runs via the handoff-bound runner, `GateRun` records stay current across `export.ts` so `advance` reuses them instead of re-executing `script-execution`.
- **Hardcoded `"17 pass, 0 fail, 0 skip"` in `dev-build-emdash/test/gates/run-gates.test.ts`:** Cutting `data-granularity` (agreed in Astro & EmDash) or `motion-coverage` breaks the literal `17`. *Removal (part of option, per `standing-design.md` no-hand-copied-list rule):* compute expected count dynamically from parsed `dev-build-emdash/verification-gates.json` in `run-gates.test.ts` in the same leaf.
- **Cross-skill gate coupling when cutting Astro scripts:** 15 of EmDash's 17 gates invoke `../dev-build-astro/scripts/verify-*.js|ts`. *Removal (part of option):* every leaf that removes or alters a shared Astro script updates both `dev-build-astro/verification-gates.json` and `dev-build-emdash/verification-gates.json` and runs EmDash `run-gates.test.ts` in the same leaf.

### (5) Questions the fork should ask and does not

- **Does `dev-build-emdash`'s `targeted/apply-change` route (which reruns conversion from changed `src/data` before import) also need the `convert` gates bound to `"routes": ["convert", "targeted/apply-change"]`**, or does it delegate to `convert`? Check `subroutines/targeted/apply-change.md` before handoff so a pre-import data edit cannot bypass EmDash gates.
- **Should `dev-build-emdash/SKILL.md` `## Return` replace its `recheck-completion.ts` footer once `lean-walk-control` lands `advance`,** keeping `dev-build-astro` and `dev-build-emdash` aligned on one completion contract?

---

## 3. Gate scripts called only from skill text (`verify-astro-architecture.js`, `verify-mockup-fidelity.js`, `verify-mockup-prefix.js`)

### (1) Pick, reason, and cost

**Pick:** **Enforce zero stops callable only from prose: register every surviving objective fact check on its real route in `verification-gates.json`, delete every prose-only script invocation, and tie `verify-mockup-prefix.js` to the `cleanup.md` Q5 consumer-search verdict on `phases/build-mockup`.**

Specifically:
1. **`verify-astro-architecture.js` from `pre-page-gate.md` (route `page-assembly-prep`):**
   - Register the surviving non-dist objective fact checks from `stops.md` Q4 (Checks 8, 14, 15, 19, 20, 22 — nested `<p>`, `package.json` runtime scripts, Tailwind plugins, cascade layers, no `@import url()` fonts, `BaseLayout.astro` frontmatter CSS import) as a route-bound gate on `routes: ["page-assembly-prep"]` in `verification-gates.json` (while built-output Checks 21, 29, 31 + full set stay on `["default", "build-verify"]`), and **delete the prose CLI command and 8-row manual checklist table from `subroutines/phases/pre-page-gate.md`**.
2. **`verify-mockup-fidelity.js` from `fidelity-gate.md` (route `component-build`):**
   - Trim `verify-mockup-fidelity.js` per `cleanup.md` Q2 to ONLY its objective fact checks (`_component-map.json` schema/enum/`consumes_shape` validity + no `needs-creation` + every `matched` `comp-*` maps to an existing `.astro` component file — removing the `--mockup-path` requirement and tag/class string diffs).
   - Register that trimmed gate in `verification-gates.json` on `routes: ["component-build"]` (and `"default"` when `component_library_path` is bound; noop when absent), and **delete both prose `verify-mockup-fidelity.js` commands from `subroutines/phases/fidelity-gate.md` and `whole-skill-default.md`**.
3. **`verify-mockup-prefix.js` (called only from unrouted `phases/build-mockup.md`):**
   - Run the GitHub consumer code search (`cleanup.md` Q5) before handoff.
   - If **no consumer** calls `phases/build-mockup`: **delete `phases/build-mockup.md`, `scripts/verify-mockup-prefix.js`, `scripts/transform-mockup-prefix.js`, `scripts/lib/mockup-prefix/`, `scripts/fixtures/mockup-prefix/`, and `package.json` `test:mockup-prefix` together** (with a restore tag per `semi-signposts.md` Q2).
   - If **a consumer does** call `phases/build-mockup`: **add `build-mockup: [phases/build-mockup]` to `SKILL.md` `routes:` and register `verify-mockup-prefix.js` on `routes: ["build-mockup"]` in `verification-gates.json`**, removing its prose-only stop.

**Reason:**
- Under `lean-walk-control/forks/advance.md` `## Taken` item 3, `advance` runs ONLY the kept gates declared in `verification-gates.json`. Any stop invoked only from markdown prose is invisible to `advance`, depends on agent compliance, and drifts from the registry.
- Registering the trimmed `_component-map.json` + component-file check on `component-build` actually **fixes an existing blind spot**: today `fidelity-gate.md` skips `verify-mockup-fidelity.js` completely whenever `mockup_path` is absent (the primary composition-driven website flow!), leaving `_component-map.json` unchecked until page assembly!
- Keeping the fast (<100ms, non-browser) pre-page foundation fact checks (Checks 8, 14, 15, 19, 20, 22) registered on `page-assembly-prep` catches broken Tailwind plugins, CSS cascade/font-import breaks, and broken `BaseLayout.astro` CSS imports BEFORE fanning out parallel `dev-assemble-batch` page workers.
- Extending `one-gate-path.test.ts` to cover `pre-page-gate.md` and `fidelity-gate.md` guarantees no prose-only gate path creeps back in.

**Cost:**
- Adds two lightweight (<100ms, non-browser) route-bound entries (`component-build` and `page-assembly-prep`) in `dev-build-astro/verification-gates.json` (or adds `page-assembly-prep` to a split pre-page architecture entry), and requires updating `one-gate-path.test.ts` (which currently pins `verify-astro-architecture.js` inside `pre-page-gate.md`) and `internal-gate-function.test.ts`.

### (2) Rejected options and reasons

- **Keep prose-only script invocations in `pre-page-gate.md`, `fidelity-gate.md`, and `build-mockup.md`:** Violates `advance.md` item 3 and `signposts.md` 8a (two gate-invocation paths: registry vs prose); prose gates are silently skippable and invisible to `advance` and `recordGateRun`.
- **Delete all three scripts unconditionally without registering survivors:** Drops `_component-map.json` schema and `comp-*` file-existence checks on `component-build` and delays broken Tailwind/layout CSS detection until after all parallel page-assembly batches have already run; and unconditionally deleting `verify-mockup-prefix.js` without checking consumers risks breaking an external consumer (`semi-signposts.md` Q2).

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (`### Gate 2: Pre-Page Assembly`), `fidelity-gate.md` (`### Gate 1: Mockup Fidelity Check`), and `build-mockup.md` (`### Step 3`, `### Step 4`) — inspected 2026-12-05: all three invoke `verify-*.js` scripts solely from markdown bash blocks with no matching route entry in `verification-gates.json`.
- **Tier 1:** `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (`main`) — inspected 2026-12-05: exits 1 if `--mockup-path` is missing, causing `fidelity-gate.md` to skip it on composition-driven flows without `mockup_path`.
- **Tier 1:** `.claude/hooks/tests/one-gate-path.test.ts` (`criterion 3`) — inspected 2026-12-05: bans registry gate commands in `post-build-gate.md`, `whole-skill-default.md`, and `build-verify.md`, while explicitly exempting `pre-page-gate.md`.
- **Tier 1:** `issues/chart/lean-walk-control/forks/advance.md` (`## Taken` item 3) and `issues/chart/framework-lean/forks/semi-signposts.md` (`## Taken` Q2).

### (4) Pitfalls and what removes each

- **Unbound placeholder arguments on `component-build` or `page-assembly-prep` in blueprints:** `resolveGateArg` fails closed (`GATE_INPUT_UNBOUND`) if a blueprint phase does not pass an arg the gate references (e.g., `${project_path}` vs `${output_path}`, `${component_library_path}`, `${offer_slug}`). *Removal (probe before handoff):* inspect `development-component-build` and `development-page-assembly-prep` across all four blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`) and run `gate-input-sources.test.ts` to verify every registered gate arg resolves cleanly on both website and offer-scoped runs.
- **Offer-scoped component paths (`src/offers/<slug>/components/`) on `component-build`:** *Removal (part of option):* trimmed `verify-mockup-fidelity.js` must accept optional `--offer-slug` (same pattern as `verify-astro-architecture.js` and `check-extracted-entries.js`) so offer builds verify `astroComponent` existence under `src/offers/<slug>/components/` rather than false-failing against hub `src/components/`.
- **Stale test assertions in `one-gate-path.test.ts` and `internal-gate-function.test.ts`:** *Removal (part of option):* extend `one-gate-path.test.ts` so `pre-page-gate.md` and `fidelity-gate.md` also forbid hand-run gate commands, and update `internal-gate-function.test.ts` to test the trimmed registry-bound gates.
- **`verify-astro-architecture.js` `[SKIP]` noise when run without `--dist-root` on `page-assembly-prep`:** *Removal (part of option):* split or pass an explicit `--pre-page` / non-dist mode cleanly (or split into `pre-page-architecture` and `built-architecture`) so `page-assembly-prep` runs ONLY the 6 source/config checks cleanly without printing 4 `[SKIP]` lines.

### (5) Questions the fork should ask and does not

- **What about `site-media-publisher.ts check` invoked from prose in `phases/fidelity-gate.md` (`**Media URL rule**`)?** It is ALSO a blocking gate script called solely from skill text (`A non-zero exit reports SITE_MEDIA_URL_UNPROVEN:<file>:<url> ... and fails Gate 1`). Under the "no stop callable only from prose" rule, should it also be registered in `verification-gates.json` on `component-build` (nooping when `site_media_map_path` is absent) or deleted because Check 29 already proves every same-site raster URL in built `dist/**/*.html`?

---

## 4. Worker fix-rerun loop in `SKILL.md` `## Final Verification` (no round cap)

### (1) Pick, reason, and cost

**Pick:** **Replace the unbounded `"repeat until it reports the complete set"` rule in `dev-build-astro/SKILL.md` `## Final Verification` with a strict cap of 3 worker fix-rerun rounds ending in a recorded failed state (stopping immediately on any upstream/unowned producer defect, writing the failing gate IDs and stderr verbatim into `handoff.outputs.log_path`, and exiting failed instead of looping), while keeping `advance` as the single authoritative gate check at phase close and handing cross-skill mechanical enforcement of the 3-round counter (inside `run-verification-gates.ts` / `GateAttempt`) to `lean-walk-control`.**

**Reason:**
- **Eliminates unbounded token burn immediately in this chart's own file:** Today `dev-build-astro/SKILL.md` (`## Final Verification`) explicitly instructs: `Last step, run gates: bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS; repeat until it reports the complete set or nothing verified`. With no cap, a worker hitting an unowned upstream defect (e.g., `SCHEMA_PLAN_MISSING`, `FORM_ROUTE_NOT_BUILT`, missing asset) or oscillating between two fixes can burn arbitrary rounds and context tokens inside a single session.
- **Grounded in current late-2026 practitioner evidence and `standing-design.md`:** Addy Osmani and the Claude Code team (*"How the Claude Code team thinks about verification"*, `claude.dev`, November 2026 — operating at ~90% Claude-authored code) explicitly distinguish between an agent's in-session `/verify` self-correction loop and runaway loops: workers self-correct local defects via the verification harness up to a **strict cap of 3 failed rounds**, then stop and escalate cleanly rather than churning in local maxima. Unlike an invented quality score floor, an explicit iteration cap is an explicitly sanctioned process bound under `standing-design.md` (`### Standing design lines`, model-choice line: *"process bounds (rounds, waves, retries, timeouts) hold"*).
- **Avoids cold-session respawn tax for trivial local fixes while keeping `advance` authoritative:** Allowing up to 3 in-session rounds lets a warm worker fix a 1-line local defect (`HREF_TARGET_MISSING`, missing `noindex`, unlayered CSS rule) in seconds instead of failing the phase and forcing the orchestrator to spawn a fresh cold session with a ~177 KB `build-verify` context packet. Meanwhile, `advance` (`lean-walk-control/forks/advance.md` `## Taken` item 3) remains the single authoritative phase-close gate: if the worker hits round 3 and records failure (or claims done while still failing), `advance` refuses to advance. And direct builds on the `default` route (where no blueprint `advance` runs) still get bounded self-correction and a recorded terminal failure state.
- **Respects chart boundaries (`signposts.md` 8a):** Updating `dev-build-astro/SKILL.md` fixes the Astro prose trap today without building private Astro-only retry machinery; mechanical enforcement of the 3-round ceiling across all gated skills belongs once in `run-verification-gates.ts` / `lean-walk-control`.

**Cost:**
- Until `lean-walk-control` adds mechanical attempt-round counting to `run-verification-gates.ts`, the cap of 3 inside `SKILL.md` is a guide rather than a hard process kill (though still far better than the current explicit instruction to loop forever).
- A worker that needs 4 local iterations on a complex cascade of independent gate findings will stop at 3 and hand the remaining failures cleanly to the orchestrator/operator with full recorded output.

### (2) Rejected options and reasons

- **One authoritative run on the final build with no worker loop rule:** Forces every trivial 1-line build defect (e.g., one bad trailing slash caught by `href-gate` or one missing `noIndex`) to end the phase, trigger an orchestrator repair cycle, and pay a full cold-session context reload (~177 KB on `build-verify`) — hurting both speed and token price. Worse, direct `default`-route builds have no blueprint `advance` step, leaving them with no defined verification-and-fix contract at all.
- **Hand the entire question to `lean-walk-control` (changing nothing in `dev-build-astro/SKILL.md`):** Leaves the literal unbounded `"repeat until it reports the complete set"` line active in `dev-build-astro/SKILL.md` `## Final Verification`, contradicting `lean-astro-lane`'s Destination and keeping an infinite-loop instruction in the live bench target (`build-verify`).

### (3) Evidence

- **Tier 1:** `.claude/skills/dev-build-astro/SKILL.md` (`## Final Verification`) — inspected 2026-12-05: instructs unbounded `repeat until it reports the complete set or nothing verified`.
- **Tier 1:** `.claude/hooks/scripts/run-verification-gates.ts` (`main`) and `.claude/hooks/infrastructure/verification-gates.ts` (`executeVerificationGates`) — inspected 2026-12-05: skips gates already holding a current passed `GateRun` for the attempt, re-runs failed or input-changed gates, and currently tracks no retry-round limit.
- **Tier 1:** `issues/chart/lean-walk-control/forks/advance.md` (`## Taken` item 3) — `advance` runs/verifies kept gates at phase close.
- **Tier 1:** `standing-design.md` (`### Standing design lines`, model-choice line) — explicitly authorizes deterministic process bounds ("rounds, waves, retries, timeouts").
- **Tier 1 (empirical measurement, 2026-12-05):** Running `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <handoff> build-verify` measures **177,090 characters (7 pages)** per cold `build-verify` dispatch — quantifying the token cost of forcing a fresh cold session for a trivial 1-line gate fix.
- **Tier 2:** Addy Osmani & the Claude Code team (Anthropic, engineering leaders running ~90% Claude-authored code at scale), *"How the Claude Code team thinks about verification"*, `claude.dev`, November 2026 — finding: workers run local `/verify` loops to self-correct, bounded by a strict iteration cap (3 failed rounds), after which the agent stops and escalates rather than looping indefinitely; verification criteria stay read-only outside worker modification.

### (4) Pitfalls and what removes each

- **Worker loops past 3 rounds because prose is soft:** *Removal (handoff step to `lean-walk-control`):* pass a concrete handoff note to `lean-walk-control` to enforce the 3-round ceiling mechanically inside `run-verification-gates.ts` (recording failed round count per `GateAttempt` and returning a terminal `GATE_RETRY_LIMIT` code on round > 3) once walk control lands.
- **Worker wastes all 3 rounds trying to patch an upstream producer defect it does not own:** *Removal (part of option):* state explicitly in `SKILL.md` `## Final Verification` that failures naming an upstream producer (`SCHEMA_PLAN_MISSING`, `FORM_ROUTE_NOT_BUILT` when `form-keys.yaml` lacks the route, missing writer/composition inputs) stop after round 1 immediately with `HALT:` and recorded stderr in `handoff.outputs.log_path`, never burning rounds 2–3.
- **Stale passed `GateRun` reused after a fix edit in round 2 breaks an earlier-passing gate:** `executeVerificationGates` checks `gateRunCurrent(run, attempt)` against `gateInputs` hashes. *Removal (probe before handoff):* verify `verification-gates.ts` (`gateInputs` + `resolveRunBuild`) invalidates EVERY dist-reading gate's prior passed `GateRun` whenever `build-entry.ts` writes a new `dist/` (`build_id` / dist-tree hash change), so fixing gate B in round 2 can never carry a stale pass for gate A from round 1.
- **Bench comparability (`build-verify` before vs after):** *Removal (done-criterion):* on the `build-verify` bench fixture with one planted fixable defect, verify the worker fixes the defect and passes within 1–2 rounds (<= 3), and on an unfixable/upstream break stops cleanly with a recorded failed state in `log_path`.

### (5) Questions the fork should ask and does not

- **When a worker edits source files and rebuilds in round 2 of `build-verify`, should `run-verification-gates.ts` automatically invalidate all prior passed `GateRun` records for the previous `build_id`**, or does `dist_root` build-hash binding already guarantee zero stale passes across rebuilds inside one attempt? (Must be verified before relying on `advance` reusing worker-run passes.)
- **Should the same 3-round failure cap apply uniformly to `component-build` and `page-assembly-prep` once their fact gates join `verification-gates.json` (`runs.md` Q3)?** Yes — one rule in `SKILL.md` `## Final Verification` covers every route of `dev-build-astro`.

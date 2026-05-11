# Planning Plan — Build Skill Unresolved CSS Dependencies

> Synthesized brief. Both consultant files contributed substantive independent positions plus substantive rebuttal addendums. Both sides converged after the rebuttal round; no unresolved forks remain for user escalation. Approval-ready.

## User Intent Snapshot

**Requested change.** Close the framework-level contract gap that lets `dev-build-astro` author components whose Tailwind utility classes depend on an uninstalled plugin, and let `test-verify` (and the in-skill architecture verifier) advance such builds without flagging the silently-dead classes.

**Outcome sought.** Components produced by `dev-build-astro` render with their declared visual semantics out of the box. When a component map declares plugin-dependent utility classes (today: `prose` and its size/color variants requiring `@tailwindcss/typography`), the build skill installs and registers the plugin during build through a single-writer subroutine, the in-skill architecture verifier enforces both package presence and registration as one combined gate, and a `test-verify` subroutine deterministically halts the phase if any catalogued plugin-dependent class is referenced in templates but absent from the compiled CSS.

**Why this matters now.** A consumer project shipped three legal pages whose `ContentBody` used `prose`, `prose-lg`, `prose-slate`, `prose-headings:font-syne`, `prose-headings:text-navy`, and `prose-a:text-brand-700`. `@tailwindcss/typography` was never installed. Build exit code was 0. Both the existing architecture verifier (Check 15 in `scripts/verify-astro-architecture.js`) and `test-verify`'s `verify/component-coverage` and `verify/render-coverage` subroutines passed. The framework's own `libraries/tailwind-integration.md:610-613` states the rule the architecture verifier was meant to enforce — but the live Check 15 implementation accepts package presence **OR** registration (not AND), and no surface compares declared utility classes against compiled CSS rules. Every future plugin-dependent utility surface (community or first-party) reintroduces the same silent-failure class.

**Constraints and exclusions.**
- Do not require the consumer project to manually audit CSS class dependencies after each build phase.
- Do not change Tailwind's behavior; mitigate inside the framework's build and verify surfaces.
- Do not expand scope into general CSS linting; focus on plugin-dependent utility classes whose plugin is absent or unregistered.
- The local fix in the consumer project (installing `@tailwindcss/typography` there) is excluded from framework scope.
- Tailwind v4 absorbs `@tailwindcss/forms` natively (`libraries/tailwind-integration.md:286-292`), so the surviving plugin-dependent surface in v4 is currently `@tailwindcss/typography` only. The contract must still be plugin-set-extensible, not typography-hardcoded.

**Decision trigger.** Operator approves this synthesized brief; issue advances from `P-synth` to `I-draft`.

## Scope

- `dev-build-astro` skill: add one new single-writer subroutine `phases/plugin-dependency-setup` that runs between the parallel component-build fan-out (5.2) and the parallel page-assembly fan-out (5.3). The subroutine installs catalogued plugins and idempotently registers them in `src/styles/app.css` (v4) or `tailwind.config.*` (v3). Anchor: `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`, `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`, `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`.
- `dev-build-astro` architecture verifier: harden existing Check 15 in `scripts/verify-astro-architecture.js` from hardcoded-typography + OR-acceptance to catalogue-driven + AND-acceptance (package presence **and** registration).
- `test-verify` skill: add `subroutines/verify/css-output-coverage.md` that diffs catalogue-matched template-class tokens against compiled CSS rule selectors. Anchor: `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/render-coverage.md`.
- Shared catalogue: `.claude/skills/_shared/constants/plugin-class-catalogue.json`. Both skills read from this canonical path.
- Documentation alignment: `libraries/tailwind-integration.md:610-613` demoted from advisory prose to citation; `.claude/docs/reference-index.md` gets a row under `## Shared` for the new constant; `.claude/docs/phase-lifecycle.md` "Common placements" extended.

## Non-Goals

- Do not extend `phases/component-build` with install/registration logic. Component build is `parallelizable: true` with `parallel_mode: internal`; mutating `package.json`, lockfiles, and `src/styles/app.css` from concurrent batches would race.
- Do not replace `phases/build-verify`. The new test-verify subroutine consumes its output by default.
- Do not author a parallel typography-only verifier. The existing Check 15 is the right surface; harden it.
- Do not change Tailwind v3-vs-v4 detection logic in `libraries/tailwind-integration.md`. The setup subroutine reads the same signals the library already documents.
- Do not pin plugin versions in the catalogue. Carry package names only; let the consumer project's resolver pick versions.
- Do not enumerate every prose variant in the catalogue matcher set. The root `prose` prefix plus the documented size/color modifiers (`prose-sm`, `prose-base`, `prose-lg`, `prose-xl`, `prose-2xl`, `prose-slate`, `prose-gray`, etc.) covers the contract; modifier classes like `prose-headings:*` and `prose-a:*` are derived from plugin load and do not need their own rows.

## Deliverables

- `.claude/skills/_shared/constants/plugin-class-catalogue.json` — initial row covers `@tailwindcss/typography` with class-prefix matchers, v4 registration directive, v3 plugins-array entry, and dependency kind.
- `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md` — new single-writer subroutine; advertised in `dev-build-astro/SKILL.md` subroutine table so `targeted/apply-change` can dispatch it explicitly on catalogue-class deltas.
- Updates to `.claude/skills/dev-build-astro/SKILL.md` — universal-rules row owning "plugin-dependent classes have their plugin installed and registered"; subroutine table entry for the new setup subroutine; whole-skill-default ordering update placing setup between 5.2 and 5.3; `targeted/apply-change` dispatch contract update.
- Updates to `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — Check 15 refactored to catalogue-driven matchers; OR-fold replaced with AND requiring both package and registration; halt code `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`; the existing line 858-928 region is the precise edit target.
- Updates to `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — no behavior change; reference the refactored Check 15.
- Updates to `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — on catalogue-class delta in component map, dispatch `phases/plugin-dependency-setup` before completing.
- Updates to `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` — replace the advisory "Rule:" paragraph at lines 610-613 with a citation pointing at the three enforcement surfaces.
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` — new verify subroutine; PASS/FAIL contract per `test-verify` SKILL.md; reads `plugin-class-catalogue.json` from the shared constants path.
- Updates to `.claude/skills/test-verify/SKILL.md` — subroutine table entry for `verify/css-output-coverage`.
- Updates to `.claude/docs/reference-index.md` — new row under `## Shared` for `plugin-class-catalogue.json`; row prose alignment for `dev-build-astro` and `test-verify` where existing descriptions become inaccurate after edits.
- Updates to `.claude/docs/phase-lifecycle.md` — `## Common Placements` list extended with "after rendered page assembly when component map declares plugin-dependent classes".

## Inputs Reviewed

- `issues/P-draft-build-skill-unresolved-css-dependencies.md` (imported portable seed report; preserved at top level as historical input record).
- `.claude/docs/reference-index.md` — anchored `## Skills`, `## Shared`, `## Documentation`, and `## Root Artifacts` sections.
- `.claude/docs/llm-context.md` — `dev-build-astro` and `test-verify` surface descriptions and the scope-gate rules.
- `.claude/docs/framework-overview.md` — execution hierarchy and skill-vs-subroutine vocabulary.
- `.claude/docs/phase-lifecycle.md` — `## Common Placements` guidance for `test-verify`.
- `.claude/workflow/skill-shape-contract.md` — subroutine shape, dispatch contract, subroutine execution semantics.
- `.claude/skills/dev-build-astro/SKILL.md` — 17-subroutine catalogue, universal rules, prohibited operations, parallel-execution annotations (`parallelizable: true`, `parallel_notes` block).
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` — existing typography-plugin rule at lines 610-613, v3-vs-v4 plugin-set table at lines 286-292, v4 / v3 registration syntax.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — existing Check 12 (prose-class placement, line 17) and Check 15 (typography-plugin setup, lines 858-928). Check 15's `inPackageJson` at line 894, registration scans at lines 910 and 917, OR-fold at lines 920-927 with failure message *"is not installed in package.json or registered in CSS/config"*.
- `.claude/skills/test-verify/SKILL.md` — verify-subroutine contract, `PASS` / `FAIL` return format.
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` and `subroutines/verify/render-coverage.md` — existing foundation-shape and render-shape verifiers (HTML-only; do not inspect CSS).
- Consultant files: `planning/claude.md` and `planning/codex.md` independent positions and rebuttal addendums.

## Findings

1. **The contract is already written but only partially enforced.** `libraries/tailwind-integration.md:610-613` documents the rule. `verify-astro-architecture.js` already has Check 15 attempting to enforce it. Check 15 is hardcoded to `@tailwindcss/typography` and accepts package presence **OR** registration — a project with the package in `dependencies` but no `@plugin` directive in `app.css` passes today. The rule is one OR-to-AND switch + one catalogue indirection away from being honored.
2. **`dev-build-astro` has no install/registration ownership.** None of the 17 advertised subroutines installs packages or mutates CSS / Tailwind config to register a plugin.
3. **`test-verify` cannot see the failure mode.** `verify/render-coverage` greps built HTML for content strings; the dead classes appear in HTML but not in compiled CSS. The failure is invisible to HTML grep.
4. **The silent-failure mode is structural.** Tailwind v4 emits no warning for unknown utility classes. Build exits 0. No current subroutine compares declared utility classes against the compiled CSS rule set.
5. **Component build is parallel; the setup step must be single-writer.** `dev-build-astro/SKILL.md` declares `parallelizable: true`, with the `parallel_notes` block listing "5.1c + 5.2: Data extraction + Component build (PARALLEL...)" and "5.3: Page assembly (PARALLEL up to 5 after barrier)". The 5.1b navigation step is already a single-writer barrier between earlier sequential setup and the parallel fan-out. The new plugin-dependency-setup belongs in the same shape, immediately after 5.2 component build and before 5.3 page assembly.
6. **Plugin surface is small but extensible.** Tailwind v4 makes `@tailwindcss/forms` native, leaving `@tailwindcss/typography` as the surviving plugin-dependent utility surface today. A catalogue absorbs future plugins as one-row additions.
7. **Adjacent silent-bug classes are already enforced via the architecture verifier.** `verify-astro-architecture.js` checks 20 (font `@import url(`) and 22 (scoped global `<style>` import) already establish the enforcement pattern. Hardening Check 15 reuses that pattern rather than inventing a parallel one.

## Judge Synthesis

The two consultant files agreed on the contract framing and on the dual-surface fix (build-time install/register + verify-time CSS-output gate). Disagreement was scoped to ownership boundaries and the location of one shared file. By the end of the rebuttal round both sides converged on the same merged direction; the synthesis records that direction as the decision.

Resolved forks:

- **Fork 1 — Catalogue placement.** Claude initially placed the catalogue under `dev-build-astro/kit/`; Codex placed it under `_shared/constants/`. Codex won on host-codebase-fit evidence: `reference-index.md` documents `_shared/constants/` as the home for shared JSON constants, and the catalogue is data consumed by two skills, not a private kit. Claude conceded in his rebuttal. **Decision: `.claude/skills/_shared/constants/plugin-class-catalogue.json`.**
- **Fork 2 — Owner of install/registration inside `dev-build-astro`.** Claude initially proposed extending `phases/component-build`; Codex proposed a new single-writer `phases/plugin-dependency-setup`. Codex won on concurrency-safety evidence: `dev-build-astro/SKILL.md` declares component build as parallel-with-fan-out, and `package.json` / lockfile / `app.css` mutation cannot run inside parallel batches. Claude conceded in his rebuttal. **Decision: new single-writer `phases/plugin-dependency-setup` between 5.2 and 5.3, also dispatched by `targeted/apply-change` on catalogue-class deltas.**
- **Fork 3 — New verifier check vs harden existing Check 15.** Claude initially framed the architecture-verifier change as a new check; Codex pointed out that `verify-astro-architecture.js:858-928` already contains Check 15 with a broken OR-fold acceptance criterion. Codex won on empirical-evidence grounds: the surface exists, it is documented, and hardening it is strictly smaller than authoring a parallel verifier. Claude conceded in his rebuttal. **Decision: harden the existing Check 15 in-place — catalogue-driven matchers and AND-fold requiring both package and registration.**
- **Fork 4 — Dist-reuse contract between `phases/build-verify` and `verify/css-output-coverage`.** Claude proposed an explicit dist-reuse contract (read `dist/_astro/*.css` after `build-verify` produced it; do not re-build). Codex's rebuttal sharpened this: "require a fresh build artifact when one is handed in, and run the build only when the phase handoff explicitly makes `verify/css-output-coverage` responsible for producing it." Codex's framing is the cleaner contract because it keeps `phases/build-verify` as the sole build owner; the verifier only builds when no fresh `dist/` is handed in. **Decision: Codex's framing.**

Settled-without-fork items both consultants explicitly converged on:

- A new `test-verify/subroutines/verify/css-output-coverage.md` is required even after Check 15 is hardened, because Check 15 enforces the *declared* contract (package + registration) and the verifier closes the empirical gap (compiled CSS actually contains the rule selectors).
- The verifier fails only catalogue-matched dead classes in the first implementation. Non-catalogue dead classes are informational; this prevents false positives from dynamic class constructs and intentional runtime-swappable utilities.
- Halt codes: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`, `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`, `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`, `FAIL: CSS_OUTPUT_MISSING_RULE:<class>`.
- v3 vs v4 detection rule: presence of `@import "tailwindcss"` in `src/styles/app.css` is the v4 signal; absence routes to v3 via `tailwind.config.*`. Documented forms at `libraries/tailwind-integration.md` lines 36-69 (v4) and 71-102 (v3).
- Catalogue-matcher shape: root prefix `prose` plus documented size/color variants only. Modifier classes (`prose-headings:*`, `prose-a:*`) are derived from plugin load and do not need their own rows.
- Lockfile-derived package-manager selection (`bun.lock`, `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`); idempotent install short-circuit when the package already appears in `package.json`; idempotent registration insert by exact-directive match.
- Checks 20 and 22 in `verify-astro-architecture.js` are untouched.
- `libraries/tailwind-integration.md:610-613` advisory prose is replaced with a citation listing the three enforcement surfaces.

One synthesis decision the rebuttals left to the synthesizer: whether `phases/plugin-dependency-setup` advertises itself as a one-shot invocation target in `SKILL.md`'s subroutine table. **Decision: yes, advertise explicitly.** That preserves the existing pattern where `targeted/apply-change` dispatches advertised subroutines by name (so the execution log records the dispatch), avoids implicit wrapping, and keeps the contract auditable.

## Decision

Adopt the merged direction. One catalogue, one new single-writer subroutine, one hardened existing verifier check, one new verify subroutine — and documentation realignment to match.

Concretely, in execution order:

1. Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with the `@tailwindcss/typography` row. Shape:
   ```json
   {
     "@tailwindcss/typography": {
       "class_prefixes": ["prose", "prose-sm", "prose-base", "prose-lg", "prose-xl", "prose-2xl", "prose-slate", "prose-gray", "prose-zinc", "prose-neutral", "prose-stone"],
       "dependency_kind": "devDependencies",
       "v4_registration": "@plugin \"@tailwindcss/typography\";",
       "v3_plugins_entry": "require('@tailwindcss/typography')"
     }
   }
   ```
2. Add `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`. Steps: (i) read component map and source templates; (ii) resolve catalogued plugins; (iii) detect package manager from lockfile; (iv) install missing packages (short-circuit if already in `package.json`); (v) detect v3-vs-v4 from `@import "tailwindcss"` presence in `src/styles/app.css`; (vi) idempotently insert v4 `@plugin` directive after `@import "tailwindcss"`, or append v3 plugins-array entry. Halt codes: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`, `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`.
3. Refactor `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:858-928` (Check 15): drive matchers from `plugin-class-catalogue.json`; replace the OR-fold at lines 920-927 with AND (require both `inPackageJson` and `inConfig`); emit `HALT: MISSING_PLUGIN_DEPENDENCY:<package>` on failure with citations naming the triggering classes and the missing surface.
4. Add `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`. Steps: (i) accept dist directory from handoff when handed in fresh; otherwise run the project build; (ii) extract literal class-attribute tokens from `.astro` and `.svelte` source templates (skip dynamic constructs); (iii) extract class selectors from `dist/_astro/*.css`; (iv) compute dead classes; (v) intersect with catalogue matchers; (vi) emit `FAIL: CSS_OUTPUT_MISSING_RULE:<class>` per catalogue-matched dead class. Non-catalogue dead classes are reported informationally only.
5. Register the new subroutines in their owning `SKILL.md` subroutine tables. Wire `phases/plugin-dependency-setup` into `phases/whole-skill-default` between 5.2 and 5.3; wire `targeted/apply-change` to dispatch it on catalogue-class deltas.
6. Replace the "Rule:" paragraph at `libraries/tailwind-integration.md:610-613` with: *"This rule is enforced. See `phases/plugin-dependency-setup` (install + registration), Check 15 in `scripts/verify-astro-architecture.js` (post-state gate), and `test-verify`'s `verify/css-output-coverage` subroutine (compiled-CSS coverage)."*
7. Update `.claude/docs/reference-index.md`:`## Shared` with a row for `plugin-class-catalogue.json`; align skill description prose where the new subroutines change what each skill does.
8. Update `.claude/docs/phase-lifecycle.md` `## Common Placements` list with "after rendered page assembly when component map declares plugin-dependent classes".

## Detailed Checklist

### Workstream A — Shared catalogue

- [ ] Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with the row defined under `## Decision` step 1.
- [ ] Document the catalogue shape with a single example entry in a sibling `README.md` or inline JSON comment block convention if `_shared/constants/` already uses one.
- [ ] Confirm no parallel catalogue exists elsewhere under `.claude/skills/`.

### Workstream B — `dev-build-astro` plugin-dependency-setup

- [ ] Add `subroutines/phases/plugin-dependency-setup.md` per `## Decision` step 2.
- [ ] Detect package manager from lockfile precedence: `bun.lock` → `bun add`, `pnpm-lock.yaml` → `pnpm add`, `package-lock.json` → `npm install`, `yarn.lock` → `yarn add`.
- [ ] Install short-circuit: read `package.json` dependencies and devDependencies before invoking the package manager; install only when the package is absent.
- [ ] v4-vs-v3 detection: presence of `@import "tailwindcss"` in `src/styles/app.css` → v4; absence with `tailwind.config.*` present → v3.
- [ ] v4 registration: idempotent insert of catalogued `v4_registration` directive immediately after `@import "tailwindcss"` in `src/styles/app.css`. Existing directive (exact match) → no-op.
- [ ] v3 registration: idempotent append of catalogued `v3_plugins_entry` to the `plugins` array in `tailwind.config.*`. Existing entry → no-op.
- [ ] Emit `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>` on install failure (non-zero exit) and `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>` on registration parse / write failure.
- [ ] Add a subroutine table entry in `dev-build-astro/SKILL.md` advertising the new subroutine. Use the existing column shape (id / purpose / use when / multi-fit / key inputs / key outputs).
- [ ] Add a universal-rules row in `dev-build-astro/SKILL.md` for "Plugin-dependent utility classes have their plugin installed and registered", owned by `phases/plugin-dependency-setup` and `phases/verification-gates`.
- [ ] Wire the subroutine into `phases/whole-skill-default` between the 5.2 parallel component-build fan-out and the 5.3 parallel page-assembly fan-out, alongside the existing 5.1b single-writer pattern.
- [ ] Update `subroutines/targeted/apply-change.md` to dispatch `phases/plugin-dependency-setup` when a catalogue-class delta in the component map is detected relative to existing project state.

### Workstream C — `dev-build-astro` architecture-verifier hardening

- [ ] Refactor `scripts/verify-astro-architecture.js:858-928` (Check 15): replace the hardcoded `@tailwindcss/typography` matcher with catalogue-driven matchers loaded from `_shared/constants/plugin-class-catalogue.json`.
- [ ] Replace the OR-fold at lines 920-927 with AND: require both `inPackageJson` and `inConfig`.
- [ ] Emit `HALT: MISSING_PLUGIN_DEPENDENCY:<package>` on failure with the triggering source classes and the missing surface (which of: package, registration) cited.
- [ ] Update the in-file header comment for Check 15 (currently line 20) to reflect catalogue-driven and AND-fold semantics.
- [ ] Preserve checks 20 (font `@import url(`) and 22 (scoped global `<style>` import) unchanged. Confirm no shared helper used by Check 15 is also used by 20 or 22; if so, refactor through copy, not in-place mutation that would change 20 or 22 behavior.

### Workstream D — `test-verify/verify/css-output-coverage`

- [ ] Add `subroutines/verify/css-output-coverage.md` per `## Decision` step 4.
- [ ] Document the dist-reuse contract: accept a fresh `dist/` from the handoff when present; otherwise run the build. Specify which handoff key carries `dist_path`.
- [ ] Class-extraction rules: literal `class="..."` attribute strings, literal `class:list={[...]}` entries that are pure string literals, and literal `class={"..."}` strings. Explicitly skip dynamic constructs (variable references, template literals with interpolation, helper-function returns).
- [ ] CSS-extraction rules: parse `dist/_astro/*.css` for class selectors (`.foo`, `.foo\:bar`, escaped variant forms). Use a CSS-aware parser, not a raw regex, to handle Tailwind's `\\:` escaping for variant separators.
- [ ] Compute `dead_classes = template_classes - css_classes`; `catalogue_matches = dead_classes ∩ catalogue_matchers`; `residual_dead = dead_classes - catalogue_matches`.
- [ ] PASS when `catalogue_matches` is empty; FAIL with `FAIL: CSS_OUTPUT_MISSING_RULE:<class>` for each match. Log `residual_dead` informationally without flipping the verdict.
- [ ] Register the new subroutine in `test-verify/SKILL.md`'s subroutine table with the standard column shape.
- [ ] Verify the `PASS` / `FAIL` return matches the existing `test-verify` SKILL.md return format.

### Workstream E — Documentation alignment

- [ ] Replace `libraries/tailwind-integration.md:610-613` with the citation prose in `## Decision` step 6.
- [ ] Add a row under `.claude/docs/reference-index.md` `## Shared` for `.claude/skills/_shared/constants/plugin-class-catalogue.json`.
- [ ] Verify the existing `dev-build-astro` and `test-verify` rows in `reference-index.md` still describe the skills accurately; refine prose only if a phrase becomes inaccurate after the new subroutines exist.
- [ ] Update `.claude/docs/phase-lifecycle.md` `## Common Placements` list with "after rendered page assembly when component map declares plugin-dependent classes".
- [ ] Confirm `.claude/docs/llm-context.md` skill blurbs for `dev-build-astro` and `test-verify` still match. Light edits acceptable; no structural rewrite expected.

### Workstream F — Regression safety

- [ ] Confirm `verify-astro-architecture.js` checks 12, 13, 16, 20, and 22 behavior is byte-identical post-refactor.
- [ ] Confirm `verify/component-coverage` and `verify/render-coverage` PASS/FAIL semantics are unchanged on existing fixtures.
- [ ] Confirm `phases/build-verify` continues to invoke the production build with no behavior change.
- [ ] Confirm re-invoking `dev-build-astro` on a project that already has the plugin installed and registered produces no churn on `package.json`, lockfiles, `src/styles/app.css`, or `tailwind.config.*`.
- [ ] Add a fixture or scenario note in the implementation plan for the seed-report reproduction: component map with `prose` classes, no plugin installed; expected halt: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:@tailwindcss/typography` from setup, or `HALT: MISSING_PLUGIN_DEPENDENCY:@tailwindcss/typography` from Check 15 if setup is bypassed via direct subroutine invocation.

### Workstream G — Verification

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run framework:verify` clean.
- [ ] `bun run skills:scan --json` clean (the new subroutines must satisfy the skill-shape contract).

## Acceptance Criteria

1. `dev-build-astro` installs and registers a catalogued plugin whenever the component map declares its class prefix, without any operator step. Re-runs are idempotent.
2. `dev-build-astro` halts with a deterministic, named halt code when install or registration fails.
3. The architecture verifier (Check 15) refuses to advance when a catalogue-matched class appears in templates but the package is missing from `package.json` **or** the registration is missing from `app.css` / `tailwind.config.*`. (Both must be present.)
4. `test-verify`'s `verify/css-output-coverage` returns `PASS` on clean builds and `FAIL` with citations on catalogue-matched dead classes.
5. The dead-class detector does not flip the verdict on non-catalogue dead classes; those surface informationally.
6. No component produced by `dev-build-astro` renders silently without its intended styles given a component map that names its plugin-class prefixes.
7. Tailwind's silent-ignore behavior on unknown classes is mitigated at the framework layer for all classes the catalogue covers.
8. Adding a new plugin requires exactly one new row in `plugin-class-catalogue.json` plus the corresponding reference-index update.
9. `targeted/apply-change` dispatches `phases/plugin-dependency-setup` when a catalogue-class delta appears in the component map.

## Done Means

- The catalogue, the new setup subroutine, the hardened Check 15, and the new verify subroutine all exist, are referenced from their owning `SKILL.md`, and appear in `reference-index.md` where the documented pattern requires.
- `libraries/tailwind-integration.md:610-613` points at the three enforcement surfaces instead of lecturing the reader.
- Re-running the consumer-project scenario described in the seed report produces a halted build at framework-default settings; installing the plugin (now performed automatically by the setup subroutine in the framework path) yields a clean PASS at every gate.
- `tamdoma-implement-issue` checklist verification gates pass.
- `tamdoma-check-issue` finds no contract drift after implementation.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Shared

- `.claude/skills/_shared/constants/` (new constant lands here).

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- None at the planning stage; package-level edits land in the consumer project, not at the framework root.

## Doc/Code Tensions

- The seed report's "verification skills (`test-verify` at foundation-verify and render-verify scopes)" maps onto `verify/component-coverage` and `verify/render-coverage` in the framework. Resolution: use the framework subroutine names downstream.
- The seed report uses "phases" for what the framework distinguishes as `phase` (blueprint step) vs `subroutine` (skill-internal module). Resolution: the new install/register unit is a subroutine; where it runs is a phase.
- `@tailwindcss/forms` is named in the seed report but absorbed natively by Tailwind v4 (`libraries/tailwind-integration.md:286-292`). Resolution: the catalogue stays plugin-extensible, but v4-targeted projects need only the typography row today.
- **The library doc and the live verifier disagreed on enforcement strength.** `libraries/tailwind-integration.md:610-613` reads as an absolute requirement ("MUST be installed and registered"). Live Check 15 in `scripts/verify-astro-architecture.js:858-928` accepts package presence **OR** registration. Resolution: the OR-to-AND hardening in Workstream C plus the citation rewrite at `tailwind-integration.md:610-613` aligns doc and code.
- The seed report says the build skill "promises that assembled components render correctly when composed into pages". The framework states this more narrowly via `dev-build-astro`'s universal rule "Mockup fidelity" and the prohibited operation "Content truncation in components or pages". Resolution: the new universal-rules row "Plugin-dependent utility classes have their plugin installed and registered" makes the implicit promise explicit, owned by `phases/plugin-dependency-setup` and `phases/verification-gates`.

## Addendum Log

- 2026-05-11 — Imported portable seed report from `issues/P-draft-build-skill-unresolved-css-dependencies.md` via `tamdoma-consult-issue`.
- 2026-05-11 — Initial Claude independent planning position written.
- 2026-05-11 — Initial Codex independent planning position written.
- 2026-05-11 — Claude rebuttal addendum written against Codex's independent position.
- 2026-05-11 — Codex rebuttal addendum written against Claude's independent position.
- 2026-05-11 — Planning synthesis complete; brief rewritten to reflect merged direction. Issue root renamed from `P-draft-` to `P-synth-` in the worktree. Awaiting operator approval to advance to `I-draft`.

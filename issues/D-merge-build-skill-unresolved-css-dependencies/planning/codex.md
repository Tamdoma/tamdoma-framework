# Position

The issue is real, but the live framework is not starting from zero. `dev-build-astro` already treats `contentArea.proseClasses` as an executable architecture concern: `verify-astro-architecture.js` has Check 12 for prose-class placement and Check 15 for typography-plugin setup. The remaining gap is that Check 15 is too narrow and too weak: it is hardcoded to `@tailwindcss/typography`, accepts package presence OR registration even though the documented contract requires both, does not install or register the plugin, and does not prove that the referenced class tokens generated CSS rules.

The correct planning direction is therefore not "invent a new CSS linting layer." It is "make the existing build contract complete." `dev-build-astro` owns authoring the Astro site and its Tailwind setup, while `test-verify` owns deterministic cross-reference checks after lossy or fidelity-sensitive transformations (`.claude/docs/llm-context.md`). Subroutines are the right unit for this because the framework's execution hierarchy distinguishes a skill from the smaller technique files it loads inside one phase (`.claude/docs/framework-overview.md`). A new package/config mutation step must not be hidden inside parallel `phases/component-build`, because that subroutine is explicitly batch-oriented component generation and package mutation would create rerun and concurrency hazards (`.claude/workflow/skill-shape-contract.md`).

My position: implement both sides, but reshape the current surfaces instead of layering a parallel verifier. Add one catalogue of plugin-dependent class families, add one single-writer `dev-build-astro` setup subroutine that installs and registers those plugins, harden the existing architecture verifier to enforce the same catalogue, and add one `test-verify` CSS-output subroutine that verifies catalogued class tokens compiled into CSS.

# Recommended Direction

1. Put the catalogue in `.claude/skills/_shared/constants/plugin-class-catalogue.json`, not under a single skill's `kit/`.

The reference index already describes `_shared/constants/` as the home for shared JSON constants and `_shared/libraries/` as shared reusable libraries (`.claude/docs/reference-index.md`). This catalogue is data consumed by at least two skills, so the shared constants location fits the existing placement pattern better than a `dev-build-astro` private kit file. The initial row should cover `@tailwindcss/typography` with class-family matchers for `prose`, `prose-*`, and variant prefixes like `prose-headings:*` and `prose-a:*`. The shape should include package name, dependency kind, Tailwind v4 CSS registration, Tailwind v3 config registration, and token matchers.

2. Add `dev-build-astro/subroutines/phases/plugin-dependency-setup.md`.

This should be a single-writer setup subroutine, invoked after the component map is known and before component/page output is treated as complete. It should read the component map and source templates, resolve required plugins through the catalogue, install missing packages with the project package manager, and idempotently register the plugin in the Tailwind configuration surface. Tailwind setup already exists as an inline whole-skill concern, but no existing advertised subroutine owns plugin-dependent utility setup; adding this subroutine matches the framework rule that specific execution procedures belong in `subroutines/<partition>/<name>.md` and must be listed from `SKILL.md` (`.claude/workflow/skill-shape-contract.md`).

3. Do not put install logic in `phases/component-build`.

`phases/component-build` converts component-library HTML into `.astro` component files and is explicitly parallelizable. Package installation and CSS registration are project-wide mutations, so they need one deterministic owner. `component-build` should continue to preserve class strings exactly, then rely on `plugin-dependency-setup` and `verification-gates` to make those class strings executable. This preserves the development principle that source artifact classes are copied character-for-character while still making the project runnable (`.claude/skills/_principles/principles-dev.md`).

4. Harden the existing architecture verifier instead of replacing it.

Check 15 in `verify-astro-architecture.js` should move from hardcoded typography detection to catalogue-driven detection. It should require package presence AND registration, emit a deterministic halt/failure message such as `HALT: MISSING_PLUGIN_DEPENDENCY:@tailwindcss/typography`, and cite the exact triggering classes plus the missing package or registration surface. This is the smallest way to honor the current `verification-gates` ownership model, because `dev-build-astro` already runs this script before completion and the gate is already registered as blocking.

5. Add `test-verify/subroutines/verify/css-output-coverage.md`.

This subroutine should be narrower than a general Tailwind linter. It should run after a build or consume an existing fresh `dist/`, collect catalogued plugin-dependent class tokens from source templates and component maps, parse emitted CSS selectors, and return `FAIL` when any catalogued source token lacks compiled CSS evidence. The final verdict should follow the existing `test-verify` `PASS` or `FAIL` return contract with citations (`.claude/docs/phase-lifecycle.md`). Unknown non-catalogue utility classes should not fail this verifier in the first implementation because dynamic class forms and Tailwind escaping make a broad detector noisy.

6. Use these explicit failure labels.

- Build/setup install failure: `HALT: PLUGIN_DEPENDENCY_INSTALL_FAILED:<package>`
- Build/setup registration failure: `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`
- Dev-build post-state failure: `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`
- Test-verify compiled CSS failure: `FAIL: CSS_OUTPUT_MISSING_RULE:<class>`

7. Update docs and indexes only where the contract changes.

Update `dev-build-astro/SKILL.md`, `test-verify/SKILL.md`, `tailwind-integration.md`, `phase-lifecycle.md`, and `reference-index.md`. The documentation should say the rule is enforced by `plugin-dependency-setup`, `verification-gates`, and `verify/css-output-coverage`; it should not repeat a second catalogue or create a separate prose-only rule.

# Risks

1. The current architecture verifier can produce false confidence.

Its Check 15 currently accepts the package OR registration. A project with `@tailwindcss/typography` in `package.json` but no `@plugin` directive can still compile without typography rules. The implementation plan must explicitly fix this before claiming the framework enforces the documented rule.

2. A CSS selector diff can get noisy if it tries to validate every Tailwind class.

Tailwind variants, arbitrary values, grouped selectors, and dynamic class expressions can make broad source-vs-CSS comparison brittle. The first version should only fail catalogue-matched plugin-dependent class tokens. That directly serves the user intent without expanding into general CSS linting.

3. Package installation needs package-manager determinism.

The setup subroutine should select the project package manager from lockfiles and mutate the project dependency manifest through that package manager. It should not use a global install or one-off tool command, because framework dependency changes need to land in project config files.

4. Shared catalogue placement requires reference-index maintenance.

Because the catalogue lives under `_shared/constants/`, the implementation must update `.claude/docs/reference-index.md` and any skill references in the same pass. That is not optional in Tamdoma framework work.

5. Existing prose docs may drift from executable behavior.

`tailwind-integration.md` currently explains the typography requirement, but the live verifier has a weaker OR condition. The synthesis should record this as a doc/code tension and require the implementation to make the docs point to the actual enforcement surfaces.

# Simpler Alternative

For the narrowest repair of the observed defect only, harden `verify-astro-architecture.js` Check 15 so it requires both `@tailwindcss/typography` in dependencies and `@plugin "@tailwindcss/typography"` or a Tailwind v3 plugin entry when `contentArea.proseClasses` contains `prose`. That would catch the legal-page failure without adding a catalogue, a setup subroutine, or a `test-verify` CSS-output gate.

I do not recommend stopping there. It keeps the operator in manual repair mode, remains typography-hardcoded, and misses the user's requested "render out of the box" outcome. It is acceptable only as a temporary patch if synthesis decides the full catalogue path is too large for the first implementation.

# Checklist

- [ ] Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with an initial `@tailwindcss/typography` entry.
- [ ] Document the catalogue shape once and make both skills read that shape.
- [ ] Add `dev-build-astro/subroutines/phases/plugin-dependency-setup.md`.
- [ ] Register `phases/plugin-dependency-setup` in `dev-build-astro/SKILL.md`.
- [ ] Wire the new setup step into the whole-skill/default path after the component map is available and before final verification.
- [ ] Ensure the setup step is single-writer and not run independently by parallel component batches.
- [ ] Detect package manager from lockfiles and install missing catalogue packages through that manager.
- [ ] Idempotently add Tailwind v4 `@plugin` registration to `src/styles/app.css`.
- [ ] Preserve Tailwind v3 support by idempotently adding the configured plugin entry to `tailwind.config.*`.
- [ ] Harden `verify-astro-architecture.js` Check 15 to use the catalogue and require package plus registration.
- [ ] Add fixture coverage for all Check 15 combinations: no need, package missing, registration missing, both present, malformed component map.
- [ ] Add `test-verify/subroutines/verify/css-output-coverage.md`.
- [ ] Register `verify/css-output-coverage` in `test-verify/SKILL.md`.
- [ ] Make `verify/css-output-coverage` fail only catalogue-matched plugin-dependent dead classes in the first implementation.
- [ ] Use the existing `PASS` / `FAIL` return contract with cited source classes and CSS evidence.
- [ ] Update `tailwind-integration.md` so the typography rule points at the enforcing subroutine and verifier.
- [ ] Update `phase-lifecycle.md` to place CSS-output verification after rendered page assembly or after a fresh build output exists.
- [ ] Update `.claude/docs/reference-index.md` for the new shared constant, new subroutine, and new verification surface.
- [ ] Run framework verification after implementation, including the skill shape scan and hook typecheck.

## Rebuttal Addendum

Claude's position lands on the right top-level answer: this issue needs both a build-time repair and a verify-time gate. I agree with the core contract framing, the catalogue idea, the additive `test-verify` subroutine, and the warning against a broad CSS linter. The disagreement is not about whether to fix the defect; it is about ownership boundaries.

First disagreement: catalogue placement. Claude recommends `.claude/skills/dev-build-astro/kit/plugin-class-catalogue.json` because `dev-build-astro` is the authoring source. That is plausible for a private authoring pattern, but this catalogue is explicitly consumed by both `dev-build-astro` and `test-verify`. The reference index describes `_shared/constants/` as the place for shared JSON constants and `_shared/libraries/` as reusable libraries (`.claude/docs/reference-index.md`). A catalogue that controls a build skill and a verification skill is shared framework data, not a private kit pattern. Keeping it under `dev-build-astro/kit/` forces `test-verify` to reach into a sibling skill's private assets and makes the dependency less visible. I would synthesize this as `.claude/skills/_shared/constants/plugin-class-catalogue.json`, with both skill docs pointing there.

Second disagreement: `phases/component-build` should not own install and registration. Claude argues that plugin setup is the last step of making components buildable. The live subroutine says otherwise: `phases/component-build` is parallelizable and writes one batch of `.astro` component files from component-library definitions. Package installation and `src/styles/app.css` or `tailwind.config.*` mutation are project-wide side effects. Putting that inside a parallel component batch creates duplicate install attempts, cross-batch file mutation risk, and muddy rerun semantics. The skill-shape contract says subroutines own specific execution procedures and selected targets execute inline without substitution (`.claude/workflow/skill-shape-contract.md`). That favors a single-writer `phases/plugin-dependency-setup` subroutine listed in `SKILL.md`, not a hidden tail inside a parallel writer.

Third disagreement: the current verifier state matters. Claude describes the verifier as knowing class presence but not plugin setup. Live code is slightly different: `verify-astro-architecture.js` already has Check 15 for typography plugin setup. The problem is that Check 15 is hardcoded to typography, accepts package presence OR registration, and does not prove compiled CSS output. Synthesis should preserve this as a doc/code tension because the planning brief currently says no skill enforces install/registration, while the live script partially enforces a weaker version. The implementation should harden Check 15 into a catalogue-driven package-plus-registration check rather than add a second overlapping post-state verifier.

Fourth disagreement: the `test-verify` CSS-output gate should not re-run the build by default. Claude's proposed subroutine says to run the project build command, while also noting later that it should consume `dist` after `build-verify`. The cleaner contract is: require a fresh build artifact when one is handed in, and run the build only when the phase handoff explicitly makes `verify/css-output-coverage` responsible for producing it. This preserves `phases/build-verify` as the build owner and keeps `test-verify` focused on deterministic cross-reference checks after risky transformations (`.claude/docs/phase-lifecycle.md`).

The merged path I would recommend is therefore:

- shared catalogue in `_shared/constants/`;
- new single-writer `dev-build-astro` subroutine for plugin dependency setup;
- hardened existing `verify-astro-architecture.js` Check 15 using the catalogue and requiring both dependency and registration;
- new `test-verify/verify/css-output-coverage` that fails only catalogue-matched missing CSS rules;
- documentation updates that record the existing partial verifier as a doc/code tension and point the Tailwind rule at the actual enforcers.

Claude's simpler alternative is useful as a fallback, but it should not be the synthesized plan unless implementation must be staged. It still leaves the framework in manual-repair mode, which conflicts with the user's explicit "render out of the box" outcome.

## Addendum Log

- 2026-05-11 - Wrote Codex independent planning position from `planning/plan.md`, `.claude/docs/reference-index.md`, vocabulary docs, workflow contracts, `dev-build-astro` live subroutines/scripts, `test-verify` live subroutines, and development/testing principles.
- 2026-05-11 - Added Codex rebuttal against Claude's independent planning position, focusing on catalogue ownership, single-writer setup boundaries, existing verifier behavior, and build ownership.

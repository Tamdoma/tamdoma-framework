# Position

Codex's implementation position is that the current `implementation/plan.md` is still a scaffold, not an execution-grade contract. The inherited planning synthesis is strong enough to implement from, but the implementation synthesis should first lift that detail into `implementation/plan.md` so the eventual `tamdoma-implement-issue` pass has one authoritative execution brief.

The lowest-complexity implementation is the merged planning path: one shared catalogue, one new single-writer `dev-build-astro` setup subroutine, one in-place hardening of existing architecture verifier Check 15, one new `test-verify` CSS-output verifier, and narrow documentation/index updates. This respects the framework hierarchy where phases invoke skills and skills execute advertised subroutines (`.claude/docs/llm-context.md`) and the skill-shape rule that `SKILL.md` is the local entrypoint/catalog while each `subroutines/<partition>/<name>.md` file owns one execution procedure (`.claude/workflow/skill-shape-contract.md`).

I would not broaden the implementation into a general CSS linter, a new package-management abstraction, or a new verifier framework. The live repo already has the right extension surfaces: `_shared/constants/` for shared JSON constants, `dev-build-astro/SKILL.md` for universal rules and subroutine advertisement, `phases/whole-skill-default.md` for the full-build DAG, `targeted/apply-change.md` for focused changes, `scripts/verify-astro-architecture.js` for blocking architecture checks, and `test-verify/SKILL.md` for verify subroutine registration.

# Recommended Direction

1. Rewrite the implementation plan before execution, using the planning synthesis as the source of truth.

   The plan should stop saying "Pending" and become an ordered checklist with exact target files, edit boundaries, verification commands, and the seed-repro scenario. The consult model treats `implementation/plan.md` as the canonical execution plan, not a loose reminder file, and the framework's deterministic verification expectation means the plan should name the checks that prove the contract (`.claude/docs/phase-lifecycle.md`).

2. Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with only the `@tailwindcss/typography` row.

   The catalogue belongs in `_shared/constants/` because both `dev-build-astro` and `test-verify` consume it. Keep the schema intentionally small: package name, dependency kind, class prefix matchers, v4 registration directive, and v3 plugin entry. Do not add plugin versions, broad matcher DSLs, or future plugin rows in this issue.

3. Add `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md`.

   This should be a single-writer phase subroutine, not part of `phases/component-build`, because the live component-build subroutine is explicitly parallelizable. Its procedure should read the component map/source templates, resolve catalogued plugin need, detect the package manager from lockfiles, short-circuit when `package.json` already declares the package, and idempotently register the plugin in the v4 CSS-first path or the v3 `tailwind.config.*` path. This follows the development principle to read existing code before writing and keep the change simple (`.claude/skills/_principles/principles-dev.md`).

4. Register and route the new setup subroutine inside `dev-build-astro`.

   Add it to the `## Subroutines` table in `dev-build-astro/SKILL.md`, add a universal rule for plugin-dependent utility classes, place it in `phases/whole-skill-default.md` after component build and before page assembly, and update `targeted/apply-change.md` so catalogue-class deltas dispatch this setup step. This keeps dispatch explicit and auditable under the skill-shape contract (`.claude/workflow/skill-shape-contract.md`).

5. Harden existing Check 15 in `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.

   This should be a focused refactor of `checkTypographyPluginSetup`, not a new parallel check. Replace the hardcoded prose/typography logic with catalogue-driven detection and replace `inPackageJson || inConfig` with package-and-registration enforcement. The failure should identify the package, triggering classes, and missing surface under `HALT: MISSING_PLUGIN_DEPENDENCY:<package>`. Preserve unrelated checks, especially checks 20 and 22.

6. Add `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`.

   The subroutine should follow the existing `test-verify` PASS/FAIL style: build or consume a fresh handoff-provided `dist/`, extract literal class tokens from templates, extract compiled class selectors from built CSS with CSS-aware parsing, intersect missing CSS rules with the catalogue, and fail only catalogue-matched dead classes. Non-catalogue dead classes should be informational in this first pass. This matches the testing principle that findings must be specific and reproducible (`.claude/skills/_principles/principles-test.md`).

7. Keep documentation updates narrow.

   Update `tailwind-integration.md` from advisory prose to enforced-surface citation, update `reference-index.md` for the new shared constant and changed skill descriptions, and add the placement note to `phase-lifecycle.md`. Do not rewrite unrelated framework docs.

# Risks

- The implementation plan is currently too skeletal. If execution starts from it without synthesis, the implementer may miss required details already present in planning, especially dist ownership, targeted-change routing, and Check 15's existing OR-fold bug.
- The highest regression risk is over-editing `verify-astro-architecture.js`. Check 15 should change; adjacent checks should not.
- The CSS-output verifier can become noisy if it treats every missing selector as a failure. The first implementation should fail only catalogue-matched dead classes and log residual dead classes as informational.
- Package install instructions can churn lockfiles if the setup subroutine does not require a `package.json` short-circuit before invoking the package manager.
- v3 Tailwind config mutation is the fiddliest write surface. The implementation plan should require minimal, explicit insertion behavior and a verification scenario, rather than a broad config parser.
- The new setup subroutine will be documentation/procedure, but Check 15 is executable JavaScript. Verification must cover both the markdown skill-shape contract and the script behavior.

# Simpler Alternative

A narrower fallback would harden Check 15 only: catalogue-driven detection plus package-and-registration enforcement. That would stop the most direct silent failure when `dev-build-astro` reaches its architecture gates.

I do not recommend that as the final implementation because it leaves the user-facing outcome weaker than the planning decision. The user asked for out-of-box rendering, not merely a late halt. The correct implementation should both set up the dependency during `dev-build-astro` and verify compiled CSS afterward.

# Checklist

- [ ] Rewrite `implementation/plan.md` from skeleton to execution-grade brief before implementation execution.
- [ ] Add `.claude/skills/_shared/constants/plugin-class-catalogue.json` with the typography row only.
- [ ] Add `phases/plugin-dependency-setup.md` under `dev-build-astro/subroutines/phases/`.
- [ ] Register `phases/plugin-dependency-setup` in `dev-build-astro/SKILL.md`.
- [ ] Add the plugin-dependent utility universal rule to `dev-build-astro/SKILL.md`.
- [ ] Place setup in `phases/whole-skill-default.md` between component build and page assembly.
- [ ] Update `targeted/apply-change.md` to run setup on catalogue-class deltas.
- [ ] Refactor Check 15 in `verify-astro-architecture.js` in place.
- [ ] Preserve unrelated architecture-verifier checks, especially checks 20 and 22.
- [ ] Add `verify/css-output-coverage.md` under `test-verify/subroutines/verify/`.
- [ ] Register `verify/css-output-coverage` in `test-verify/SKILL.md`.
- [ ] Update `tailwind-integration.md`, `reference-index.md`, and `phase-lifecycle.md` only where the new contract makes existing prose inaccurate.
- [ ] Verify `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Verify a seed-style scenario with `prose` classes and missing typography setup now halts or auto-remediates at the expected framework step.
- [ ] Verify an already-correct project does not churn `package.json`, lockfiles, `src/styles/app.css`, or `tailwind.config.*`.

## Rebuttal Addendum

Claude's independent implementation position is useful because it turns the planning synthesis into an executable landing order. I agree with the core sequence: catalogue first, setup subroutine before wire-up, `SKILL.md` advertisement before dispatch wiring, Check 15 as the risky JavaScript edit, docs alignment after enforcement surfaces exist, and `test-verify` CSS-output coverage as the final verification layer.

Where I push back is on turning implementation convenience into new contract decisions.

First, the "stage commits must leave the framework green after every checkpoint" framing is good engineering hygiene, but it should not become a consult-plan requirement. The issue workflow needs one authoritative `implementation/plan.md`; it does not require seven durable commit boundaries. Synthesis should preserve Claude's order as an execution checklist, not as a mandatory commit strategy. The framework contract cares that advertised subroutines exist, are dispatched correctly, and pass deterministic verification, not that the implementer creates a particular commit cadence (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/phase-lifecycle.md`).

Second, I disagree with Claude's proposed v3 fallback fork. The planning decision explicitly includes v3 registration through `tailwind.config.*`, and `plugin-class-catalogue.json` carries `v3_plugins_entry` for that reason. Replacing that with `HALT: NOT_IMPLEMENTED: v3-plugin-registration` would silently narrow the approved scope and leave a documented compatibility path knowingly unfinished. The smaller faithful implementation is: support the documented v3 insertion pattern; if the config shape cannot be edited, halt with the already-approved `HALT: PLUGIN_DEPENDENCY_REGISTRATION_FAILED:<package>`.

Third, I would not rename `checkTypographyPluginSetup` unless the implementer is already touching the call site for another necessary reason. Renaming is defensible for clarity, but the lowest-risk executable change is to harden Check 15 in place: load the catalogue, change the matcher, change the package/config checks, replace OR with AND, and update the printed Check 15 label. A function rename adds diff surface without changing behavior. Synthesis can allow it, but should not require it.

Fourth, Claude's reference-index objection is only partly persuasive. Extending the existing `_shared/constants/` folder row is fine, but I still favor a file-level row for `plugin-class-catalogue.json` because this constant becomes a cross-skill contract consumed by `dev-build-astro` and `test-verify`, not just local constant inventory. The reference index is the merge-time lookup map for changed framework surfaces; file-specific shared contracts already appear elsewhere in the `## Shared` table, so a targeted row is not out of pattern (`.claude/docs/reference-index.md`).

Fifth, I accept Claude's recommendation to add a small CSS selector extractor script for `verify/css-output-coverage`, with one tightening: use the repo's existing `postcss` and `postcss-selector-parser` dependencies from `package.json`, not `bunx` or a new dependency. That keeps CSS parsing real without widening dependency policy. If synthesis includes this script, it must list the script as a concrete deliverable and include it in verification, because it is executable framework code.

Sixth, Claude's word-boundary class-prefix decision is right and should be locked. The same matcher must be reused in `plugin-dependency-setup`, Check 15, and `verify/css-output-coverage`; otherwise the build step and verify step can disagree about whether `prose-headings:*` is covered. The implementation plan should name that matcher once and require all three surfaces to apply it consistently.

My recommended synthesis is therefore: adopt Claude's detailed execution ordering and the postcss-backed extractor-script idea, reject `NOT_IMPLEMENTED` for v3, keep commit staging advisory rather than mandatory, prefer a file-level reference-index row, and treat Check 15 renaming as optional rather than required. That gives the implementer the benefit of Claude's sequencing without weakening the already-approved planning contract.

## Addendum Log

- 2026-05-11 - Added Codex independent implementation position grounded in the synthesized planning decision, live `dev-build-astro` and `test-verify` surfaces, and framework subroutine/verification contracts.
- 2026-05-11 - Added Codex rebuttal against Claude's independent implementation position, accepting the staged execution order while pushing back on v3 `NOT_IMPLEMENTED`, mandatory commit staging, reference-index granularity, and unnecessary Check 15 rename surface.

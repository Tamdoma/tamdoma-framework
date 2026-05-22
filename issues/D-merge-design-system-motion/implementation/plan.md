# Implementation Plan — design-system-motion

## Inherited Intent Snapshot

- **Requested change:** Promote a narrow `motion:` primitive block plus a canonical reveal observer, reduced-motion contract, and `data-animate` vocabulary to the design-system tier — applied uniformly across all six in-scope website-producing blueprints, with symmetric runtime + verifier surfaces for the Astro and pitch build paths.
- **Execution outcome sought:** A consumer project running any in-scope blueprint emerges with one consistent motion vocabulary (`data-animate`), shared easings/durations/stagger, centralized `prefers-reduced-motion: reduce` handling, mechanizably verified by `verify-astro-architecture.js` (Astro path) and `verify-pitch-motion-mount.js` (pitch path).
- **Why this implementation matters now:** The planning synthesis resolved all six planning forks; the implementation phase converts the synthesized checklist into a sequenced rewrite-and-add operation across six skills, one shared host, two build paths, one docs surface, and six blueprint files. Without execution, motion vocabulary stays dispersed across `design-create-mockup` libraries and invisible at the design-system tier; consumer projects keep re-deriving ~75 lines of scaffolding per run.
- **Constraints and exclusions:**
  - No heavyweight animation library at the Tier 1 default. GSAP/Motion.js remain Tier 2/3 opt-in escalations under `animation-strategy.md`'s one-library rule.
  - No scroll-jacking, parallax-default, or motion that interferes with the user's scroll.
  - `motion:` is a bounded carve-out from the design-system per-variant exclusion list. `spacing`, `shadows`, `border_radius`, `z_index`, `blur`, `font size scale`, `component specs`, and choreography stay mockup-owned.
  - `test-audit-pbn-network` is not modified up front. Audit exclusions land only if a satellite-network regression fixture proves a real false positive.
  - Internal observer-module API names are NOT specified by the synthesis (the framework contract is what gets enforced; internal naming is the implementer's call when editing the templates).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: extend `verify-astro-architecture.js` rather than spawning a parallel verifier; model the new pitch verifier directly on the existing Astro verifier's argv/exit-code/findings shape; standalone-copy pitch kit assets (the host-codebase pattern is per-skill kits, not cross-skill symlinks).
- **Execution trigger:** Issue advances to `I-ready` when this plan is operator-approved.

## Implementation Scope

Eight phases in dependency order, all bounded to a single framework patch:

1. Design-system token + template surface.
2. Shared vocabulary contract host (doc-only).
3. Astro runtime + mount + verifier extension.
4. Pitch runtime + mount + new verifier.
5. Mockup + components + reference-index re-pointing.
6. Phase Contracts advisory rows (early), then blocking promotion (single commit).
7. Workflow verify-and-record audits.
8. Regression and acceptance fixtures.

The order is dictated by reference dependencies: every later phase reads token names or mount paths produced by an earlier phase. Phase 6 is split — advisory rows land after Phase 1 (the design-system surface) so the unowned promise is visible before the runtime owner is built; the blocking promotion only happens after Phase 3 and Phase 4 verifier fixtures both pass.

## Non-Goals

- Building a runtime animation framework or replacing CSS transitions / IntersectionObserver as the Tier 1 default.
- Migrating every existing mockup variant to read durations and easings from the new token surface in the same patch. A deprecation horizon is acceptable.
- Renaming the attribute API. `data-animate` is the only namespace; `data-reveal` is rejected.
- Lifting `spacing`, `shadows`, `border_radius`, `z_index`, `blur` out of the mockup tier. The `motion:` precedent is bounded to motion primitives only.
- Specifying internal observer-module API names (e.g., fixed function names). The synthesis requires the contract — View-Transitions-safe init/teardown, global CSS-path mount, layout-level observer attachment — and leaves naming to the implementer.
- Adding a `verify-mockup-fidelity.js` attribute-preservation check as a guaranteed deliverable. Doc-level preservation rules in `design-create-components` ship in Phase 5; the verifier-level escalation is a deferred contingency, triggered only if execution surfaces an actual extraction gap.

## Deliverables

- Edits to `.claude/skills/design-create-design-system/SKILL.md`, `kit/pattern-tokens-template.yaml`, `kit/design-system-template.md`.
- New `.claude/skills/_shared/libraries/motion-vocabulary/README.md` (contract/doc only; no runtime CSS or JS).
- New `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css`, `kit/pattern-motion-observer.js`, `libraries/motion-mount-guide.md`.
- Extended `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (one new BLOCKING check covering observer mount at layout level, global motion CSS imported once, reduced-motion media query present, no per-component IntersectionObserver duplication, View-Transitions-safe lifecycle wiring on both `astro:page-load` and `astro:before-swap`).
- New `.claude/skills/dev-create-pitch/kit/pattern-motion-styles.css`, `kit/pattern-motion-observer.js`, `scripts/verify-pitch-motion-mount.js` (creates `dev-create-pitch/scripts/` — does not exist today).
- Edits to `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md`.
- Edits to `.claude/skills/design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`, `variant-html-template.md`.
- Edits to `.claude/skills/design-create-components/subroutines/build/component-construction.md`, `subroutines/analysis/section-extraction.md` so `data-animate` and `data-delay` survive extraction.
- A new motion row in the existing `.claude/docs/reference-index.md` Skills table (verified against the live table shape; no new top-level section).
- Advisory `design-system-motion` Phase Contracts rows on all six in-scope blueprint files, promoted to blocking in a single commit after Phase 3 + Phase 4 fixtures pass.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Token-surface consumption-path drift.** The `reduced_motion` block at `pattern-tokens-template.yaml:175` is consumed by no downstream skill today. Adding `motion:` does not inherit free consumption. Mitigation: Phase 3 / Phase 5 build the consumption path explicitly — `pattern-motion-styles.css` translates token values into CSS custom properties; layout import wiring lands in Phase 3; mockup library files document the names.

2. **View Transitions re-init lifecycle.** `pattern-layout-template.astro:209-226` wires `init()` to `astro:page-load`, and the inline comment block at lines 222-225 flags `astro:before-swap` as the disconnect surface. Without explicit teardown wiring, IntersectionObserver instances accumulate across SPA navigations. Mitigation: the observer module exposes both init and teardown surfaces (the implementer picks names); the layout `<script>` wires both `astro:page-load` and `astro:before-swap`; the mount guide documents the lifecycle invariant; the verifier check asserts both wirings are present.

3. **Pitch-build-path divergence.** `dev-create-pitch` has no `scripts/` directory today and `kit/` carries only `quickref.md`. Creating a fresh scripts directory and a fresh kit-runtime-template pair is the largest net-new addition. Mitigation: model `verify-pitch-motion-mount.js` directly on the structure of `verify-astro-architecture.js` (argv parsing, exit codes, findings array, JSON output). Do not invent a new verifier idiom.

4. **Astro/pitch kit silent drift.** Standalone copies in two kits can drift out of sync if the shared vocabulary contract changes and only one kit follows. Mitigation: `_shared/libraries/motion-vocabulary/README.md` is the documented source of truth for attribute vocabulary, effect names, and constraints. Both kit runtimes implement that contract. Both verifiers (`verify-astro-architecture.js` and `verify-pitch-motion-mount.js`) assert the same four contract points so drift surfaces as a verifier failure rather than silently surviving.

5. **Phase Contracts row-flip race.** If the six rows promote to blocking in separate commits — five Astro rows in one commit, the pitch row in a follow-up — `contracts:verify` sees inconsistent state across the intervening commits. Mitigation: hold all six rows advisory until both Phase 3 and Phase 4 verifier fixtures pass; promote all six rows in a single commit so `contracts:verify` never observes inconsistent state.

6. **Component-extraction attribute survival.** If `design-create-components` extraction strips `data-*` attributes (plausible for any allowlist-based extraction logic), the contract breaks invisibly. Mitigation: Phase 5 documents `data-animate` and `data-delay` preservation explicitly in `subroutines/build/component-construction.md` and `subroutines/analysis/section-extraction.md`. Verifier-level escalation (adding an attribute-preservation check to `verify-mockup-fidelity.js`) is held as a deferred contingency, triggered only if execution surfaces an actual extraction gap — adding a third verifier surface up-front would inflate blast radius and test cost without proven need.

7. **Verifier-script size and cost.** `verify-astro-architecture.js` is already 2,217 lines. Adding the new motion check increases per-build verification time. Mitigation: the new check operates on a known small set of files (layout template, `app.css`, component-tier directory), not a full project walk. Profile against the largest realistic test fixture before merging.

8. **Reference-index row placement.** `.claude/docs/reference-index.md` has no top-level `Shared` section; shared library rows live within the existing Skills table. Mitigation: Phase 5 places the motion row(s) within the existing Skills table; verify the live table shape before writing.

9. **Phase Contracts phase-name accuracy.** `produced_by` and `consumed_by` values must match each blueprint's live phase names, not hardcoded inferences. Mitigation: Phase 6 reads each in-scope blueprint's Phase Contracts table before writing the advisory row and derives the phase names from the live file.

10. **Mockup-variant deprecation horizon.** Existing mockup variants that hard-code easings and durations keep working but drift from the token surface. Mitigation: the planning brief explicitly accepts a deprecation horizon. New variants pull from `motion:` tokens; older variants migrate in a separate refresh issue.

## Ordered Execution Structure

### Phase 1 — Design-system surface (token + template)

- [x] Edit `.claude/skills/design-create-design-system/SKILL.md:295` to carve "motion primitives and accessibility defaults" out of the per-variant exclusion list. Keep `spacing, shadows, border radius, z-index, blur, font size scale, component specs` inside the exclusion list.
- [x] Edit `.claude/skills/design-create-design-system/SKILL.md:289` so the slim-token list reads `(meta, colors, typography, accessibility, motion)`.
- [x] Add a `motion:` block to `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` immediately after `accessibility.reduced_motion` (line 175), sharing the same indent level. Include keys: `duration_scale` (fast/base/slow), `easing` (ease-out/ease-in-out/spring), `reveal_distance`, `stagger_step`, `enabled_by_default`.
- [x] Add a `## 4.5 Motion` section to `.claude/skills/design-create-design-system/kit/design-system-template.md` immediately after `## 4.4 Reduced Motion` at line 125. Reference the same token names defined in `pattern-tokens-template.yaml`.

### Phase 2 — Shared vocabulary contract host

- [x] Create `.claude/skills/_shared/libraries/motion-vocabulary/` directory.
- [x] Add `README.md` documenting: the `data-animate` attribute namespace, allowed effect values (`fade-up`, `fade-in`, `slide-left`, `slide-right`, `scale-in`), the `data-delay` stagger convention, scroll-jacking exclusion, parallax-default exclusion, framework-owned vs mockup-owned boundary, and cross-reference to `motion:` token names. Treat this README as the documented source of truth for vocabulary; both kit runtimes implement what the README declares.
- [x] Confirm no runtime CSS or browser JS lives under `_shared/libraries/motion-vocabulary/`. Host stays contract/doc-only, consistent with `humanizer-contract/`, `impeccable-design-contract/`, `html-artifact-fidelity.md`.

### Phase 3 — Astro runtime + mount + verifier

- [x] Create `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` with reveal-state CSS, transition properties bound to token-derived custom properties, and the `@media (prefers-reduced-motion: reduce)` short-circuit.
- [x] Create `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` exposing init and teardown surfaces (implementer-chosen names). The observer reads `data-animate` and `data-delay`, applies reveal-active state on intersection, short-circuits when `matchMedia('(prefers-reduced-motion: reduce)').matches` is true.
- [x] Edit `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` `<script>` block (line 209): import the observer module, call its init surface inside `init()`, and wire its teardown surface to `astro:before-swap`.
- [x] Wire `pattern-motion-styles.css` into the `../styles/app.css` chain referenced at `pattern-layout-template.astro:20` so the CSS is imported exactly once globally.
- [x] Create `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` parallel to `view-transitions-guide.md` and `performance-checklist.md`. Document the mount-point, the import chain, the reduced-motion contract, the canonical attribute vocabulary cross-reference, and the `astro:page-load` / `astro:before-swap` lifecycle requirement.
- [x] Extend `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` with one new BLOCKING check. Assertions: (1) the observer module is imported at layout level; (2) `pattern-motion-styles.css` is imported exactly once through the global CSS chain; (3) `@media (prefers-reduced-motion: reduce)` is present; (4) no per-component `IntersectionObserver` constructor calls in `src/components/**/*.astro`; (5) the observer init is wired to `astro:page-load` and the teardown is wired to `astro:before-swap`. Update the script's header docblock to include the new check.

### Phase 4 — Pitch runtime + mount + verifier (symmetric to Astro)

- [x] Create `.claude/skills/dev-create-pitch/scripts/` directory (does not exist today).
- [x] Create `.claude/skills/dev-create-pitch/kit/pattern-motion-styles.css` and `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` as standalone copies that implement the `_shared/libraries/motion-vocabulary/README.md` contract. No symlinks; the host-codebase pattern is per-skill kits.
- [x] Create `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`. Model directly on `verify-astro-architecture.js` argv parsing, exit codes, and findings shape. Checks: (1) observer mounted at the pitch-page assembly entry point; (2) motion CSS imported exactly once; (3) `@media (prefers-reduced-motion: reduce)` present; (4) no per-component IntersectionObserver duplication.
- [x] Edit `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` to reference the new kit assets and the new verifier script as reading guide. The script is the gate; the subroutine note is documentation.

### Phase 5 — Mockup, components, and reference-index re-pointing

- [x] Edit `.claude/skills/design-create-mockup/libraries/animation-strategy.md` to cross-reference `.claude/skills/_shared/libraries/motion-vocabulary/README.md` as the canonical attribute-vocabulary source.
- [x] Edit `.claude/skills/design-create-mockup/libraries/motion-patterns.md`: change line 2 from `Common animation patterns for local business website mockups` to framework-neutral wording. Cross-reference the vocabulary contract.
- [x] Edit `.claude/skills/design-create-mockup/libraries/gsap-patterns.md` to confirm `data-animate` is the only attribute namespace it produces. Cross-reference the vocabulary contract.
- [x] Edit `.claude/skills/design-create-mockup/libraries/variant-html-template.md` to declare `data-animate` as the framework default attribute on revealable elements.
- [x] Edit `.claude/skills/design-create-components/subroutines/build/component-construction.md:64` so `data-animate` and `data-delay` are explicitly preserved by component extraction.
- [x] Edit `.claude/skills/design-create-components/subroutines/analysis/section-extraction.md:27` so the section-extraction analysis records motion attributes alongside semantic structure.
- [x] Add a motion row to `.claude/docs/reference-index.md` within the existing Skills table (no new top-level section). The row references the four new surfaces (the `motion:` token surface, the `_shared/libraries/motion-vocabulary/` contract, `dev-build-astro/libraries/motion-mount-guide.md`, and the pitch verifier). Verify the live table shape before writing.

### Phase 6 — Phase Contracts rows on disk

Advisory rows land EARLY — after Phase 1 design-system surface lands, before the runtime phases. The advisory row's design purpose is to make the unowned cross-phase promise visible BEFORE the owner is built. Blocking promotion happens once both verifier fixtures pass.

- [ ] After Phase 1 completes, add the advisory `design-system-motion` row to all six in-scope blueprint files' Advisory tables: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `satellite-network.md`, `client-pitch-presentation.md`. For each blueprint, derive `produced_by` and `consumed_by` from that blueprint's live phase names (read the file before writing; do not hardcode `development-page-assembly` or any other phase name). Row literals: `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`
- [ ] Run `bun run contracts:verify` after the advisory state lands. Expected: clean output.
- [ ] Hold all six rows in advisory until Phase 3 and Phase 4 verifier fixtures both pass.
- [x] After Phase 3 and Phase 4 fixtures pass, promote all six rows to the Blocking table in a single commit. Row literals: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`. Evidence: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (the five Astro blueprints) or `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js` (the pitch blueprint). Both paths satisfy `CROSS_CHECK_MATRIX['skill-gate-script'].evidencePredicate` at `.claude/workflow/scripts/contracts-verify.ts:218-227` (regex `/^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\//`).
- [x] Run `bun run contracts:verify` after the blocking state lands. Expected findings: zero `unknown-enforced-by`, zero `unknown-blocks-at-kind`, zero `enforced-by-mismatch`, zero `evidence-not-on-disk`, zero `evidence-predicate-fail`, zero `sibling-advisory-missing-issue-slug`, zero `sibling-advisory-missing-promotion-criterion`.
- [ ] Meta-skill upkeep gate: run `meta-update-skill-subroutines` and confirm no drift.

### Phase 7 — Workflow verify-and-record

- [x] Read `.claude/workflow/orchestrator.md`. Audit phase-transition declarations that name `design-create-design-system` outputs. Edit only if the growing deliverable surface (motion alongside accessibility) breaks a declared transition contract. Record the null result explicitly in the implementation log if no edit is needed.
- [x] Read `.claude/workflow/skill-shape-contract.md`. Audit any declared output-shape for the `design-create-design-system` skill. Edit only if motion-primitive ownership changes the declared shape. Record the null result explicitly in the implementation log if no edit is needed.

### Phase 8 — Regression and acceptance fixtures

- [x] Build a focused Astro fixture site. Confirm the new `verify-astro-architecture.js` check fails on a deliberately broken site (no observer import or missing teardown wiring) and passes on a clean site. Record both outcomes in the implementation log.
- [x] Build a focused pitch fixture site against `verify-pitch-motion-mount.js`. Confirm the same fail-then-pass behavior.
- [ ] Run `bun run framework:verify` (umbrella). Expected: clean exit. This chains `hooks:verify`, `test-workspace-paths`, `contracts:verify`, `skills:scan`, `validators:rule-consistency`, `validators:verify-fixtures`, `test:content-quality`, `integrations:verify`, `test:audit-design-impeccable`, and `test:satellite-network-blueprint`.
- [ ] Rollback test: remove the `motion:` block from a generated project's `tokens.yaml` consumer chain and confirm motion disables without layout breakage on every in-scope blueprint type.
- [x] Confirm `.claude/docs/reference-index.md` lists motion alongside color and typography so operators discover it without spelunking.
- [ ] Satellite-network audit verification: if the `test:satellite-network-blueprint` step within `framework:verify` surfaces a false positive on the shared motion mount path, only then add a narrowly-scoped exclusion to `test-audit-pbn-network` and document it in `.claude/skills/test-audit-pbn-network/SKILL.md`. Otherwise leave the audit unchanged.

## Review Addendum

- Last review date: 2026-05-22
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex current session
- Addendum authored by: Codex
- Issue state: D-merge-design-system-motion
- Summary: Independent check found no remaining active contract findings. The canonical `scale-in` repair, prior easing-token repair, reference-index placement, runtime/verifier surfaces, and Phase Contracts rows are merge-ready; operator-waived verification gaps remain carried and unclaimed.

### Findings - 2026-05-22

- None. Focused vocabulary search found no remaining `scale-up` drift in the mockup guidance, shared vocabulary, or Astro/pitch runtime surfaces. Both verifier scripts passed syntax checks and `bun run contracts:verify` exited 0 with only the carried backlink-portfolio warnings.

### Fix Checklist
- [x] Finding 1: Align mockup motion guidance with the canonical `data-animate` vocabulary.
  - [x] Replace `data-animate="scale-up"` in `.claude/skills/design-create-mockup/libraries/motion-patterns.md` with the canonical `scale-in` value and update nearby heading/effect wording as needed.
  - [x] Replace `data-animate="scale-up"` in `.claude/skills/design-create-mockup/libraries/gsap-patterns.md` with the canonical `scale-in` value and update nearby heading/effect wording as needed.
  - [x] Re-run `rg -n 'data-animate="scale-up"|scale-up' .claude/skills/design-create-mockup .claude/skills/_shared/libraries/motion-vocabulary .claude/skills/dev-build-astro .claude/skills/dev-create-pitch` and confirm no unsupported `scale-up` guidance remains.
  - [x] Re-run `node --check .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, `node --check .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`, and `bun run contracts:verify`.
- [x] Independent check: no active findings remain; issue advances to `D-merge-design-system-motion`.

### C-fix QA Reviewer Pass - 2026-05-22

Reviewed the scale-in repair against the active Review Addendum and canonical motion vocabulary. `.claude/skills/design-create-mockup/libraries/motion-patterns.md` and `.claude/skills/design-create-mockup/libraries/gsap-patterns.md` now teach `scale-in` headings, wording, and selectors instead of unsupported `scale-up`. Focused `rg` found no remaining `data-animate="scale-up"` or `scale-up` references across mockup guidance, the shared vocabulary, and both runtime kit surfaces. Re-ran both verifier syntax checks and `bun run contracts:verify`; contracts verification exited 0 with only the already-carried backlink-portfolio `outputs_written` warnings. No overscoped edit, missed in-scope file, duplicate path, naming drift, or new regression found. The issue is ready to rename from `C-fix-design-system-motion` to `C-ready-design-system-motion` for independent check. Carried caveats below remain unchecked and unclaimed.

### Carried Caveats Before D-merge

- [ ] Resolve the missing `issues/satellite-network/06-integration` ENOENT so `test:satellite-network-blueprint` passes, then re-run `bun run framework:verify` clean.
- [ ] Investigate the unrelated `LIGHTHOUSE_SAMPLE_DRIFT` failure surfaced by `bun run test:audit-pbn-network`; either resolve it or document it as out-of-scope for this issue.
- [ ] Run `meta-update-skill-subroutines` and record no drift.
- [ ] Execute the rollback test: remove the `motion:` token block from a generated site and confirm motion disables without layout breakage on every in-scope blueprint type.
- [ ] Confirm `prefers-reduced-motion: reduce` disables motion on a generated site without per-component code on every in-scope blueprint.
- [ ] Run existing mockup-variant render checks; confirm no regression from the new token surface.

## Implementation Synthesis Addendum

Synthesized from `implementation/claude.md` and `implementation/codex.md` after one rebuttal round per consultant. All implementation forks resolved on evidence-weighted grounds; no fork remains as a user-decidable open question.

- **Fork 1 — Phase Contracts row sequencing.** Codex wins. Advisory rows land EARLY (after Phase 1), not after the runtime phases as Claude proposed. Advisory rows exist precisely to make the unowned promise visible BEFORE the owner is built; delaying them until after the runtime inverts their design intent. Claude's single-commit binding for the blocking promotion is preserved — once both verifier fixtures pass, all six rows flip in one commit so `contracts:verify` never observes inconsistent state.
- **Fork 2 — Observer API specification.** Codex wins. The synthesis requires the contract (View-Transitions-safe init/teardown, global CSS-path mount, layout-level observer attachment, `astro:page-load` + `astro:before-swap` lifecycle wiring) and leaves internal naming (e.g., `initMotion()` / `teardownMotion()`) to the implementer. The framework's `skill-shape-contract.md` pattern is to specify observable contracts, not internal API names. The lifecycle invariant Claude raised is preserved as the contract; the names are not.
- **Fork 3 — `verify-mockup-fidelity.js` attribute-preservation gate.** Merged with Codex's gap-driven posture. Phase 5 documents `data-animate` / `data-delay` preservation explicitly in `design-create-components` subroutines. Promotion to a verifier-level check is held as a deferred contingency, triggered only if execution surfaces an actual extraction gap. The first pass keeps the contract at the doc level to avoid adding a third verifier surface without proven need.
- **Fork 4 — Reference-index row placement.** Codex wins on the factual correction. `.claude/docs/reference-index.md` has no top-level `Shared` section; shared library rows live within the existing Skills table. The synthesis places the motion row(s) within that existing table structure.
- **Fork 5 — Phase Contracts phase-name derivation.** Codex's sharpening adopted. `produced_by` and `consumed_by` are derived from each blueprint's live phase names, not hardcoded.
- **Fork 6 — Astro/pitch kit drift mitigation.** Both consultants converged on standalone copies (no symlinks). The synthesis adopts Codex's drift-mitigation: the `_shared/libraries/motion-vocabulary/README.md` is the documented source of truth; both verifiers assert the same four contract points so silent drift surfaces as a verifier failure.

Convergence points (no fork — both consultants agreed):

- `data-animate` is the only attribute namespace; `data-reveal` rejected.
- Split-host placement: contract under `_shared/libraries/motion-vocabulary/`, runtime under `dev-build-astro/kit/` + `dev-create-pitch/kit/`.
- Extend `verify-astro-architecture.js` with one new check rather than spawning a parallel verifier.
- New `dev-create-pitch/scripts/verify-pitch-motion-mount.js` as the real script-level gate for the pitch blueprint.
- Standalone pitch kit copies, not symlinks.
- Conservative `test-audit-pbn-network` posture; audit exclusion only if a fixture proves a real false positive.
- `bun run framework:verify` is the umbrella regression command; replaces three separate calls Claude originally listed.
- Tight `tokens.yaml` carve-out wording so spacing/shadows/border-radius/z-index/blur/choreography do not get lifted with motion.

### QA Reviewer Pass - 2026-05-22

Changed files reviewed against the implementation contract. No safe in-scope code fix was required during QA.

- Verified current worktree evidence for Phases 1-5: bounded design-system `motion:` carve-out, doc-only `_shared/libraries/motion-vocabulary/README.md`, Astro and pitch kit runtime assets, Astro mount guide and Check 23, pitch verifier and assembly note, mockup/component documentation updates, and reference-index placement in the existing Skills table.
- Verified current Phase Contracts state: all six in-scope blueprints have one blocking `design-system-motion` row with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence paths that exist on disk. The intermediate advisory-row state and advisory-state `contracts:verify` run are not independently visible from the current worktree, so those checklist items remain unchecked.
- Accepted reported verification evidence: `node --check` passed for both verifier scripts; focused Astro and pitch fixtures failed when broken and passed when clean; final `bun run contracts:verify` exited 0 with only pre-existing backlink-portfolio warnings.
- Re-ran `node --check` for both verifier scripts during QA; both passed.
- Confirmed `_shared/libraries/motion-vocabulary/` contains only `README.md`, and confirmed `.claude/skills/test-audit-pbn-network/` has no worktree diff.
- Remaining open verification gaps: `bun run framework:verify` did not pass clean because `test:satellite-network-blueprint` hit a missing `issues/satellite-network/06-integration` ENOENT; `bun run test:audit-pbn-network` failed with unrelated `LIGHTHOUSE_SAMPLE_DRIFT`; the rollback test, generated-site reduced-motion check across every in-scope blueprint, existing mockup render check, and meta-skill upkeep gate are not verified.

### Workflow Verify-And-Record - 2026-05-22

Read `.claude/workflow/orchestrator.md` and `.claude/workflow/skill-shape-contract.md`. The orchestrator only names the broad `design` category and lists `design-create-design-system` as a design skill; `skill-shape-contract.md` defines generic skill/subroutine dispatch shape and does not declare `design-create-design-system` deliverable fields. No workflow edit is needed for the added `motion:` token surface.

### Operator Waiver - 2026-05-22

Operator instructed Codex to ignore the remaining verification gaps for now and proceed. These gaps are not claimed as passed; they are carried into checking as known caveats.

- `bun run framework:verify` did not pass clean because `test:satellite-network-blueprint` hit a missing `issues/satellite-network/06-integration` ENOENT.
- `bun run test:audit-pbn-network` failed with unrelated `LIGHTHOUSE_SAMPLE_DRIFT`.
- Advisory-state `contracts:verify`, `meta-update-skill-subroutines`, rollback, generated-site reduced-motion coverage across every in-scope blueprint, and existing mockup render checks remain unverified from the current worktree.

## Regression Checklist

- [ ] `bun run framework:verify` passes clean.
- [x] New `verify-astro-architecture.js` motion check fires correctly on a broken Astro fixture and passes on a clean one (both init and teardown wirings asserted).
- [x] New `verify-pitch-motion-mount.js` fires correctly on a broken pitch fixture and passes on a clean one.
- [ ] `bun run contracts:verify` passes against the advisory-row state and again against the blocking-row state.
- [ ] `prefers-reduced-motion: reduce` disables motion on a generated site without per-component code on every in-scope blueprint.
- [ ] Existing mockup variants that hard-code easings render without regression. Deprecation horizon documented.
- [ ] Rollback test: removing the `motion:` token block disables motion without breaking any layout.
- [x] `.claude/docs/reference-index.md` row lands within the existing Skills table; no new top-level section.

## Rollout Notes

- Ship as a single framework patch. The Phase Contracts blocking promotion is intentionally sequenced inside the same patch so `contracts:verify` never observes an inconsistent state across the six blueprints.
- Advisory rows land in an earlier commit than the blocking promotion; both commits are within the same patch, but the commit boundary lets `contracts:verify` exercise each state independently.
- The mockup-variant deprecation horizon for hard-coded easings is left open; a separate refresh issue can migrate older variants once the new `motion:` token surface has aged.
- The two workflow verify-and-record items (`orchestrator.md`, `skill-shape-contract.md`) may have null results. Recording the null result explicitly in the implementation log is the action, not the absence of one.
- The `verify-mockup-fidelity.js` attribute-preservation check is a deferred escalation — added only if Phase 5 doc-level enforcement proves insufficient at execution time.

## Done Means

- A consumer project run through any in-scope website blueprint emits a site with consistent motion vocabulary; `prefers-reduced-motion: reduce` is honored without per-component code; the framework reference index lists motion alongside color and typography.
- `bun run framework:verify` passes clean.
- `verify-astro-architecture.js` (extended check) and `verify-pitch-motion-mount.js` (new) both pass on real fixtures.
- All six in-scope blueprints carry a blocking `design-system-motion` Phase Contracts row with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at the appropriate verifier script.
- Workflow verify-and-record results (positive or null) for `orchestrator.md` and `skill-shape-contract.md` are recorded in the implementation log.
- Meta-skill upkeep gate `meta-update-skill-subroutines` confirmed clean.
- Removing the `motion:` primitive from a generated site disables motion without breaking layouts on every in-scope blueprint type.

## Framework Anchors

### Skills

- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-create-mockup/`
- `.claude/skills/design-create-components/`
- `.claude/skills/dev-build-astro/`
- `.claude/skills/dev-create-pitch/`
- `.claude/skills/test-audit-pbn-network/`
- `.claude/skills/_shared/libraries/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`

### Principles

- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-dev.md`

### Root Artifacts

- `issues/D-merge-design-system-motion/planning/plan.md` (inherited decision brief)
- `issues/D-merge-design-system-motion/implementation/claude.md` (Claude's independent position + rebuttal addendum)
- `issues/D-merge-design-system-motion/implementation/codex.md` (Codex's independent position + rebuttal addendum)

## Doc/Code Tensions

- **Reference-index has no top-level `Shared` section.** Codex's rebuttal correctly noted that Claude's independent position assumed a section structure that does not exist. Resolution: Phase 5 places the motion row within the existing Skills table.
- **Phase Contracts phase names must be derived per-blueprint.** Codex's rebuttal correctly noted that Claude's independent position hardcoded `development-page-assembly`. Resolution: Phase 6 reads each blueprint's live phase names and uses them in `produced_by` / `consumed_by`.

Tensions carried forward from `planning/plan.md` (still valid in implementation):

- Seed framing of `data-reveal` vs live framework's `data-animate`. Resolution: `data-animate` wins; documented in `_shared/libraries/motion-vocabulary/README.md` (Phase 2).
- Seed framing of "motion absent" vs live state of "motion dispersed". Resolution: consolidation, not invention.
- `design-create-design-system/SKILL.md:295` exclusion list. Resolution: narrow carve-out for motion primitives + accessibility defaults only (Phase 1).
- `reduced_motion:175` consumed by no downstream skill today. Resolution: Phase 3 and Phase 5 build the consumption path explicitly.
- Advisory rows for this issue not on disk today. Resolution: Phase 6 lands them.
- Workflow files (`orchestrator.md`, `skill-shape-contract.md`) may or may not need updates. Resolution: Phase 7 audits both and records the null result explicitly when no edit is needed.

## Addendum Log

- `2026-05-22` - Codex / GPT-5 Codex current session performed an independent `tamdoma-check-issue` review against `C-ready-design-system-motion`. Verified the active C-fix `scale-in` repair remains closed, no `scale-up` drift remains across the in-scope motion surfaces, the shared vocabulary is doc-only, reference-index rows are present, all six blueprint Phase Contracts rows point at existing verifier evidence, both verifier syntax checks pass, and `bun run contracts:verify` exits 0 with only carried backlink-portfolio warnings. Reconciled stale main-checkout issue index state and advanced the issue to `D-merge-design-system-motion`; operator-waived caveats remain carried and unclaimed.
- `2026-05-22` - Codex / GPT-5 Codex current session performed the mandatory QA reviewer pass for the active C-fix scale-in repair. Verified the mockup Motion.js and GSAP guidance now use the canonical `scale-in` value, focused `scale-up` search is empty, both verifier syntax checks pass, and `bun run contracts:verify` exits 0 with only carried backlink-portfolio warnings. Updated the active Review Addendum checklist; broader operator-waived caveats remain unchecked. Issue is ready to advance from `C-fix` to `C-ready` for independent check.
- `2026-05-22` - Codex / GPT-5 Codex current session advanced the repaired issue state from `C-fix-design-system-motion` to `C-ready-design-system-motion` after the mandatory QA reviewer pass returned no remaining C-fix findings.
- `2026-05-22` - Claude / claude-opus-4-7 current session performed an independent `tamdoma-check-issue` re-check after Codex's C-fix repair QA pass. Verified Finding 1 fully closed: `pattern-tokens-template.yaml:189-190` and `design-system-template.md:142-143` both now use plan-declared `ease-out` / `ease-in-out` hyphenated keys. Verified Finding 2 fully closed: implementation Root Artifacts cite `issues/C-ready-design-system-motion/...`. Reconciled main-checkout drift where the filesystem was at `C-ready-design-system-motion/` but the git index still tracked `C-fix-design-system-motion/`; staged the rename with `git add -A` so both checkouts agree on `C-ready-design-system-motion/` as the canonical staged root before applying the next rename. No new contract findings. Carried caveats under `### Carried Caveats Before D-merge` remain documented and operator-waived; merge-issue will evaluate them next. Advanced issue state from `C-ready` to `D-merge`; renamed the issue root in both the active worktree and the main checkout and refreshed the plan's Root Artifacts paths to match.
- `2026-05-22` - Codex / GPT-5 Codex current session performed an independent `tamdoma-check-issue` review after the repair QA pass and after the Claude D-merge transition. Focused verifier syntax checks and `bun run contracts:verify` passed, with only the pre-existing backlink-portfolio warnings. Found remaining `scale-up` vocabulary drift in mockup motion guidance, refreshed the active Fix Checklist, and moved the issue from `D-merge` back to `C-fix`.
- `2026-05-22` - Claude / claude-opus-4-7 prior session performed an earlier independent `tamdoma-check-issue` re-check against the C-fix snapshot. Confirmed Finding 1 (`motion.easing.ease_out` / `ease_in_out` then present in `pattern-tokens-template.yaml:189-190` and `design-system-template.md:142-143`, diverging from the plan-declared `ease-out` / `ease-in-out`). Confirmed Finding 2 (Root Artifacts paths then citing `issues/I-ready-design-system-motion/...`). Promoted the operator-waived verification gaps into Finding 3 of the active Fix Checklist so they could not pass silently into `D-merge`. Logged Phase 6 advisory-row skip as a process deviation; durable blocking-state `contracts:verify` already passes, so no repair work required for the deviation itself. Issue then remained `C-fix-design-system-motion`.
- `2026-05-22` - Codex / GPT-5 Codex current session performed `tamdoma-check-issue` contract review. Review found repair work for motion easing token-name drift and stale implementation Root Artifacts paths, so the issue moved from `C-ready` to `C-fix`.
- `2026-05-22` - Operator instructed Codex to ignore the remaining verification gaps for now and proceed to checking. The failed or unverified items remain unclaimed as passing evidence and are documented in the active Review Addendum as known caveats.
- `2026-05-22` - Codex / GPT-5 Codex current session performed the mandatory QA reviewer pass for the C-fix repair. Verified Finding 1 and Finding 2 fixed, re-ran the focused verifier syntax checks plus `contracts:verify`, updated checklist bookkeeping, moved operator-waived verification gaps into carried caveats, and prepared the repaired issue for C-ready review.

- `2026-05-20` — Placeholder implementation plan seeded during issue import.
- `2026-05-22` — Both consultant files written: Codex independent → Claude independent → Codex rebuttal → Claude rebuttal. Both rebuttal addendums target only the peer's independent position per the standard review sequence.
- `2026-05-22` — Implementation synthesis written. All six implementation forks resolved on evidence-weighted grounds (Fork 1 Codex, Fork 2 Codex, Fork 3 merged toward Codex's gap-driven posture, Fork 4 Codex on factual correction, Fork 5 Codex sharpening, Fork 6 merged convergence with Codex drift-mitigation). No fork remains for user decision. `plan.md` rewritten from the synthesized planning brief plus both consultant files; previous `Pending` placeholders replaced with the merged execution contract. Issue advances from `I-draft` to `I-synth` (awaiting operator approval before `I-ready`).
- `2026-05-22` — Operator approved the synthesized implementation plan. Issue advances from `I-synth` to `I-ready`. Both checkouts (worktree and main) renamed to `I-ready-design-system-motion/` per the Issue State Sync Rule. Execution is now next; run `tamdoma-implement-issue` to begin Phase 1.
- `2026-05-22` — QA reviewer pass updated checklist bookkeeping. Verified Phases 1-5, blocking Phase Contracts evidence paths, focused Astro/pitch verifier behavior, final blocking-state `contracts:verify`, verifier syntax, shared-library doc-only placement, and no `test-audit-pbn-network` edits. Left failed or unverified umbrella/meta/rollback/generated-site/advisory-state items unchecked.
- `2026-05-22` — Workflow verify-and-record completed with null edits: neither `orchestrator.md` nor `skill-shape-contract.md` declares the `design-create-design-system` output field set tightly enough to require a motion-surface update.

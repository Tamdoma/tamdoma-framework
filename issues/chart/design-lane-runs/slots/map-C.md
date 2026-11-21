# Opening Map: design-lane-runs — Slot C

All six seeds reproduce on `main`. None has a real file-output `blocked-by` edge on another; all six can split one-leaf-per-report and run in parallel. None requires a paid live model launch if the three locked "Done when" clauses are proven through existing deterministic hook/script harnesses (flagged below).

---

## #733 — Mockup plan lookup fails on flat `mockups/` (plus finalize handoff rejection)

**Current state on `main` (reproduces):**
- `.claude/skills/_shared/scripts/active-set.ts` (`resolveAssignmentsPath`): checks explicit `assignmentsPath`, `<variantsDir>/_variant-assignments.yaml`, then `/^(.*\.spec\/workspaces\/[^/]+)\/deliverables\/design\/mockups\/([^/]+)$/` → `context/design/<project>/unit-specs/_variant-assignments.yaml`. Flat `mockups/` returns `undefined`.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`runCoverage`, `isDesignMockupHandoff`): reads `assignments_path` only from `producerHandoff.inputs.assignments_path`, ignoring `testVerifyHandoff.inputs.assignments_path` even though `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` declares optional `assignments_path`. Also rejects `mockups-finalize` handoffs (`design-create-mockup/subroutines/finalize/variant-assembler.md`) because they carry `master_handoff_path`, not `inputs.content_path`.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` (`publishPages`), `generate-gallery.ts` (`intendedHtmlFiles`), and `check-review-evidence.ts` call `readActiveSet({ variantsDir, statePath })` with no `--assignments` option.
- **Root contradiction on `main`:** All four blueprints—`.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`—declare `design-create-mockup` → `deliverables/design/mockups/` in their artifact table while phase prose and `dev-lens-connector` rows declare `deliverables/design/mockups/[project]/`.

**Material forks:**
- **733-A (Layout authority):** *(a)* Fix all four blueprint artifact tables to `deliverables/design/mockups/[project]/` and fail loud on flat `mockups/` (matches signposts 3a/6a: one layout, no fallback); *(b)* Support both layouts by plumbing optional `--assignments` / `assignments_path` across `dev-lens-connector` (`publish.md`, `generate-gallery.ts`, `stage-publish-set.ts`, `check-review-evidence.ts`) and `coverage-core.ts`. Risk of *(a)*: in-flight flat-layout runs need explicit `assignments_path` or stay on current run. Risk of *(b)*: flat `mockups/` cannot unambiguously derive `context/design/<project>/` in multi-project workspaces.
- **733-B (`coverage-core.ts` handoff resolution):** *(a)* Honor `testVerifyHandoff.inputs.assignments_path` (and `state_path`) when supplied AND follow `master_handoff_path` when `phase_handoff_path` is a finalize handoff; *(b)* Require `phase_handoff_path` to be `mockups-prep` only (finalize stays rejected).

**Practitioner questions & pitfalls:** Which handoff does `handoff-resolver.ts` wire into `mockups-content-verify` (`phase_handoff_path`) after `mockups-finalize`? Fixing only `active-set.ts` leaves all 4 blueprints emitting contradictory `.spec/schema.md`; fixing only blueprints leaves `coverage-core.ts` ignoring its own declared `assignments_path` and rejecting finalize handoffs.

**Key parts & proof:** Deterministic only (no live model run). Observe passing baseline of `.claude/hooks/tests/selection-fields.test.ts` and `.claude/skills/dev-lens-connector/test/{selection-publish,selection-rendered}.test.ts` plus mockup-paragraph-coverage tests before handoff.

---

## #734 (LOCKED: `forks/seed-decision-734.md`) — Fable 5.2 batch slot & recorded-pin tests

**Current state on `main` (reproduces):**
- `.claude/skills/_shared/constants/batch-slot-pool.json` defines only `opus` (1–5) and `sonnet` (6–10); `.claude/skills/design-create-design-system/SKILL.md` and `design-variant-batch/SKILL.md` pin `claude-opus-5-5`/`medium`.
- `.claude/workflow/scripts/contracts-verify.ts` `ExpectedModel` omits `'claude-fable-5-2'`; `EFFORT_ORACLE` lacks the 2 skills and `meta-batch-slot-11`; `.claude/workflow/effort-pins/design-fable.md` does not exist.
- `.claude/hooks/tests/skill-effort-pins.test.ts` hardcodes `length: 10`; `declared-surfaces.test.ts` (`skillPin`) and `media-intake-spine.test.ts` (`skillPin` in stages 4 and 5, which replay `design-variant-batch`) compare recordings against live frontmatter.

**Fix-bar finding against lock #734:**
- **`.claude/hooks/infrastructure/effort-guard.ts` (`modelFamily`):** `modelId.match(/^claude-(opus|sonnet|haiku)-/)` returns `null` for `claude-fable-5-2`. Concrete consequence: on any host whose managed/user `availableModels` uses family short names (e.g., `["opus", "sonnet", "fable"]`), `modelPermitted` returns `false` and `evaluateDispatch` blocks `design-create-design-system`, `design-variant-batch`, and `meta-batch-slot-11` with `model-not-available`. Add `fable` to `modelFamily` plus a unit test.

**Material forks:**
- **734-A (Fix-bar addition):** Include the `effort-guard.ts` `modelFamily` fix alongside the locked diff.
- **734-B (Dispatch proof form):** Lock `Done when` names "a design-variant-batch round dispatches on `meta-batch-slot-11` without `slot-worker-pin-mismatch`." *(a)* Prove deterministically via `pretool-skill.ts` / `.claude/hooks/tests/slot-dispatch.test.ts` harness (free, signpost 4a); *(b)* Require a live paid Fable launch (host-blocked).

**Practitioner questions & pitfalls:** `fable` group `capacity: 1` serializes multi-variant builds (vs `parallel_max: 5` on `design-create-mockup`)—intentional per lock, verify no test asserts `capacity >= 3`. Forgetting `scan-context-loading.ts` breaks `.claude/hooks/tests/context-loading-coverage.md`; `make-batch-slots.sh` rewrites all 10 existing slot `SKILL.md` files ("of 10" → "of 11"), creating rebase surface. `contracts-verify.ts` (`collectEffortOracleFindings`) already accepts `paired_check` against any non-empty `design-fable.md`.

**Key parts & proof:** `bun run hooks:verify`, `bun run contracts:verify`, `.claude/skills/_shared/scripts/make-batch-slots.sh`, `scan-context-loading.ts`, `skill-effort-pins.test.ts`, `declared-surfaces.test.ts`, `media-intake-spine.test.ts`, `slot-dispatch.test.ts`. No live model run under 734-B(a).

---

## #735 (LOCKED: `forks/seed-decision-735.md`) — Underscore deliverable names in `validate-spec-path.ts`

**Current state on `main` (reproduces):**
- `.claude/hooks/validation/validate-spec-path.ts` (`buildWorkspaceOutputPatterns`, `workspace deliverable`) uses `/deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/`, rejecting `_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`.
- Same file also defines `category deliverable` and `shared category deliverable` with the identical `([a-z0-9-]+)` group lacking `_?`.

**Fix-bar findings:** None blocking the locked diff; twin patterns are a scope fork.

**Material forks:**
- **735-A (Sibling patterns):** *(a)* Add `_?` to all three deliverable patterns (`workspace`, `category`, `shared category`) so root-mode and shared side-files don't fail identically; *(b)* Workspace deliverable only (strict lock).
- **735-B (Proof form):** Lock `Done when` mentions a finalize run writing underscore notes. Prove deterministically via `.claude/hooks/tests/validate-spec-path.test.ts` + pretool write check (free, signpost 4a) vs live finalize launch (paid, host-blocked).

**Pitfalls & key parts:** Preserve path-traversal rejection in `validate-spec-path.test.ts`. Deterministic only (no live model run). Observe `validate-spec-path.test.ts` and `bun run hooks:verify`.

---

## #736 (LOCKED: `forks/seed-decision-736.md`) — Impeccable default-route screenshots on non-HTML

**Current state on `main` (reproduces):**
- `.claude/skills/test-audit-design-impeccable/SKILL.md` (Process step 6, Validation Checklist) and `subroutines/phases/whole-skill-default.md` (Process step 6, Validation Checklist) require 1440px/390px browser capture unconditionally. `subroutines/phases/composition-slot-audit.md` has no screenshot step. No test asserts step 6 verbatim; no committed recording exists for `design-system-impeccable-audit`.

**Fix-bar findings:** None on the locked wording; only the proof caveat below.

**Material forks:**
- **736-A (Proof form):** Because this edits model-facing skill instructions with no committed recording, *(a)* prove deterministically that `inject-context.ts` delivers the HTML-scoped wording on `default` (without breaking `rendered-variants` in `SKILL.md` step 6) and that `skill-completion.ts` accepts a design-system audit log with `coverage: complete` and zero screenshots (free, signpost 4a); *(b)* run a live paid `test-audit-design-impeccable` audit (host-blocked, needs operator grant).

**Pitfalls & key parts:** Keep `SKILL.md` and `whole-skill-default.md` synchronized; preserve `rendered-variants` branch in `SKILL.md` step 6. Key parts: `.claude/hooks/tests/audit-routes.test.ts`, `gate-repair-verdict.test.ts`, `inject-context.test.ts`.

---

## #737 — Motion vocabulary rejects `document` alias (`d.querySelectorAll`)

**Current state on `main` (reproduces):**
- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`unwrapQuery`) rejects any callee object other than bare unbound `document`. Called at 3 sites (`collectVariableEvidence`, `resolveCollectionSelector`, and the second pass using `collectBindingContext`). `collectBindingContext` already computes `referenceBindings` and `constantBindings` (Babel `binding.constant`), so alias tracking fits cleanly.
- Neither `.claude/skills/design-create-mockup/libraries/motion-reference.md` nor `kit/pattern-mockup-template.html` forbids aliasing `document`. Shared by `design-create-mockup`, `dev-build-astro/scripts/verify-motion-coverage.js`, and `dev-create-pitch/scripts/verify-pitch-motion-coverage.js`.

**Material forks:**
- **737-A (Analyzer vs authoring rule):** *(a)* Resolve constant unshadowed `document` aliases in `motion-vocabulary/index.js` (signpost 3a: fix checker, covers mockup/Astro/pitch); *(b)* Add authoring rule banning aliases (brittle, fails valid JS).
- **737-B (Alias scope):** *(a)* Constant binding chain (`constantBindings`) initialized from unbound `document`, `window.document`, or `globalThis.document`, rejecting shadowed `document`, reassigned bindings, and element-scoped queries (`el.querySelectorAll`); *(b)* Direct `const d = document` only.

**Pitfalls & key parts:** Must update both AST passes in `index.js` and guard against shadowed `document` parameters (`function(document)`). Deterministic only (no live model run). Key parts: `.claude/skills/_shared/libraries/motion-vocabulary/scripts/collect-all.test.ts` and `verify-fixtures.ts`.

---

## #741 — `handoff-resolver.ts` drops not-yet-created `output_path` overlays

**Current state on `main` (reproduces):**
- `.claude/hooks/infrastructure/handoff-resolver.ts` (`checkOverlayEntryPath`) runs `context.fileExists(repoRelative(value))` on *every* `entry.type === 'path'` overlay, emitting `invalid_overlay_missing_on_disk` via `addOverlayMissingAmbiguity` and omitting the key from `draftHandoff.inputs`.
- 20+ skills/subroutines declare `key: output_path`, `type: path` under `inputs.required` (`design-create-components`, `design-create-mockup`, `design-create-design-system`, `arch-create-ia`, `arch-create-wireframe`, `dev-build-astro`, etc.); `output_path` is absent from `.claude/workflow/skill-dependencies.yaml`.
- `.claude/hooks/pretool/pretool-skill.ts` creates `outputs.deliverable_dir` and `dirname(outputs.log_path)` at dispatch, *not* `inputs.output_path` independently.

**Material forks:**
- **741-A (Identifying destination-path inputs):** *(a)* Explicit manifest flag (e.g., `role: output` / `must_exist: false` on `ManifestEntry` in `.claude/hooks/types/contracts.ts`) or deriving from `unit_execution.spec_path_pattern` + `outputs.deliverable_dir` match; *(b)* Convention (`key === 'output_path'` or `*_output_path` plus `outputs.deliverable_dir` match)—zero manifest churn across 20+ skills, keeps consumed inputs (`content_path`, `design_system_path`) strictly existence-checked.
- **741-B (Verification & spec-path check on destination overlays):** Skip `requiresVerification` `glob` action for destination inputs (avoiding impossible pre-spawn `glob` steps), keep `validatePathSecurity`, and decide whether to also run `validateSpecPath` at draft time.

**Pitfalls & key parts:** Never relax existence checks on consumed inputs (`design_system_path`, `content_path`); verify `pretool-skill.ts` directory creation when `inputs.output_path` differs from `outputs.deliverable_dir`. Deterministic only (no live model run). Key parts: `.claude/hooks/tests/handoff-resolver.test.ts`, `bun run hooks:verify`.

---

## Proposed Leaf Split & Dependencies

Six independent leaves (one per seed, no cross-leaf `blocked-by` edges):
1. `fable-design-batch-slot` (#734 + `effort-guard.ts` `modelFamily` fix) — deterministic proof; no paid launch.
2. `underscore-deliverable-spec-path` (#735) — deterministic proof; no paid launch.
3. `impeccable-default-html-screenshots` (#736) — deterministic proof unless fork 736-A picks live paid audit.
4. `motion-vocab-document-alias` (#737) — deterministic proof; no paid launch.
5. `handoff-resolver-output-path` (#741) — deterministic proof; no paid launch.
6. `mockup-active-set-layout` (#733) — deterministic proof; no paid launch (synergizes with #741 operationally, consumes no output from it).

# Fork Notes: path-resolution — Slot C

## Q1 (#733 — Canonical mockup layout)

- **Pick: `1a`** — one layout `deliverables/design/mockups/[project]/`. Fix the four blueprint artifact tables and flat `handoff-schema.md` examples; keep `active-set.ts` and `select-mockup.ts` one-layout and fail loud on a flat dir with no plan naming the expected `mockups/[project]/` path.
  - *Reason:* Aligns with signposts 3a (fix where wrong state is created) and 6a (no old-shape fallback). The flat layout only occurred because the blueprint artifact tables contradicted the `[project]/` layout every consumer already assumes.
  - *Cost:* Mid-run consumer projects already written under flat `mockups/` must pass explicit `assignments_path` or finish on their current framework pin.
- **Rejected:**
  - `1b` (support both layouts): perpetuates two layouts; deriving `context/design/<project>/unit-specs/` from flat `mockups/` is ambiguous whenever a workspace holds two projects.
  - `1c` (plumb explicit `--assignments` into every Lens/coverage caller): adds CLI/doc surface across four files solely to work around a blueprint-table typo.
- **Evidence:**
  - *practitioner* (2026-11-19): `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` declare `deliverables/design/mockups/` for `design-create-mockup` while declaring `deliverables/design/mockups/[project]/` in prose and `dev-lens-connector` rows.
  - *practitioner* (2026-11-19): `.claude/skills/_shared/scripts/active-set.ts` (`resolveAssignmentsPath`) and `.claude/workflow/scripts/select-mockup.ts` (`findPlanFile`) already implement the one `[project]/` derivation.
  - *practitioner* (2026-11-19): `issues/seeds/733-mockup-plan-lookup-finds-variant.md` (Buffalo orchestrator re-added flat `mockups/` from `.spec/schema.md`).
- **Pitfalls & removals:** Updating blueprints without updating `.claude/workflow/orchestrator/handoff-schema.md` leaves stale flat examples → update both in the same diff. Leaving `active-set.ts` returning `[]` silently hides misconfigured layouts → emit a typed loud halt naming the expected `[project]/` path.
- **Unasked question:** Should `design-create-mockup` prep or `validate-handoff-schema.ts` reject a flat `deliverables/design/mockups/` `output_path` at dispatch time so the bad layout cannot be created in the first place?

## Q2 (#733 — `mockups-content-verify` handoff wiring)

- **Main answer (which handoff the resolver wires today):** **None.** `.claude/hooks/infrastructure/handoff-resolver.ts` (`resolveRequiredEntries` → `resolveImmediateEntry` → `resolveDependencyEntry`) has no entry for `phase_handoff_path` in `.claude/workflow/skill-dependencies.yaml` and no phase binding in `.claude/workspaces/website/blueprints/local-business-website.md` (`mockups-content-verify`). Unless passed via `--overlay` or `--existing-handoff`, `resolveDependencyEntry` marks `phase_handoff_path` `MISSING` (`ask_user`). Because `mockups-finalize` is the immediately preceding phase, orchestrators naturally pass the finalize handoff, which carries `inputs.master_handoff_path` rather than `inputs.content_path`.
- **Pick: `2b`** — `coverage-core.ts` follows `master_handoff_path` when `phase_handoff_path` is a finalize handoff AND honors `testVerifyHandoff.inputs.assignments_path` / `state_path` (falling back to `producerHandoff`).
  - *Reason:* `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` already declares optional `assignments_path` and `state_path` on the `test-verify` handoff, and `design-create-mockup/subroutines/finalize/variant-assembler.md` declares `master_handoff_path`. Reading `content_path` via `master_handoff_path` keeps one source of truth (the prep handoff) without breaking when an orchestrator passes the immediately preceding phase's handoff.
  - *Cost:* ~15 lines in `coverage-core.ts` plus tests for finalize-handoff indirection and `testVerifyHandoff` override precedence.
- **Rejected:**
  - `2a` (wire only `mockups-prep`, keep `coverage-core.ts` unchanged): leaves `mockup-content-coverage.md`'s declared `assignments_path`/`state_path` dead inputs and keeps failing whenever an orchestrator passes the preceding `mockups-finalize` handoff (since the resolver wires neither).
- **Evidence:**
  - *practitioner* (2026-11-19): `.claude/hooks/infrastructure/handoff-resolver.ts` (`resolveImmediateEntry`, `resolveDependencyEntry`), `.claude/workflow/skill-dependencies.yaml` (no `phase_handoff_path`), `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`runCoverage`, `isDesignMockupHandoff`), `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`, `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`.
- **Pitfalls & removals:** Circular or missing `master_handoff_path` → follow at most one hop and halt `MISSING_INPUT` naming `master_handoff_path` if missing or invalid.
- **Unasked question:** Should `local-business-website.md` (and sibling blueprints) explicitly document whether `mockups-content-verify` passes `mockups-prep` or `mockups-finalize`?

## Q3 (#741 — Producer output-path inputs in `handoff-resolver.ts`)

- **Main answer (directory creation):** `.claude/hooks/pretool/pretool-skill.ts` (`fs.mkdirSync(resolved, { recursive: true })`) creates **only** `outputs.deliverable_dir` and `dirname(outputs.log_path)`. Nothing creates `inputs.output_path` before spawn unless it equals or sits inside `outputs.deliverable_dir`.
- **Pick: `3a`** — explicit flag on `ManifestEntry` (e.g., `must_exist: false` or `role: 'output'` in `.claude/hooks/types/contracts.ts`), set on each producer's destination-path input; skip `fileExists` and pre-spawn `glob` verification (`requiresVerification`) while keeping `validatePathSecurity`.
  - *Reason:* `ManifestEntry` already carries per-field contract flags (`path_class`, `nonempty`, `source`, `default`). Explicit metadata works uniformly for all 20+ skills declaring `output_path` plus non-`output_path` destination keys (e.g., `strategy_output_path`, `redirect_coverage_report_path`), while keeping consumed inputs (`content_path`, `design_system_path`) existence-checked.
  - *Cost:* One-time manifest annotation across producer `SKILL.md` / routed subroutines (~10 skills) plus schema acceptance in `contracts-verify.ts` / `subroutine-registry.ts`.
- **Rejected:**
  - `3b` (derive from `spec_path_pattern` / `produces` / `outputs.deliverable_dir`): fails on `main` for `design-create-design-system/SKILL.md` (no `spec_path_pattern`, no `produces`) and `design-create-components/SKILL.md` (`produces.output_path_pattern` is a literal template, not `[output_path]`).
  - `3c` (exempt by key name): magic name lists drift on destination keys not named `output_path` (already happened with `STRATEGY_PATH_KEYS` in `handoff-resolver.ts`).
- **Evidence:**
  - *practitioner* (2026-11-19): `.claude/hooks/types/contracts.ts` (`ManifestEntry`), `.claude/hooks/infrastructure/handoff-resolver.ts` (`checkOverlayEntryPath`, `requiresVerification`, `STRATEGY_PATH_KEYS`), `.claude/hooks/pretool/pretool-skill.ts`, `.claude/skills/design-create-{design-system,components,mockup}/SKILL.md`.
- **Pitfalls & removals:** Leaving `requiresVerification` true emits impossible pre-spawn `glob` actions → return `false` for destination entries. `inputs.output_path` differing from `outputs.deliverable_dir` won't be `mkdir`'d by `pretool-skill.ts` → either also create directory-typed destination inputs in `pretool-skill.ts` (when repo-internal and non-file) or enforce `inputs.output_path` under `outputs.deliverable_dir`.
- **Unasked question:** Should `checkOverlayEntryPath` run `validateSpecPath` on destination overlays under `.spec/` so invalid paths fail at draft time instead of first Write?

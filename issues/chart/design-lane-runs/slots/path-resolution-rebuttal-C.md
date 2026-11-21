# Rebuttal: path-resolution — Slot C

Disagreements only:

1. **Q2 factual claim ("the subroutine input description and the blueprint phase text say so") is false on `main`.**
   - `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` says only `phase_handoff_path: "Handoff JSON for the phase being verified"` and `"the design-create-mockup producer handoff named by the test-verify handoff"`—never `mockups-prep`. Both `mockups-prep` and `mockups-finalize` use `skill: design-create-mockup`.
   - `.claude/workspaces/website/blueprints/local-business-website.md` (`mockups-content-verify` phase block and phase table) never names `mockups-prep`; it places `mockups-content-verify` immediately after `mockups-finalize`.
   - Evidence: *practitioner*, `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` and `.claude/workspaces/website/blueprints/local-business-website.md`, 2026-11-19.

2. **Q2 `2a` is not "text only" and leaves a live contract lie.**
   - `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` explicitly declares optional `assignments_path` and `state_path` on the `test-verify` handoff, yet `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`runCoverage`) reads those fields only from `producerHandoff.inputs`. That exact silent drop bit Buffalo (`issues/seeds/733-mockup-plan-lookup-finds-variant.md`, item 1).
   - Following `master_handoff_path` on a finalize handoff (1 hop to the prep handoff, per `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`) does **not** add a second source of truth for `content_path`—it dereferences the same prep handoff.
   - If `2a` is taken anyway, it must also resolve the dead `assignments_path`/`state_path` inputs in `mockup-content-coverage.md` (either wire them in `coverage-core.ts` or delete them from the manifest) and update `mockup-content-coverage.md` + blueprint docs to name `mockups-prep`.
   - Evidence: *practitioner*, `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`runCoverage`, `isDesignMockupHandoff`), `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`, `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`, `issues/seeds/733-mockup-plan-lookup-finds-variant.md`, 2026-11-19.

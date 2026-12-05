# Admission rebuttal (slot C)

Rebuttal to `issues/chart/lean-check-classes/slots/admission-merged.md` (disagreements, dropped facts, and factual corrections only).

## Q1 `handoff-schema`

*(Subroutine pair: accepting A's move to `(a)` after verifying `context-build.ts` splices verbatim `handoffText` into `## Handoff`, blueprint `phaseRoute` masks a targeted `handoff.subroutines` intent, and `design-bootstrap-image-slots/scripts/run-bootstrap.mjs` + `mockup-paragraph-coverage/scripts/lib/pairing.ts` still read `handoff.subroutines`.)*

1. **Wrong count of shipped skills instructing `deliverable_path` (drops 6+ files).**
   - **What is wrong:** `## Q1 handoff-schema` says *"Five shipped skills still tell workers to read `handoff.outputs.deliverable_path`; that line is deleted with the cut."*
   - **Evidence:** `git grep -n "outputs.deliverable_path" .claude/skills/` (excluding fixtures/transcripts) finds **11 shipped files** across 11 skills instructing workers to read or write `outputs.deliverable_path`: 8 `SKILL.md`s (`arch-design-landing-wireframe`, `design-create-design-system`, `meta-create-blueprint`, `meta-update-skill-subroutines`, `test-audit-backlink-portfolio`, `test-audit-deliverable`, `write-content`, `write-draft-landing-copy`), 2 `subroutines/phases/whole-skill-default.md` (`design-create-components`, `dev-build-astro`), and `design-create-mockup/kit/orchestration.md` (three references). In addition, `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` states `outputs.deliverable_path` is blocked, which becomes false once the refusal is cut. Because `.claude/skills/_shared/scripts/context-build.ts` injects raw `handoffText`, leaving the uncounted 6 files behind risks a worker following a stale `deliverable_path` key.
   - **Change wanted:** Replace "Five shipped skills" with all 11 files above (plus updating `design-create-mockup/subroutines/prep/variant-planner.md`) in the Q1 cut scope.

2. **Dropped `activeWorkspace()` caller from the parallel-workspace list.**
   - **What is wrong:** The active-workspace reader list drops `validateOutputPaths` (`outputs.log_path`).
   - **Evidence:** `git grep -n "activeWorkspace" .claude/hooks/validation/validate-handoff-schema.ts` returns four direct callers: `validateSubroutineOutputParity`, `validateWorkspaceArtifactRoot`, `validateOperatorInvariantPropagation` (`INV_*`), and `validateOutputPaths` (`const judgeWorkspace = activeWorkspace() ?? packageWorkspaceOf(normalized)`).
   - **Change wanted:** Add `validateOutputPaths` (`outputs.log_path`) to the Q1 active-workspace reader list required by `wrong-stops` `1a`.

3. **Proof omits the `deliverable_path`-without-`deliverable_dir` refusal check.**
   - **What is wrong:** The Q1 proof checks missing required input, `subroutines`, and cross-owner target, but does not verify that cutting `handoff-deliverable-path-removed` leaves a `deliverable_path`-only handoff refused (signposts `3a`).
   - **Evidence:** `.claude/hooks/validation/validate-handoff-schema.ts` `getRequiredOutputKeys` / `Missing outputs.deliverable_dir` is what still catches the typo once `handoff-deliverable-path-removed` goes.
   - **Change wanted:** Add one refused case to the Q1 proof: a non-log handoff carrying `outputs.deliverable_path` without `outputs.deliverable_dir` still refuses with `Missing outputs.deliverable_dir`.

## Q2 `context-embed`

none.

## Q3 `undeclared-agent`

none.

## Q4 three conformance scans

1. **Disagreement with A's move leaving `validate-handoff-fixtures` to `hook-guard-test-audit` (split-ownership orphan trap).**
   - **What is wrong:** `## Q4 three conformance scans` says *"A: owned by lean-tests (classes 4a hands that audit this chart's list); the audit decides."* That leaves `.claude/hooks/validation/validate-handoff-fixtures.ts` (110 lines of shipped hook code) stranded if the test audit cuts the test.
   - **Evidence:** `issues/open/lean-tests/test-cuts/hook-guard-test-audit/design.md` (`## Leaf architecture` and `### Owned test files`) lists **only** `.claude/hooks/tests/validate-handoff-fixtures.test.ts` (48 lines) and explicitly rules: *"A file outside the list is not edited, except the test helper or product source lines a recorded A5 cause fix changes, the lane token of a deleted script line, and a `run-*-proof.ts` runner whose last reading test this leaf deletes."* `.claude/hooks/validation/validate-handoff-fixtures.ts` is neither a listed test nor a `run-*-proof.ts` runner, and `git grep -n "validate-handoff-fixtures" .claude/ package.json` confirms `.claude/hooks/tests/validate-handoff-fixtures.test.ts` is its sole importer. Meanwhile `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` (run by `package.json` `test:lens-connector`) already validates all 4 blocking Lens fixtures directly against `validateHandoffSchema`, and the sole other fixture (`design-create-mockup`) is warn-only.
   - **Change wanted:** Delete both `.claude/hooks/validation/validate-handoff-fixtures.ts` and `.claude/hooks/tests/validate-handoff-fixtures.test.ts` in this chart (per signposts `8a`, adding the test file to the `classes` `4a` skip list and having Q1's leaf verify via `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`), **or** explicitly widen `hook-guard-test-audit`'s handoff authority so deleting the test also deletes `.claude/hooks/validation/validate-handoff-fixtures.ts`.

## Research added

none.

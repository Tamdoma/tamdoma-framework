# Brief 4: U4 website blueprints and generated deps

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u4` (detached at the lane HEAD after wave 1, which holds U3's `arch-create-wireframe` routes `prep` and `finalize` and the batch worker). Wave 2, parallel with U2 (scripts). No shared test resource.

## 1. Goal

Split wireframing into the three-phase batch form in all three website blueprints and regenerate the skill dependency file (plan D1).

## 2. Acceptance criteria

1. `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` frontmatter: the single `wireframing` phase becomes, in this order:
   - `wireframing-prep`: `skill: arch-create-wireframe`, `checkpoint: false`, `scope: prep`, `route: prep`
   - `wireframing`: `skill: arch-template-build-batch`, `checkpoint: false`, `scope: execution`, `parallelizable: true` (no route, like `content-writing`)
   - `wireframing-finalize`: `skill: arch-create-wireframe`, `checkpoint: false`, `scope: finalize`, `route: finalize`
   and each frontmatter gains `entry_phases: [wireframing-prep]` (pattern `.claude/workspaces/seo/blueprints/satellite-network-v2.md:11`). Copy the field layout of the existing `content-writing-prep` / `content-writing` / `content-writing-finalize` triple in the same file.
2. Blueprint bodies match: every phase table, workflow list and handoff section that names the wireframing phase names the triple; the entry section says a returning operator may re-enter at `wireframing-prep` with `--at` on `enter-blueprint.ts`. The e-commerce body (Phase 2b is SEO Planning today, handoffs "Phase 2 → Phase 2b (SEO Planning)" and "Phase 2b → Phase 2c (Wireframing)", and the line "Composition maps replace the former wireframes phase") is rewritten so wireframing comes right after IA and before SEO planning, matching its frontmatter order, and the "replace the former wireframes phase" line goes.
3. `bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts` passes, including `(a)` and `(h)` (criterion 6).
4. `.claude/workflow/skill-dependencies.yaml` is regenerated with `bun .claude/workflow/scripts/generate-skill-deps.ts` (read its header for flags) and committed as generated; no hand edits.
5. `bun run contracts:verify` exits 0.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/workflow/orchestrator/parallel.md` ("Every parallelizable blueprint phase is three phases", close branches for `parallelizable` phases)
- `.claude/hooks/tests/blueprint-phase-split.test.ts` (the contract; do not edit)
- The three blueprints, especially the content-writing triple and every mention of `wireframing`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (entry_phases and Entry section wording)
- `.claude/skills/arch-create-wireframe/SKILL.md` (U3: routes and inputs) and `.claude/skills/arch-template-build-batch/SKILL.md`

## 4. Change list and interfaces

Owned: the three website blueprints and `.claude/workflow/skill-dependencies.yaml`. Nothing else. `technical-seo-fix.md` is not touched.

Phase inputs: if the content-writing phases pass `inputs:` the wireframing triple follows the same rule from `arch-create-wireframe/SKILL.md` inputs; do not invent input keys.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Several existing tests name the single `wireframing` phase (`parallel-execution-mandate.test.ts:34`, `hook-state.test.ts:370`, `validate-phase-sequence.test.ts:667`, `validate-handoff-schema.test.ts`). Run them read-only and report which go red with output; A edits them (plan IN1).
- Do not edit `arch-create-wireframe` or `arch-template-build-batch` files (U3 landed, U2 in parallel), the e-commerce IA, SEO or content phases beyond their order and names in the body, or `checkpoint` values of other phases.
- Do not hand-edit `skill-dependencies.yaml`.

Reasons and exceptions: tests are locked after planning; other paths belong to other units; the deps file is generated so it never drifts from SKILL.md. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3. Run the blueprint test once (red on `(a)`, `(h)`).
2. Edit the three frontmatters (criterion 1).
3. Edit the three bodies (criterion 2).
4. Regenerate deps (criterion 4).
5. Run section 7 and the read-only sibling tests: `bun test --isolate` on `parallel-execution-mandate.test.ts`, `hook-state.test.ts`, `validate-phase-sequence.test.ts`, `validate-handoff-schema.test.ts`, `phase-actor.test.ts`, `unit-execution-lanes.test.ts`. Commit once: `feat: split wireframing into prep, batch and finalize phases`. No co-author line.

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u4-blueprints -- bun test --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts`
- `akrogon run-check --name u4-contracts -- bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold on your commit. Cite each `check <label>: <exit> <path>` line and list the sibling test results with the failing case names.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

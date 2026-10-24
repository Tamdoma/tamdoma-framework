# Sub-brief U2: custom-page subroutine + registry/doc list updates

## 1. Goal

Create `.claude/skills/write-content/subroutines/units/custom-page.md` and register `custom-page` in every unit_type list so a write-batch dispatch of a `custom-page` work item renders the subroutine. Plan decisions D4 (subroutine contract), D5 (list registrations). Leaf criterion C3.

## 2. Acceptance criteria

- `write-batch/SKILL.md` `batch.units` gains `custom-page: units/custom-page` (alphabetical, after `comparison-page:`).
- `write-content/SKILL.md`: `context_loading.targets.subroutines` gains `units/custom-page: { libraries: [] }` in alphabetical order (the test greps the literal `units/custom-page: {`), and the `## Subroutines` catalog table gains a `units/custom-page` row matching sibling format.
- `.claude/hooks/tests/infrastructure/subroutine-registry.ts` `loadSubroutineInputs('write-content','units/custom-page')` resolves a manifest whose `required` includes `unit_spec_path` and `manifest_path`; `subroutineFileExists` is true.
- `kit/contracts.md` contains `unit_type: custom-page`, `custom-page`, `custom-pages/`, `has_child_pages`, `page_title`, and a `page_type` enum entry matching `page_type.*custom`; plus: the common-fields `sections` note gains `custom-page` beside `core-homepage` for the `sections: null` case; a `#### For unit_type: custom-page (All scopes)` required-fields block (`page_title`, `has_child_pages`, `sections: null`); the H1 canonical-source line names `inputs.page_title` for custom-page; the manifest `unit_type` enum gains `custom-page`; the File Naming Contract tree gains `custom-pages/`.
- `kit/quickref.md` decision tree: a `custom-*`-style row in each of the three scope blocks (LOCAL SCOPE:, NATIONAL SCOPE:, ECOMMERCE SCOPE:) naming `custom-page`.
- `subroutines/prep/init-manifest.md`: `[output_path]/custom-pages/` under the Always directory list and `custom-page` in the Step 5 by-type printout.
- `context-loading-coverage.md` regenerated via `bun .claude/hooks/tests/scan-context-loading.ts` (writes the file in place; `--check` is the read-only mode — do not pass it).
- The subroutine itself: frontmatter `name: units/custom-page`, `parent_skill: write-content`, `version: "1.0.0"`, `description`, `inputs.required` = `output_path`, `unit_spec_path`, `manifest_path`, `unit_id` (no `ia_path`, no `wireframes_path` — prep emits no wireframe sections and the writer never reads the IA); `optional` mirroring sibling units' common keys (`business_name`, `business_type`, `business_scope` — copy the shape from `units/service-page.md` and keep only what applies). Body: fixed editorial outline with `<!-- section: -->` markers in this order — `hero` (H1 = `inputs.page_title` verbatim, never the slug), `intro`, `overview` (only when `inputs.has_child_pages` is true: headline + framing intro copy, never a child list), `body` (sourced facts only), `cta`; then `<!-- METADATA -->` and `## Handoff Notes`. Frontmatter rule `page_type: custom`; output `[output_path]/custom-pages/<unit_id>.md`; never enumerates child entities (Step 2.6b refusal applies); never reads the IA. Copy section-marker and handoff conventions from `units/service-page.md` and `units/core-homepage.md` (`sections: null` precedent).

## 3. Read-first list

- `.claude/skills/write-content/subroutines/units/service-page.md` (frontmatter + outline shape to copy), `units/core-homepage.md` (`sections: null` precedent)
- `.claude/skills/write-batch/SKILL.md` lines 13–31 (`batch.units`)
- `.claude/skills/write-content/SKILL.md` lines ~142–175 (`context_loading`) and ~221–250 (`## Subroutines` catalog)
- `.claude/skills/write-content/kit/contracts.md`, `kit/quickref.md`, `subroutines/prep/init-manifest.md`
- `.claude/hooks/tests/custom-page-registration.test.ts` + the `batch mode emits the custom-page subroutine` test in `.claude/hooks/tests/inject-context.test.ts` — exact assertions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New: `.claude/skills/write-content/subroutines/units/custom-page.md`
- Edits: `write-batch/SKILL.md`, `write-content/SKILL.md`, `write-content/kit/contracts.md`, `write-content/kit/quickref.md`, `write-content/subroutines/prep/init-manifest.md`, regenerated `.claude/hooks/tests/context-loading-coverage.md`.
- Do NOT edit `extract-unit-specs.md` (U1 owns it) or `validate-handoff-schema.test.ts` (the `LEAF_DECLARED_INPUTS` row is already committed by A).
- Chunks that must land first: none (wave 1). Owned paths: only the files above.

## 5. Do-not

- Do not edit any test file or `extract-unit-specs.md` — a red test outside your owned docs is a mismatch to A, not a fix.
- Do not give the unit `ia_path`/`wireframes_path` inputs or wireframe-driven sections (design hub-sections 1a: fixed outline, `sections: null`).
- Do not add the unit to `variants:` dispatch in write-content SKILL.md — batch-only units (buying-guide etc.) have none; custom-page is batch-only.
- Do not invent `inputs.sections` content: the outline is fixed in the subroutine body.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. Restating: only owned files, no test edits, mismatch beats local patching.

## 6. Ordered steps

1. Read `service-page.md` + `core-homepage.md` frontmatter/outline; read the two test files' relevant assertions.
2. Write `units/custom-page.md`.
3. Edit `write-batch/SKILL.md` batch.units; `write-content/SKILL.md` context_loading + catalog.
4. Edit `contracts.md` (all items in §2 — locate the sections by grepping `sections: null`, `#### For unit_type: core-homepage`, `H1`, `unit_type`, `page_type`, `File Naming`).
5. Edit `quickref.md` (three scope blocks) and `init-manifest.md` (Always dirs + by-type printout).
6. Run `bun .claude/hooks/tests/scan-context-loading.ts` to regenerate `.claude/hooks/tests/context-loading-coverage.md` (no flags; `--check` is read-only).
7. Run §7 commands until green.

Size: ~7 files, under 40 turns.

## 7. Commands

Keep every run through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-registration -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'write-batch'`
- `akrogon run-check --name u2-catalog -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'write-content registers'`
- `akrogon run-check --name u2-manifest -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'subroutine file exists'`
- `akrogon run-check --name u2-kit -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'kit lists'`
- `akrogon run-check --name u2-batch-dispatch -- bun test ./.claude/hooks/tests/inject-context.test.ts -t 'custom-page'`
- `akrogon run-check --name u2-leaf-inputs -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'leaf single-entry manifests'`

(The custom-page-registration tests named 'Step 4', 'spec fields' and 'render-ready' belong to U1 — expect them red; do not repair. If `u2-batch-dispatch` stays red after your registration lands, check whether U1's script is involved — the dispatch path does not run it; a real failure is yours, an extract-unit-specs coupling is a mismatch to A.)

## 8. Done-when

All §7 commands exit 0 in your worktree; commit your chunk (message `feat(custom-page-unit): custom-page unit subroutine and registry entries`) and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and check-line results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

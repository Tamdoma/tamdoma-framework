# Plan: one-mockup-layout

Base: `AKROGON_BASE` 7556d9d9b87339faf32d317eaeb876aaab4a84d1. Worktree: `/home/ivan/.akrogon/worktrees/framework/one-mockup-layout`. No model stage, no grant, no credential (`akrogon status` shows no `Missing:` line; the design names no env variable). No brief/design conflict found.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md` (grounding index and areas).
- `learnings/LESSONS.md`: no lesson on mockups layout or active-set resolution. Gap noted, none applied.
- Design and brief in this leaf folder. Proof record: `issues/chart/design-lane-runs/forks/charting-proofs.md` (P3, P3b, P3c).
- `.claude/skills/_shared/scripts/active-set.ts:58-70` (`resolveAssignmentsPath`), `:113-145` (`readActiveSet`).
- `.claude/workflow/scripts/select-mockup.ts:150-230` (`findPlanFile`, `artifactNamesPlanEntry`, `retiredPlanEntries`), `:352-384` (`admitSelected`), `:391-419` (`runSelect`, `runImport`).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:643-669` (`withProgression`: writes state.md only after `fn` returns).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (whole), `lib/types.ts:83-112`, `INDEX.md:10-20`, `scripts/verify-fixtures.test.ts` (`writeHandoffs`).
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md:1-45`.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:93-118` (`publishPages`).
- `.claude/workflow/scripts/run-variant-count-proofs.ts:138-142, 296-374` (handoff writer).
- `.claude/skills/design-create-mockup/kit/orchestration.md:31-39` (finalize handoff inputs: no `content_path`).

## Decisions

- **D1 Typed halt.** `active-set.ts` exports `class MockupsLayoutError extends Error` with `readonly code = 'MOCKUPS_FLAT_DIR'` and `isFlatMockupsDir(dir: string): boolean` (slash-normalized resolved path ends with `/deliverables/design/mockups`). Message: `<dir> is the flat mockups directory and holds no _variant-assignments.yaml; mockups belong in deliverables/design/mockups/<project>/`. Both lookups use these two exports, one definition.
- **D2 `resolveAssignmentsPath` order.** Explicit path, then in-dir `_variant-assignments.yaml`, then `if (isFlatMockupsDir(variantsDir)) throw new MockupsLayoutError(variantsDir)`, then today's workspace derivation. Project dirs (plan-less or not) keep today's result. The halt fires before the selection read, so a flat dir with a selection also halts (one layout).
- **D3 `findPlanFile` halt.** When no candidate plan exists and `isFlatMockupsDir(path.dirname(artifactAbs))`, throw `MockupsLayoutError`. select-mockup has no explicit plan option, so "no explicit path" always holds. An artifact in a plan-less project dir, or an import staged below the root, keeps today's `undefined`. Both callers (`artifactNamesPlanEntry` on the default-source path, `retiredPlanEntries` inside `withProgression`'s `fn`) reach it before any state.md write. `main`'s existing generic catch prints `select-mockup: <message>` and exits 1. No new catch.
- **D4 No consumer catches the halt.** `coverage-core.ts`, `check-review-evidence.ts`, `stage-publish-set.ts`, `review-variants.mjs` and `select-mockup.ts` gain no catch. `run-coverage.ts:30` catches only `CoverageHalt`, so a `MockupsLayoutError` exits through Bun's uncaught-error path (non-zero).
- **D5 Gate inputs.** `TestVerifyHandoff.inputs` gains optional `assignments_path` and `state_path`. `isTestVerifyHandoff` checks both with `hasOptionalStringField`. `DesignMockupHandoff.inputs` and `isDesignMockupHandoff` drop both. `runCoverage` passes `assignmentsPath`/`statePath` from the gate handoff on the gate branch, and `undefined` on the direct branch (readActiveSet's default derivation). Build the args in one expression (ternary on `testVerifyHandoff === undefined`).
- **D6 Gate-only prep message.** On the gate branch, a followed handoff that fails the producer shape halts `CoverageHalt('MISSING_INPUT', '<path> is not the mockups-prep handoff: phase_handoff_path must name the mockups-prep design-create-mockup handoff (inputs.content_path, inputs.output_path, outputs.deliverable_dir)')`. The direct branch keeps today's message. Detection is the existing shape check. A real finalize handoff carries no `content_path` (orchestration.md:39, brief Why).
- **D7 Open for the plan: `run-variant-count-proofs.ts`.** Answer: no change. Trace: its coverage gate handoff already passes `phase_handoff_path: prepRel` (`:349`). The only `assignments_path` sits on the finalize handoff (`:328`), which feeds the finalize stage, not coverage. Coverage's deliverable dir `mockups/vcb` derives `context/design/vcb/unit-specs/_variant-assignments.yaml` by default, which equals `SPEC_REL` (`:140-141`). Adding the field to the gate would duplicate the default (one source per fact) and change a model-facing input of a paid recording (signpost 4a, no grant). Nothing feeds coverage from the finalize handoff, so nothing moves.
- **D8 Docs.** The four blueprint artifact-table rows become `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`. Each blueprint's `mockups-content-verify` handoff section gains `phase_handoff_path`: the `mockups-prep` handoff. handoff-schema.md flat example paths (`:390`, `:396`) gain the `[project]/` segment. mockup-content-coverage.md's `phase_handoff_path` description and "Read" list name the mockups-prep handoff, and its `assignments_path`/`state_path` descriptions say they are read from this gate handoff. INDEX.md: the test-verify handoff follows `phase_handoff_path` to the mockups-prep handoff, may carry `inputs.assignments_path`/`inputs.state_path`, and the producer handoff no longer does.

## Open limitation

- A finalize handoff that also carries `content_path` (only the paid proof runner's synthetic finalize does, `run-variant-count-proofs.ts:331`) passes the shape check and is not refused. Detecting finalize by `phase`/`scope` would be a new gate no decision names. Kept as is.
- A consumer project already flat must move its files (signpost 6a). The halt names the target path.

## Units and waves

Wave 1 (parallel, disjoint paths, no shared test resource):

- **U1 active-set.** Owns `.claude/skills/_shared/scripts/active-set.ts`. D1, D2. Test: T1.
- **U3 coverage gate.** Owns `coverage-core.ts`, `lib/types.ts`, `INDEX.md` under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`, and `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`. D5, D6, D8 (its two docs). Test: T3.
- **U4 layout docs.** Owns the four blueprints (`.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) and `.claude/workflow/orchestrator/handoff-schema.md`. D8. No test (doc text, no runner reads the rows). Check: `grep -nE 'deliverables/design/mockups/`? *\|' <five files>` prints nothing, plus the cheap check.

Wave 2:

- **U2 select-mockup.** Owns `.claude/workflow/scripts/select-mockup.ts`. D3. Needs U1 (imports `MockupsLayoutError`, `isFlatMockupsDir` from `../../skills/_shared/scripts/active-set`). Test: T2.

T4 (Lens) needs only U1. `run-variant-count-proofs.ts` unchanged (D7).

Docs affected: the four blueprints, handoff-schema.md, mockup-content-coverage.md, mockup-paragraph-coverage INDEX.md. No other agent or human doc is affected.

## Criteria, observations and tests

Tests are committed before product code. Each ran red on base 7556d9d9b through `akrogon run-check`. Logs live under this leaf's `implementation/`.

### Criterion 1: flat dir halts each active-set lookup

- Boundary: `readActiveSet` (and its CLI) and `select-mockup.ts select`. Before: flat dir gives `{"selection":null,"artifacts":[]}`, select records `source: operator`. After: typed `MOCKUPS_FLAT_DIR` error naming `deliverables/design/mockups/<project>/`. Catches: silent empty active set (P3). Size: seconds. Rerun when `active-set.ts` or `select-mockup.ts` changes.
- **T1** `.claude/skills/_shared/scripts/active-set-layout.test.ts` (new). Command: `akrogon run-check --name c1-active-set -- bun test --isolate ./.claude/skills/_shared/scripts/active-set-layout.test.ts`.
  - Red on base: `check-red-active-set-1795096345305-14501.log`. Two halt cases fail ("expected the flat mockups dir to halt; it returned an active set", CLI exit 0). Four boundary cases pass.
- **T2** new case appended to `.claude/hooks/tests/selection-fields.test.ts` ("writer: a flat-placed artifact with no plan halts..."). Command: `akrogon run-check --name c1-select-mockup -- bun test --isolate ./.claude/hooks/tests/selection-fields.test.ts`.
  - Red on base: `check-red-select-mockup-1795096373100-45146.log` (exit 0 where non-zero expected). The other 13 cases pass.
- Conditions checked against D2/D3:
  - C1a: an explicit assignments path is honoured on a flat dir (no halt). Case: T1 "an explicit assignments path...". Red under violation "halt before explicit/in-dir checks": `check-violate-flat-ignores-explicit-and-indir-1795096356460-32374.log`.
  - C1b: a flat dir holding its own plan keeps its set. Case: T1 "a flat dir holding its own plan...". Same violation log, red.
  - C1c: a plan-less project dir keeps the empty set. Case: T1 "a plan-less project dir (page mode)...". Red under violation "halt on any plan-less dir": `check-violate-halt-planless-project-1795096358179-36152.log`.
  - C1d: select halts before state.md is written, on both callers (default source and `--source operator`, which reaches `retiredPlanEntries` inside `withProgression`). Case: T2 loops both and asserts state.md bytes unchanged. Red under violation "halt only in `artifactNamesPlanEntry`": `check-violate-select-halt-default-source-only-1795096380207-46703.log`. Traced: `withProgression` writes only after `fn` returns (`hook-state-checkpoint.ts:663-667`), so a throw in `fn` writes nothing.
  - C1e: direct-mode coverage with a project dir still reads the workspace state by default. Traced, no case: `specPath` joins `workspaceSpecDir()` (`paths.ts:68`), and the existing selection-fields "coverage:" case keeps running against it.

### Criterion 2: mockups-content-verify reads gate inputs and names the prep handoff

- Boundary: `runCoverage` in the coverage library. Before: gate `assignments_path` ignored ("MISSING_INPUT: no declared active set"), finalize halt names no prep handoff (P3b). After: gate `assignments_path`/`state_path` used, producer fields ignored, gate-branch halt names mockups-prep. Size: seconds. Rerun when `coverage-core.ts`, `types.ts` or `active-set.ts` changes.
- **T3** `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`. `writeHandoffs` now puts `state_path` on the gate handoff, and four new cases. Command: `akrogon run-check --name c2-coverage -- bun test --isolate ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (same as `bun run validators:verify-mockup-coverage-fixtures`).
  - Red on base: `check-red-coverage-gate-1795096407225-65726.log`. Four fail: fixture `active-set/selected-only` (gate state_path ignored, all three variants checked), "gate assignments_path declares the active set" (halts at `coverage-core.ts:37`), "a producer-handoff assignments_path is not a coverage input" (returned a report), "a gate handoff naming the finalize handoff..." (message names no mockups-prep). 32 pass.
- Conditions checked against D5/D6:
  - C2a: the producer's `assignments_path` is not read (one source). Case: "a producer-handoff assignments_path is not a coverage input", red on base (above).
  - C2b: the prep message is gate-only. Case: "a finalize handoff passed directly halts MISSING_INPUT without the gate-only mockups-prep message". Red under violation "prep message on both branches": `check-violate-mockups-prep-message-both-branches-1795096413451-73238.log`.
  - C2c: `state_path` comes from the gate. Case: the `active-set/*` selection fixtures via the changed `writeHandoffs`, red on base (selected-only above).

### Criterion 3: Lens round-1 staging

- Boundary: `publishPages(dir, 1)` in `stage-publish-set.ts` (unchanged script, through U1). Before: flat `[]`, project `["variant-01.html"]` (P3c). After: flat throws `MOCKUPS_FLAT_DIR` naming the project path, project unchanged. Size: seconds. Rerun when `active-set.ts` or `stage-publish-set.ts` changes.
- **T4** `.claude/skills/dev-lens-connector/test/mockups-layout-publish.test.ts` (new). Command: `akrogon run-check --name c3-lens -- bun test --isolate ./.claude/skills/dev-lens-connector/test/mockups-layout-publish.test.ts`.
  - Red on base: `check-red-lens-publish-1795096428250-82431.log`. The flat case fails (no halt, message ""). The project case passes.
- Condition: no live Lens call, no upload. The test stages nothing to disk.

## Verification at implement end

1. T1, T2, T3, T4 commands above, all green.
2. `checks.cheap` (configured), which includes `hooks:typecheck` and `skills:typecheck` over the changed types.
3. `grep -nE 'deliverables/design/mockups/`? *\|'` over the five U4 files prints nothing.

Restart boundaries: none needed (seconds-scale, local).

## Grant count lines

None. No paid or live operation is planned.

## Implementation notes

- 2026-11-19 (F1) Resolve the gate's declared `state_path` as a handoff path before reading selection, as required by design Q2 and the handoff schema's Path Requirements.
- 2026-11-19 (F2) Refuse explicit finalize handoffs in the existing prep check even when they have the producer fields, as required by brief criterion 2 and design Q2. The dispatch recordings supersede D6's assumption about finalize shape.
- 2026-11-19 (F3) Document the flat-layout error and CLI exit in the coverage library contract to match the brief's typed halt and design Q1's propagation rule.
- 2026-11-19 (F4) Remove coverage active-set overrides from the general producer manifest, as required by the brief and design Q2's gate-only input contract.

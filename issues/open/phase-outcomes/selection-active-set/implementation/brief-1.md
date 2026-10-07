# Sub-brief 1: active-set reader + pairing/review consumers

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u1

## 1. Goal

Implement the single active-set reader and switch content pairing plus rendered-variant review onto it. Plan decisions D1, D7 (pairing part), D9 (pairing + review). The reader is the only definition of the mockup active set; directory censuses inside these consumers are a defect.

## 2. Acceptance criteria

1. `bun .claude/skills/_shared/scripts/active-set.ts --variants-dir <dir> --assignments <yaml>` on a fixture with 3 declared variants, one missing output file, and one stray extra `.html` in the dir prints exactly the 3 declared artifacts in plan order (missing one flagged `missing: true, hash: null`); the stray file never appears.
2. With a state.md recording `selected_artifact_path`, the reader returns only that artifact (`provenance` from the last `selection_log` row's `source`, default `planned` when the path matches a plan entry).
3. `pairMockups` in `variant-fan-out` mode accepts a declared active set including `variant-100-*.html` (three-digit names) and pairs it; the old two-digit rejection is the bug being fixed. Before/after: run the new `variant-100` fixture case against the unmodified `pairing.ts` first, paste the `PAIRING_UNMATCHED_FILE` failure, then pass after.
4. With a selection recorded, pairing covers only the selected artifact; a missing selected or planned artifact surfaces `PAIRING_UNMATCHED_FILE` naming it.
5. `review-variants.mjs` iterates the active set instead of its `readdirSync` census; stray `.html` in `--variants-dir` is not reviewed; a missing planned artifact produces a `variant-NN.json` with `missing_output: true` and empty measured fields (no browser launch for that artifact). A single-artifact set with no `section_ids` and no `hard_requirements` in the plan exits non-zero with `PLAN_REQUIREMENTS_MISSING`.
6. Existing coverage fixtures still pass; fixtures declare their plan via a `_variant-assignments.yaml` file placed in the fixture deliverable dir (seeded automatically by `writeHandoffs` in `verify-fixtures.test.ts` from the fixture's own HTML set unless a fixture ships its own assignments file). Producer handoffs may carry optional `inputs.assignments_path` and `inputs.state_path` (add them to the `DesignMockupHandoff` inputs type); when present they override the defaults — this is how selection-mode fixtures stay hermetic.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D1, D7, D9, Implementation notes)
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{pairing.ts,coverage-core.ts,types.ts}` and `INDEX.md`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/{run-coverage.ts,verify-fixtures.test.ts}` and `kit/fixtures/` (study `writeHandoffs`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (`localFiles`, `planFields`, `run`, `SELF_TEST_CASES`)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` Step 11 for the `_variant-assignments.yaml` schema (`variants[].id`, `variants[].path`, `section_ids`)
- `.claude/skills/_shared/scripts/batch-lane.ts` lines ~28-32 for the js-yaml + `../../../hooks/infrastructure` import pattern
- `.claude/hooks/infrastructure/paths.ts` (`specPath`, `activeWorkspace`) and `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`, `TEST_SPEC_ROOT_ENV`)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`)
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

Create `.claude/skills/_shared/scripts/active-set.ts`:

```ts
export type ActiveProvenance = 'planned' | 'operator';
export interface ActiveArtifact { path: string; hash: string | null; provenance: ActiveProvenance; missing: boolean; }
export interface SelectionRecord { selected_artifact_path: string; selected_artifact_hash: string; selection_log: Array<{ words: string; date: string; source: string }>; }
export interface ActiveSetResult { selection: SelectionRecord | null; artifacts: ActiveArtifact[]; }
export function readActiveSet(args: { variantsDir: string; assignmentsPath?: string; statePath?: string }): ActiveSetResult;
export function selectedArtifactDeps(variantsDir: string, artifactPath: string): Array<{ path: string; sha256: string }>;
```

Defaults: `statePath` defaults to `specPath('orchestrator','state.md')`; `assignmentsPath` defaults to `<variantsDir>/_variant-assignments.yaml`, then the derived `<ws>/context/design/<project>/unit-specs/_variant-assignments.yaml` when `variantsDir` is under `.spec/workspaces/<ws>/deliverables/design/mockups/<project>/`. Absent assignments => `artifacts: []` (caller decides to error). `path` in artifacts is variantsDir-relative (e.g. `variant-01-foo.html`); consumers join. `hash` is sha256 of file bytes; `missing: true` => `hash: null`. Selection `path` compare: normalize both repo-relative and variantsDir-relative forms. Add a CLI tail printing the JSON set (`--variants-dir`, `--assignments`, `--state`).

`selectedArtifactDeps` returns the local dependency list (HTML + relative + root-absolute-under-variantsDir refs, query/fragment stripped for resolution) — reuse the regex logic shape of `review-variants.mjs` `localFiles`; extracting it here is the single home (review-variants.mjs imports it from this module instead of keeping its own copy).

`pairing.ts`: change `pairMockups(deliverableDir, writers, mode, pages?, artifacts?)`. When `artifacts` provided in `variant-fan-out` mode: pair those (basename join), keep the filename regex but widen to `/^variant-\d+-.*\.html$/`, and throw `PAIRING_UNMATCHED_FILE` naming the artifact for `missing` entries and for non-matching basenames (stray files are not in the set so they can't fail). Without `artifacts` (tests calling it directly), keep current behavior with the widened regex. `coverage-core.ts` `runCoverage`: resolve the active set via `readActiveSet` (assignments path from `producerHandoff.inputs.assignments_path` when present, else defaults; state via default) and pass it in; keep `per-page-mockup` mode untouched.

`review-variants.mjs`: in `run()`, replace the `readdirSync` filter with `readActiveSet({variantsDir, assignmentsPath: planPath})` (the `--plan` file IS the assignments file; pass `--state <path>` as a new optional flag defaulting to `specPath('orchestrator','state.md')` — import `{ specPath }` from the `.ts` hooks paths module; bun resolves `.ts` imports from `.mjs`). Iterate `artifacts`; when `missing`, write `<stem>.json` with `{file, missing_output: true, files: []}` and no browser capture. `planFields` lookup: keep `variant-(\d+)` stem parsing but fall back to matching `v.id === stem`/`path === file` so operator artifact filenames work. `PLAN_REQUIREMENTS_MISSING`: when the active set has exactly 1 artifact and the plan has neither `hard_requirements` nor `section_ids`, `fail('PLAN_REQUIREMENTS_MISSING: <file> ...', 1)` before launching the browser.

`verify-fixtures.test.ts`: in `writeHandoffs`, seed `_variant-assignments.yaml` into the fixture deliverable dir from the fixture's `variant-*.html` set (`variants: [{id, path}]`) unless the fixture already ships one. Selection-mode fixtures put their recorded fields in a small `state.md` written under the fixture dir and set `inputs.state_path` (and `inputs.assignments_path` when the assignments file lives in the fixture dir) on the producer handoff.

`INDEX.md`: update the contract wording (active set, not directory census; `variant-\d+` names; selection mode).

Chunks that must land first: none (wave 1). Shared test resource: none. Owned paths: exactly those listed; do not touch `check-review-summary.ts`, `hook-state-checkpoint.ts`, `select-mockup.ts`, `handoff-resolver.ts`, or `dev-lens-connector` scripts (sibling units own them).

## 5. Do-not, reasons and exceptions

- Do not change `per-page-mockup` mode pairing semantics — the leaf is scoped to variant fan-out; exception: none without a revised brief.
- Do not let the reader fall back to a directory census when assignments are absent — "full declared plan" is the contract; `artifacts: []` is the honest result and callers surface `MISSING_INPUT`.
- Do not modify summary/review verdict code (`check-review-summary.ts`) — U3 owns it.
- Do not add `summary.json` `chosen` handling — selection lives in state.md, not the review output.
- Do not refactor `localFiles` semantics in place inside review-variants.mjs; move/copy the shape into `active-set.ts` and import it, keeping `files[]` output identical.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~7 files, under 60 turns.

1. Read pairing.ts, coverage-core.ts, review-variants.mjs, verify-fixtures.test.ts fully. Run `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` to see green baseline.
2. Write the `variant-100` + stray-html + missing-output coverage fixture first; run it, capture the `PAIRING_UNMATCHED_FILE` failure (before proof for criterion 1's two-digit bug).
3. Implement `active-set.ts` (reader + `selectedArtifactDeps` + CLI).
4. Wire `coverage-core.ts` and `pairing.ts`; seed assignments in `writeHandoffs`; run the fixture suite green.
5. Wire `review-variants.mjs` to the reader (import from `.ts`; keep `.mjs`), add `--state`, `missing_output` handling, `PLAN_REQUIREMENTS_MISSING`; extend its `SELF_TEST_CASES` with a stray-html-skipped case and a single-artifact-no-requirements case (the no-requirements case needs no browser since it fails before launch).
6. Update `INDEX.md`. Run `test_changed` (section 7) and fix fallout within your owned paths only.
7. Commit one commit on the worktree HEAD; `Test-Change:` trailers for every modified existing test file.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus your own targeted runs: `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` and `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` (needs a Chrome-family browser; if `BROWSER_UNAVAILABLE` environment-wide, record it as a limitation, not a failure you caused — the new self-test cases that don't reach the browser must still pass).

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit containing the diff. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief 5 — U5: check-review-edit derivation (wave W3)

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-derivation` — `plan.md` D12 + criterion 9 row is the contract. Worktree: see section 4. U2's extractor commit is your base: `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family <f> --composition <templates/f.json> --members <members.json> --writer-manifest <manifest.yaml> --writer <pages-dir> --check` exits non-zero and prints `PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>` per defect.

## 1. Goal

`check-review-edit.ts check website` additionally derives composition-binding findings: reviewed writer pages that no longer fit their composition binding exit 1 naming file and line, split `copy_shape` (writer fixes) vs `binding_drift` (composer fixes). Criterion 9.

## 2. Acceptance criteria

`bun test --isolate ./.claude/hooks/tests/check-review-edit-derivation.test.ts` green — all 8 cases. Read it first; its fixture tree and expectations are the spec:
- `pass-clean` / `pass-compositions-manifest` (valid planner manifest present) / `pass-no-compositions` / `--units alpha` -> exit 0.
- `fail-copy-shape` -> `REVIEW_EDIT_FINDING copy_shape beta ITEM_FIELD_MISSING service-pages/beta.md:<line>`; `fail-binding-drift` -> `... binding_drift beta ORPHAN_CONTENT ...`; `--units beta,alpha` reports only beta's.
- `--units` semantics = the record's reviewed-set (see `resolveSelection`): findings only for reviewed pages; with no `--units` every page is reviewed.
- Other lanes (`landing`, `pitch`, `satellite`) and `record` are byte-identical; existing `compareLane` findings still emit unchanged.

## 3. Read-first

- `plan.md` D6 (code classes), D12 (derivation flow), D15.
- `check-review-edit.ts` whole file (334 lines): `workspaceRootFromTarget`, `projectRootFromTarget`, `resolveSelection`, `recordLane`, `compareLane`, the CLI block.
- `_shared/scripts/family-membership.ts`: `loadCompositions`, `loadWriterManifest`, `loadSecondary`, `resolveFamilies` exports — read the signatures; compositions-dir `manifest.yaml` behavior (planner manifest present = different resolution path; the pass-compositions-manifest case must still exit 0).
- `check-review-edit-derivation.test.ts` (the spec).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list, interfaces, wave record

Owned path: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` only (plus any `scripts/lib/` helper you add under that skill if needed — prefer none).

Flow for `check website` after `compareLane` (record is UNCHANGED):
1. `workspaceRootFromTarget(target)` -> `<ws>/deliverables/design/compositions/<proj>/` where `<proj>` = basename of target's `writing/pages/<proj>`; need `templates/` with ≥1 `*.json`. Absent dir -> skip, no findings.
2. `loadCompositions(compositionsDir)` + `loadWriterManifest(join(target,'manifest.yaml'))` + `loadSecondary(..._secondary-units.txt)` (missing -> `[]`), `resolveFamilies(...)` -> `families` map family->member unit_ids. Where resolution errors, treat each family by its template `pages[]` ∩ units whose `path` exists under target (snapshot membership rule).
3. Members to check = reviewed units (all when no `--units`) ∩ family members. For each family holding ≥1 reviewed member: write `mkdtemp` members.json = family members whose writer file exists, spawn `bun <extractor> --check ...` (absolute paths; `--writer` = target, `--writer-manifest` = target/manifest.yaml), parse `PAGE_DATA_MISFIT` lines, keep only lines whose `<page>` is a reviewed unit.
4. Class per D6: copy_shape = ITEM_FIELD_MISSING, LINK_LED_BODY, TABLE_COLUMNS, COLLECTION_MIXED_UNITS, OFFICE_ROWS_UNLABELED, ITEM_NOT_NORMALIZED, GROUP_WITHOUT_PROP, LINK_TARGET_DROPPED; everything else = binding_drift. Emit `REVIEW_EDIT_FINDING <class> <page> <code> <file>:<line>`.
5. A family run that exits non-zero with ZERO parseable misfit lines (structural `HALT:`): pass its stderr through verbatim and count it as a finding-bearing run only via exit code — surface as `REVIEW_EDIT_FINDING binding_drift <family> <first HALT line>`. Custom/secondary units get no binding check (recorded limitation).
6. Exit code = 1 iff ANY findings (existing + new); print order: existing compareLane findings then derivation findings.

Keep the members.json temp under `mkdtempSync(join(tmpdir(),...))` and clean it. Spawn via `spawnSync('bun',[SCRIPT,...])` matching the test's own pattern.

Wave record: worker worktree created at commit aed31ead384b6854ed763e8daf5157030bac2f3d; U4/U5 parallel, disjoint paths.

## 5. Do-not

- Do not change `record`, `--units` resolution, other lanes, `compareLane` output, or the exit-2 usage path. `write-review-copy/SKILL.md` inputs stay unchanged (criterion 9).
- Do not edit the extractor, `family-membership.ts`, test files, or anything under `dev-build-astro/` (other units; defects return as mismatch).
- No `git stash`; WIP = commit + `git reset --soft aed31ead384b6854ed763e8daf5157030bac2f3d`.
- No new exports needed by other units beyond what the test spawns (CLI only).
- Restated: behavior disagreements with the locked test return as mismatch, never test edits.

## 6. Ordered steps

1. Read the test + `family-membership.ts` exports; confirm `loadCompositions` arg shape (dir with `templates/`).
2. Implement §4 behind the website lane; keep functions pure and typed.
3. `bun test --isolate` the derivation test; then rerun `bun test --isolate ./.claude/hooks/tests/check-review-edit-selection.test.ts` if it exists (check `ls .claude/hooks/tests | grep review-edit`) to confirm no regression.
Advisory: ~1-2 files, ~30 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile`
- `bun test --isolate ./.claude/hooks/tests/check-review-edit-derivation.test.ts`
- any other `check-review-edit*` test under `.claude/hooks/tests/` (regression sweep)
- `bun run test:extract-template-family` (smoke that your spawn args match the real CLI)
Each via `akrogon run-check --name <label> -- <cmd>`; cite `check` lines.

## 8. Done-when / report

Changed files and reasons: <paths and why>
Tests run: <commands and `check` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

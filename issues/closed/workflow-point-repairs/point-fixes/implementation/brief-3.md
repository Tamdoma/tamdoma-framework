# Brief U3: #135 — batch-lane sync must bind indented manifest units

## 1. Goal

Fix `sync` in `.claude/skills/_shared/scripts/batch-lane.ts` (~lines 484-520) so `- unit_id:` items and their `path:`/`status:` keys bind at any list indentation, not only at column 0 with exactly two-space members. Plan decisions: D3. Done-criterion: brief criterion 3.

## 2. Numbered acceptance criteria

1. A test in `.claude/hooks/tests/batch-lane-fixtures.test.ts` writes a manifest in the `compute-content-batch-assignments` example form — top-level `units:` key with `  - unit_id:` items at two-space indent — plus an `output_dir`/`outdir` and a mix of present and missing unit files, runs the real `bun batch-lane.ts sync <manifest>` CLI, and asserts each unit's `status:` becomes `complete` when its file exists and `pending` when it does not. Fails at HEAD, passes after the fix.
2. A column-0 manifest (`- unit_id:` at column 0, `  path:`/`  status:` members) syncs as before — assert this in the same test file using the existing fixture style.
3. `updated:` is still rewritten once at top level and the printed `<count> <status>` summary lines reflect the indented units.
4. Existing `batch-lane-fixtures.test.ts` cases (create/repair/review_only) keep passing unchanged.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — `sync` at :484-520 (`unitpath` binding loop, `resolveOutdir`, summary count) and the manifest contract in `create` for field shapes.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — Step 4.5 manifest example at ~:158-210, the two-space-indented form this must support.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — `run`, `writeFixture`, `fixtureRoot` helpers at :1-55 and the manifest examples at :88-120 (column-0 form); extend this file.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Current code only opens a unit record on `/^- unit_id:/` (column 0) and binds `path:`/`status:` only at exactly `^  ` two-space indent. In the real manifest form (`units:` then `  - unit_id:`), no record ever opens, so `status:` is never rewritten and the pending-unit guard downstream sees a stale manifest.

Minimal indent-aware rewrite of the binding loop: track the item anchor's indent. Any line matching `/^(\s*)- unit_id:/` opens a unit record at that indent; a `path:` or `status:` line nested deeper than the item indent binds to it; a new top-level key line (`/^[a-zA-Z_]/`) or a line at or shallower than the item indent that is not the item's own member closes the record. `status:` rewrites keep their own indentation (`line`'s leading whitespace + `status: <new>`), and the summary count scans the rewritten `status:` lines with an indent-tolerant pattern. Keep the `updated:` rewrite and `resolveOutdir` behavior untouched. No multi-line YAML value edge cases beyond what the contract writes — the contract emits flat `unit_id`/`unit_type`/`path`/`status` scalars and list `context_paths`; list members must not close the record before its `status:` line binds. Check the exact member key regexes against deeper-nested lines so a `context_paths:` list item does not get mistaken for `path:`/`status:`.

Owned paths: `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/tests/batch-lane-fixtures.test.ts`. No shared test resource. No prerequisite units.

## 5. Do-not, reasons and exceptions

- Do not change `create`, `repair`, `fit` or `resolveOutdir` — `sync` is the only defective surface. Exception: a revised brief from A.
- Do not parse the manifest with a YAML library for the rewrite — `sync` deliberately rewrites lines in place to preserve formatting and comments; keep the line-based approach, just indent-aware.
- Do not emit `in_progress` or restructure the manifest — only `status:` values and `updated:` change.
- Do not alter existing assertions or fixtures. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface.

Restating: the exclusions keep `sync` a line-based in-place rewriter; the only authorized scope change is a revised brief from A.

## 6. Ordered steps

1. Write the failing test (criterion 1) with a two-space-indented manifest, real files for one unit and a missing file for another, run the real `sync` CLI via the `run` helper; also assert the column-0 case and the summary lines (criteria 2-3). Confirm red at HEAD.
2. Rewrite the binding loop in `sync` to be indent-aware (D3).
3. Re-run the file; green including all existing cases.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```sh
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when indented and column-0 manifests both sync correctly with correct summary counts, all existing file tests pass, and `hooks:parity` plus `contracts:verify` are green. Commit only your chunk in one commit ending with:

```
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts added indented-manifest sync case; no existing expectation changed
```

Return the commit ID and paste red (before) and green (after) outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

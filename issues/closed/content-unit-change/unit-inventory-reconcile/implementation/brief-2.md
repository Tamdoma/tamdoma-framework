# Brief 2: check-review-edit.ts --units selection

## 1. Goal

Implement plan decision D9: `check-review-edit.ts record|check website <target> <record> --units <id>[,<id>...]` records and checks only the selected units' pages; no selection keeps today's whole-directory behavior.

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-inventory-reconcile-u2` (detached at leaf HEAD `763a73040b`). Edit only there. The planned test file `.claude/hooks/tests/check-review-edit-selection.test.ts` already exists on this HEAD — run it, never edit it.

## 2. Acceptance criteria

1. `record website <target> <out.json> --units a` writes a `LaneRecord` whose `pages` holds only the selected units' scan keys (the test fixture: `core-pages/a.md`).
2. `check website <target> <before.json> --units a` compares only the selected pages — drift on unselected pages and new unselected files produce no findings; drift inside a selected page still fails.
3. No `--units`: byte-identical `record` keys and `check` behavior as today (the existing test in the suite stays green).
4. Fail closed: `--units` with an id absent from `<target>/manifest.yaml` `units[]`, or a missing/unparseable manifest, or a selected unit whose page file is absent → exit non-zero before writing any record.
5. `--units` on a non-website lane refuses (selection is defined only for website page paths).

## 3. Read-first

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — whole file (210 lines): `scan`, `recordLane`, `compareLane`, CLI block.
- `.claude/hooks/tests/check-review-edit-selection.test.ts` — committed contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/skills/write-review-copy/scripts/check-review-edit.ts` only. No shared test resource; independent of unit 1.

Implement:

- `recordLane(lane, target, selection?: ReadonlySet<string>)`: filter the scanned file list to the selection when provided (website glob `**/*.md` → keys are target-relative paths).
- CLI: `--units <id>[,<id>...]` optional after the positional args for both `record` and `check`; comma-split, reject empty elements, dedupe (usage exit 2 on malformed).
- Resolution (`website` only): read `<target>/manifest.yaml` (js-yaml is already imported transitively? — no, this file has no yaml import; add `import { load } from 'js-yaml'` which is a project dep). Map each id → `units[].path` (string); the scan key is that `path` value exactly (unit paths are output_dir-relative and target IS the output dir). Unknown id or missing `units[]` manifest → error exit 1. Non-website lane + `--units` → error exit 1 with a clear message.
- `record` with selection: after mapping, verify each resolved key exists as a file under target (use `Bun.Glob` result or `existsSync`); missing → exit 1, write nothing.
- `check` with selection: resolve the same way; `compareLane` already iterates only recorded pages, so no compare changes needed — still validate the selection resolves (fail closed).
- Update the top-of-file usage comment line to show the optional `[--units <id>[,<id>...]]`.

## 5. Do-not, reasons and exceptions

- Do not edit the test file — a red or wrong planned test is a mismatch returned to me.
- Do not change `compareLane` semantics — compare covers recorded pages only, already correct.
- Do not add `path` fuzzy matching, glob selections or spec-path lookups — manifest `units[].path` joined to the target is the one binding.
- Do not swallow errors — invalid selection exits non-zero with a message, matching the file's `throw new Error(...)`/`process.exit` style.
- Exceptions: a revised brief from me authorizing a different interface.

## 6. Ordered steps

1. Read the script and test file.
2. Implement ~30 lines: parse flag, resolve via manifest, thread `selection` into `recordLane`.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree, then run the targeted test (section 7). Iterate until green.
4. `bun run hooks:typecheck` — keep types strict.

Advisory size: 1 file, under ~15 turns.

## 7. Commands

- `akrogon run-check --name 'review-selection-tests' -- bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts`
- `akrogon run-check --name 'typecheck' -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All 3 tests green through `akrogon run-check` and typecheck clean (or only pre-existing errors you did not touch). Commit only `check-review-edit.ts` on your detached HEAD with message `feat(unit-inventory-reconcile): review selection for check-review-edit`, return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

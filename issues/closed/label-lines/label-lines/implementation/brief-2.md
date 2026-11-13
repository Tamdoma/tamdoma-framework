# Brief 2 (U2): stub header captures carry label_lines

## 1. Goal
Plan D6, stub side: deterministic stub captures carry `label_lines: []` in both header shapes (brief criterion 6).

## 2. Acceptance criteria
1. `PHONE_HEADER_STUB` in `.claude/skills/_shared/libraries/satellite-site-capture.ts` gains `label_lines: []` after `clip_ancestors`.
2. `STUB_STATE_MEASURE.header` gains `label_lines: []` after `broken_labels`.
3. Planned test `stub capture adds state entries: filenames, heights, page placement` in `satellite-site-capture.test.ts` passes. It is already committed and expects these values.

## 3. Read-first
- `satellite-site-capture.ts` lines 300–345.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list
Two one-line insertions in `satellite-site-capture.ts`. Owned path: that file only. No prerequisite, no shared resource.

## 5. Do-not
- Do not edit tests. A red planned test after the change is a mismatch to return. Reason: tests are locked. Exception: a brief revised by A.
- Do not touch other files. Reason: other units own them.
Restated: no test edits (mismatch instead, unless A revises the brief); only the owned file.

## 6. Steps
1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Make the two insertions (criteria 1, 2).
3. Run section 7 (criterion 3). Commit `feat(capture): stub header captures carry label_lines (label-lines D6)`. No co-author line.
Advisory size: 1 file, under 5 turns.

## 7. Commands
`akrogon run-check --name u2-capture -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
The `measurementIdentity` test in that file may change expectation only if it hashes source bytes. If it goes red, return a mismatch with output.

## 8. Report
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:

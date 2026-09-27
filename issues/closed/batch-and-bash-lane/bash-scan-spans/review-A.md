# Review A: bash-scan-spans

- Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Reviewed head: `595777c79` (branch `bash-scan-spans`, 4 files, +82/-43)
- Debate: off; no positions/rebuttals, judged diff against plan, design, brief.

## Verification evidence (all rerun by A in the worktree)

- C1 repro live: `classifySpecBashMutation("comm <(ls | sort) && ls .spec/x", "website", null)` returns `{"allowed":true}` — no throw (was `TypeError` at shellSeparators:786 on base).
- C2 live: nested `<(...)` plus `> .spec/workspaces/website/deliverables/x.md` returns `allowed:false` (`spec-bash-write`). Guarded-path scan bypass closed, matching the plan's edge note.
- C3 live: `cat .spec/x | python3 -c "import sys"` returns `spec-bash-write-unresolved`.
- `bun test --isolate` on new test file + browser-policy, browser-path-policy, integration-write-non-canonical, write-lane-reachability: 66 pass / 0 fail, suites unmodified.
- `bun run hooks:typecheck`: clean.
- `bun run hooks:verify`: exit 0 (typecheck, state-fixtures, selftest, parity, context-loading, mojibake, image-prop-wiring).
- Checksums: all 3 leaf entries in `checksums.json` hash-match the actual files (sha256 verified directly).

## Findings

- Fix: none.
- N1 (nit): plan D5 said regenerate checksums via the script as the last write; implementer instead did a surgical 3-entry update using the generator's exported `generateChecksum` because full regen would have committed 16 unrelated drifted entries. Deviation is disclosed in the report, all 3 entries hash-match, and no check enforces checksums. Reasonable call, better than full regen; noted only as a plan-ordering deviation.

## Walk-through notes

- D1: `splitShellSegmentsWithSpans` records `<(`/`>(` only as exact two-char sequences at depth 0 after the `$(` check, before depth>0 paren counting; `<<`/`>>`/`>&`/`<&`/spaced `< (` unaffected (`<<` still reaches the heredoc branch). `splitShellSegments` is a pure projection; both existing callers keep their inputs.
- D2: `shellSeparators` deleted; `hasPipeConnectedInterpreter` reads `spans[index-1].separator === '|'` — equivalent to the old separator-after-segment indexing, offset bugs gone by construction. Sub-split boundaries get `&`/`\n` via `segment[index]` or inherit the parent separator; `|` can never be recorded there (isInterpreterSeparator matches only `\n`/single `&`), so D2's "introduced boundaries are other" holds.
- D3: no try/catch, no early return, no allow-list change. Unterminated-substitution tail-drop limitation is pre-existing and disclosed.
- AREA.md: `.claude/hooks/AREA.md` names 13 paths; all exist. No AREA.md in the diff. No doc page references the splitter internals — one line: no documented behavior changed.
- Tests are real classifier invocations with real command strings, negative case included; no mocks of the unit under test, no prose assertions.

## Verdict

`ready`

## Merge pass (2026-09-26)

- Rebase target: `origin/main` at `40060968021119c6f31517abff58f6466a889c11`; prior reviewed head `595777c79` rebased clean to `932c15756` (range-diff identical, no conflicts). AKROGON_BASE refreshed post-rebase to `400609680`.
- Checks rerun in worktree after rebase, all green:
  - `bun run hooks:parity`: 17 pass / 0 fail
  - `bun run contracts:verify`: `contracts: ok` (pre-existing warns in test-audit-backlink-portfolio only)
  - `test` (parity + contracts): ok; `test_changed` with AKROGON_BASE: ok
  - `bun run hooks:selftest`: 1737 pass / 0 fail across 113 files
- Nit N1 turned into a learnings entry: `learnings/LESSONS.md` + `learnings/history/2026-09-26-surgical-checksum-on-drifted-base.md` in the registered checkout, left uncommitted for the operator.

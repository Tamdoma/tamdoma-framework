# Review A: selftest-shell-runtime

- Base: `1f6f24744343354a872e1c0b570858b5bb3a384c`
- Reviewed head: `ef6e45b142a66d7ea1231cb4d70450392c5a0ec8`
- Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected.

## Diff

One line: `write-lane-reachability.test.ts` :963 `});` → `}, { timeout: 120000 });` on the "spawned Bash hook allows canonical..." test. Spawn loop, command list, and assertions byte-identical. Matches plan D2 and the sibling spawned-hook test at :690 which carries the same option for the same reason.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"`: pass, 3324.64ms, 45 expect() calls.
- `AKROGON_BASE=1f6f247... bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok; only pre-existing `outputs_written` warnings in test-audit-backlink-portfolio (present at base, unrelated).
- Report claims full `bun run hooks:selftest` post-commit: 1440 pass, 0 fail. Not rerun; targeted test plus parity/contracts cover the one-line change.
- No AREA.md files in the diff; no index pointers affected.

## Acceptance criteria

1. Report states runtime-cost verdict with baseline "5s timeout" output and measured HEAD timing (3387.63ms pre-edit, 3296.87ms post-edit). Met.
2. Case passes in selftest; timeout justified by verdict. Met per report and targeted rerun.
3. Every command still gets its own spawned `spawnSync` invocation; loop untouched. Met.
4. parity + contracts exit 0. Met.

## Design exclusions

No global timeout change, no command batching, no other suites touched, no source changes (verdict was runtime cost, not product defect). All respected.

## Findings

None.

## Verdict

ready

## Merge evidence (2026-09-16)

- Rebase onto `origin/main` (`1f6f247`): no-op, already up to date. Head unchanged: `ef6e45b142a66d7ea1231cb4d70450392c5a0ec8`.
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok; pre-existing `outputs_written` warnings in test-audit-backlink-portfolio only.
- `test_changed` (AKROGON_BASE=1f6f247): parity 13/0, contracts ok.
- `bun run hooks:selftest`: 1440 pass, 0 fail, 8080 expect() calls, 37.76s.

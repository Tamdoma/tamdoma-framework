# Implementation brief: skill-response-cost-log

## 1. Goal

Give every skill dispatch a cost record, or prove the data is unavailable. Plan decisions D1–D9 in `../plan.md`. Two sequential units:

- `brief-1.md` — capture path (D1) + measurement harness (D9) + usability verdict (D2).
- `brief-2.md` — [only if usable] append path (D3–D5) + hook test (D6) + collector deletion (D7) + checksums (D8). Written after brief-1 returns, carrying the measured usage key paths and coverage label.

## 2. Acceptance criteria

1. Report shows captured `tool_response` JSON from ≥3 real forked dispatches (success, HALT, repeated handoff) with every key path and value type, and names the harness project and session.
2. If usable: workspace `dispatch-costs.jsonl` gets one line per dispatch with `tool_use_id`, handoff id, timestamp, skill, route, workspace, outcome, usage fields with path/unit/coverage; hook test asserts line shape for success, HALT, no-log, repeated handoff id, root-scoped → orchestrator file with `workspace: null`, and workspace derivation against a sentinel-divergent log path.
3. If not usable: report says so, no cost file written, capture flag remains.
4. `.claude/workflow/scripts/collect-analytics.sh` deleted; `grep -rn collect-analytics .claude package.json` empty.
5. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## 3. Read-first

`../plan.md` read-first list; `.claude/hooks/tests/posttool-skill.test.ts` is the pattern to copy; `ponytail.md`.

## 4. Change list

Per plan checklist rows 1–8. Owned surfaces: `posttool-skill.ts`, new `dispatch-costs.ts`, one new hook test, `collect-analytics.sh`, `checksums.json`.

## 5. Do-not

- No OpenTelemetry, no transcript parsing, no logger type changes (design exclusions).
- No `emit` for the payload — truncated at 260 chars.
- No `activeWorkspace()` for the cost-line workspace — derive from declared `log_path`.
- No zero-filled absent usage fields.
- No commits by workers; B commits.
- Issue artifacts (report, captures) only under the registered checkout leaf dir, never the worktree `issues/` tree.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

brief-1 then brief-2 (conditional). Checksums regenerate after the last hook edit lands.

## 7. Commands

Workers: `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` + `bun run hooks:parity && bun run contracts:verify`, plus the targeted changed test file named in each sub-brief. B runs `bun run hooks:selftest` and `bun run hooks:typecheck` at the end.

## 8. Done-when

All criteria verified or explicitly unverified, report filled, code committed on the leaf branch, clean worktree.

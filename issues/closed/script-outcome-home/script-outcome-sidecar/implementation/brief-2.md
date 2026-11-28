# Brief 2 — U2: hook consumers (completion, validate-log-route, pretool-skill)

## 1. Goal

Implement plan decisions D6, D8, D9 in the three hook files plus the two-field context change in `unit-outcomes.ts` (D5 tail). Make the red sidecar tests in `completion-result-notice.test.ts`, `validate-log-route.test.ts` and `pretool-skill.test.ts` pass without editing any test.

## 2. Numbered acceptance criteria

1. `skill-completion.ts` `isStaleLog(logPath, openedAt)`: when a sidecar exists for the log path (`sidecarPathFor` from log-facts.ts), the sidecar's `mtimeMs` is also compared against `openedAt` under the same 100 ms tolerance; EITHER file predating the dispatch open makes the log unproven (stale). Nothing else in the completion flow changes — `readLogFacts` with `contextFromHandoff` already inherits the id check from U1.
2. `validate-log-route.ts`: when `validSidecarFacts(filePath, context)` returns non-null, the body-facts parses (the draft schema pass and the context-bound pass) are skipped entirely and the write is allowed; route-entry file checks on the dispatch context stay. When it returns null or throws, today's full body-facts path runs unchanged.
3. `pretool-skill.ts` collision guard: replace the raw `extractFrontmatter` DONE check with `readLogFacts(resolvedLogPath, null)` — outcome DONE or PARTIAL counts as done; on ANY throw fall back to today's raw-frontmatter `status`/`result` check so legacy `status: partial`/`status: success` logs without parseable coverage still collide exactly as today.
4. `unit-outcomes.ts` `evaluateUnits` (~line 490): the hand-built context it passes to `readLogFacts`/`parseLogFacts` gains `handoff_id` populated from the same `handoff.id` it already computes as the attempt id — a two-field change only, no other behavior change in that file.
5. Targeted tests pass: `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "sidecar"` (3 tests), `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts -t "script-outcome-sidecar"` (the 4 new ones; the 2 negative controls already pass and must keep passing), `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t "sidecar"` (3 tests).
6. The full files pass: completion-result-notice, validate-log-route, pretool-skill test files green end to end.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` — `isStaleLog` (~line 1043-1049), stale gate (~283-297), the `readLogFacts` consumer (~369)
- `.claude/hooks/validation/validate-log-route.ts` — whole file (154 lines)
- `.claude/hooks/pretool/pretool-skill.ts` — collision guard (~382-430), `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES` (~51-52)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateUnits` (~490)
- `.claude/hooks/infrastructure/log-facts.ts` — the U1 surface you consume: `sidecarPathFor`, `validSidecarFacts`, `readLogFacts`, `contextFromHandoff`
- The sidecar test blocks in the three test files — they define the exact expected behavior
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/validation/validate-log-route.ts`
- `.claude/hooks/pretool/pretool-skill.ts`
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (the two-field context change ONLY)

Chunks that must land first: U1 (log-facts core) — already on the lane at your creation commit. Your worktree is created at the lane commit that includes U1's `sidecarPathFor`/`validSidecarFacts`/`readLogFacts` sidecar branch.

Interfaces you consume (already landed, do not reimplement):
- `sidecarPathFor(logPath: string): string`
- `validSidecarFacts(logPath: string, context: LogFactsContext | null): LogFacts | null` — null = no sidecar file; throws `UnresolvedLogFacts` when malformed or id-mismatched
- `readLogFacts(logPath, context)` — sidecar-aware
- `contextFromHandoff` — now carries `handoff_id`

Detail notes:
- D6: the same-handoff retry carries the same handoff id, so sidecar mtime is the only staleness signal — both files must be fresh.
- D8 (validate-log-route): the context for `validSidecarFacts` is the same context the file already builds/resolves for its body parse. Read how it derives context today and reuse exactly that. A THROW from `validSidecarFacts` (malformed/mismatched sidecar) means fall through to body parsing — do not crash the hook. The mismatch control test asserts the write is blocked `log-facts-unresolved` on fallthrough, exactly like no-sidecar.
- D9 (pretool): null context is correct — the guard runs before any dispatch exists.
- Tests you must NOT edit: the three test files are read-only for you. If a planned test is wrong or stays red once your implementation is correct, return a mismatch.

Worker worktree creation commit: fe4db3513f30698492a50a3aef63ff4967576374
Shared test resources: none — each test uses its own tmpdir root. Parallel unit: U3 (disjoint paths).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, for any reason — planned-test wrongness is a mismatch return. Exception: a revised brief from A.
- Do NOT touch log-facts.ts, batch-lane.ts, verify-network.ts or any writeLogFacts caller — other units own them. If the U1 interface you need is missing or wrong, return a mismatch with evidence.
- Do NOT change any agent-log behavior: no-sidecar flows must stay byte-identical (the full-file green runs pin this).
- Do NOT run `git stash` in any form — worktrees share one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's single returned commit.
- No scope widening: only the four files listed.

Restated: tests are read-only; other units' files are read-only; a needed interface missing is a mismatch, never a local fix.

## 6. Ordered steps

1. `unit-outcomes.ts`: add `handoff_id` to the hand-built context in `evaluateUnits`. Verify `bun run hooks:typecheck` delta for that file. (criterion 4)
2. `skill-completion.ts`: extend `isStaleLog` per D6. Run the completion sidecar tests. (criterion 1)
3. `validate-log-route.ts`: insert the sidecar skip per D8. Run the validate-log-route sidecar tests. (criterion 2)
4. `pretool-skill.ts`: rework the collision guard per D9. Run the pretool sidecar tests. (criterion 3)
5. Run all three full test files. (criterion 6)

Advisory size: 4 files, under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line:

- `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "sidecar"`
- `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts -t "script-outcome-sidecar"`
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t "sidecar"`
- `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts` (full)
- `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts` (full)
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` (full)
- `bun run hooks:typecheck` — no new errors in your owned files.

## 8. Done-when, evidence and report

Done when: the targeted sidecar tests pass, the three full files pass, work committed as ONE commit on the worker worktree branch. No test file is touched, so no `Test-Change` trailer is needed.

Report with these four lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

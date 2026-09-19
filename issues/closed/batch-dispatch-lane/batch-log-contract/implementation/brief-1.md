# Brief 1: read acknowledgments (hook state + posttool-read + skill-completion)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-log-contract

## 1. Goal

Implement plan decisions D5, D6 and the posttool-read half of D7 for leaf `batch-log-contract`: a covering Read records a content-hash acknowledgment, and skill completion skips pending-log registration when the log's current hash equals the recorded acknowledgment.

## 2. Acceptance criteria

1. A Read satisfying the existing coverage rule records `read_acknowledgments[<normalizeRepoRelative path>] = sha256(content)` in hook state; a Read with `offset` > 1, a `limit` short of the frontmatter end, or an unreadable file records nothing.
2. `setPendingLogReadUnlessAcknowledged(logPath)` registers a pending entry when the file's current sha256 differs from the stored acknowledgment or no acknowledgment exists; registers nothing when equal; returns whether it registered. The hash check and the registration happen inside one `mutateHookStateStrict` call.
3. `recordSkillLog` in `skill-completion.ts` calls the new helper; the `pending-log` NOTICE emits only when an entry was registered; a suppressed registration emits an INFO `pending-log-acknowledged`.
4. `posttool-read.test.ts` proves criteria 1 and the recording side; `subagent-stop-completion.test.ts` proves completion-side behavior: identical bytes → no pending entry; changed bytes → entry; completion before any Read → entry, and a later covering Read still clears it; single-mutation proven by counting `.hook-state.json.tmp` `fs.writeFileSync` calls via `spyOn(fs, 'writeFileSync')` around an in-process `setPendingLogReadUnlessAcknowledged` call.
5. Fixture logs `.claude/hooks/tests/fixtures/batch-logs/{complete,partial,failed}.md` exist with frontmatter fields `skill`, `task`, `started`, `completed`, `status`, `result`, `written`, `failed`, `warnings` (status/result pairs: success/DONE, partial/PARTIAL, failed/FAILED), a `Route: whole-skill` line before `## Summary`, and `Coverage:` as the last non-empty line of the `## Summary` region (`complete` for complete/failed, `residue: <unit>` for partial). Each passes `readCoversLogFrontmatter` for a bounded read whose limit is computed from the fixture's actual frontmatter line count.
6. Acknowledgment recording never blocks, resets, or expires anything; posttool-read still exits 0 on all paths.

## 3. Read-first list

- `.claude/hooks/posttool/posttool-read.ts` — coverage rule at lines 34-57; `main()` currently runs unconditionally.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `setPendingLogRead` (line 378), `findMatchingPendingLogPath` (429), `crypto` already imported.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` (~line 120), `mutateHookStateStrict` (443), `persistHookStateUnlocked` writes `<state>.tmp` via `fs.writeFileSync`.
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-export list.
- `.claude/hooks/posttool/skill-completion.ts` — `recordSkillLog` at line 129-141.
- `.claude/hooks/tests/posttool-read.test.ts` and `.claude/hooks/tests/subagent-stop-completion.test.ts` — spawn/env conventions (`createTempProjectRoot`, `setTestSpecRoot`, `runPosttoolSync`).
- `.claude/workflow/templates/skill-log-template.md` lines 2-10 — field names.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `hook-state-core.ts`: add `read_acknowledgments?: Record<string, string>` to `HookStateData`.
- `hook-state-tracking.ts`: add `recordReadAcknowledgment(filePath: string, contentHash: string): void` (key `normalizeRepoRelative(filePath)`; skip the mutation when the stored hash already equals the new one) and `setPendingLogReadUnlessAcknowledged(logPath: string): boolean` (one `mutateHookStateStrict`: read current file bytes via `fs.readFileSync(resolveRepoPathField(logPath))`, sha256 them, compare to `state.read_acknowledgments?.[normalizeRepoRelative(logPath)]`, register the pending entry only on mismatch/absence/unreadable; return registered boolean).
- `hook-state.ts`: re-export both helpers; add a `read_acknowledgments` line to the doc comment.
- `posttool-read.ts`: export `readCoversLogFrontmatter`; read the file once and reuse the same `content` for coverage and hashing (N1); on a covering read record the acknowledgment (silent, no emit needed); keep the existing pending-clear and `pending-log-partial-read` INFO behavior; wrap `main()` in `if (require.main === module)`.
- `skill-completion.ts`: `recordSkillLog` uses `setPendingLogReadUnlessAcknowledged`; emit the NOTICE only when registered; emit `emit('INFO', 'pending-log-acknowledged', ...)` when suppressed.
- Tests and fixtures per criteria 4-5.

## 5. Do-not, reasons and exceptions

- Do not add TTL, reset, pruning, or enumeration of `read_acknowledgments` — the design forecloses them; the plan records the growth as an open limitation.
- Do not hash the tool response — the held disagreement resolved to hashing the disk bytes the hook reads (same source as the coverage rule).
- Do not change `setPendingLogRead`'s signature or other callers' behavior — only `recordSkillLog` switches to the new helper.
- Do not touch the generators or SKILL.md files — those are later briefs.
- Do not weaken or skip the existing posttool-read tests — they must still pass.
- A conflicting requirement, wrong interface, or scale problem is a mismatch: return it with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

Advisory size: about 6 files, under 30 turns.

1. Write the new test cases in `posttool-read.test.ts` (ack recorded on covering read; nothing on offset/limit-short/unreadable; unchanged-hash read does not rewrite state) and the three fixture logs; run `bun test --isolate ./.claude/hooks/tests/posttool-read.test.ts` — expect red.
2. Implement `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts`, `posttool-read.ts`, `skill-completion.ts`; rerun — expect green.
3. Add completion-side cases to `subagent-stop-completion.test.ts` (seed `read_acknowledgments` via `mutateHookStateStrict` in-process; drive completion through the existing `runPosttoolSync` spawn helper; spy-count `.tmp` writes for the single-mutation case); run `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — expect green.
4. Run the section-7 command.

## 7. Commands

```text
bun test --isolate ./.claude/hooks/tests/posttool-read.test.ts
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted outputs; fixtures on disk; no pending-log behavior regressions.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

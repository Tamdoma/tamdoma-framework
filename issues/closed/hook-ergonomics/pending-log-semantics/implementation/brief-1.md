# Sub-brief 1 — pending-log mechanics (D1, D2, D3, D6 partial)

## 1. Goal

Make the pending-log rule completion-aware: killed forks clear their state, in-flight forks are exempt, and `posttool-read` clears only on a frontmatter-covering read. Plan decisions D1, D2, D3.

## 2. Acceptance criteria

1. `reconcilePendingLogReads()` in `hook-state-tracking.ts` classifies each `pending_log_reads` entry: log file exists → reported; log missing + a live declared-output window covers the path → in-flight (kept, exempt); log missing + no live window → dead (deleted). Returns reported entries.
2. `pending-log-read.ts` calls reconcile before counting; warn/block apply to reported entries only; the `dispatchesIntoParallelPhase` early-return is preserved.
3. `posttool-skill.ts`: async receipt (`raw.tool_response.isAsync === true` or `status === 'async_launched'`) → `setPendingLogRead` silently, window kept open, gates/progression/halt-recording skipped. Terminal return → close declared-output window keyed by `normalizeRepoRelative(argsPath)`; resolve log path (printed `Log:` preferred, `handoff.outputs.log_path` fallback; if resolved missing but declared exists, use declared); log missing → killed: `clearPendingLogRead` for both candidate paths, skip gates/progression, one INFO emit; log exists → unchanged behavior.
4. `posttool-read.ts`: `ReadToolInput` gains `offset?: number; limit?: number`. On a pending-path match, read the file, compute frontmatter end line via `splitFrontmatter` (`fmEnd = frontmatter.split('\n').length + 2`); clear iff `offset <= 1` and (`limit` absent or `offset + limit - 1 >= fmEnd`). No frontmatter → only a full unbounded read clears. Unreadable file → no clear. Matching path but uncovered read → INFO `pending-log-partial-read`, entry kept.
5. New tests `pending-log-read.test.ts`, `posttool-read.test.ts`, `posttool-skill.test.ts`; `hook-state.test.ts` extended for reconcile. Red-then-green evidence for each behavior.

## 3. Read-first list

- `issues/open/hook-ergonomics/pending-log-semantics/plan.md` D1–D3, D6
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (window + pending APIs), `hook-state-core.ts` (`updateToolCallCount`, `PendingLogReadState`, `DeclaredOutputWindow`), `hook-state.ts` (facade export list)
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`
- `.claude/hooks/posttool/posttool-skill.ts`, `posttool-read.ts`, `posttool-agent.ts` (`isAsyncAgentLaunch`, `closeDetectedDeclaredOutputWindow` precedent)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`splitFrontmatter`), `infrastructure/paths.ts` (`normalizeRepoRelative`, `resolveRepoPathField` re-export)
- `.claude/hooks/tests/hook-state.test.ts` (workspace-scoped spawn pattern), `tests/harness/index.ts` (`resetHookState`), `tests/declared-output-window.test.ts` (window seeding + spawn pattern), `tests/spawn-gate.test.ts` (in-process rule invocation pattern)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `hook-state-tracking.ts`: add `reconcilePendingLogReads(now: number = Date.now()): PendingLogReadState[]`. Implementation: snapshot `readHookState(true)`; for each entry, `fs.existsSync(resolveRepoPathField(entry.path))` → reported; else `matchDeclaredOutputWindow(normalizeRepoRelative(entry.path), now)` → in-flight; else dead. Delete dead keys in one `mutateHookStateStrict` (delete `pending_log_reads` when emptied). Return reported entries. New imports: `fs`, `resolveRepoPathField` from `./paths`. Export through `hook-state.ts` facade.
- `pending-log-read.ts`: replace `getAllPendingLogReads()` with `reconcilePendingLogReads()`; keep `dispatchesIntoParallelPhase` early-return before `updateToolCallCount()`; warn/block filters unchanged but operate on reported entries.
- `posttool-skill.ts`: after `parseHandoff`, add async-receipt check on `hookData.raw` (same predicate shape as `posttool-agent.ts` `isAsyncAgentLaunch` — duplicate the ~6-line predicate locally, do not import from posttool-agent). Async → `setPendingLogRead(resolved log_path from handoff)` when present, `emit('NOTICE', 'agent-launch-deferred', ...)`, `drainAndExitAllow()`. Terminal → `closeDeclaredOutputWindow(normalizeRepoRelative(argsPath))` when `argsPath` non-empty; resolve log with declared-path fallback; missing → `clearPendingLogRead` on resolved + declared paths, `emit('INFO', 'pending-log-cleared-missing', ...)`, skip gates/progression; present → existing flow.
- `posttool-read.ts`: extend `ReadToolInput`; after `findMatchingPendingLogPath` match, read file via `resolveRepoPathField` + `fs.readFileSync`; coverage check per criterion 4; only then `clearPendingLogRead`.
- Tests: `pending-log-read.test.ts` invokes the rule's `run()` in-process with fabricated `NormalizedInvocation` (see `spawn-gate.test.ts` pattern) after seeding state via `writeHookState`/`setPendingLogRead` + `openDeclaredOutputWindow`; `posttool-read.test.ts` and `posttool-skill.test.ts` spawn hooks via `spawnSync` against a `createTempProjectRoot` fixture (see `pretool-skill.test.ts`/`declared-output-window.test.ts`); `hook-state.test.ts` gains a reconcile describe block.

## 5. Do-not, reasons and exceptions

- No changes to `hook-state-core.ts` (`updateToolCallCount` stays all-entries; accrued counts on in-flight entries are accepted limitation R2) — sibling-owned shared counter.
- No changes to `posttool-agent.ts` — Agent lane already defers async and closes windows; reconcile covers its stale entries.
- No new enforcement rule file — `rule-pipeline-order.test.ts` pins the list.
- No `Task` word in test files — scope tripwire.
- Never spawn hooks with the checkout as cwd — temp roots only (checkpoint-gate lesson).
- Mismatch → return evidence to B; exception is a revised brief from B.

Restated: sibling-owned files stay untouched, the rule list stays pinned, tests use temp roots, and scope conflicts come back as a mismatch, not a workaround.

## 6. Ordered steps

1. Write `pending-log-read.test.ts` + `hook-state.test.ts` reconcile tests first (red).
2. `hook-state-tracking.ts` reconcile + facade export; `pending-log-read.ts` rewire (green).
3. Write `posttool-skill.test.ts` (red): killed-run clears entry+window; async receipt sets entry + keeps window; normal completion sets entry.
4. `posttool-skill.ts` changes (green).
5. Write `posttool-read.test.ts` (red): full read clears; `limit` covering frontmatter clears; `limit`/`offset` excluding frontmatter keeps; no-frontmatter log needs full read; template frontmatter parses with `result`/`written`/`failed`/`warnings` keys (reads `.claude/workflow/templates/skill-log-template.md` — template edit lands in unit 2, so write this assertion against the target shape and expect it red until then; note in report).
6. `posttool-read.ts` changes (green except template assertion).

Advisory size: ~7 files, under 60 turns.

## 7. Commands

`AKROGON_BASE=98560a552554c4b1e9525dedce96a326aa27b787 bun run hooks:parity && bun run contracts:verify`
Plus targeted: `bun test --isolate .claude/hooks/tests/pending-log-read.test.ts .claude/hooks/tests/posttool-read.test.ts .claude/hooks/tests/posttool-skill.test.ts .claude/hooks/tests/hook-state.test.ts`

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted test output; red-then-green evidence shown for each new behavior; the template assertion may stay red until unit 2 — flag it explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

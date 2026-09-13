# Plan — pending-log-semantics (slot B, direct synthesis, debate off)

## Decisions

- **D1 — Completion means log on disk.** A run "reported completion" iff its log file exists. `pending-log-read.ts` calls a new `reconcilePendingLogReads()` in `hook-state-tracking.ts` before counting: entry log exists → reported (counts, warns, blocks); log missing + a live declared-output window covers the path → in-flight (kept, exempt from warn/block); log missing + no live window → dead (deleted). This is the A57 fallback the intake sanctions and the A87 exemption; it also self-heals stale entries for deleted logs on both lanes.
- **D2 — `posttool-skill.ts` terminal handling.** On every terminal (non-async) return: close the declared-output window keyed by `normalizeRepoRelative(argsPath)` — the Skill lane opens it in `pretool-skill` and never closes it today. Resolve the log path (printed `Log:` preferred, `handoff.outputs.log_path` fallback; if the resolved path is missing but the declared path exists, use the declared path). Log missing → killed run: `clearPendingLogRead` for both candidate paths, skip verification gates and progression, emit one INFO. Log exists → unchanged path (set pending, gates, progression). Async receipt (`raw.tool_response.isAsync === true` or `status === 'async_launched'`, same predicate shape as `posttool-agent.ts`) → `setPendingLogRead` silently, keep the window open, skip gates/progression/halt-recording. This preserves forced-read for completed background runs while making them exempt until the log lands.
- **D3 — `posttool-read.ts` clears only on frontmatter coverage.** Extend `ReadToolInput` with `offset?: number; limit?: number`. On a pending-path match, read the file and locate the frontmatter end line via `splitFrontmatter` (`fmEnd = frontmatter.split('\n').length + 2`). Clear iff `offset <= 1` and (`limit` absent or `offset + limit - 1 >= fmEnd`). No frontmatter → only a full unbounded read clears. Unreadable/missing file → no clear. Matching path but uncovered read → INFO `pending-log-partial-read`, entry kept.
- **D4 — DONE-log collision in `pretool-skill.ts`, not a rule.** After `validateResumeDispatch`, before declared-output dir creation: resolve `invocation.handoff.outputs.log_path` via `resolveRepoPathField`; if the file exists and frontmatter `result` ∈ {DONE, PARTIAL} or `status` ∈ {success, partial} → `emit('BLOCK', 'log-collision', ...)` + `exitBlock()`. Inline, not a new rule — `rule-pipeline-order.test.ts` pins the rule list. `status` check covers legacy logs; `result` covers the new template.
- **D5 — Template frontmatter.** `skill-log-template.md` gains flat keys `result: DONE | PARTIAL | FAILED`, `written: <n>`, `failed: <n>`, `warnings: <n>`; `status` stays because `validate-phase-sequence.ts` `DONE_LOG_STATUSES` consumes it and that hook is sibling-owned. Mirror the frontmatter contract in `.claude/skills/_shared/common-boilerplate.md` (it documents the same block) and the `posttool-skill` behavior line in `.claude/workflow/orchestrator/invoke-contract.md`.
- **D6 — Tests follow the per-module owner rule** (merged `remaining-module-tests` D2). New owners: `pending-log-read.test.ts` (reconcile: reported blocks, in-flight exempt, dead deleted), `posttool-read.test.ts` (offset/limit coverage matrix + template frontmatter parses with the `result` block), `posttool-skill.test.ts` (killed clears entry+window, async receipt sets entry + keeps window, normal completion unchanged). Extend `pretool-skill.test.ts` (collision block, no dir creation) and `hook-state.test.ts` (reconcile helper). No `Task` vocabulary — the scope tripwire scans test files.
- **D7 — Regenerate `.claude/hooks/checksums.json` after rebase**, not before (recorded lesson).

## Read first

1. `issues/open/hook-ergonomics/pending-log-semantics/{brief,design}.md`
2. `issues/chart/skill-lane-rebuild/INTAKE.md` — F24 (killed fork wedge), F36 items 4/9, A57/A78/A84/A87
3. `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state-core.ts` (`updateToolCallCount`, `DeclaredOutputWindow`)
4. `.claude/hooks/posttool/{posttool-skill,posttool-read,posttool-agent}.ts` — `posttool-agent` is the async/window-close precedent
5. `.claude/hooks/pretool/{pretool-skill,declared-output-window}.ts`, `.claude/hooks/infrastructure/frontmatter-utils.ts`, `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`)
6. `.claude/hooks/validation/validate-phase-sequence.ts` (`DONE_LOG_STATUSES`, `extractSharedFrontmatter` usage)
7. `.claude/hooks/tests/{pretool-skill.test.ts,hook-state.test.ts,declared-output-window.test.ts,harness/run-hook.ts,harness/index.ts}` — fixture patterns
8. `.claude/hooks/AREA.md`, `learnings/LESSONS.md`

## Required interfaces

- `reconcilePendingLogReads(now?: number): PendingLogReadState[]` — new, in `hook-state-tracking.ts`, exported through `hook-state.ts`. Snapshot state, classify each entry (exists via `resolveRepoPathField` + `fs.existsSync`; live window via `matchDeclaredOutputWindow(normalizeRepoRelative(entry.path), now)`), delete dead keys in one `mutateHookStateStrict`, return reported entries.
- `splitFrontmatter` / `extractFrontmatter` / `isFrontmatterError` from `infrastructure/frontmatter-utils.ts`.
- `resolveRepoPathField`, `normalizeRepoRelative` from `infrastructure/paths.ts`.
- `clearPendingLogRead`, `closeDeclaredOutputWindow`, `setPendingLogRead`, `matchDeclaredOutputWindow` from `infrastructure/hook-state.ts`.
- `emit`, `exitAllow`, `exitBlock` from `infrastructure/hook-logger.ts`.
- Test harness: `resetHookState()` from `tests/harness/index.ts`, `runCliHook`/`spawnSync` patterns from `pretool-skill.test.ts` and `declared-output-window.test.ts`.

## Ordered checklist

- [ ] `hook-state-tracking.ts`: add `reconcilePendingLogReads`; export via `hook-state.ts` facade.
- [ ] `pending-log-read.ts`: reconcile first, then existing parallel-phase early-return, then count/warn/block on reported entries only.
- [ ] `posttool-skill.ts`: async-receipt branch; terminal path closes window, resolves log with declared-path fallback, killed path clears entries + skips gates/progression.
- [ ] `posttool-read.ts`: offset/limit coverage check before `clearPendingLogRead`.
- [ ] `pretool-skill.ts`: DONE-log collision block before output-dir creation.
- [ ] `skill-log-template.md` + `common-boilerplate.md` + `invoke-contract.md`: `result`/`written`/`failed`/`warnings` contract and updated `posttool-skill` description.
- [ ] Tests: `pending-log-read.test.ts`, `posttool-read.test.ts`, `posttool-skill.test.ts` (new); `pretool-skill.test.ts`, `hook-state.test.ts` (extend).
- [ ] `bun .claude/hooks/scripts/generate-checksums.ts` after rebase; `bun run hooks:verify` green.

## Acceptance criteria (from brief done-criteria)

1. Killed fork: pending entry and declared-output window cleared — covered by posttool-skill killed path (sync kill) and reconcile dead-entry deletion (background kill after window TTL).
2. `posttool-read` clears only when the Read covers the frontmatter; template carries the `result` block so a frontmatter read suffices.
3. `pretool-skill` rejects a handoff whose `log_path` holds a DONE log.
4. The four behaviors have tests in `.claude/hooks/tests/` under per-module owners; `hooks:verify` passes.

## Verification

- `bun test --isolate .claude/hooks/tests/pending-log-read.test.ts .claude/hooks/tests/posttool-read.test.ts .claude/hooks/tests/posttool-skill.test.ts .claude/hooks/tests/pretool-skill.test.ts .claude/hooks/tests/hook-state.test.ts`
- `bun run hooks:verify` (typecheck, selftest, parity, scans under root state guard).
- Concrete scenario: seed a pending entry for a nonexistent log with no window → run `pending-log-read` rule → entry deleted, no block. Seed entry + live window covering the path → exempt. Entry + log on disk → counts and blocks at threshold.

## Risks / open limitations

- **R1** A background fork killed mid-run keeps its pending entry until the declared-output window TTL (1h) expires; reconcile deletes it lazily at the next spawn. No wedge in between — the entry is exempt while the window is live.
- **R2** In-flight entries still accrue `tool_calls_since` (shared counter in `hook-state-core.ts`, outside leaf scope), so a long fork's log landing mid-flow can block immediately without the warn grace. Accepted: the log read is due and now costs only a frontmatter read.
- **R3** `status`/`result` duplication in log frontmatter is forced by the excluded phase-sequence hook; flagged for review.
- **R4** Agent lane async launches never create pending entries (existing deferral); unchanged — the leaf's wedge cases are Skill-lane.

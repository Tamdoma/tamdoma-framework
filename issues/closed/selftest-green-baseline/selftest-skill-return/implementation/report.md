# Leaf report - selftest-skill-return (verify-and-record)

## Verdict (copied verbatim from plan.md)

**Environment.** All three named cases pass at current HEAD (`1f6f24744`) on this worktree, both standalone and under the full suite: `bun run hooks:selftest` → 1440 pass, 0 fail; `bun run hooks:parity` → 13 pass; `bun run contracts:verify` → ok. The baseline report (`issues/seeds/8-...`) was captured on a different environment: consumer checkout `north-fork-radiance` at `d500d823`, WSL2 Ubuntu 26.04, bun 1.4.2. No product defect and no stale test: the lifecycle shape the tests assert is the one the source expresses at HEAD.

## Traced call paths (copied verbatim from plan.md)


All three cases enter `main()` in `.claude/hooks/posttool/posttool-skill.ts` and reach the cleanup inside the same hook call:

1. `readHookStdinJson` → `toolName === 'Skill'` → `captureSkillResponse` (env-gated no-op) → `getSkillByName(skillName)` resolves the fixture skill → `parseHandoff(argsPath)` reads the fixture handoff.
2. `:489` `closeSkillDeclaredOutputWindow(argsPath)` → `closeDeclaredOutputWindow(normalizeRepoRelative(argsPath))` — closes the window keyed `.spec/orchestrator/handoffs/...`.
3. `:491` `resolveSkillLogPath` — `Log:` regex misses; falls back to `handoff.outputs.log_path`.
4. `:492` `resolveExistingSkillLogPath` — neither candidate exists on disk → `null`.
5. `:493-498` killed-run branch: `clearKilledSkillRun` (`:440`) clears pending entries for both candidate paths and emits `pending-log-cleared-missing` INFO → `drainAndExitAllow` → exit 0.

Per-case divergence:

- **`posttool-skill.test.ts:113` (killed run)** — `tool_output` is a plain string; trace is exactly steps 1-5. Assertions match: window closed at :489, pending cleared at :497, INFO emitted.
- **`posttool-skill.test.ts:125` (async receipt)** — `tool_response` object is JSON-stringified into `toolOutput` by `hookStdinData` (`hook-logger.ts:150`); the `Log:` regex still misses, so the same steps 1-5 run. No async branch exists since `1865e8bd3` (decision B: every Skill return is terminal). `agent-launch-deferred` cannot be emitted — the string does not exist in the source.
- **`declared-output-window.test.ts:710` (async launch receipt)** — same path; handoff written at `HANDOFF_PATH`, window key `normalizePath(HANDOFF_PATH)` equals `normalizeRepoRelative(argsPath)`, so :489 closes it and :497 leaves `pending_log_reads` empty.

## Environment delta

- Baseline: consumer checkout `north-fork-radiance` at `d500d823`, WSL2 Ubuntu 26.04, bun 1.4.2.
- This run: framework worktree at HEAD `1f6f24744`, bun 1.4.0 (observed `bun test v1.4.0`).
- Likely baseline mechanism, stated as hypothesis only (D3): an early `drainAndExitAllow` before `:489` (unresolved fixture skill or unparseable handoff in that env) produces exactly the reported signature: window left open, pending entry kept, no INFO.

## Changed files and reasons

No code or test file changed (D1/D2: verdict is environment). Artifacts written: this report (registered checkout) plus the D4 lesson in the worktree (`learnings/LESSONS.md` line and `learnings/history/2026-09-16-cross-env-baseline-verdict.md`).
## Commands run with results

All run in worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selftest-skill-return`.

### 1. Targeted: posttool-skill.test.ts

```
$ bun test ././.claude/hooks/tests/posttool-skill.test.ts
bun test v1.4.0 (34cbb9a40)

.claude/hooks/tests/posttool-skill.test.ts:
(pass) killed run clears the pending entry and closes the declared-output window [21.74ms]
(pass) async receipt is processed as a terminal return [19.39ms]
(pass) normal completion sets the pending entry and closes the window [23.64ms]
(pass) residue completion skips verification and progression but still sets the pending entry [23.00ms]

 4 pass
 0 fail
 17 expect() calls
Ran 4 tests across 1 file. [102.00ms]
```

### 2. Targeted: declared-output-window.test.ts (tail)

```
$ bun test ././.claude/hooks/tests/declared-output-window.test.ts
(pass) Skill completion closes success, failure, HALT, and empty-output windows [89.38ms]
(pass) Skill async launch receipt is processed as a terminal return [20.06ms]

 24 pass
 0 fail
 81 expect() calls
Ran 24 tests across 1 file. [6.38s]
```

### 3. Full suite (tail)

```
$ bun run hooks:selftest
 1440 pass
 0 fail
 8080 expect() calls
Ran 1440 tests across 99 files. [37.46s]
```

### 4. Parity and contracts (tail)

```
$ AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity
 13 pass
 0 fail
 13 expect() calls
Ran 13 tests across 1 file. [558.00ms]

$ bun run contracts:verify
contracts: ok
```

(`contracts:verify` also emits pre-existing warnings about malformed `outputs_written` in `test-audit-backlink-portfolio` subroutine docs; final line is `contracts: ok`, exit 0.)

## Base and head

- Base: `1f6f24744343354a872e1c0b570858b5bb3a384c`
- Head: `2f47a8acfe045c5773d033ce9f0a1798b656236c` (lesson files only; no code change)
- Repair: `2f47a8acf` → `e28df1205510b3a3eb65fb52f6aa2c475df3bb50` — review-B F1: scoped the lesson claim from "all six reported failures" to the three traced cases in `learnings/LESSONS.md` and the history file. No code change; no checks rerun (doc-only diff).

## Known limitations (R1/R2 copied verbatim from plan.md)


- **R1** The baseline environment (WSL2, bun 1.4.2, consumer checkout) is not reproduced here, so the foreign-env mechanism stays a hypothesis. Accepted: the brief asks for a HEAD verdict and fix, and HEAD is green; chasing the foreign env is out of scope.
- **R2** If the same failures resurface on a supported environment later, the early-exit hypothesis (D3) is the first thing to check — a silent `drainAndExitAllow` before window close leaves exactly this signature.

# Plan — selftest-skill-return (slot B, direct synthesis, debate off)

## Verdict

**Environment.** All three named cases pass at current HEAD (`1f6f24744`) on this worktree, both standalone and under the full suite: `bun run hooks:selftest` → 1440 pass, 0 fail; `bun run hooks:parity` → 13 pass; `bun run contracts:verify` → ok. The baseline report (`issues/seeds/8-...`) was captured on a different environment: consumer checkout `north-fork-radiance` at `d500d823`, WSL2 Ubuntu 26.04, bun 1.4.2. No product defect and no stale test: the lifecycle shape the tests assert is the one the source expresses at HEAD.

## Traced call paths (done-criterion 1)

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

## Decisions

- **D1 — No code change.** The verdict is environment; the brief's "fix where the verdict names" resolves to no edit. Product-defect scope (`posttool-skill.ts` lifecycle lines) is not entered.
- **D2 — No test change.** The tests are not stale: they assert the current terminal-return lifecycle and pass. The async cases stay as terminal-return pins per decision B; nothing reintroduces deferral.
- **D3 — Report carries the evidence.** The leaf report records the verdict, the traced paths above, the baseline environment delta (WSL2, bun 1.4.2, consumer `d500d823` vs framework HEAD), and the observed green runs. Likely baseline mechanism, stated as hypothesis only: an early `drainAndExitAllow` before `:489` (unresolved fixture skill or unparseable handoff in that env) produces exactly the reported signature — window left open, pending entry kept, no INFO.
- **D4 — One reusable lesson.** Implementer appends one line to `learnings/LESSONS.md` plus `learnings/history/2026-09-16-cross-env-baseline-verdict.md`: a selftest baseline captured on a foreign environment needs a same-HEAD reproduction before classification — mechanism: all six reported failures were env-specific, and the traced path showed the asserted cleanup already runs in the same hook call.

## Read first

1. `issues/open/selftest-green-baseline/selftest-skill-return/{brief,design}.md`
2. `issues/seeds/8-hooks-selftest-has-6-failing-tests-on-a.md` — the baseline report and its environment
3. `.claude/hooks/posttool/posttool-skill.ts` — `main()` :466-523, `closeSkillDeclaredOutputWindow` :420, `clearKilledSkillRun` :440
4. `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` `tool_response` → `toolOutput` mapping :145-150
5. `.claude/hooks/tests/posttool-skill.test.ts` :113/:125, `.claude/hooks/tests/declared-output-window.test.ts` :710
6. `learnings/LESSONS.md` + `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifacts live in the registered checkout's issues tree

## Ordered checklist

- [ ] Re-run the three cases on the leaf worktree and capture output: `bun test ./.claude/hooks/tests/posttool-skill.test.ts` and `bun test ./.claude/hooks/tests/declared-output-window.test.ts` (note: `./` prefix required — bare path is a name filter).
- [ ] Run `bun run hooks:selftest` on the leaf worktree; confirm 0 fail.
- [ ] Run `bun run hooks:parity && bun run contracts:verify`; confirm exit 0.
- [ ] Write the leaf report: verdict `environment`, the three traced paths, the environment delta, and the per-case evidence.
- [ ] Append the D4 lesson (one LESSONS.md line + history file).

## Acceptance criteria (from brief done-criteria)

1. Leaf report contains the traced call path from each test entry to `posttool-skill.ts:420`/`:440` — satisfied by the traces above, restated in the report.
2. All three cases pass in `bun run hooks:selftest` on the leaf worktree with the verdict recorded — observed green at `1f6f24744`.
3. Product-defect negative test — not applicable; verdict is environment, so no new test is added and the existing :113-121/:125-135 assertions stand as the pins.
4. `bun run hooks:parity && bun run contracts:verify` exit 0 — observed.

## Verification

- `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/declared-output-window.test.ts`
- `bun run hooks:selftest`
- `bun run hooks:parity && bun run contracts:verify`

## Risks / open limitations

- **R1** The baseline environment (WSL2, bun 1.4.2, consumer checkout) is not reproduced here, so the foreign-env mechanism stays a hypothesis. Accepted: the brief asks for a HEAD verdict and fix, and HEAD is green; chasing the foreign env is out of scope.
- **R2** If the same failures resurface on a supported environment later, the early-exit hypothesis (D3) is the first thing to check — a silent `drainAndExitAllow` before window close leaves exactly this signature.

# Review A: skill-response-cost-log

Base: `1b033431059ad5a9fb4ff483c9bf68164ba5acec`
Reviewed head: `397d61ecf` (`skill-response-cost-log: env-gated tool_response capture, delete collect-analytics`)

## Scope reviewed

Diff base→head: `dispatch-costs.ts` (new, 33 lines), `posttool-skill.ts` (+3), `collect-analytics.sh` (deleted), `checksums.json` (regenerated), `learnings/LESSONS.md` +1 line, `learnings/history/2026-09-13-arguments-brace-form-not-substituted.md` (new). Debate off; no positions/rebuttal files expected. No AREA.md files in the diff.

## Verification evidence

- `bun run hooks:selftest` → 1329 pass, 0 fail (rerun by A).
- `bun run hooks:typecheck` → exit 0 (rerun by A).
- `AKROGON_BASE=1b03343… bun run hooks:parity` → 13 pass, 0 fail (rerun by A).
- `bun run contracts:verify` → `contracts: ok`, pre-existing warnings only (rerun by A).
- `grep -rn collect-analytics .claude package.json` → empty, exit 1 (rerun by A).
- All 201 entries in `checksums.json` re-hashed against the worktree: zero mismatches. Spot-checked 5 changed-hash entries (`hook-logger.ts`, `git-ops.ts`, `index.ts`, `browser-policy.ts`, `enforcement/engine.ts`) against base: all were already stale at base, confirming the report's claim that the extra diff is pre-existing staleness, not scope creep.
- Captures: all three JSON files contain exactly `{success: bool, commandName: str, status: str, agentId: str, result: str}` — no numeric token count at any depth. The `not usable` verdict is evidence-backed; skipping D3–D6 per D2 is correct.
- `captureSkillResponse` placement: after the `toolName !== 'Skill'` early-exit (`drainAndExitAllow(): never`), before skill-name extraction. Env gate and `tool_response` presence check inside the function — functionally identical to D1's call-site description.
- `emit('WARN', 'capture-failed', …)` matches `emit(level, code, message, meta?)`; `WARN` is a valid `LogLevel`. `resolveInRepo` is variadic and re-exported through `infrastructure/paths.ts`. `hookData.raw` is `Record<string, unknown>`.
- Lesson count check: 80 `cat` lines carry `${ARGUMENTS#/}` (lesson says 80 — exact); the 81st `ARGUMENTS#/` match is `replay-injection.sh`, a real shell script where the braced form expands normally, so it is correctly excluded from the affected count.

## Findings

### N1 (nit) — capture path has no runnable check

`captureSkillResponse` has three branches (flag, missing `tool_response`, write failure) and zero test coverage; the worker verified them manually (flag-unset, missing field, unwritable dir → WARN). Plan D6 scoped the hook test to the usable path only, so no criterion fails, but ponytail's "non-trivial logic leaves one runnable check" argues for a small test while the harness pattern is fresh. Not blocking.

## Verdict

`ready` — all five acceptance criteria verified with evidence; the `not usable` outcome is a planned terminal state (D2), not a shortfall. Report is complete: three real forked dispatches, key-path/type table, harness path, session ids, coverage reasoning, and honest harness findings (F1–F7) including two real framework defects surfaced for follow-up.

## Merge evidence (slot A)

- Rebase onto `origin/main` `b170f9088` clean, no conflicts; head `014c1ae2c`.
- `AKROGON_BASE` refreshed to `b170f90881b81d31432129a07bcaeb6ab930f0fb`.
- `hooks:parity` 13 pass / 0 fail; `contracts:verify` ok (pre-existing warnings); `test_changed` OK; `hooks:selftest` 1334 pass / 0 fail.

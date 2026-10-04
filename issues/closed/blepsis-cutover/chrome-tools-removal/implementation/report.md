# Implementation report: chrome-tools-removal

Base: `89714d0ae240fee67b54db5d9d0f5585e83a4a0a` (AKROGON_BASE)
Committed head: `fc6e5014e` — `chore(hooks): remove personal-browser/claude-in-chrome surface per leaf plan D1-D7` (cherry-picked worker commit `1ad5aecd`, unchanged)
Worker: 1 delegated unit (`brief-1.md`, worktree `-u1`, removed after landing). Full worker return folded in from `implementation/worker-report-u1.md`.

## Deviation recorded

Plan D2's rationale was wrong (verified by the worker executing the regex): `BROWSER_TOKEN_PATTERN` matches `claude-in-chrome` (`-chrome` is boundary-delimited), so deletion alone would classify it `blocked`, contradicting locked G4 (`claude-in-chrome` must be `unrelated`, with the classifier case plus fixture as the only allowed mentions). Resolved per worker-protocol: A authorized a minimal `IGNORED_BROWSER_SKILLS` set returning `UNRELATED_DECISION`. Exactly one code mention remains, which the done-criterion explicitly permits. No locked decision changed; the plan note is the correction.

## Changed files and reasons

- `.claude/settings.json` — deleted `mcp__claude-in-chrome__.*` PreToolUse matcher.
- `.claude/hooks/pretool/pretool-web-surface.ts` — deleted (existed only for that matcher).
- `.claude/hooks/infrastructure/browser-policy.ts` — removed `USER_BROWSER_SKILLS`, `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName`, `warned()` + `warned` decision variant, `'personal-browser-mcp'` violation kind, `'user-browser-tool'` allowance; added `IGNORED_BROWSER_SKILLS` (deviation above).
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — dropped `classifyBrowserToolName` import, `mcp__` branch, warned branch.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — Bash-only coverage; header comment updated; `tools: ['*']` kept.
- `.claude/hooks/tests/pretool-web-surface.test.ts` — deleted with its hook.
- `.claude/hooks/tests/{hook-syntax,browser-policy,browser-path-policy,variant-builder-no-browser}.test.ts` — removed entries/tests/cases for deleted behavior; all Bash-block cases kept.
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` — `claude-in-chrome` → `unrelated`, `chrome-cdp` → `blocked`.
- `.claude/hooks/tests/fixtures/browser-policy/hook-cases.json` — both names dropped from `allowedSkills`.
- `.claude/docs/browser-default.md` — deleted user-skill carve-out, proven-MCP warning bullet, chrome-cdp runtime paragraph; inserted the required one-liner (harness default tool, no stop/prompt/gate/marker); reworded the human-checkpoint bullet ("personal browser" → "operator's own browser") and the adjacent "user-tool carve-outs" line whose referent was deleted.
- `.claude/hooks/checksums.json` — regenerated last via `generate-checksums.ts` (254 entries).
- Doc checklist: `browser-default.md` is the only agent/human doc affected.

Not touched (owned by blepsis-link or excluded): `.claude/browser-core/`, all `issues/` and `learnings/` paths on the branch, blepsis rules/env, installed user skills.

## Done-criteria proof

1. **No route/allow/warn/instruct outside exclusions.** `grep -rn "claude-in-chrome|chrome-cdp|web-surface|web_surface|personal-browser-mcp|PERSONAL_BROWSER_MCP|classifyBrowserToolName" .claude/` (all code/doc extensions): only `IGNORED_BROWSER_SKILLS` in `browser-policy.ts:99` and the two `classifier-cases.json` entries (one is the required `claude-in-chrome` unrelated case; `chrome-cdp` is its blocked case required by criterion 2). `.spec/` does not exist in this checkout. PASS.
2. **No hook fires; classifier unrelated/blocked.** `bun run hooks:selftest` → 2037 pass / 0 fail / 12908 expects / 132 files (~89s wall). Worker probe: `classifyBrowserSkillName` → `claude-in-chrome` unrelated, `chrome-cdp` blocked(`browser-skill`), `browser-core` allowed, `browser-control` blocked. PASS.
3. **variant-builder-no-browser blocks Bash, no chrome branch.** Included in selftest; also `bun test --isolate ./.claude/hooks/tests/variant-builder-no-browser.test.ts` → 5 pass / 0 fail (worker). PASS.
4. **browser-default.md clean.** `grep -n "personal|chrome-cdp|claude-in-chrome" .claude/docs/browser-default.md` → no hits (exit 1). PASS.

## Checks (configured `checks` entries, all run, all blocking)

- `test`/`test_changed` resolved: `: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` → parity 17 pass / 0 fail (~1s); contracts: ok (pre-existing `test-audit-backlink-portfolio` warnings unchanged from base). PASS.
- `selftest`: see criterion 2. PASS.
- `bun run hooks:typecheck` → clean. PASS (supporting, not a configured check).
- `merge_checks` (`framework:verify`): not run — merge-only per protocol; no done-criterion names a whole run.

## Repair: check.fix (2026-10-04)

Trigger: merge's `bun run framework:verify` exited 2 — B handed F3 (root deps absent → `markdown-it` unresolved in 6 checks) and F4 (EmDash cold-install cascade) to A. Repair head unchanged at `31d8603b9`; no code edits — the leaf diff had no plausible cause.

Action: `bun install` (599 packages, 0.4s) in the leaf worktree. Root cause: worktree `node_modules` was absent, so every check that imports declared deps failed; the EmDash cold-install child suite inherited the same missing deps.

Rerun results (all after install, logs under `$TMPDIR/ctr-fix/`):

| Check | Before | After |
|---|---|---|
| `skills:typecheck` | TS2307 `markdown-it` | exit 0 |
| `test:render-satellite` | 6 pass / 19 fail | 145 pass / 0 fail (453s) |
| `test:renderer-colour` | package not found | PASS |
| `test:renderer-expectations` | package not found | PASS |
| `test:audit-satellite-network` | package not found | 14/0 |
| `test:satellite-content` | 1 fail / 1 error | 256/0 (19s) |
| `test:emdash-kit` (F4) | 115 pass / 1 fail, child 15 fail | 116/0 (6.6s) |
| `hooks:parity` | — | 17/0 |
| `contracts:verify` | — | ok (pre-existing warnings) |

Re-proven criteria after B's repair commits landed: criterion-1 grep → only `IGNORED_BROWSER_SKILLS` + fixtures (B's new registration test at `browser-hook-registration.test.ts` references the MCP names only as fixture input); criterion-4 doc grep → 0 hits. `hooks:selftest` green at 2045/0 on B's repaired head per `implementation/merge-evidence-B/`. Worktree clean; no commits made (environment-only fix).

## Known limitations

None. `.claude/browser-core/` README still names claude-in-chrome in history text — inside the done-criterion's own exclusion, deleted by blepsis-link.

## Unverified criteria

None.

# Report: pretool-skill-fail-closed

## Result

Done. `.claude/settings.json` `hooks.PreToolUse` `Skill` entry whose command runs `pretool-skill.ts` carries `"onFailure": "block"` with `"timeout": 8` unchanged. On Claude Code 2.1.295+ a pretool-skill timeout, start failure, non-0/2 exit or invalid output now blocks the Skill call instead of launching with no dispatch record (Tamdoma/tamdoma-framework#337).

- Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`
- Head: `f335ed68b1c35d1a9668cba5461c8b8e8dbd6e40`

## Changed files

- `.claude/hooks/tests/hook-runtime-overhead.test.ts` (`682e413f7`, plan.synthesis commit): new case `settings PreToolUse Skill hook fails closed on hook failure` asserting `onFailure === 'block'` and `timeout === 8` on the matching entry. `Test-Change` trailer carried.
- `.claude/settings.json` (`f335ed68b`): `"onFailure": "block"` added to the PreToolUse `Skill` hook entry beside `"timeout": 8`; no other entry touched.

## Refresh

`git fetch origin` (exit 0) + `git rebase origin/main` — already up to date on `70541b90a`; no move, no conflicts. Prior head `682e413f7`, post-refresh head unchanged before the product commit.

## Commands run

| Command | Head | Result |
|---------|------|--------|
| `akrogon run-check --name 'onfailure-key' -- bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` | `682e413f7` (test commit, before product) | `check onfailure-key: 1` — intended red: `Expected: "block", Received: undefined`; 5 pass / 1 fail. Log: `implementation/check-onfailure-key-1792590240212-3962006.log` |
| same command | `f335ed68b` | `check onfailure-key: 0` — 6 pass / 0 fail. Log: `implementation/check-onfailure-key-1792590294778-4029326.log` |
| `akrogon verify` | `f335ed68b` | `verify leaf f335ed68b1c35d1a9668cba5461c8b8e8dbd6e40: green`; `verify cheap: 0`. Log: `implementation/check-cheap-1792590332572-4032404.log` |
| `git diff 70541b90a..HEAD --stat` | `f335ed68b` | 2 files: `.claude/settings.json` +2/-1 (the one key), `hook-runtime-overhead.test.ts` +17 (the test). Diff hunk shows only `"onFailure": "block"` added under `"timeout": 8` |

One earlier `run-check` at `682e413f7` failed before test discovery with `Cannot find package 'js-yaml'` — worktree lacked `bun install`; resolved by the configured `setup` (`bun install --frozen-lockfile --backend=copyfile`), log `check-onfailure-key-1792590233473-3955020.log`.

## Done-criteria

1. **PreToolUse `Skill` entry for `pretool-skill.ts` carries `"onFailure": "block"`, `"timeout": 8` unchanged; blocks on hook timeout on 2.1.306.** Shown by `check onfailure-key: 0` on `f335ed68b` (key + timeout assertions green) and the charting proof in `readiness.yaml` `proofs`: control without the key timed out and the Skill launched; with `"onFailure": "block"` the host rejected the call (`is_error` "timed out; blocking because onFailure is block", `permission_decision` reject, source hook). Not re-run — the leaf has no model-call allowance; the grant covered charting only.
2. **Every other hook entry, `HOST_VERSION_FLOOR`, evidence classification unchanged.** `git diff 70541b90a..HEAD` touches exactly `.claude/settings.json` (one key) and the test file; `HOST_VERSION_FLOOR` (`effort-guard.ts:10`, `2.1.280`), `classifyEvidence`, `mismatchReason` and all `.claude/hooks/` TypeScript are untouched.

## Checks

- `checks.cheap` (`framework:verify:cheap` under install lock + `akrogon guard own-modules`): green via `akrogon verify` receipt (`verify cheap: 0`).
- `merge_checks.verify`: merge-stage only, not run here; brief names no whole run.

## Limitations / unverified

- Host blocking proven only for the timeout case on Claude Code 2.1.306 (charting proof, project-level settings). Crash and bad-exit cases rest on upstream documentation, not a run.
- Hosts 2.1.280–2.1.294 keep fail-open behavior; their handling of the unknown key is undocumented (design residual, accepted at charting).
- Until `denied-scan-single-pass` lands, a pretool-skill run overrunning 8 s in a long session blocks the Skill call loudly; intended behavior per the locked design.

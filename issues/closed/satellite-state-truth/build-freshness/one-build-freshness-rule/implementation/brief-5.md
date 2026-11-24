# Brief 5 — carry the nested halt code through the network-build failure (review round 2 F4)

Worktree: /home/ivan/.akrogon/worktrees/framework/one-build-freshness-rule-u2 (create commit: 57e91e46ab)

## 1. Goal

Review round 2 F4 (confirmed): `renderSites`'s comparison catch flattens `AuditHalt` to `error.message`, so the thrown `NETWORK_BUILD_FAILED` and the failed `network-build` phase-log entry read `check network-comparison failed: site-2:tokens route: re-enter network-build` — the underlying `BUILD_INPUTS_STALE` code is lost from both outputs (readiness alone keeps it). Carry the nested code through the same catch message.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-render-satellite/scripts/render-sites.ts` ~L1073–1079: the `catch (error)` building `networkBuildFailed.message` prefixes the thrown error's `.code` when present — `check network-comparison failed: <code>: <message>` for an `AuditHalt`-style error carrying a string `code`; plain `Error`s keep today's message unchanged.
2. `NETWORK_BUILD_FAILED` remains the outer `RenderNetworkHalt` code — do not change the thrown code.
3. The committed chain case asserts `BUILD_INPUTS_STALE` in both `error.message` and the failed phase-log `error`; with this change both pass.

## 3. Read-first list

- `render-sites.ts` ~L1040–1145 — the `runAudit` try/catch, `networkBuildFailed`, the phase-log write and the final `RenderNetworkHalt`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `AuditHalt` (carries `.code`); check whether `runAudit` can throw other code-carrying halts (their codes should also surface — a generic `.code` read covers them)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `render-sites.ts` only. In the catch: `const code = (error as { code?: unknown }).code;` then `message: 'check network-comparison failed: ' + (typeof code === 'string' && code.length > 0 ? code + ': ' : '') + (error as Error).message`. The blocked/fail non-throw leg above it (which already prints `halt_code`) is unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `NETWORK_BUILD_FAILED`, the phase-log schema, or readiness — only the message string gains the nested code.
- Do not touch the test file — assertions are already committed; a test that fails for a reason outside this repair returns a mismatch with evidence.
- Never run any `git stash` subcommand; WIP → commit then `git reset --soft 57e91e46ab` so one commit returns.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the catch and `AuditHalt`.
2. Edit per criterion 1.
3. Run the targeted commands; all green.

Advisory: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name 'u5-chain' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts`

## 8. Done-when, evidence and report

The chain case's code assertions pass (`BUILD_INPUTS_STALE` in thrown message and phase-log error); the other seven cases pass. Report the four fill-in lines plus the commit id you created.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

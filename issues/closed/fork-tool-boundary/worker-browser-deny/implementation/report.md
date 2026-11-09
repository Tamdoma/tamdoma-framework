# Implementation report: worker-browser-deny

Base (AKROGON_BASE): 5468ef7e2a28e215946b45bf2300dd1c35ae4d02
Committed head: bfcf2bbdde8489366d5d89617893def8edd168b8

Run mode: delegated, one wave of 3 workers (plan wave 1: U1 code, U2
browser-default.md, U3 orchestrator.md/README). Commits cherry-picked onto the
leaf lane in order; worker worktrees removed.

## Refresh

- Pre-wave refresh: `git fetch origin` clean, `git rebase origin/main` —
  already up to date. Base 5468ef7e2a, leaf test commit 53d39399d7 on top.

## Changed files and reasons

- `.claude/hooks/pretool/pretool-personal-browser.ts` (new, U1) — PreToolUse
  handler: strict parse via `readRequiredHookStdinJson`, exit 1 naming the
  fault on unparseable input / missing `tool_name` / missing `tool_input` /
  non-`PreToolUse` event (fail closed, `onFailure: "block"` stops the call);
  `agentId !== null` emits a `deny` decision whose
  `permissionDecisionReason` names `personal-browser-forbidden`, the tool,
  the `agent_id`, and `connectors/browser-automation` (blepsis); otherwise
  silent exit 0.
- `.claude/hooks/types/index.ts` (U1) — `permissionDecisionReason?: string`
  on `HookSpecificOutput` so the emitted JSON matches the p1b-proven shape.
- `.claude/hooks/infrastructure/hook-logger.ts` (U1) — same field on
  `writeHookSpecificOutput`'s payload type.
- `.claude/settings.json` (U1) — one new PreToolUse entry, matcher
  `^mcp__claude-in-chrome__.*$`, `onFailure: "block"`, timeout 5.
- `.claude/docs/browser-default.md` (U2) — harness-browser carve-out narrowed
  to the main session; runtime-enforcement list gains the subagent deny line.
- `.claude/workflow/orchestrator.md` (U3) — Browser Access: subagent deny is
  runtime-enforced; main-session Tier 4 is instruction-only.
- `.claude/hooks/README.md` (U3) — pretool tree line for the new handler.
- `.claude/hooks/tests/pretool-personal-browser.test.ts` (new, plan phase) —
  6 subprocess tests of the real handler (criteria 1–2).
- `.claude/hooks/tests/browser-hook-registration.test.ts` (rewritten, plan
  phase) — matcher-registration property (criterion 3 + `onFailure` half of
  criterion 2). `Test-Change:` trailer on its commit cites the brief.

## Worker results

- U1 `114bfa938e` → lane `e05ea16816`: 6/6 handler tests, 2/2 registration
  tests, `hooks:typecheck` all green (`check u1-handler-tests`,
  `check u1-registration-tests`, `check u1-typecheck`, all exit 0; logs under
  this folder). No limitations, no unverified criteria.
- U2 `9bf93cb990` → lane `2a3d378178`: doc edits as planned; scan test 14/14,
  0 violations (`check u2-browser-default: 0`).
- U3 `0801e29d47` → lane `bfcf2bbdde`: doc edits as planned; scan test 14/14,
  0 violations after its own `bun install` (`check u3-browser-policy: 0`;
  an earlier red was missing `node_modules` in the fresh worktree, resolved
  by the worker itself — environment, not a leaf defect).

## Commands and proof results (all on head bfcf2bbdde unless noted)

- Criterion 1+2 proof:
  `bun test ./.claude/hooks/tests/pretool-personal-browser.test.ts` —
  6 pass, 0 fail.
  `check final-handler-tests: 0 .../check-final-handler-tests-1794178180084-342201.log`
  Covers: deny decision JSON naming `personal-browser-forbidden`, tool,
  agent_id, replacement; silent pass without/empty `agent_id`; four
  never-allow shapes for bad input.
- Criterion 2 tail + criterion 3 proof:
  `bun test ./.claude/hooks/tests/browser-hook-registration.test.ts` —
  2 pass, 0 fail.
  `check final-registration-tests: 0 .../check-final-registration-tests-1794178182148-343968.log`
  Exactly one PreToolUse entry selects every `mcp__claude-in-chrome__*` name
  (fixture names + synthetic future op), no non-Chrome name, `onFailure` is
  `block`.
- Criterion 4 proof:
  `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` —
  14 pass, 0 fail; `default-browser-policy: 0 violations across 3581 files
  scanned` on the leaf head.
  `check final-policy-scan: 0 .../check-final-policy-scan-1794178186089-344115.log`
  Doc text reviewed: carve-out names "main session", enforcement bullet names
  the `agent_id` deny and instruction-only main-session Tier 4;
  orchestrator.md says the same in one sentence.
- `akrogon verify` on committed head bfcf2bbdde:
  `verify leaf bfcf2bbdde8489366d5d89617893def8edd168b8: green` (all `checks`
  commands, fresh checkout).

Planning-phase red evidence (recorded in plan.md): handler-absent,
deny-unconditional, fail-open, zero/narrow/wide/duplicate matcher, and
missing-`onFailure` demos all red; logs cited beside each criterion.

## Grants / paid or live launches

No grant-covered operations this pass: all proofs are local `bun test` and
subprocess runs; no `claude -p` launches (count: 0 across grants[0..2], whose
operations were the completed charting proofs p1/p1b/p1c anyway).

## Known limitations

- Harness-side behavior (that subagent payloads carry `agent_id`, the main
  session's don't, `onFailure` blocks) is proven by charting runs p1, p1b,
  p1c on Claude Code 2.1.319, not re-run here — per the standing design, no
  re-run unless the matcher, handler contract, or Claude Code version
  contract changes. None changed.
- B's standing dissent (deny the main session too) is recorded in the design
  and intentionally not adopted.

## Unverified criteria

None. All four done-criteria are green on the committed head.

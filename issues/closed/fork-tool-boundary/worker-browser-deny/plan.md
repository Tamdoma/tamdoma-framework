# Plan: worker-browser-deny

Source issue: Tamdoma/tamdoma-framework#568 — framework-dispatched workers call
`mcp__claude-in-chrome__*` tools; nothing enforces the Tier-4 ban. A project
PreToolUse hook keyed on `agent_id` presence denies subagent calls while the
operator's main session keeps working.

## Read-first paths

- `.claude/settings.json` — hooks table; PreToolUse currently has Write/Edit/Skill/Read/Bash matchers only.
- `.claude/hooks/infrastructure/hook-logger.ts` — `readRequiredHookStdinJson`, `emit`, `exitAllow`, `writeHookSpecificOutput` (extend payload with `permissionDecisionReason`).
- `.claude/hooks/types/index.ts` — `HookStdinData`, `HookSpecificOutput`, `HookOutput`.
- `.claude/hooks/tests/browser-policy-hooks.test.ts` — `spawnSync('bun', [hookPath], {input: ...})` idiom for driving a hook as a subprocess.
- `.claude/hooks/tests/fixtures/browser-policy/native-browser-tools.json` — `["mcp__claude-in-chrome__read_page","mcp__claude-in-chrome__navigate"]`.
- `.claude/docs/browser-default.md` — carve-out bullet and the PreToolUse runtime-enforcement list.
- `.claude/workflow/orchestrator.md` — "Browser Access" section (lines ~65-74).
- `.claude/hooks/infrastructure/default-browser-policy.ts` + `browser-policy.ts` — scanner that must report no new finding on the changed files.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/p1b/hook.ts` — proven deny JSON shape (`permissionDecisionReason`).

## Decisions

- **D1.** New handler `.claude/hooks/pretool/pretool-personal-browser.ts`. Contract:
  read stdin with `readRequiredHookStdinJson`; on `{ok:false}` print the parse
  error to stderr and exit non-zero (fail closed — never
  `readHookStdinJson`'s null-then-allow). Then require
  `raw.hook_event_name === 'PreToolUse'`; else print an error naming
  `PreToolUse` and exit non-zero. If `agentId` is non-null (a non-empty
  `agent_id` string; `hook-logger` already normalizes to `agentId: string | null`),
  emit the deny JSON and exit 0. Otherwise `exitAllow()` silently.
- **D2.** Deny payload is exactly the p1b-proven shape:
  `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"personal-browser-forbidden: <tool_name> called by agent <agent_id>; use connectors/browser-automation (blepsis)"}}`
  plus a `emit('BLOCK','personal-browser-forbidden', ...)` stderr line. The
  reason names the rule, the tool, the `agent_id`, and the replacement.
  `HookSpecificOutput`/`writeHookSpecificOutput` gain an optional
  `permissionDecisionReason` field so the emitted JSON matches the proven shape.
- **D3.** `.claude/settings.json` gains exactly one PreToolUse entry:
  `{ "matcher": "^mcp__claude-in-chrome__.*$", "hooks": [{"type":"command","command":"bun \"$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-personal-browser.ts\"","timeout":5,"onFailure":"block"}] }`,
  appended after the existing matchers. No other matcher changes.
- **D4.** The handler does not re-check the `mcp__claude-in-chrome__` prefix;
  the settings matcher guarantees it (upstream invariant). Deny keys solely on
  `agentId !== null` (i.e. non-empty `agent_id` string after hook-logger
  normalization).
- **D5.** No block-ledger write on this deny: ledger writes assume a repo cwd;
  the stderr `BLOCK` line plus the returned tool error carry the evidence.
- **D6.** Docs: `browser-default.md` harness-browser carve-out narrowed to the
  main session; its runtime-enforcement list gains the subagent deny;
  orchestrator.md Browser Access gains one sentence — the subagent deny is
  runtime-enforced, main-session Tier 4 remains instruction-only. The
  `.claude/hooks/README.md` pretool tree gains a `pretool-personal-browser.ts`
  line. Edit wording stays adjacent to negation markers
  ("forbidden"/"deny"/"limited to") so `classifyStaticBrowserText` stays quiet.
- **D7.** Open-for-the-plan question resolved: `.claude/settings.json` is not
  among the scanner's roots, and the doc edits carry negation context, so
  `scanDefaultBrowserPolicy` stays clean; verified by
  `default-browser-policy.test.ts` on the leaf head.
- **D8.** No model/live launches this pass: the readiness grants' `claude -p`
  runs were the charting proofs and are consumed; all proofs here are local
  subprocess tests. No credentials are named by the design; `akrogon status`
  shows no `Missing:` env names.

## Units and waves

Wave 1 (three independent units, disjoint owned paths, no shared live fixture):

- **U1 — hook + registration + tests.**
  Owns: `.claude/hooks/pretool/pretool-personal-browser.ts` (new),
  `.claude/hooks/types/index.ts` (add `permissionDecisionReason?: string` to
  `HookSpecificOutput`), `.claude/hooks/infrastructure/hook-logger.ts`
  (accept/forward the field in `writeHookSpecificOutput`),
  `.claude/settings.json`, plus the already-committed test files
  `.claude/hooks/tests/pretool-personal-browser.test.ts` and
  `.claude/hooks/tests/browser-hook-registration.test.ts`.
  Covers criteria 1, 2, 3.
- **U2 — `.claude/docs/browser-default.md`.**
  Narrow the harness-browser carve-out to the main session ("an interactive
  agent in its main session …"; subagents are denied at runtime); add the
  subagent deny to the "PreToolUse runtime enforcement is limited to …" list.
  Covers criterion 4 (half).
- **U3 — `.claude/workflow/orchestrator.md` + `.claude/hooks/README.md`.**
  Browser Access gains one sentence: the subagent deny is runtime-enforced;
  main-session Tier 4 remains instruction-only. README pretool tree gains the
  `pretool-personal-browser.ts` line. Covers criterion 4 (half).

No unit depends on another's output; all three may run in one wave.

## Done-criteria proofs

**Criterion 1** — subagent payload denied with named tool error; main session passes.
Observation: run the real handler binary under `bun` with literal hook payloads;
inspect exit status and stdout JSON. Command:
`bun test ./.claude/hooks/tests/pretool-personal-browser.test.ts`
(the two tests "a personal-browser call carrying agent_id …" and "the same
tool call without agent_id …"). Size: seconds. Rerun trigger: any change to
`.claude/hooks/pretool/pretool-personal-browser.ts` or `hook-logger.ts`;
input is the literal payload in the test; consumers replaying it are the Claude
Code hook protocol itself (shape proven live in p1/p1b). Red evidence at
planning: handler absent → all fail (`check red-c1-handler-missing: 1 ...
check-red-c1-handler-missing-1794177955772-173676.log`); deny-unconditional
stub violates "pass without agent_id" → that test fails
(`check red-c1-deny-unconditional-2: 1 ...176239/188080.log`); fail-open stub
fails the deny and all four never-allow cases
(`check red-c2-fail-open-2: 1 ...187865.log`).

**Criterion 2** — bad payload never allows; settings entry has `onFailure: "block"`.
Same test file, four "never yields an allow" tests (unparseable, missing
`tool_name`, missing `tool_input`, non-PreToolUse event); `onFailure: "block"`
asserted in `browser-hook-registration.test.ts`. Same command, size, trigger.
Red evidence: fail-open stub fails all four (`check red-c2-fail-open-2`),
deny-everything fails the reason-token check (`red-c1-deny-unconditional-2`),
and `onFailure` omission fails the registration test
(`check red-c3-no-onfailure: 1 ...203118.log`).

**Criterion 3** — exactly one PreToolUse entry matching all and only
`mcp__claude-in-chrome__*`. Command:
`bun test ./.claude/hooks/tests/browser-hook-registration.test.ts`.
Size: seconds. Rerun trigger: any edit to `.claude/settings.json` or the
fixture/tool-name lists. Red evidence: zero entries (`red-c3-zero-entries`),
too-narrow matcher (`red-c3-narrow-matcher`), over-wide matcher
(`red-c3-wide-matcher`), duplicate entries (`red-c3-dup-entries`), missing
`onFailure` (`red-c3-no-onfailure`).

**Criterion 4** — docs state the narrowed rule; scan stays clean.
Observation: `scanDefaultBrowserPolicy(process.cwd())` reports zero
violations on the leaf head. Command:
`bun test ./.claude/hooks/tests/default-browser-policy.test.ts`.
Size: seconds. Rerun trigger: any edit to `.claude/docs/browser-default.md`,
`.claude/workflow/orchestrator.md`, `.claude/hooks/README.md`, or the new
handler. Red evidence for the doc-text half is review (B reads the diff);
the scan half is proven by the existing green test re-run on the leaf head.
Baseline before changes: `check baseline-policy-scan: 0` (0 violations,
3579 files).

## Condition check (decision vs. criterion conditions)

- C1 "no agent_id → pass": D1's `agentId !== null` branch is the only gate; the
  pass case is the same payload minus one field, run in the same process
  invocation shape — shown red by the deny-unconditional stub.
- C2 "never allow": strict parse + event guard precede the agent branch; all
  reachable violations land in `assertNeverAllows` cases — shown red by the
  fail-open stub (and reason-token checks red under deny-everything).
- C3 "exactly one / only Chrome": pure function of settings.json — shown red by
  zero, narrow, wide, and duplicate matcher edits.
- C4 "no new finding": the changed files either are unscanned (settings.json)
  or carry negation context ("forbidden", "denied"); enforced by re-running
  the existing repo-scan test on the leaf head.

## Docs touched

- `.claude/docs/browser-default.md` — carve-out narrowed to main session; enforcement list gains the subagent deny.
- `.claude/workflow/orchestrator.md` — Browser Access: subagent deny is runtime-enforced; Tier 4 main-session remains instruction-only.
- `.claude/hooks/README.md` — pretool tree gains `pretool-personal-browser.ts` one-liner.

## Note for review

Brief/design say the deny is a tool error naming `personal-browser-forbidden`;
the emitted reason also carries the tool name, the caller `agent_id`, and the
`connectors/browser-automation` replacement, exactly as proven in p1b. B's
standing dissent (main-session pass-through) is recorded in the design and
intentionally not adopted.

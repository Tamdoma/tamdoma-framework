# Fail closed on hook failure

## Question

Q1. Should a pretool-skill hook that times out or fails block the Skill call instead of letting it launch without its dispatch record, and how is host support handled?

### Carries

- Locks: [scan-shape](scan-shape.md) taken (one pass per transcript).
- Correction by A (2026-10-21, merged map): `.claude/settings.json` is in scope; the brief's "TypeScript only" line meant "edit .ts, never .js". B and C re-judged with it.

## Findings

- better-than-training · https://code.claude.com/docs/en/hooks, sections Timeouts and "Block the action when a hook fails", read 2026-10-21 by A, B and C · a timed-out PreToolUse command hook does not block the call; `"onFailure": "block"` makes timeout, failure to start, exit other than 0 or 2, and invalid output block like exit 2; requires Claude Code v2.1.295+; async hooks cannot block (A,B,C).
- better-than-training · `.claude/settings.json` PreToolUse `Skill` entry: `"timeout": 8`, no `onFailure` (A,B,C). Local host `claude --version` 2.1.306 (A,C).
- better-than-training · `pretool-skill.ts` blocks on errors it catches; uncaught start-up or import failures and timeouts pass through (B5, C rebuttal, corrected from A's "only timeout").
- better-than-training · `HOST_VERSION_FLOOR` (`effort-guard.ts`) is 2.1.280 and also drives `classifyEvidence`, `mismatchReason` (`effort-evidence.ts`), `effort-preflight.ts`, fix lines in `pretool-skill.ts` and pinned tests; raising it reclassifies evidence from 2.1.280-2.1.294 sessions (B4, C).
- better-than-training · `runAdmission` reconciles before its host-version check, and the non-framework branch skips that check, so a floor inside the hook cannot protect a host the hook never gets through (B3).
- Not found: what a host below 2.1.295 does with the unknown `onFailure` key (A P6, C R3); no doc statement found.
- Proof, 2026-10-21, A (session 79bdccc2) under the approved [grant](../slots/grant-draft.md) · better-than-training · measured:
  - setup: throwaway project `<scratchpad>/onfailure-probe/` (marker `PROBE-denied-dispatch-scan`), project `.claude/settings.json` with one PreToolUse `Skill` command hook `touch "$CLAUDE_PROJECT_DIR/hook-started"; sleep 3`, `"timeout": 1`; one project skill `probe`.
  - command: `claude -p "Run the probe skill with the Skill tool, then stop" --model claude-haiku-5-5 --output-format stream-json --verbose --allowedTools=Skill < /dev/null`, identity: the operator's Claude Code login on this machine, version Claude Code 2.1.306.
  - attempt 0 (13:17:44Z): A's own argument error (`--allowedTools Skill "<prompt>"` swallowed the prompt), exited before any model call; used the control's one retry.
  - control (13:18:02Z, session 5e2e4bae): hook ran (`hook-started` created), timed out, and the Skill call was accepted: `tool_result` "Launching skill: probe", skill body loaded, model replied PROBE-SKILL-LOADED. Cost $0.0044.
  - block (13:18:16Z, session 3eb998ad): same entry plus `"onFailure": "block"`; hook ran, timed out, and the call was rejected: `tool_result` `is_error: true`, "PreToolUse:Skill hook error: [...]: timed out; blocking because onFailure is \"block\"", `permission_decision` `reject` / `source: hook`; skill body never loaded. Cost $0.0042.
  - cleanup: `rm -rf` of the probe folder and `~/.claude/projects/-tmp-claude-1000--home-ivan-Work-infra-tamdoma-framework-79bdccc2-9457-4997-8efb-da48005670ee-scratchpad-onfailure-probe`; `test ! -e` on both passed. Attempt 0 wrote no transcript.
  - limits: proves the timeout case only on 2.1.306 with a project-level settings file; does not prove crash or bad-exit cases (documented, not run), behavior on hosts below 2.1.295, or the repo's real `pretool-skill.ts` under a large transcript.

## Taken

A's pick under autopilot, 2026-10-21 (not operator words).

2a, settings only: add `"onFailure": "block"` to the pretool-skill PreToolUse `Skill` entry in `.claude/settings.json`, keep `"timeout": 8`, leave `HOST_VERSION_FLOOR` and all evidence classification unchanged. The outcome claim is narrowed to hosts at 2.1.295 or later (proven on 2.1.306). Hosts 2.1.280-2.1.294 keep today's fail-open behavior, a recorded residual and no regression; the hosts in use here run 2.1.306. Reason: it removes the whole silent-launch class (timeout, crash, bad exit) with one key, and B3/B4 show a floor raise both fails to protect and breaks evidence verdicts (A, B, C agree on settings-only over a global raise; C preferred a separate admission minimum, which B3 shows cannot run before the hook's own failure point).

Required proof before handoff (Take operation-proof rule, same key, location and value): on 2.1.306, a throwaway project whose `.claude/settings.json` PreToolUse `Skill` entry sleeps past its `timeout` with `"onFailure": "block"` has its Skill call blocked, and a control run without the key lets the Skill run. This launches model sessions, so it waits for the operator's grant approval ([slots/grant-draft.md](../slots/grant-draft.md)).

Rejected: 2a with a global floor raise (B4: reclassifies 2.1.280-2.1.294 evidence; B3: does not protect hosts that fail before the check). Separate admission minimum (C's preference; B3: unreachable when the hook itself fails). 2b raise the timeout (moves the threshold; past 10 s risks the stale-lock sweep). 2c in-process deadline (scan is synchronous; later stages still cross 8 s). 2d accept the fail-open (leaves #337's second expected behavior undone).

Order: no code dependency; both leaves run in parallel. Landing the settings leaf first makes a long session block loudly instead of losing records silently, which is the intended behavior, so no `blocked-by`.

Standing dissent: C would add a separate admission minimum for 2.1.295; A keeps the residual narrowed instead.

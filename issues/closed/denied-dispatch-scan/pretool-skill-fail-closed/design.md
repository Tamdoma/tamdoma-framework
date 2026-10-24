# Design: pretool-skill-fail-closed

## Binding decisions, verbatim

### Fail closed on hook failure (issues/chart/denied-dispatch-scan/forks/fail-closed.md)

A's pick under autopilot, 2026-10-21 (not operator words).

2a, settings only: add `"onFailure": "block"` to the pretool-skill PreToolUse `Skill` entry in `.claude/settings.json`, keep `"timeout": 8`, leave `HOST_VERSION_FLOOR` and all evidence classification unchanged. The outcome claim is narrowed to hosts at 2.1.295 or later (proven on 2.1.306). Hosts 2.1.280-2.1.294 keep today's fail-open behavior, a recorded residual and no regression; the hosts in use here run 2.1.306. Reason: it removes the whole silent-launch class (timeout, crash, bad exit) with one key, and B3/B4 show a floor raise both fails to protect and breaks evidence verdicts (A, B, C agree on settings-only over a global raise; C preferred a separate admission minimum, which B3 shows cannot run before the hook's own failure point).

Required proof before handoff (Take operation-proof rule, same key, location and value): on 2.1.306, a throwaway project whose `.claude/settings.json` PreToolUse `Skill` entry sleeps past its `timeout` with `"onFailure": "block"` has its Skill call blocked, and a control run without the key lets the Skill run. Done 2026-10-21 under the operator-approved grant; recorded in the fork's Findings and in this leaf's `readiness.yaml` `proofs`.

Rejected: 2a with a global floor raise (B4: reclassifies 2.1.280-2.1.294 evidence; B3: does not protect hosts that fail before the check). Separate admission minimum (C's preference; B3: unreachable when the hook itself fails). 2b raise the timeout (moves the threshold; past 10 s risks the stale-lock sweep). 2c in-process deadline (scan is synchronous; later stages still cross 8 s). 2d accept the fail-open (leaves #337's second expected behavior undone).

Order: no code dependency; both leaves run in parallel. Landing the settings leaf first makes a long session block loudly instead of losing records silently, which is the intended behavior, so no `blocked-by`.

Standing dissent: C would add a separate admission minimum for 2.1.295; A keeps the residual narrowed instead.

### Scan shape (issues/chart/denied-dispatch-scan/forks/scan-shape.md), carried as an exclusion

The one-pass reconcile in `hook-state-tracking.ts` belongs to leaf `denied-scan-single-pass`. This leaf changes no TypeScript under `.claude/hooks/infrastructure/` or `.claude/hooks/pretool/`.

### Chart Off route (issues/chart/denied-dispatch-scan/CHART.md), carried as exclusions

- Raising `HOST_VERSION_FLOOR` reclassifies evidence from 2.1.280-2.1.294 sessions and cannot protect a host the hook fails before checking. This leaf does not raise it.
- The other whole-transcript reads (`latestVersionStamp`, `findInlineInterval`, `sessionTranscriptEnded`) are unchanged. With this key, a future overrun blocks loudly and becomes new intake.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the product is one settings key whose host behavior was proven by a real call at charting. The leaf makes no model call and has no allowance for one: the grant in `readiness.yaml` covered only the charting proof and expired at handoff. Criterion 1 is proven by the charting proof for host behavior, plus the cheapest check that catches the key's removal. That check is a test that reads `.claude/settings.json`, finds the PreToolUse entry whose command runs `pretool-skill.ts`, and asserts `onFailure` is `block` and `timeout` is 8. Deleting the key is the deliberate break that turns it red. The test reads the real file and keeps no hand-copied list of entries. Criterion 2 is shown by the diff, which touches no other settings entry and no `.ts` file beyond the one test. No browser, live host run or machinery is needed.

## Leaf architecture

Owned surfaces:

- `.claude/settings.json`: the `hooks.PreToolUse` entry with `"matcher": "Skill"` whose command is `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-skill.ts"` gains `"onFailure": "block"` beside `"type"`, `"command"` and `"timeout": 8`. No other entry changes, including the PostToolUse and PostToolUseFailure `Skill` entries.
- One test in `.claude/hooks/tests/` for criterion 1. Open for the plan: add it beside the existing settings readers (`hook-syntax.test.ts` `testConfiguredHookScripts` parses the same file; `hook-runtime-overhead.test.ts` reads it as text) or in its own file.

Consumers of the changed state:

- The Claude Code host, which reads the key on 2.1.295+ (proven on 2.1.306). Hosts below 2.1.295 are a recorded residual: what they do with the unknown key is not documented, and the fork recorded the search that found nothing.
- `.claude/hooks/tests/hook-syntax.test.ts` `testConfiguredHookScripts` parses the file with a narrower type and reads only `type`, `command` and `args`. An extra key is ignored, so it needs no change.
- `.claude/hooks/infrastructure/effort-settings.ts` reads settings files for effort sources. It does not write `.claude/settings.json`. Open for the plan: confirm no code path rewrites the file and drops unknown keys.
- `admin-factory-update` replays `.claude/settings.json` into consumer repos (`.claude/skills/admin-factory-update/test/replay-consumer.ts`). The key travels with the file, and this leaf changes no replay code.

Residual stated, not owned: once this lands, a pretool-skill run that overruns 8 s blocks the Skill call loudly. Until `denied-scan-single-pass` lands, a very long session with many records can hit that block instead of silently losing a record. The fork accepts that as intended behavior.

Exclusions: `HOST_VERSION_FLOOR`, `classifyEvidence`, `mismatchReason`, `effort-preflight.ts` and the pinned version tests are unchanged. `hook-state-tracking.ts` belongs to `denied-scan-single-pass`.

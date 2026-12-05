# Design: trap-armed-evidence

## Binding decisions, verbatim

From issues/chart/satellite-truth/forks/satellite-truth.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q3 a. The preload appends one `{"event":"armed","at":...}` line at load when `SATELLITE_REPLAY_TRAP_LOG` is set and does not throw when it is unset; hit lines keep `{url, at}`. One parser in `satellite-replay-consumer.ts` returns armed count and hits and throws on any other line; `readTrapHits` returns its hits and keeps `[]` for an empty `trap_log_path`. `checkTrap` uses it: missing log `trap-not-armed`, malformed line `shape-invalid`, any hit `trap-hit`, zero armed `trap-not-armed`; its private parse is deleted. `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` (only when no stage error was recorded) and `record-homepage-chain.ts` refuse a run whose log has no armed line when `trap_preload_flag` is set, after the leaf confirms each spawns a trapped bun process on every path before its hit read and gives an armed line to any fake-flag test stub that reaches a hit read. This stops the mechanism on every trap-log reader, so the leaf retires the lesson for learnings/history/2026-09-29-missing-guard-evidence-must-fail.md. Rejected: b (proves setup, not loading), c (sessions never carry the preload). Standing dissent: B, throw at load when the log path is unset (A follows C: the armed line already fails the check, a throw adds a crash mode).
- Q4 a. Three standalone issues, parallel, no blocked-by: `provider-site-links` (#998, #999), `audit-ttl-default` (#990), `armed-fetch-trap` (#994). Rejected: b. Dissent: none.

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code." 2a: "Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes."

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: bun scripts started inside `claude -p` sessions of a live replay carry no preload and stay untrapped (recorded in the chart's Off route). Provider-site citations (#998, #999) and the TTL reader (#990) belong to the sibling issues.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- No proof runs a paid model or an outside call. Trap behavior is proven by spawning headless bun processes with the preload and a scratch log path; C's charting probe (2026-12-02, bun 1.4.5) showed a `BUN_OPTIONS=--preload` file runs in the parent, a child `bun`, `bun -e` and `bun test`.
- The missing-log checker case is the reported bug and shows red on the base first.
- The runner refusal is one exported function proven once with scratch logs, never by a full replay; the four runner call sites are read by the reviewing seat (the runners' reads sit inside unexported run functions). (A,C)
- Proofs that spawn bun processes live under `.claude/hooks/tests/`; `write-satellite-content/test/no-test-respawn.test.ts` refuses spawning `test` from skill and workflow test folders.
- The lesson retirement is in the same diff as the stop, per the lesson rule's Retire clause.

## Leaf architecture

Owned surfaces:

- `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (the parser, `readTrapHits`)
- `.claude/workflow/scripts/check-satellite-live-replay.ts` (`checkTrap`)
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts` (their trap reads)
- the `learnings/LESSONS.md` line naming learnings/history/2026-09-29-missing-guard-evidence-must-fail.md, and that history file (A,B)
- tests under `.claude/hooks/tests/` that cover the change, including `satellite-replay-consumer.test.ts` and the fake-flag stubs

Armed line. Written synchronously at preload load, before the fetch wrapper is installed, with `appendFileSync`, so a process that loaded the trap always leaves it even if it later crashes. No line and no throw when the variable is unset.

Parser. Each non-empty line is either `{event: "armed", at}` or `{url, at}`; anything else throws naming the line. `checkTrap` wraps the call and maps the throw to `shape-invalid`, the pattern the checker already uses. `readTrapHits` keeps its signature for its callers and returns `[]` for an empty `trap_log_path` (stub consumers).

Runners. Each runner's trap read currently calls `readTrapHits` after its bun spawns, inside an unexported run function (`runReplay`, `stageFinalChecks`, `stageFinal`, or inline in `main`). Each replaces that call with the one exported trap-read function in `satellite-replay-consumer.ts`, which takes the consumer and refuses when `trap_preload_flag` is set and no armed line exists. Open for the plan: confirm, per runner, that every path reaching the trap read with `trap_preload_flag` set has spawned at least one bun process with the preload (C confirmed all four spawn trapped bun processes in charting); a path that reaches the read without a spawn is named and left unrefused. `run-satellite-cadence-capture.ts` `stageFinal` runs after `materialize` failures (`assertNoReplaySeams`, `checkLogin`) that spawn nothing, so its armed refusal runs only when `state.stage_error` is undefined, beside its existing pass-only assertions (B, final check). (A,C; B dissent: one export per runner)

Fake-flag stubs. `phase-capture.test.ts` and `capture-failure-layouts.test.ts` (`--preload=nope`) and `capture-local-staging.test.ts` (`--preload=none`) set a flag with a real log path. Open for the plan: which of them reach a runner's trap read; those write an armed line into their log, the others stay unchanged.

Lesson. The mechanism named on the 2026-09-29 line is `checkTrap` passing on a missing log. After this leaf every trap-log reader refuses a log with no armed line, so the line is removed and the history file gains its `Applied` line.

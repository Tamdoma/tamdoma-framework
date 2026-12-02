# Brief: trap-armed-evidence

## What

The satellite replay fetch trap proves it loaded, and every reader of its log fails a run where it did not.

1. `workflow/scripts/lib/satellite-replay-fetch-trap.ts` appends one `{"event":"armed","at":...}` line to `SATELLITE_REPLAY_TRAP_LOG` when it loads with that variable set. Hit lines keep `{url, at}`. It does not throw when the variable is unset. (A,B,C: path)
2. One parser in `workflow/scripts/lib/satellite-replay-consumer.ts` returns the armed count and the hits, and throws on any other line. `readTrapHits` returns its hits and keeps `[]` for an empty `trap_log_path`.
3. `check-satellite-live-replay.ts` `checkTrap` uses that parser: a missing log fails `trap-not-armed`, a malformed line fails `shape-invalid`, any hit fails `trap-hit`, and a log with no armed line fails `trap-not-armed`. Its private parse is deleted.
4. One exported function in `satellite-replay-consumer.ts` returns the hits, or refuses when `trap_preload_flag` is set and the log holds no armed line. `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` and `record-homepage-chain.ts` call it at their existing trap read, so they refuse a run whose trap log has no armed line when `trap_preload_flag` is set; cadence capture does so only when no stage error was recorded. (A,C)
5. The lesson line for learnings/history/2026-09-29-missing-guard-evidence-must-fail.md retires.

Observable result: a live replay whose trap preload never loaded fails with `trap-not-armed` instead of printing `{"pass":true}`.

## Why

`checkTrap` returns pass when `trap.log` is absent, and the trap writes nothing until a paid call happens, so a trap that never loaded scores the same as a clean one (#994). The four runners read hits the same way and treat an empty or missing log as clean. Evidence that a guard ran has to exist before its contents can prove anything.

## Done-criteria

1. With `SATELLITE_REPLAY_TRAP_LOG` set, a bun process started with the trap preload, including a child bun process it starts, finds the armed line already in the log when its own script first reads it; a process started without the preload writes nothing. Proof: own test spawning headless bun processes. (A,C)
2. `checkTrap` fails `trap-not-armed` for a missing log and for an empty log, `shape-invalid` for a line that is neither an armed line nor a hit, `trap-hit` for any hit even with armed lines present, and passes a log holding armed lines and no hits. Proof: own tests at the checker, the missing-log case red on the base.
3. The exported trap-read function refuses a log with no armed line when `trap_preload_flag` is set, returns the hits when an armed line exists, and returns `[]` without refusing for an empty `trap_log_path`. Each of the four runners reads trap hits only through it, and `run-satellite-cadence-capture.ts` calls it only when no stage error was recorded, so an early stage failure reports that error. Proof: own test at the function, a case on the cadence-capture function its test already reaches, the existing stub-consumer tests unchanged, and the four call sites listed in the implementation report. (A,C; B asked for one export per runner, A took C: one function, fewer moving parts)
4. Test consumers that set a fake preload flag with a real log path (`hooks/tests/phase-capture.test.ts`, `hooks/tests/capture-local-staging.test.ts`, `hooks/tests/capture-failure-layouts.test.ts`) pass, writing an armed line where their run reaches a runner's trap read. Proof: those tests.
5. The passing checker fixture writes an armed line and still passes. Proof: the existing checker test.
6. The `learnings/LESSONS.md` line naming learnings/history/2026-09-29-missing-guard-evidence-must-fail.md is removed and that history file gains `Applied <date> by <file:line or commit>: <what stops it>` in the same diff. Proof: the diff.

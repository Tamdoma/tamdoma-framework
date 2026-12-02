# Missing guard evidence must fail, not pass

**Case.** live-replay's checker (`check-satellite-live-replay.ts`) verifies
zero paid API calls by scanning `<evidence>/trap.log`. The check returns
pass when the log file is absent — a state identical to "the trap was never
armed" (preload flag dropped, log path unset, consumer built without the
copy step).

**Evidence.** `checkTrap` reads `fs.existsSync(trapLog)` and returns `null`
(pass) on absence. A driver regression that never copied the trap preload
would produce no trap.log and the checker would still print
`{"pass":true}`; only the separate `api-key-in-env` surface scan partially
covers the gap. Recorded as review-A Nit N3, 2026-09-29.

**Learning.** When a check proves a guard ran cleanly, treat missing guard
evidence as a failure (or a distinct name), never as pass: absent evidence
is indistinguishable from a guard that never ran. Guarded-artifact checks
should assert the artifact exists, then assert its contents.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/994
Applied 2026-12-02 by .claude/workflow/scripts/check-satellite-live-replay.ts:444: checkTrap fails trap-not-armed on a missing or unarmed trap.log, and readTrapHitsArmed (.claude/workflow/scripts/lib/satellite-replay-consumer.ts:434) refuses unarmed evidence in every trap-log reader

# Review A: playback-pause-wait

Base: f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc. Reviewed head: ad7d46c9eae2c64b816c18340b38e5c774678221. Diff: 1 file, +44/−12 (`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` only). Reviewed blind against plan.md (incl. 2026-10-25 implementation notes), design.md, brief.md, report.md.

## Criterion check

1. **Cause named with instrumented evidence — met.** Six instrumented runs (`implementation/diag/run1-6.log`) reproduce the miss 5/5 and isolate the mechanism in run6: `scroll` events still firing across `TOGGLE_POINT_EXPR` + `click_xy` dispatch, click record `inToggle:false`, no `pause` event, `v.paused:false`. Probe attribution run returned `paused_persists:true`, `pause_persisted` — cause is in the test file, `.mjs` correctly untouched. Instrumentation fully reverted (no DIAG prints in head diff).
2. **Functional gate — met.** `suite-head` run-check exit 0, 7 pass, 39.99s (`check-suite-head-1792958247526-1822134.log`). Deliberate break (listener rebound to dead event in served copy) failed `click did not pause the video` in 70.56s inside the deadline (`diag/break.log`).
3. **Probe miss fix — N/A, honestly recorded.** Cause is not in `playback-probe.mjs` per c1 evidence; the criterion's branch condition is not met.
4. **Wall-time bound — met.** Median 98.597 → 39.219 = 0.398 ≤ 0.80 over 3 alternating pairs, `AKROGON_BASE` exported each run, loadavg + bun versions (child 1.4.3 / parent 1.4.4) recorded per run in report.md. First aborted attempt (run-check refusing the unregistered base worktree + missing `/usr/bin/time`) produced three invalid logs; correctly discarded, not counted.

## Design/exclusion check

- `pagePoll` default deadline stays 60s; the 2.5s windows bound only re-click attempts inside it, outer deadline semantics preserved. `retry < 2` bound kept — no new retry policy. Post-pause assertions (`ran`, `paused`, `resumed === false`, `__ioCalls` exit+entry) untouched. `measurePausePersist`, fixture page, `test:playback-probe` flags, `playback-lane.test.ts` pin — all untouched (diff is 1 file).
- Re-click gate `missed = no 'pause' event since click && v.paused === false` implements the design's witnessed-no-pause rule; pause-then-resumed exits to the floor poll, never re-clicks a resumed video. `evBase` captured post-click; a pause+play racing that read still resolves correctly since `paused === false` is also required.
- `hit:true` early-return skips the `ev` slice — witness only needed on misses; correct.
- Docs: no AREA.md in diff; the test's own stale wrapper comment was updated to describe `__ev`; no documented behavior elsewhere references the old wait structure.

## Nits

- N1: the `click` witness record writes `x`/`y`/`inToggle` fields the miss logic never reads (`missed` uses only `k` and `paused`), and the `playing`-phase poll returns `ev`/`paused` payload it never uses. Harmless diagnostic residue; would promote to a Fix only if a failure mode needed click coords the witness doesn't capture.

## Verdict

`ready`. No Fix findings; one Nit recorded above.

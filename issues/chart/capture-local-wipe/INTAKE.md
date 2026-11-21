# Intake: capture-local-wipe

## Scope

One leaf under issue area-facts-rerecord: capture-local.ts keeps its steps' output on a successful fresh run. Plus two steps on main: local-recording-tie-rerecord's blocked-by and grant N3.

## Provenance

- Operator: decision relayed by watch t1xw into door t1xr, 2026-11-20 (pasted into this session)
- Leaf blocker: issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md `## Operator blocker (second pass)`

## Source: operator relay t1xw 2026-11-20

Relayed by the watcher, not typed in this door:

```text
Watch: operator decision (delegated to the watch). local-recording-tie-rerecord failed again blocked@implement after grants[1] ran 7/7 sessions (8.17 USD, exit 0): capture-local.ts:669 wipes state.recording on a successful fresh run (from===1) after snap() (:213-214) and the review step (:506) already wrote snapshots/ and review/ into it, then writeRecording (:618) rewrites only session dirs, scripts.json, snapshots/hashes.json, meta.json. 15 replays fail ENOENT. Introduced by 6b3455b5a. Full mechanism: issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md 'Operator blocker (second pass)'. Decisions: (1) chart a driver-fix leaf so the success-path wipe keeps what the steps wrote (leaf picks the shape, e.g. wipe before S1, or stage snapshots/review in the evidence dir and copy at the end), with a free test that a fake successful fresh run keeps snapshots/ and review/, and check capture-stage-4-pitch.ts:224 and the other capture-*.ts drivers for the same wipe-after-write order; add the leaf to local-recording-tie-rerecord's blocked-by. (2) record grant N3: one more capture-local.ts --case local invocation from S1, at most 7 sessions, --evidence-root outside the run-check TMPDIR, effective once the driver-fix leaf merges, other stop_line terms unchanged. I checked capture-website.ts: it holds snapshots in run.snapshots and writes them after its own rm (:1137-1144), so repeats-move-to-verify's rewrite grant looks safe; please confirm in the chart. Hand the leaf to me.
```

## Agent findings

- Confirmed at main b130ccd36b: `snapshot()` (capture-local.ts:209-214) and `review()` (:506-509) write into `state.recording`, the committed folder; `capture()` removes it on fresh success (:669); `writeRecording` (:618-) rewrites only session folders, scripts.json, snapshots/hashes.json and meta.json. `runSlots` (capture-website.ts:573) takes `caseDir` but writes only outcomes and scripts.
- Side effect today: a failed fresh run has already replaced the `snapshots/s<n>/` and `review/` folders it reached in the checkout, so 6b3455b5a's "a failed run keeps the checkout's recordings" holds only for session folders.
- Driver survey: forks/driver-survey.md. Only capture-local.ts has the order.

## Source: operator relay t1xw 2026-11-20 (local re-record order)

Relayed by the watcher, not typed in this door:

```text
Watch: operator decision (delegated to the watch). local-recording-tie-rerecord failed blocked@check.repair: run 3 (N3, $8.45) is a complete committed capture and criteria 1-3 pass, but review-B F1 says S6 was captured at 9e68f093b, before e0ac81fba6 (repeats-move-to-verify, cross-page repeats moved to content-writing-verify) and 34ece4cae1 (Edit call per page fix) reached base, so local/recording replays an S6 the current website review lane forbids. A judged it a nit. Facts: review-pin-test (now in implement) re-records local/recording itself (capture-local.ts --case local, plan D9/W7) whenever the write-review-copy pin moves. Recording local now and again in review-pin-test would pay twice and both leaves would write local/recording. Decisions: (1) add review-pin-test to local-recording-tie-rerecord's blocked-by, so its one replacement capture runs on the final website lane and final pin; (2) record grant N4: one capture-local.ts --case local invocation from S1, at most 7 sessions, --evidence-root outside the run-check TMPDIR, effective once review-pin-test merges, other stop_line terms unchanged; (3) take local/recording out of review-pin-test's re-record set (D9/W7, its capture-local 0/2 bound), since local-recording-tie-rerecord's N4 capture covers it after the pin lands; amend review-pin-test's design/plan and tell its seat A (t2pc) through the leaf contract, not a typed answer. If you see a reason this ordering breaks a criterion, take the cheaper correct shape and tell me. After your steps on main, I move local-recording-tie-rerecord back to implement so it waits on review-pin-test.
```

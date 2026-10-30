# Review A: capture-settle-trace

Base: `be6bb957cf3881891699c27e267f612c89b69d20` (origin/main at refresh)
Reviewed head: `37a3263d573c5cbb693b703eefd9892b7b9eb0c7`

## Diff judged

One commit, one file: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (+77/-3). `unchanged-output.ts` untouched in the commit, satisfying the design exclusion and criterion 3.

Judged against plan decisions D1–D9, brief criteria 1–3, and the design's leaf architecture:

- D1/D6 helper + attachment order verified in the diff: `captureTrace()` records `goto start`, main-document vs other `request`, `requestfinished`, `requestfailed`, main-frame `framenavigated`, `load`, `page close`, and free `mark`; the chained case gained a spy that only attaches, and the doc-load case calls `trace.attach(page)` before its `/previous` goto wrapper — the break-run trace shows `goto start /previous` then `goto start /` per width in chronological order.
- D3 mechanism verified live: `expect(record?.sha256, trace.render())` prints the trace only on failure; the same expect line still names `Expected: <digest>` / `Received: undefined`.
- D5 post-close drop verified in `capture-trace-break`: both traces end `+Nms page close` then `+Nms captureSite returned`.
- Listener ordering matches the design: `context.on("page")` registers before `captureRoute`'s listeners on the same emitter; `captureRoute`'s `finally` removes only its own, so `page close` at `context.close()` is still observed.
- Test-Change trailer present, one line, cites the changed path.

## Evidence

- `check capture-trace-green-head: 0` on the reviewed head — both cases pass, zero `capture trace` lines (criteria 1-restored and 2).
- `check capture-trace-break: 1` — deliberate break run, both failures show the ordered timestamped trace ending page close → captureSite return (criterion 1-first-half).
- `check capture-trace-break-before: 1` — pre-change red for the missing behavior.
- `akrogon verify` on `37a3263d57`: green receipt.
- `frozen` path in state matches `git rev-parse HEAD:<test file>` (`580f142d…`); trailer check on the touching commit passes.
- Docs: none changed; no documented behavior changed — the diff is test-internal, so no doc page to correct. No AREA.md in the diff.

## Findings

### Nits

- N1 — `captureTrace()` stamps `t0` at construction (before the server is created) while the header says "ms from listener attach", so the first event offset includes unrelated setup time (observed +21–30ms under the break). Deferred: all inter-event spacing — the actual diagnostic quantity for #495 — is exact, and nothing reads the absolute offset. Promoted to a Fix if a consumer ever compares the first offset against a wall clock.
- N2 — `mark("captureSite returned")` only runs when `captureSite` resolves, so a settle-timeout rejection failure carries no trace. Deferred: the brief limits the trace to missing-digest failures, and a timeout failure already names route, width and unfinished URLs. Promoted if #495's follow-up chart decides a settle-bound red also needs the visit order.

No Fixes. Both nits stay below the fix bar: each has an already-recorded acceptable consequence bound, and neither blocks a done-criterion.

## Verdict

`nits`

Recorded lesson (left uncommitted for the operator in the registered checkout): `learnings/LESSONS.md` + `learnings/history/2026-10-30-expect-message-failure-only.md` — bun:test `expect(actual, message)` prints on failure only; reusable for flake diagnostics.

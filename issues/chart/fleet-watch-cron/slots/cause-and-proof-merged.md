# cause-and-proof, merged notes (A, B), 2026-10-19

Sources: B [cause-and-proof-B.md](cause-and-proof-B.md); A's notes are this file's (A) lines.

## Q1 reproduce first or move helpers now

- Reproduce as shipped first, on current main with the current wrangler pin and installer settings, before locking the leaf's change (A,B). Reason: our own 2026-10-02 run on `b90986a18` had the same named exports (`git show b90986a18:...worker.ts` exports `WatchEnv`, `buildSend`, `runWatch`, default) and the cron fired, first invocation after 16 min (`emdash-health-run/implementation/evidence/v2/commands.txt`, criterion 4 and 5) (A,B). Cost: one disposable deploy, up to 60 min observation, cleanup (A,B).
- If baseline fails: change only the export packaging (default-only `worker.ts`, helpers in a module, as consumer patch `d46ea444d`) and repeat with the same date, flags, bindings; revert once on the same fixture if the comparison stays ambiguous (B). A agrees on the comparison, holds the single-revert optional.
- If baseline passes: no export change is justified by #300; the next step is the reporter's effective deployment details (B Q3). A: the chart then records "not reproduced" and asks the reporter rather than shipping a speculative change.
- Rejected: copy the reporter's patch now, since a redeploy also changes propagation and version, so success after it proves nothing about exports (A,B); dismiss the report on old evidence alone (B); infer from docs or local tests (B).
- Evidence: Cloudflare scheduled handler and cron trigger docs say nothing about plain function exports suppressing cron; named entrypoints are classes (B, F4 Varda RPC post and named-entrypoint docs). Installer stamps today's UTC compatibility date and `nodejs_compat` (`run-watch-install.ts` `renderWatchConfig`, `main`), so date drift between 10-02 and the consumer deploy is a live difference (A,B).
- Pitfalls: registered cron is not executed cron, removed by observing a real invocation after the 15 min propagation window inside the 60 min budget (A,B). The installer hard-codes Worker name `emdash-fleet-watch`, so the proof needs an account where that name is disposable, or an explicit existing-target contract (B); A adds that reading `.env` names is denied to A, so the existence read of that Worker runs inside the granted probe.

## Q2 done proof

- Existing installer poll on the leaf head plus one fresh queued alert moved to `_alerts/sent/` with `ok:true` and a message id by a cron tick, on an exclusive fixture with no manual invocation in the window (A). Reason: with `workers_dev: false` and no routes (`renderWatchConfig`), a scheduled event is the only way the script is invoked, so the script-name and time-window count is already scheduled-only in practice; provider acceptance is the bar `run-alert-test.ts` already uses.
- Stronger attribution: scheduled event type and deployment version from invocation logs, plus inbox receipt correlated by alert id (B). Cost: an event-capture surface to select and prove, and an operator or inbox-reader step.
- Rejected by both: local scheduled simulation, bundle inspection or trigger read-back as final proof; multi-hour soak or new monitoring (A,B).
- Evidence: invocation query sums requests by script and time only (`run-watch-install.ts` `WATCH_INVOCATIONS`) (A,B); local tests pass 29/29 but mock dispatch (B, measured with Bun 1.4.3).
- Pitfalls: stale sent object or manual run gives a false pass, removed by a fresh alert id and an exclusive window (A,B); leftover Worker, schedule, objects, removed by declared cleanup with authenticated absence reads (A,B).

## Where slots differ

- D-a Q2 inbox receipt: B requires it; A does not, since the defect is dispatch and the send path already records provider acceptance.
- D-b Q2 event-type capture: B requires it; A says `workers_dev: false` with no routes already makes every counted invocation scheduled.

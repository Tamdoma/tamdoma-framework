# Review A — session-transport

Base reviewed: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` (= AKROGON_BASE)
Head reviewed: `4307ce80d94d00289394e7c237db08fddd40e47f`
Diff: 6 files, +733/−29 (product: `page-measure.mjs` +253/−11; the rest tests).

## Scope of judgment

Judged against plan.md D1–D12, brief criteria 1–9, design exclusions, report.md, and the live blepsis contract (`/home/ivan/Work/infra/blepsis` at `bab86d5`: `SERVE_ACCEPTED` in `blepsis.mjs:293`, request/response shape and EOF drain in `serve.mjs`).

## Verification of the implementation against the contracts

F1. Routing predicate exact: `SERVE_OPS` equals blepsis `SERVE_ACCEPTED` verbatim (12 ops); `stop` joins the session only at exactly one non-empty target, matching serve's arity gate. One-shot retained: `--port` pin `list_tabs`, `list_tabs`, `new_tab`, bare `stop`, all install/render commands. Even a future misrouted op is answered `serve_refused` non-zero by serve — the session survives; no caller-visible difference beyond status.

F2. Concurrency: requests dispatch immediately, replies settle pending by id, per-request 30 s `setTimeout` preserved. `pendingSince` anchors only on the idle→pending transition; `lastAnswer` re-anchors on every valid reply; the silent window is `max(lastAnswer, pendingSince)` — a wholly silent child dies at the bound even while requests arrive (tested), while productive traffic keeps the session alive (tested). Request's own deadline also retires a fully-silent session in the same tick — fixes the lone-silent-request race.

F3. Reply discrimination: valid-but-settled/foreign ids discarded; unparseable/misshapen lines logged to stderr as protocol violations and never count as answers. Matches serve's contract (every valid request gets a response; `invalid_request` replies carry `id: null`, which discards correctly).

F4. Ambiguity: timeout, silence, exit, stdin failure all resolve once as `ambiguous` and are never replayed (`bcTransient` skips them). `viaSession` on all session results routes `bcRetryable` around the empty-output heuristic; only returned `retryable:true` envelopes retry, inside `TRANSIENT_RETRY_OPS`. Deliberate break (`st-break-viasession`) showed the heuristic would replay 3× without the flag.

F5. Old blepsis: `exited` + no answer ever + `unknown command` stderr tail → named install failure (`BLEPSIS_INSTALL`), zero per-op fallback spawns (proven: spawn log = `['serve']` only). Sync spawn throw keeps the one-shot install-message shape.

F6. Lifecycle: lazy session per `realpathSync(runtimeDir)`; `closeBrowser` calls `closeSession` (registry delete first, `stdin.end()`, drain, SIGKILL after 30 s + 5 s grace) then bare `stop` then `stopBrowser`; launch-failure catch also calls `closeSession` before `removeBrowserRuntime`; `closeCaseBrowser` untouched (session survives — proven by the same-pid assertion); unref'd child/stdio/watchdog let an owner with an open session exit, and `browserEnvTags(realDir)` on the child keeps the owner-death reaper effective.

F7. Session-env parity: serve child gets `BLEPSIS_RUNTIME_DIR=runtimeDir` (the link, same as one-shot), `BLEPSIS_QUIET=1`, `CDP_PROFILE_DIR`, plus owner tags. Correct — serve re-checks the pin against `CDP_PROFILE_DIR` per op.

F8. Docs: no docs page describes the spawn-per-op transport (`grep` found only fixtures); the module header comment — the actual doc surface — was updated. `AREA.md` check: none exists in the reviewed diff's paths; no dead pointers introduced. One line: no documented behavior changed beyond the file's own header.

F9. Report vs plan: every planned check ran under `akrogon run-check` with cited logs; criterion 2/3 use the planned commands; the three deliberate breaks are recorded (one, `st-break-retry`, recorded as non-discriminating with the discriminating one shown). Test `Test-Change:` trailers present on `0c6f0ebcc` (5 files), `e1e17e625` (1), `4307ce80d` (1), each citing its source.

F10. `akrogon verify` green on head `4307ce80d` (`check-cheap` receipt `check-cheap-1792444950804-547102.log`).

## Findings

No Fix. Two Nits:

- N1. A request accepted by `bcSession` that races `closeSession`'s registry delete spawns a new serve child on a runtime being torn down; the child is orphaned (not leaked — it carries owner tags and all handles are unref'd) and outlives teardown. Reproduction requires `bcOk` invoked concurrently with `closeBrowser`, a call pattern no existing caller makes (a browser being closed receives no new ops). Promotion evidence: a caller that issues ops while closing, or proof that a caller's await can interleave the registry delete.
- N2. `servePidsForRuntime` is duplicated across `page-measure-lifecycle.test.ts` and `page-measure-case-browser.test.ts` (~25 lines each). Deferred: per test-file independence is the repo's existing pattern; a third consumer would justify promotion to a shared helper.

## Verdict

`nits`

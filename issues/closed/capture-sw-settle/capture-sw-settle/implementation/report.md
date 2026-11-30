# Implementation report: capture-sw-settle

Base `AKROGON_BASE`: `eb70443fa4d4d34505a06b0abb758e7039902a8a`. Committed head: `37f97fc1a2848685d31d94fa67160c945cab5d37` (test commit `960a087878`, product commit `37f97fc1a2`). Run mode: serial-solo (every plan wave holds one unit — both own `unchanged-output.ts`), implement A implemented directly, no workers, no sub-briefs.

Refresh: `origin/main` did not move during the pass (`eb70443fa4` before and after); the branch was already on the current tip, rebase reported up to date. No conflict.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (product, `37f97fc1a2`): init-script registration wrapper (`navigator.serviceWorker.register` wrapped only where the API exists, counters/load flag first, original promise returned unchanged); `regs` entries in `__captureCounts`; Node-side merged record by fragmentless URL with `mergeRegs` (resolved final, terminal rejection retiring pending, fresh pending superseding rejected); attach events recorded with `pollsAtEvent`, decided only by a poll issued after the event, undecided attaches holding not-quiet; settle-loop decision before the quiet check (resolved refuses, pending holds, rejected excuses); bound message gains `; pending service worker registrations: <urls>` only when non-empty; `onServiceWorker` reduced to recording; abort funnel in `interception.fail` (flag + `settleCancel`) with checks at width-loop entry, after `goto`, before the `NAVIGATED_AWAY` continue, and before each subframe `frame.evaluate`; `handle()` treats errors after a recorded failure during close as teardown noise with no 500 fallback; `navigate()` captured on the interception and awaited in `captureSite`'s `finally` after `context.close()` and the handler drain; `routeError` mirrored into `interception.fail`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (tests, `960a087878`, planned at plan.synthesis, unchanged since): the six criterion proofs plus the registration-signal 2a guard on the existing service worker test.

No other file changed. Doc checklist: `SKILL.md` and the subroutines describe the gate in outcome terms only — nothing they state became false; the module header's settle description stays true (plan.md's optional one-liner was declined: the header never documented the service worker refusal, so nothing went stale). No `AREA.md` is affected.

## Implementation notes appended to plan.md

Dated refinements recorded under `## Implementation notes` in `plan.md`: the merge-fold correction (a terminal rejection must retire the pending observation of its own call — plan D2 as written held a rejected registration open forever, found red by T3 at implementation), and the bound message sourced from the merged Node record instead of the latest poll answer (monotonic and equivalent for every polled observation).

## Proofs (each recording command, commit and result)

| Criterion | Command (all via `akrogon run-check` in the leaf worktree) | Head | Result |
|-----------|------------------------------------------------------------|------|--------|
| 1–6, red-first evidence | recorded at planning in `plan.md` `## Run log` (T1/T2/T3/T5 red on base, T4 injection red, T6 deliberate-break red at own timeout) | base `eb70443fa4` | as recorded |
| 1–6, head | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 -t "event never arrives\|pending service worker registration\|not refused for a service worker\|no service worker API\|no page call after close\|enforces its settle bound\|registered service worker and settles"` — all 8 tests pass in 5.3 s (wall 6 s) | `37f97fc1a2` | green: `check capture-cluster-head2: 0 …/implementation/check-capture-cluster-head2-1795976029889-4110309.log` |
| 1–6, suite proof | `bun run test:cf-workers-deploy` — the brief's proof command, the whole lane (parallel=3, shared browser environment) — 646 pass, 0 fail in 27.1 s (wall 28 s) | `37f97fc1a2` | green: `check cf-workers-deploy-suite: 0 …/implementation/check-cf-workers-deploy-suite-1795976089308-4114676.log` |
| 7 | `akrogon verify` on the committed head, running the configured `cheap` check `bun run framework:verify:cheap` on a fresh checkout — `verify setup: 0`, `verify cheap: 0`, receipt `verify leaf 37f97fc1a2848685d31d94fa67160c945cab5d37: green` (wall about 2 minutes for the cheap run) | `37f97fc1a2` | green: `verify cheap: 0 …/implementation/check-cheap-1795976117110-4123611.log` |

An intermediate run (`capture-cluster-head`) caught the merge-fold bug: T3 failed at the 30 s settle bound with `pending service worker registrations: …/sw.js` because a rejected observation never retired the pending entry — fixed in the same commit before any checkpoint (`mergeRegs` gained the `rejected` retires `pending` rule). No other red.

## Criteria detail

1. Refusal without the event: T1 passes on head — the poll-side decision refuses naming `<baseUrl>/sw.js`. Proof: cluster green.
2. Pending registration named by the bound: T2 passes on head — the test-driven bound message carries `/hold` and the pending `/sw.js` URL. Proof: cluster green.
3. Rejected register never refuses: T3 passes on head — capture resolves, `/sw-rejected` recorded at both widths, no `/sw-resolved`; the event is delivered (probe at planning proved it fires for a 404 script). Proof: cluster green.
4. Dist capture load-handler fetch: T4 passes on head (and passed on base as designed — the guard proves the wrapper's presence check keeps counters and the load flag live on insecure origins). Proof: cluster green.
5. No page call after close begins: T5 passes on head — zero counted calls after `context.close` began, rejection names `/app.js`, no hang. Proof: cluster green.
6. Bound independent of blocked page tasks: T6a/T6b pass on head — order-proven (entered, test-driven bound, rejection while still held, close, release), no wall-clock lines; `/hang.txt` named in the pending half, empty list and no `capture-order` in the empty half; sentinel caught exactly once in each. Proof: cluster green; deliberate break recorded at planning.
7. `framework:verify:cheap` green via `akrogon verify` receipt above.

## Known limitations and unproven links (carried from plan/design)

- The link between these mechanisms and the field flakes is unproven (signpost 3a): the `CPUQuota=15%` probe passed the service worker test, and the red logs of the field flips are gone. The leaf fixes the mechanisms the code read supports.
- The failed-exit change may not move the flake rate (B's standing dissent, unanswered under autopilot): no field failure is tied to the early-exit path.
- A `register()` pending in a frame destroyed before the next poll leaves no entry; its attach is then decided as "no entry" and refuses (D6 in plan.md, documented in the design's open shape).
- Two concurrent `register()` calls for one URL can transiently mask a sibling's pending state in the merged record; it corrects when the surviving call resolves (noted in the product comment).

## 2026-11-29 check.fix — repair of review-B F1–F4

Base unchanged: `eb70443fa4d4d34505a06b0abb758e7039902a8a` (main never moved). Repaired head: `4513291bac2cbf6d8bc59649367b96e1b502827d`. Prior reviewed head: `37f97fc1a2848685d31d94fa67160c945cab5d37`. Execution: one delegated worker (config `implement: subagents`; the four findings share both files so the repair serialized into one wave of one unit), brief `implementation/brief-1.md`, worker commit `7dbda6316a` cherry-picked as `622b322151`; A wrote and committed the reproduction tests first per the proven-bug exception.

Plan corrections recorded before any code in `plan.md` implementation notes (2026-11-29, check.fix A): dist captures move to the secure `https://capture.invalid` (probed: secure context, registration resolves against routed fulfillment, DNS-dead escape); the wrapper forwards register() options; the merge becomes a per-poll fold with memory-when-absent and absorbing resolved; the abort check set gains the document-read boundary.

Commits:

- `b4e87a1154` — reproduction tests red-first (A). Red run on head `37f97fc1a2`: all four red, T4 rewrite green. `check fix-repros-red: 1 implementation/check-fix-repros-red-1795978593181-127832.log` — the red signatures: F1 capture resolved, F2 capture resolved, F3 the sentinel bound fired with `/sw.js` absent from the pending list (the overwrite itself), F4 exactly one `page.evaluate` after close began (matching B's trace).
- `5d2f0401f4` — `DIST_ORIGIN` mirror moved to `https://capture.invalid` ahead of the product repair (A, test-side constant pairing so the worker touched product only).
- `622b322151` — the four product repairs (worker, cherry-picked): `LOCAL_ORIGIN` to `https://capture.invalid`; register wrapper forwards `options`; `mergeRegs` per-poll fold with memory-when-absent and absorbing resolved; abort check with `clearTimeout` after `nav.text()`. Worker's own green runs: `check u1-repro-cluster: 0 implementation/check-u1-repro-cluster-1795979216407-156557.log` (5 pass), `check u1-capture-cluster: 0 implementation/check-u1-capture-cluster-1795979226504-156863.log` (36 pass). A independently verified the commit content before cherry-pick (bind-captured original, exact merge spec, comment accuracy).
- `4513291bac` — comment correction (A): the wrapper comment still claimed dist captures have no `navigator.serviceWorker`; the absence case is now plain-http `baseUrl` captures.

Proofs after repair:

| Proof | Command (all via `akrogon run-check`/`akrogon verify` in the leaf worktree) | Head | Result |
|-------|------|------|--------|
| T4 rewritten deliberate break | violation injection: unguarded wrapper moved before the load-flag install (same shape as the planning injection), reverted after | working tree on `622b322151` | red at the 30 s settle bound exactly as the planning injection: `check t4-violation-fixed: 1 implementation/check-t4-violation-fixed-1795979454510-162404.log` |
| Criteria 1–6 + reproductions, suite proof | `bun run test:cf-workers-deploy` — 650 pass, 0 fail in 25.9 s, including all four reproductions green | `4513291bac` | green: `check cf-workers-deploy-suite-fixed: 0 implementation/check-cf-workers-deploy-suite-fixed-1795979497897-163777.log` |
| Criterion 7 | `akrogon verify` receipt, `verify cheap: 0` | `4513291bac` | green: `verify leaf 4513291bac2cbf6d8bc59649367b96e1b502827d: green`, `implementation/check-cheap-1795979524174-172286.log` |

The T4 rewrite's base-green discharge: the rewritten test ran green inside the red-first run (`fix-repros-red` 1 pass was exactly it) against the *pre-repair* head — which for this test is the behavior-equivalent of the base product, since the deletion script is test-side and suppresses the API identically under base and pre-repair product. The strict re-run of the rewritten test on the original base commit was replaced by this evidence plus the deliberate break; deviation recorded here for the reviewing seat.

Newly documented residual (product comment): a cross-width terminal entry for a URL with no live call is memory that a fresh same-URL call replaces — unreachable in practice because same-URL registrations deduplicate across documents to one job.

## 2026-11-29 check.fix, second round — repair of review-B F5

Repaired head: `be77b7cccd3d75b026e95a98a2ab3fb621bc286f`. Prior reviewed head: `4513291bac2cbf6d8bc59649367b96e1b502827d`. Plan correction (secure default plus opt-in insecure dist capture) recorded in `plan.md` implementation notes before any code. Execution: one delegated worker for the product option (brief `implementation/brief-2.md`), worker commit `eabca2287e` cherry-picked as `be77b7cccd`; A wrote the T4 reproduction rewrite first.

B's F5 was correct on both points: the deletion shim tested a synthetic environment no real page produces, and its init-script ordering premise is undocumented in Playwright (the observed order held in the probe but is no contract). The resolution — secure default for the gate, opt-in insecure capture for the criterion — satisfies F1 and criterion 4 inside the brief's file scope without touching `deploy-core.ts`.

Commits:

- `a6066892fc` — T4 reproduction rewrite (A): real insecure dist capture, natural absence proven behaviorally (`/sw-absent.txt` vs `/sw-present.txt` by the real `'serviceWorker' in navigator` check). Red on `4513291bac` because no insecure dist capture existed — `check t4-f5-red: 1 implementation/check-t4-f5-red-1795979968995-203713.log`.
- `be77b7cccd` — the product repair (worker, cherry-picked): `INSECURE_DIST_ORIGIN = "http://192.0.2.1"`, the `insecureDistOrigin` capture option threaded through `captureSite`, and the disk-serving comparison derived from the capture's actual page origin instead of the constant. Worker green runs: `check u2-t4-insecure: 0 implementation/check-u2-t4-insecure-1795980109072-206776.log` (2 pass), `check u2-capture-cluster: 0 implementation/check-u2-capture-cluster-1795980119826-207054.log` (36 pass). A verified the diff content before cherry-pick.

Proofs after repair:

| Proof | Command | Head | Result |
|-------|---------|------|--------|
| T4 deliberate break | same violation injection shape as planning (unguarded wrapper moved before the load-flag install), reverted after — the insecure origin makes the injection meaningful again since the API is naturally absent there | working tree on `be77b7cccd` | red at the 30 s settle bound: `check t4-violation-insecure: 1 implementation/check-t4-violation-insecure-1795980210066-209445.log` |
| Criteria 1–6 + reproductions, suite proof | `bun run test:cf-workers-deploy` — 650 pass, 0 fail in 25.7 s | `be77b7cccd` | green: `check cf-workers-deploy-suite-f5: 0 implementation/check-cf-workers-deploy-suite-f5-1795980241414-210335.log` |
| Criterion 7 | `akrogon verify` receipt, `verify cheap: 0` | `be77b7cccd` | green: `verify leaf be77b7cccd3d75b026e95a98a2ab3fb621bc286f: green` |

## Operator actions

None. No grants used, no paid operations, no secrets touched, nothing outside the leaf worktree and the leaf folder written (except the discarded `/tmp/sw-probe` probes at planning, removed).

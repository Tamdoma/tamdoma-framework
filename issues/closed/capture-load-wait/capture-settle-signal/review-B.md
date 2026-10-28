# Review B: capture-settle-signal

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `287a6d5c228e65218c84907efec5166bf1762a59`.
Reviewed head: `635efdf583965818c14b3d065334b29f4be2c7d7`.

Reviewed the whole two-file diff against brief, design, plan, implementation notes and report. Initial blind review. No peer review read, no code or tests changed, no commits made.

## Fixes

### F1: The settle bound does not bound the post-commit wait

Location: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:730-755`, and `:767-770`.

Criterion 3 requires a request that never finishes on a stationary page to fail at the caller's settle bound. The design's bound-scope correction explicitly starts that bound after `goto` commits and includes the load wait. This is a criterion-named outcome, not an inferred requirement for arbitrary input.

The new deadline starts only inside `settleFor`, after `await nav.text()`. Also, the deadline is only checked between `await pageTask()` calls, while `page.evaluate` itself has no deadline here. Page JavaScript can therefore keep the capture outside the deadline checks. A deadline calculation alone does not enforce the promised elapsed-time limit.

Concrete browser proof: serve an ordinary HTML document that starts `/hang.txt`, which sends headers and never ends, and spends 2500 ms in its synchronous load handler. Capture it through the real `captureSite` URL path with `settleTimeout: 500`. The page stays put. The capture rejects with the expected request URL, but only **3012 ms after the hung request reached the server**, which necessarily follows document commit. Total time is 3202 ms. This excludes browser startup from the measured failure. The host assertion allows 1800 ms, over three times the requested bound, and still fails. This is criterion 3's pending-request case with load processing underway.

Consequence today: the supported short bound is exceeded while waiting on page execution/load processing. The same structure cannot enforce the production 30 s bound when page work exceeds it. Existing T3a/T3b tests assert message contents without any upper elapsed-time limit, and T3c asserts only a lower elapsed-time limit, so they do not detect this violation.

Required repair: enforce the single post-commit deadline from outside page execution, covering the HTML/load/settle awaits and retaining the route/width/pending-URL error and existing context cleanup. Add the reproducing boundary test with an upper elapsed-time assertion, red before and green after the repair.

Evidence, read back using `akrogon log`:

```text
check b-bound-postcommit: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-bound-postcommit-1793190827753-724855.log
```

Observed excerpt:

```json
{"settleTimeout":500,"elapsedMs":3202,"elapsedSinceHangMs":3012,"outcome":{"kind":"rejected","message":"capture did not settle for route \"/\" at 390px within 500ms; unfinished requests: http://127.0.0.1:45405/hang.txt"}}
```

The reproduction's complete source is retained below. Its temporary file was deleted after review. The proof used the existing real browser launch path, not mocked events. The local HTTP server and sockets were closed in `finally`. No remote resources or grants were needed. The failing assertion is caused by the changed bound implementation, so unrelated-red retry/known-red handling does not apply.

## Verification and contract review

| Criterion | Evidence and judgment |
|---|---|
| C1 | Read back `check-c1-ping-base-1793189906770-579720.log`: base times out at 30031 ms after load. Current `check-c1234-green-1793190504723-631681.log` records the ping case green. Per-width pings and the served app digest are asserted. |
| C2 | Read back `check-c2-chained-loadonly-1793189911363-580311.log`: deliberate load-only break misses the expected digest. Current C1234 log has both-width delayed-chain case green. Expected digests come from served bytes. |
| C3 | Recorded simple load-blocking, post-load and default-bound cases are green. F1 independently proves that the bound outcome is not fully met. |
| C4 | No `networkidle` reference remains in the changed capture file. The one-page-task check uses no network-quiet window. |
| C5 | Read back `check-c5-deploy-suite-1793190597764-633320.log`: planned `bun run test:cf-workers-deploy`, 573 pass, 0 fail, 11 files, 71.56 s. Includes the unchanged navigation-away case. Redirect, worker refusal, decoded-body and disk/server behavior remain covered by existing unmodified tests. |
| C6 | Report explicitly states the historical stall was not reproduced and remains unproven. The srcset race is not claimed as its confirmed cause. |

The implementation report records `akrogon verify` green on this exact head. Read back `check-cheap-1793190638580-679046.log`, the configured cheap-check evidence. No code changes or missing configured-check evidence warranted repeating it. The full merge suite remains the merge seat's job.

Proof freshness: test changes are all in `f1f2107fe42fe3bf5a04234689def11c150aa39f`; the final product commit is `635efdf583965818c14b3d065334b29f4be2c7d7`. Current C1234 and deploy-suite evidence follow the final accounting repair. No existing assertions, fixtures, test selection, package scripts or runner configuration changed. The recorded commands match the plan. No proof-command correction was claimed or needed.

B's independent dependency-using proof followed the configured locked setup first (`check b-proof-setup: 0`). No configured checks failed. Read-only source lookup commands with missing guessed paths were inspection errors, not test failures.

## Test-Change trailers

`f1f2107fe42fe3bf5a04234689def11c150aa39f`:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added five new capture tests; no existing expectation changed
```

This is the only trailer in base..HEAD. The path matches `src/test-files.ts` via its `test` directory and `.test.ts` basename. The diff confirms five added tests and no old expectation changes, so no existing-expectation source citation is required. New tests trace to brief C1-C3 and the design's deliberate-break proof. The product commit changes no test path.

## Documentation and scope

Opened `docs/reference-index.md`, the deploy skill's `SKILL.md`, prep's `emit-deploy-config.md` and the changed file's behavior header. No standalone documented wait mechanism changed. The header was updated to the intended settlement behavior, but its bound claim remains subject to F1. No AREA.md changed or was deleted. No lesson line changed. The diff stays within the two planned owned files, and the commit-boundary prune follows the recorded D3 implementation correction.

Source/trailer/status evidence was retained and read back:

```text
check b-review-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-review-context-1793190702660-707636.log
check b-contract-details: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-contract-details-1793190723858-720862.log
check b-final-contract-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-final-contract-audit-1793190807326-724375.log
```

## Nits and operator actions

None. Request `check.repair` for F1.

## Reproduction source

Run this as a temporary `.ts` file with `akrogon run-check --name <label> -- bun <file>` from this worktree after the configured locked setup. The absolute import names the reviewed worktree.

```ts
import http from "node:http";
import assert from "node:assert/strict";
import { captureSite } from "/home/ivan/.akrogon/worktrees/framework/capture-settle-signal/.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts";
let hangStarted = 0;
const server = http.createServer((req, res) => {
  if (req.url === "/sitemap.xml" || req.url === "/sitemap-index.xml") { res.writeHead(404).end(); return; }
  if (req.url === "/hang.txt") { hangStarted = Date.now(); res.writeHead(200, {"content-type":"text/plain"}); res.flushHeaders(); return; }
  res.writeHead(200, {"content-type":"text/html"}).end(`<!doctype html><script>
    fetch('/hang.txt');
    addEventListener('load', () => { const until = Date.now() + 2500; while (Date.now() < until) {} });
  </script>`);
});
await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
const address = server.address() as {port:number};
const started = Date.now();
try {
  const outcome = await captureSite({baseUrl:`http://127.0.0.1:${address.port}`, routes:["/"], settleTimeout:500}).then(
    () => ({kind:"resolved", message:""}),
    (error:Error) => ({kind:"rejected", message:error.message})
  );
  const elapsedMs = Date.now() - started;
  const elapsedSinceHangMs = Date.now() - hangStarted;
  console.log(JSON.stringify({settleTimeout:500, elapsedMs, elapsedSinceHangMs, outcome}));
  assert.equal(outcome.kind, "rejected");
  assert.match(outcome.message, /unfinished requests:.*hang.txt/);
  assert.ok(elapsedSinceHangMs < 1800, "500 ms settlement bound exceeded while page task ran");
} finally {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
```

## 2026-10-28 check.repair

Starting reviewed head: `635efdf583965818c14b3d065334b29f4be2c7d7`.
Repaired head: `48237645d340d438b398242ecd27a768f163f556`.
Both initial reviews were read for this repair. References below distinguish review-A F1 from review-B F1.

### Review-B F1 repaired: host-side settle timer

- Reproduction commit `8571448b8018be22d9998d9695c5b11d570713b1` adds exactly one boundary test for this finding, using the existing HTTP server and shared Chromium. A 500 ms bound with a 2500 ms synchronous load handler and a hung request took 3004 ms after the request arrived on the rejected implementation.
- Product commit `70ed013e761d2760c9aa19ae57967cb1aa46f5b5` races HTML reading and settlement against a host timer started immediately after goto commits. The timer names the live pending URLs, is cleared in finally, and its rejection reaches the existing context-close/handler-drain path. Deadline polling and the redundant initial load loop were removed. The page task cannot delay the host's timer.
- The same reproduction passed in 568 ms after the fix, including handler cleanup and the existing no-unhandled-rejection assertion. Original planned C3 cases also passed (`b-f1-planned-bound`, four cases including the new reproducer). Final-head C3 and C5 results are recorded below.

Read-back evidence:

```text
check b-f1-bound-red-path: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-f1-bound-red-path-1793191002612-729256.log
check b-f1-bound-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-f1-bound-green-1793191020875-729904.log
```

### Review-A F1 repaired: load state belongs to the committed document

- Reproduction commit `ef709120e44588ef663c7dd48552a1fd6fcb379f` adds exactly one boundary test for this finding. The existing browser-context spy pattern arranges two real navigations inside capture's goto, awaiting the actual previous document's load event before the captured document commits. No browser event is fabricated and captureSite is not mocked. The captured document keeps its iframe document open briefly, then its load handler fetches a known body at each width. The assertions check both recorded digests, independently computed from served bytes.
- Without the fix, capture returned in 89 ms with the load-handler response absent. Product commit `48237645d340d438b398242ecd27a768f163f556` moves `loaded = false` from before goto to the gated main-frame document commit. The same test then passed in 650 ms, recording both widths; the original navigation-away/hung-request case also passed.
- During fixture development, awaiting only the previous goto return did not consistently order its public load event before the next navigation, and one repaired run missed the second width. The fixture now explicitly awaits the real load event. This changes scheduling only, not expectations. The final fixture was rerun red without the product reset and green with it, after its latest edit. Temporary trace statements were removed.
- Before the product edit, plan.md received one dated Implementation note naming the missing commit-scoped reset and design Q1's requirement. No other plan text or design decision was changed by B.

Read-back evidence:

```text
check b-a-f1-load-red-ordered: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-a-f1-load-red-ordered-1793191186043-734534.log
check b-a-f1-load-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-a-f1-load-green-final-1793191187347-734833.log
```

### Final-head verification

The product and test files are committed. C1-C5 were rerun after the last product change because their capture input changed. C6's historical-cause statement remains in the implementation report and remains unproven. No model or remote API stage, grant, new proof machinery, merge check, or external mutation was involved. The existing local fixtures close their servers and capture contexts on success and failure.

| Proof | Result on repaired head |
|---|---|
| C1, `pings past load` | 1 pass, 0 fail |
| C2, `chained off a delayed response` | 1 pass, 0 fail |
| C3, `settle bound` | 4 pass, 0 fail. Includes the original three cases; the blocked-page reproducer finishes in 544 ms. |
| C4 | No networkidle reference remains in the capture file. |
| C5, `bun run test:cf-workers-deploy` | 575 pass, 0 fail across 11 files in 74.92 s, including both new reproducers. This planned proof was written by A and accepts both repairs. |
| C6 | Historical stall cause remains explicitly unproven in implementation/report.md. |
| `akrogon verify` | Exit 0, `verify leaf 48237645d340d438b398242ecd27a768f163f556: green`. Fresh checkout, configured checks only. |

Kept logs read back with `akrogon log`:

```text
check b-f1-planned-bound: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-f1-planned-bound-1793191059239-730169.log
check b-repair-c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-repair-c1-1793191214971-735564.log
check b-repair-c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-repair-c2-1793191215460-735563.log
check b-repair-c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-repair-c3-1793191247469-735562.log
check b-repair-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-repair-c4-1793191214550-735565.log
check b-repair-c5: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-repair-c5-1793191289483-735566.log
```

Configured verify retained `implementation/check-cheap-1793191315607-743642.log`, also read back. Final source/diff inspection confirmed clean worktree, no diagnostics and the expected four repair commits (`check b-repair-final-diff: 0`, `implementation/check-b-repair-final-diff-1793191232973-740043.log`).

### Test-Change trailers for this repair

```text
8571448b8018be22d9998d9695c5b11d570713b1
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts brief criterion 3 and review-B F1: reproduce a stationary hung request exceeding its short bound during load processing

ef709120e44588ef663c7dd48552a1fd6fcb379f
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts review-A F1 and the after-load capture contract: arrange the previous document load before commit with real navigations and assert current load-handler responses at both widths
```

Both trailers cite their finding and its contract. Each commit adds one reproducer and changes no existing test expectation. Each product Fix has its own following product commit. No unrelated changes, temporary helper files or diagnostics remain. No doc/index authorship was changed.

### Handed to A

**F2: C1-C3 proof-command correction.** The plan's literal file argument `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` is interpreted by Bun 1.4.4 as a test filter and selects zero files. The repo's configured runner and the original implementation report use `./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, which runs the intended file. B used that already-working invocation for the real proofs above, with the same selectors and cases. A must correct the plan command and record the old/new commands, reason, and equivalence evidence beside C1-C3 in implementation/report.md under plan.synthesis's proof-command rule. This is a proof-command correction, explicitly reserved for A by check-issue; no product repair or new machinery is missing. B's initial review overlooked this leading-path distinction.

The failing invocation and Bun's exact diagnostic were retained and read back:

```text
check b-f1-bound-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-f1-bound-red-1793190991070-728974.log
```

It reports no matching test files and instructs using the `./` path. This is not a product-test red. Guard evidence available to A: final-head C1-C3 logs run the same named tests from the same file as the plan; the original C1 base-red, C2 load-only deliberate-break red, and C3 base-red logs remain in implementation/. The reproduction reds in this repair additionally show the working path propagating actual assertion failures. No assertion, selector, runner configuration, acceptance outcome or live scope was weakened.

No operator action is open. No reusable Nit is held by B. Review-A's deferred N1-N3 were not promoted to Fixes.

Repair outcome: review-A F1 and review-B F1 are repaired and verified. F2 remains handed to A, so request `check.fix`. No operator action or unfinished product repair remains.

## 2026-10-28 check.review after check.fix round 1

Verdict: **ready**.

Base: `287a6d5c228e65218c84907efec5166bf1762a59`.
Prior initially reviewed head: `635efdf583965818c14b3d065334b29f4be2c7d7`.
Previously verified repair head and current reviewed head: `48237645d340d438b398242ecd27a768f163f556`.

Rechecked the repair diff from the initial reviewed head and A's updated plan/report. A's check.fix changes only the leaf artifacts. HEAD and the worktree are unchanged from B's verified repair, and `48237645d..HEAD` is empty. No branch refresh, rebase, conflict resolution or rejected merge occurred, so no range-diff or red-merge proof is applicable.

| Finding | Re-check result |
|---|---|
| Review-A F1 | Closed. Load state resets at the gated main-frame document commit. The final ordered browser regression records load-handler responses at both widths. |
| Review-B F1 | Closed. A host timer bounds HTML reading and settlement after commit, with the same pending-URL failure and existing cleanup. The blocked-page regression and original C3 cases pass. |
| Review-B F2 | Closed. C1-C3 now use the `./.claude/...` file argument. The report's check.fix section records the old/new invocations, Bun's path/filter distinction, and the equivalence guard. Same file, runner flags and selectors retain the same cases. The existing load-only deliberate break fails the expected-digest assertion using the corrected invocation. No test or acceptance outcome was weakened. |

The proof-command correction satisfies plan.synthesis's rule. A correction needs no new red on the rejected head. Existing current-head C1-C3 logs confirm the intended named tests ran, and the delayed-chain deliberate-break log confirms an actual product failure still fails. No code, test, helper, fixture, lockfile or runner configuration changed in check.fix, so all repaired-head evidence remains current. Read back C1-C3, C5, the deliberate-break log and configured cheap-check log rather than repeating them: C1 and C2 each pass, C3 has four passes, C5 has 575 passes and zero failures, and the configured verify receipt remains green on this exact head.

No new Test-Change trailer was added by A. Reconfirmed the three trailers in base..HEAD: `f1f2107fe` adds the five planned criterion tests, `8571448b8` adds review-B F1's reproducer, and `ef709120e` adds review-A F1's reproducer. Their exact trailers and source judgments are recorded above. The repair changes no old test expectation, selector or runner setting.

No documented product behavior changed in check.fix. No AREA.md, lesson removal or scope expansion appears in the repair. No Fix, operator action, handoff or reusable Nit remains held by B. No code edit or commit was made in this re-check.

Source/artifact and repair-diff commands were retained and read back:

```text
check b-recheck-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-recheck-scope-1793191467225-755829.log
check b-recheck-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-load-wait/capture-settle-signal/implementation/check-b-recheck-repair-diff-1793191483085-756093.log
```

Verification logs and exact check lines remain listed in the check.repair entry above. Request `merge` with verdict `ready`.

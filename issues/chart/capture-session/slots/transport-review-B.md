# Disagreements: session-transport, slot B

Reviewed against framework `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` and blepsis `bab86d5d6b22bbe6344d99d3f0b65e6fb4d54332`.

## F1: Concurrent, out-of-order replies have no acceptance criterion

The delivered server answers in completion order, but none of the eight criteria proves that the framework sends requests concurrently and resolves each caller using the response ID. A client that serializes requests could pass the sequential fixture captures and the listed fake scenarios. A client that assigns replies in send order can return another tab's result.

This is exercised by a real caller: `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts:614` runs sites through `Promise.all`, with case browsers opened at 619 on the shared capture browser. The design itself identifies this dependency. `scripts/serve.mjs` dispatches each line immediately and writes completed responses, so server-side concurrency does not establish client-side correctness.

Add an observable criterion covering concurrent callers on one runtime: a later quick request completes before an earlier delayed request, and both receive their own status/stdout/stderr by ID. The existing PATH-stub boundary is sufficient. This is the taken concurrent-dispatch contract and a consequential edge case that standing-design requires charting before planning.

## F2: Pending siblings need an explicit ambiguity/retry rule when their session dies

Criterion 4 says the timed-out request is never replayed and every pending request fails when the session is killed. It does not specify whether those other dispatched requests may enter today's `bcTransient` retries. A request can have applied its effect before the shared process dies without returning its answer, even when that request's own deadline has not expired.

The existing implementation makes this significant: `page-measure.mjs:355` treats a nonzero result with empty stdout/stderr as retryable, and 369–376 retries it for the operations in `TRANSIENT_RETRY_OPS` at 387, including `open_tab` and `navigate`. Thus killing a session because one request times out can replay an unanswered sibling `open_tab`, creating an extra tab. Unexpected session exit has the same ambiguity.

Bind and cover that outcome: already-dispatched requests whose replies are lost when the session exits or is killed fail as ambiguous without replay, including pending siblings. Preserve today's retries for actual returned retryable operation errors. Distinguish a later independent request, which may start a fresh session, from resending an uncertain request. Otherwise the transport-wide failure classification remains an implementer decision despite the binding non-replay mechanism.

## F3: “No live outside call” misdescribes the Stopsol proof

The design's Standing design interpretation says “No live outside call,” but criterion 3 runs a real Stopsol capture. Production-gain Taken 1a accepts remote fonts or scripts, and its measurement explicitly records fetched remote assets. D1 changes the equality requirement, not that network behavior.

State that the locally served capture may read the site's remote assets under the existing decision. Do not imply that this proof is offline or add network restrictions to make that statement true.

Only this return file was changed. No browser capture, timing probe or external request was run.

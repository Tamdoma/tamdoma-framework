# Asset bytes: slot B

Recommend **Q1 1b: intercept the asset request, fetch it once, and hash the exact buffer used to fulfill that request**. Credit it only when the browser request finishes. This removes dependence on a body retained after page consumption. The recommendation needs real probes of delivery semantics and cancellation before handoff. A 1.62.1 pin is not yet evidence that we captured the original response.

## Binding scope

- D1. `capture-bounds.md:39-43` takes `1a, 2a, 3b`: #113 stays closed, one fix leaf resolves read failures and consumed asset bytes, server cleanup is dropped. Browser ownership and Bun migration are not reopened.
- D2. `asset-bytes.md:8-11` requires URL-bearing read failures, redirect handling by status, a changed `.blob()` fixture that fails comparison, and preservation of the cut-off-response fix. No clock, watchdog, elapsed trigger, size gate, repair cap, broad catch or fallback.
- D3. `issues/closed/landing-multi-offer/offer-join-deploy/design.md:9,93` requires every loaded asset's contents, not merely a successful request or a list of URLs. Choosing a different byte source must preserve that guarantee.

## Evidence inspected

Here `U` means `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, and `P` means installed `node_modules/playwright-core/lib/coreBundle.js`.

- F1. `U:507-538` correctly starts body reads only on `requestfinished`, but `U:514` still reads the browser response and `U:523` suppresses every rejection. The two residual defects need separate assertions. Removing the catch does not detect a successful empty read.
- F2. The supplied real probe is recorded at `capture-bounds.md:32`: Playwright 1.63.0 under Bun gives zero bytes after `.blob()` consumes a 25-byte asset, but full bytes after `.text()`. I did not independently rerun it. Its scope is one Chromium revision, not a general claim about every body reader.
- F3. `P:36440-36471` first calls `Network.getResponseBody`, then can call `Network.loadNetworkResource` if an empty result contradicts a nonzero content length. The 1.63.0 guards exclude ordinary `fetch` requests but still permit several asset resource types. Thus even nonempty `Response.body()` can have a second-load provenance problem.
- F4. The official 1.62.1 implementation has the empty-result refetch branch without those method/resource-type guards. **Inference:** its reported `.blob()` success could come from that branch. This does not prove the upstream reproducer actually refetched. It does mean that pinning based on returned length alone is insufficient. [Playwright v1.62.1 `createResponseBodyCallback`](https://raw.githubusercontent.com/microsoft/playwright/v1.62.1/packages/playwright-core/src/server/chromium/crNetworkManager.ts).
- F5. `P:59740-59742` implements `route.fetch` through the context's API request client. `P:59767-59808` supports fulfilling with an API response plus an explicit binary buffer. This is a different byte path from the page response reader, and a different network transport from Chromium's normal request.

## Research

All sources read 2026-10-02. “Implementation” describes inspected source, not a probe of our installed Chromium. Moving CDP/Chromium sources must be checked against our actual revision before implementation.

| Code | Tier, source and date | Finding | Effect on this fork |
| --- | --- | --- | --- |
| S1 | Primary practitioner report, Evan Rusackas investigating Apache Superset CI, opened 2026-09-22. [Playwright #42862](https://github.com/microsoft/playwright/issues/42862) | Reports full browser blob contents but empty page `Response.body()` on 1.63.0, success on 1.62.1, including Node environments. Still open when read. | Matches the supplied Bun probe. Do not explain it away as Bun or assume a version pin proves byte provenance. |
| S2 | Primary API contract, current [Playwright Route docs](https://playwright.dev/docs/api/class-route#route-fetch) | `fetch` gets an API response without fulfilling the browser request. `fulfill` accepts a buffer and response metadata. Fetch supports no automatic redirect following, no retries, cancellation signals and disabling its default timeout. | Obtain bytes before page consumption and serve that same buffer. Set transport behavior deliberately rather than inherit defaults. |
| S3 | Primary API contract, current [BrowserContext routing docs](https://playwright.dev/docs/api/class-browsercontext#browser-context-route) | Routing disables HTTP cache. Requests intercepted by a service worker bypass this routing surface. Matched requests stall until handled. | Route interception is not passive observation. Symmetric captures alone do not prove that changed browser behavior is harmless. |
| S4 | Primary API contract, current [APIResponse docs](https://playwright.dev/docs/api/class-apiresponse) | Body is a buffer retained until response disposal or context closure. Header arrays preserve repeated entries. | Preserve binary content and response semantics. Dispose after fulfillment and retention of the required digest, not before. |
| S5 | Primary versioned implementation, [Playwright 1.62.1 Chromium reader](https://raw.githubusercontent.com/microsoft/playwright/v1.62.1/packages/playwright-core/src/server/chromium/crNetworkManager.ts), inspected at this tag | An empty inspector body with expected content length can cause `Network.loadNetworkResource` plus stream reads. | Test original-response identity before accepting a downgrade. A later load can hide changes or repeat a request. |
| S6 | Primary protocol contract, current [CDP Fetch domain](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Fetch.pdl) | Response-stage `getResponseBody` receives the body before releasing the paused request. Redirect bodies are unavailable. Taking the body stream prevents continuing the response as-is. Changing the request while a read is pending has undefined behavior. | A same-response alternative exists, but it needs explicit request ownership and cancellation proof. Stream interception is not a transparent tee. |
| S7 | Primary protocol contract, current [CDP Network domain](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Network.pdl) | Ordinary data events report lengths. Experimental `streamResourceContent` adds bytes and returns a buffered prefix. | Counting bytes is not capturing bytes. Passive streaming needs proof that setup cannot miss an already-finished asset. |
| S8 | Primary browser implementation, [Chromium inspector network agent](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/core/inspector/inspector_network_agent.cc), main inspected | Body retrieval uses retained/cached resource data and can report eviction. Streaming setup can reject a resource already holding finished content. | Direct `Network.getResponseBody` is not an independent cure. Tiny completed responses challenge a streaming-only design. This source does not establish the precise cause on our pinned revision. |

## Q1. Which byte source should the leaf own?

| Option | Mechanism | Benefit | Cost or unresolved condition |
| --- | --- | --- | --- |
| 1a | Pin a proven Playwright/browser pair and keep finished-response reads. | Smallest application change if original-byte retention is proven. | 1.62.1's hidden refetch means the current evidence does not qualify it. Also changes shared dependencies and browser revisions. |
| **1b, recommended** | Intercept each captured network asset, use `route.fetch`, retain its buffer, then `route.fulfill` with that buffer. Associate the digest with that browser request and credit on completion. | Capture and page delivery share one explicit buffer. Eliminates both consumption loss and the reader's silent refetch across asset types. | Buffers before delivery and changes transport/cache behavior. Must prove request fidelity, headers, redirects, coverage and cancellation. |
| 1c | CDP Fetch response-stage interception, obtain the original response body before release, then continue or fulfill according to the chosen protocol operation. | Keeps the actual browser-originated upstream response instead of using the API client. | More protocol state, target/session coverage and interaction with Playwright interception. Pending reads and navigation cancellation must not recreate #113. |
| 1d | CDP Network byte streaming, combine the initial buffered prefix with subsequent data chunks, credit only completed requests. | Can observe without replacing responses. | Experimental, setup race on small/cached responses, and target coverage. Cannot silently switch to another reader when setup fails. Not recommended without a proven complete path. |

Foreclosed mechanism: collect URLs and fetch them later, whether through Bun, an API request, or `Network.loadNetworkResource`. That fetch does not establish the contents of the response the page loaded. A changing, authenticated, one-shot or method-sensitive endpoint exposes the difference. Patching `window.fetch` or cloning only its responses also misses images, CSS, fonts and other browser loads.

For 1b, keep documents and HTML normalization on the existing path. Cover all network assets currently included in the comparison, not only requests whose type is `fetch`. The serving buffer is provisional until that particular browser request finishes. Key association by request identity, not URL alone. A request scheduled or fetched upstream but abandoned by the page is not a loaded asset.

Handle actual redirect statuses before requesting their body, and let the browser follow their `Location` with the original status semantics. Do not classify every 3xx response as a redirect. Disable API-client automatic redirect following so a final body is not silently attributed to the initial URL. Preserve request method, body, credentials and relevant headers. Hash binary content without text conversion.

No new timer belongs in the mechanism. For `route.fetch`, disable its default timeout and use cancellation from actual request/capture lifecycle events. The existing cut-off trace lacks terminal network events, so relying exclusively on `requestfailed` is not sufficient evidence. The handler must have a proven ownership path through navigation and closure. An upstream connection that never completes and produces no failure still cannot be promised to terminate under the no-clock lock.

## Pitfalls

- R1. A nonempty result is not proof of original bytes. A successful refetch is especially dangerous when the second response differs from the first. The test must distinguish the two bodies.
- R2. A blanket “empty means failure” is a forbidden size gate and rejects legitimate empty content. Prove exact fixture bytes, including an intentionally empty asset. Skip protocol-defined no-body cases deliberately, not through swallowed read errors.
- R3. Routing disables cache and misses service-worker-intercepted responses. Do not silently block service workers to make coverage appear complete. Inspect the actual capture targets. If these semantics prevent the loaded-asset guarantee, 1b is not qualified and the operator must choose a suitable mechanism.
- R4. The API client can differ in cookies, redirects, CORS-related request behavior and transport. It also decompresses responses (`P:26685-26720`). Probe that fulfilling decoded bytes with inherited headers does not misstate encoding or length, and preserves status and repeated cookies. Do not invent header rewriting without inspecting fulfillment behavior.
- R5. Reading a complete body before delivery changes streaming and page timing. Do not claim passive wire capture or universal support for never-ending streams. Nor should a routed request's failure be left as an unhandled event rejection while `captureSite` reports success.
- R6. Do not move back to reading unfinished browser responses, await a paused request's completion before releasing it, or credit provisional bytes merely to avoid waiting. Those choices recreate a hang or weaken the gate. Propagate an actual read failure with its URL and original cause through the capture's awaited work.

## Real probes required before handoff

These are proposed probes, not results from this round. No browser operation or suite was run by B.

- P1. On 1.63.0, reproduce `.blob()`, `.text()` and unconsumed binary bodies through the chosen mechanism. Compare the page's actual content digest with the captured digest. Include binary bytes that cannot survive a text round trip.
- P2. Use a one-shot endpoint or one returning different contents on successive requests, with and without `Content-Length`. Record request identities and server requests. The capture must contain the first delivered body's digest. Apply the same adversarial probe to 1.62.1 if 1a remains a candidate, and to a conventional image asset to expose the installed reader's refetch branch.
- P3. Probe redirects, cookies, compression, cross-origin assets and an intentionally empty body. Prove that the page receives the intended bytes and status, the final asset is attributed correctly, and redirect exclusion does not hide a failed final read.
- P4. Reproduce resize-triggered responsive loading followed by navigation. Use explicit server/event barriers rather than sleeps to force cancellation. Verify that the chosen handler settles through real lifecycle events, no old-loader browser body is awaited, and unfinished requests are not credited. Also probe a server that terminates a body mid-transfer. A genuine read failure must reject naming its URL.
- P5. Run the real `captureSite`/`compareSites` path with unchanged HTML and the same asset URL, where page code consumes through `.blob()`. Unchanged content passes. Changed content fails comparison. This must not be only a unit test of buffer hashing or a byte-length assertion.
- P6. Inspect and exercise the existing responsive image, script, stylesheet and font coverage on actual capture targets. Record whether service-worker interception is present and whether disabling cache changes what loads. A discovered uncovered asset prevents handoff until its real bytes are covered, without a silent fallback.

## Challenge check

- C1. Is 1.62.1 the simplest solution? Only if P2 establishes original-byte provenance. Current source evidence makes “the buffer is full” too weak.
- C2. Is raw CDP automatically safer? No. Network retrieval shares retained-resource behavior. Fetch interception offers a different boundary, but its cancellation constraints are substantial. Streaming has a completion/setup race to disprove on the actual revision.
- C3. Does 1b prove the unmodified browser transaction? No. It proves the bytes delivered during an intercepted capture. Accept it only after the transport/cache probes establish that this still meets the existing loaded-asset contract. If that cannot be established, prefer 1c after its own probes, through an operator decision rather than a runtime fallback.
- C4. Is the leaf ready now? No. The byte mechanism has source support, but no B real probe establishes its delivery or cancellation behavior. Keep #113's closure intact, keep failed checks blocking, and settle Q1 with the probe evidence before writing a contract that promises those properties.

Draft paths below are relative to `slots/media-range-live-draft/media-range-live/`. Product paths are under `.claude/skills/dev-cf-workers-deploy/`. The pending media-range implementation was inspected at `bd4c5162af4bc5988623bc05b4555c2951ebb2f6`, in addition to origin/main `f53f0619439bbc6218ce23c2dff63cd5909b97bf`.

## F1 — Make cold observations per case and observe the first asset fetch

`brief.md:5` gives each configuration one fresh path but promises the whole request set cold and warm. After the first request, subsequent range forms no longer have an untouched path. The reference probe also polls the media with HEAD before testing (`slots/media-range-probe.ts:40-48,58`), which the G3 proof already identifies as warming the cache.

There is another measurement problem: the pending `kit/media-range.mjs:132` fetches the full asset first, then `:169-177` fetches it again and copies the second response's headers into the 206. The client-visible cache header can describe a warm second fetch even when the first fetch missed. Cloudflare also documents that `CF-Cache-Status` is probabilistic, so a fresh URL or one response header is not conclusive proof of an uncached backend read. See [Static Assets headers](https://developers.cloudflare.com/workers/static-assets/headers/#default-headers), including footnote 1.

Exact fix: use an untouched asset path for each configuration/request case, perform readiness checks on a separate deployment-specific sentinel, and issue each case before its warm repeat. Run the deploy checker afterward because it starts with a full GET. Add probe-only instrumentation that delegates to the real ASSETS binding and records the ordered cache headers of every fetch made by the unchanged kit. Distinguish first-request results from observed MISS/HIT results. If the permitted attempts do not observe a MISS on the first asset fetch, report cold coverage as unproven and do not claim the cold criterion passed. Preserve the documented cache-header limitation. Explicitly assert HEAD's empty body as well as its headers.

## F2 — Give the HTML routing assertion a positive control

`brief.md:14` requires HTML to lack a Worker marker, but no marker producer is specified for the real kit. The pending `kit/media-worker.mjs:1` only re-exports the range module, whose fetch entry at `kit/media-range.mjs:180-183` adds no probe marker. HTML would therefore pass the absence assertion even if it incorrectly ran through that Worker. G3's marker was supplied by a separate replacement Worker (`slots/media-range-probe.ts:61-62`).

Exact fix: specify a probe entry that delegates to the actual kit entry and adds a marker to every response that traverses the Worker, without changing its status or body. Require the marker on nested media and its absence on both HTML pages in review-off and upload modes. Require it on HTML in review mode as the positive control. Keep instrumentation inside the live harness and record the delegated kit revision.

## F3 — Define the upload routing probe within G3b

`brief.md:4` requests an upload-site config, while `readiness.yaml:20,32` grants one Worker and excludes R2 changes. A normal upload renderer adds an R2 bucket binding and rate-limit bindings: origin/main `scripts/deploy-core.ts:566-579`, or pending media-range `:578-591`. No bucket is named or granted. The implementer must currently choose between provisioning outside the grant and silently deploying a reduced config.

Exact fix: name the upload case as a media-routing-only harness using the unchanged upload entry, its settings, ASSETS binding and exact combined Worker-first list, with R2 and rate-limit bindings omitted. Send only media and HTML requests, never upload/download requests. State that this proves upload-entry media routing, not upload storage behavior. Keep the planted 200 case as the fifth version of the same Worker, not a second script. The existing delete-plus-authenticated-absence requirement then covers the sole remote resource without expanding G3b.

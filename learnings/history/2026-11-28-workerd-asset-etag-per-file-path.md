# workerd asset etags are per-file-path, not per-content

## Case

Leaf `lens-review-wrapper/review-html-no-store`, 2026-11-28. A workerd test needed a conditional GET carrying the exact `If-None-Match` etag that a static asset computes for one file, to prove a wrapper strips conditional headers (the base answers 304 only when the etag matches). The first instinct — reading the etag from a sibling Miniflare boot serving a copy of the same content — cannot work.

## Evidence

Measured 2026-11-28 with miniflare 5.20260926.1-alpha, compatibility date 2026-09-01, plain passthrough boots (`return env.ASSETS.fetch(request)`):

- Byte-identical files in two different asset directories answer different etags (same dir, two boots: `"93da61e655eb40f0b81adcca0ed8a25b"` vs `"72d85570a3d09266c30ea1fab29d12e9"` across directories).
- Byte-identical files under different names in one directory answer different etags (`a.html` vs `b.html` copied with `cp`).
- Two boots over the same directory answer identical etags, and rewriting one file with identical content keeps its etag.
- The etag is not the content's md5.

So the validator derives from the file's path (and content), not from content alone. The passing construction in `media-range.test.ts` is a plain passthrough oracle boot over the very same staged `dist` the wrapper boot uses. Side measurement: workerd asset responses are immutable across the worker boundary — mutating `response.headers` on a passthrough object throws and workerd answers 500; copying through `new Response(body, response)` is required. And workerd assets carry no `last-modified` at all, so `if-modified-since` conditionals never produce a 304 in this harness whatever the wrapper does.

## Abstract learning

In workerd/Miniflare asset tests, never treat an etag as a content hash usable across copies: each staged copy of identical content carries its own etag. A conditional-request test must learn the validator from an instance sharing the exact asset directory the system under test serves (or from the system itself). Reproducing a browser's stored-copy scenario through two differently-staged boots silently sends a non-matching etag and passes for the wrong reason — the defect reproduction never happens.

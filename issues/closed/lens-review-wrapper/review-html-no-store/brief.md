# Brief: review-html-no-store

## What

In `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `fetch`, for every non-media request:

- The request sent to `env.ASSETS.fetch` carries no `if-none-match` and no `if-modified-since` header (a copy built with `new Request(request, { headers })`, so method and body are kept).
- The rewritten HTML response carries `cache-control: no-store` and no `etag`.

Media paths (`isMediaPath`) and non-HTML responses keep their current path unchanged. No go-live step, no deploy-core check and no schema field is added.

Observable outcome: a browser that cached a page before review mode gets the page with the Lens toolbar on its next normal navigation, and a browser never keeps a review-mode copy to reuse after review mode is turned off.

## Why

Tamdoma/tamdoma-framework#935: after review mode was deployed onto a page whose HTML did not change, a normal navigation showed no Lens toolbar until a hard reload. The wrapper forwards the browser's `If-None-Match` to `env.ASSETS`, which answers 304, and the rewritten 200 keeps the asset's `etag`, so the browser revalidates its pre-review copy and keeps it; after review-off the static asset answers 304 to the review copy's etag the same way. Reproduced in local workerd at charting (`issues/chart/lens-review-wrapper/forks/review-fixes.md` `## Charting proofs` 1).

## Done-criteria

1. Through the kit wrapper booted in local workerd with real `ASSETS` and `run_worker_first: true`, a GET for an HTML page carrying `If-None-Match` equal to that page's asset etag answers 200 with both Lens scripts (`REVIEW_RUNTIME_URL` in head, `REVIEW_WIDGET_URL` in body). On the base commit the same case answers 304 (red first, observed at charting). Proof: own test in the existing workerd harness. (A,B,C)
2. In the same harness, the review-mode HTML response to a GET and to a HEAD carries `cache-control: no-store` and no `etag` header. On the base commit both carry the asset etag (red first, both observed at charting). Proof: own test, same harness. (A,B,C)
3. In the same harness, a GET for a non-HTML, non-media asset through the wrapper answers 200 with its body, its own `etag` and its own `cache-control` (no `no-store`), and no Lens scripts. Proof: own test, same harness. (A,C)

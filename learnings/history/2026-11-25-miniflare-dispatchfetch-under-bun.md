# Miniflare dispatchFetch silently bypasses its rewrite under bun

## Case

Leaf `emdash-cache-purge/scheduled-sweep-purge`, 2026-11-25. A harness booting the real kit worker under pinned `miniflare@5.20260926.1-alpha` in bun tests needed hostname-dependent requests (canonical host versus workers.dev preview). `mf.dispatchFetch("https://fixture-static.test/")` failed with `TypeError: getaddrinfo ENOTFOUND fixture-static.test` while the identical setup under node returned 200.

## Evidence

- Red run before the mechanism was understood: `implementation/check-red-plan-worker-response-missing-1795583160487-1383183.log` (ENOTFOUND for the test hostnames).
- Probe: `undici.fetch(url, { dispatcher })` under bun never calls the custom dispatcher's `dispatch` — the connection goes to the URL's real host. Under node the dispatcher is honored, which is why dispatchFetch works there.
- Workaround proven in `implementation/check-impl2-worker-response-1795586152232-3329875.log`: a direct fetch to the Miniflare server origin carrying the full original URL in the `MF-Original-URL` header — workerd's core entry rewrites the user request URL from that header without any shared-secret check (`getUserRequest` in miniflare's `entry.worker.js`), so the worker sees the requested hostname end to end.

## Abstract learning

Any harness running under bun that needs hostname-dependent dispatch into Miniflare must not use `dispatchFetch` — it depends on undici honoring a custom `dispatcher`, and bun's undici silently ignores it. Send plain `fetch` to the server origin with `MF-Original-URL: <full original url>` (and `redirect: "manual"` when redirect responses matter). The same applies to any undici-dispatcher trick inside bun tests.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/965

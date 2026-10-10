# Brief: dist-capture-disk

## What
For `{ distDir }` captures in unchanged-output.ts, requests to the local site origin are answered from disk inside the Playwright route handler, using the existing route mapping with its traversal guard (:126, Taken cites :127) (C), the MIME table, sha256 and 200/404 status. No local listener is started for `{ distDir }` captures: a fixed local origin is answered entirely by the handler and never contacted (C). The local http server and route.fetch stay for `{ baseUrl }` captures and any request leaving the local origin. 9a2eaadc1 (Connection: close) stays for the remaining server path.

## Why
Two EPIPE merge failures came from the dist capture's local server and route.fetch socket (#207). Removing the socket for local dist pages removes that failure path for tests and production deploys (deploy-core.ts:1601-1602) alike. (B) Repair scope and final proof: this run may fix another leaf's bug in-branch only when no lock, feature or acceptance rule changes, with a fail-first test in the owning code; rerun every changed stage and its consumers; stand-ins never count as proof; the final proof is valid at the final commit (standing-design.md, slow-run rule).

## Done-criteria
1. A `{ distDir }` capture of a dist with pages, assets, a missing route and an external request produces the same digests, document statuses, missing-route results and external-request handling as the server path on the same dist.
2. The protected-route refusal behaves the same on the disk path as on the server path.
3. A `{ distDir }` capture makes no request to a local http server for local-origin pages (route.fetch is not called for them).
4. A request path that escapes the dist root is refused, not served.

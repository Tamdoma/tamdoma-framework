# Brief: dilutor-liveness

## What
`check-dilutor-liveness` reads `04-content/dilutors.json` through the landed `loadDilutors` and probes every distinct `pages[].dilutors[].url` with one direct GET, redirects followed within a limit, an explicit timeout, bounded concurrency and one retry before a halt. Each URL keeps its original URL, final URL, status and the pages citing it. The skill's "browser-backed" wording becomes direct HTTP (A,B).

## Why
The check reads `urls` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:145-147`), which no producer writes, and `(dilutors.urls || [])` (`:1092`) turns that into a pass with no request. B reproduced it on real allocator output: `status: pass`, `fetch_calls: 0` (#184). The spec says visit every URL and halt on a dead one (`.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md:22,32-33`).

## Done-criteria
1. A manifest written by the real network-plan producer and one rewritten by the real finalize-network swap are both read. Each distinct URL gets one logical probe and one evidence record listing every page citing it. A URL cited on several pages that answers 200 directly is requested once. A probe makes one first attempt and at most one retry, and only a timeout, a connection failure or a 5xx is retried. Redirect hops are bounded separately. (A,B F4)
2. Only a final 2xx with no detected challenge passes. A redirect chain ending in such a 2xx passes and keeps the original and final URLs.
3. A detected challenge (Cloudflare's `cf-mitigated: challenge` response header, on any status including 200) or a final 401, 403 or 429 halts as liveness unverified, naming each URL with its status. A detected challenge wins over 2xx. It is not reported as dead. Challenges served without that header are not detected, and the evidence says so.
4. Every other outcome halts as dead with its observed reason: 404, 410, any other non-2xx final status, a 5xx persisting after the retry, a timeout, a connection failure, a redirect loop or a redirect past the hop limit. (A,B F3)
5. A missing `dilutors.json`, or one `loadDilutors` refuses, halts through the audit's per-site failure path with the loader's code, file and field: failed readiness and an audit report are written. A run mixing passing and failing URLs also writes failed readiness with the per-URL evidence, readable after the failure directory rename. Nothing passes with zero URLs requested. (A,B F5)
6. The SKILL description and the subroutine name direct HTTP, not a browser.

# Merged map: hsts-header

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the seats whose own file holds the line.

## Agreed ground

- One edit point: add the HSTS pair to `BASELINE_HEADERS` in `write-policy.ts`. Static `_headers` (`renderHeaders`) and EmDash `security-headers.json` (`write-profile.ts` via `mergeSecurityHeaders`, applied by `pattern-emdash-worker.ts` `wrapResponse` outside `/_emdash`) both inherit it. (A,B,C)
- Override stays as for the other baselines: `security.headers` replaces the value case-insensitively; `max-age=0` is the escape hatch; no reserved-name refusal and no new removal syntax. (A,B,C)
- Existing builds go `HEADERS_STALE` (`verify-csp-freshness.ts`, deploy-core prep) until rebuilt; that is the intended forcing function, no grandfathering. (A,B,C)
- Audit needs no change: Spider `Security:Missing HSTS Header` is a presence check; triage already rates it `error` and `auto-fixable`. (A,B,C) Note: C states `integrations/seo-spider/shared.ts` does not exist; it does (A grep 2026-10-21, full-export filter list holds `Security:Missing HSTS Header`).
- `preload` off route (OWASP, hstspreload.org, Report URI). (A,B,C)
- Same-diff churn: exact-output pins in `csp-compiler.test.ts` and `write-profile.test.ts`, the emdash-kit fixture `security-headers.json`, and the docs naming three baselines (`write-policy.ts` header comment, `setup.md` pre-build CSP paragraph, `csp-security-guide.md` contribution-model and HSTS sections). (A,B,C) State "no preload" where the value is defined. (C)
- One leaf. (A,B,C)

## Fork: the HSTS value

- O1 `max-age=31536000`, no `includeSubDomains`, no `preload`. (A,B) Reason: the framework controls the serving host, not the client's other subdomains; RFC 6797 §11.4 and OWASP warn includeSubDomains breaks HTTP-only descendants. Cost: no descendant/cookie protection; clients opt in via override.
- O2 `max-age=31536000; includeSubDomains`. (C) Reason: report's example and the guide's middleware precedent; avoids a later scanner/preload-grade complaint. Cost: a year-long browser lock on every client subdomain the framework does not own.
- O3 short ramp. Rejected (A,C): no per-site state to raise it later; presence check passes either way.
- O4 opt-in only. Rejected (B): ordinary builds keep failing their own audit.

## Media and Worker responses

- New evidence (A, better-than-training, read 2026-10-21): the Cloudflare asset worker source bundled in miniflare 5.20260926.1 (`dist/src/workers/assets/assets.worker.js`, from `workers-shared/asset-worker/src/handler.ts`) ends `handleRequest` with `attachCustomHeaders(...)`, the entry `env.ASSETS.fetch` reaches; it applies any `_headers` name with no restriction list. `media-range.mjs` copies the ASSETS response headers (`new Headers(response.headers)`) on every branch. So worker-first media responses inherit the HSTS line with no media code change. Limit: local bundled copy of the open-source asset worker, not an edge call.
- B wants a real media-binding test in the leaf (A2); C makes a media leaf conditional on proof E2. A: the leaf does not change media behavior, so a media test is not proof of any done-criterion (standing design); record off route.
- `/_emdash` skip and upload/lens workers: leave alone. (B,C)

## External proof

- B (A3) and C (E1) want served-header evidence (disposable deployment or local serve). A: the leaf names no external operation; serving `_headers` lines is already shown live by the other baseline headers on the reporter's site (operator tier) and by the asset-worker source above. Consumer redeploy stays consumer work; framework completion does not claim that site repaired. (A,B)

## Differences to rebut

1. includeSubDomains (C vs A,B).
2. Media test inside the leaf (B vs A).
3. Served-header proof before handoff (B,C vs A).

# Map A: hsts-header

## Surface (better-than-training, inspected 2026-10-21)

- `write-policy.ts` `BASELINE_HEADERS` holds three pairs; `mergeSecurityHeaders` maps baseline names (override by case-insensitive match) then sorted additions; `renderHeaders` writes `/*` CSP + merged list, then the workers.dev noindex rule. One edit point.
- `dev-build-emdash/scripts/write-profile.ts` writes `src/emdash/security-headers.json` from `mergeSecurityHeaders`; `pattern-emdash-worker.ts` `wrapResponse` sets that map on every Worker response outside `/_emdash`. So adding HSTS to `BASELINE_HEADERS` also covers emdash sites with no second edit.
- `verify-csp-freshness.ts` compares `renderHeaders` output to `dist/_headers`; every already-built site gets `HEADERS_STALE` at its next post-build gate and returns to the build owner. Intended: the rebuild picks up HSTS.
- Docs naming the three headers: `setup.md` pre-build CSP paragraph, write-policy.ts header comment; `csp-security-guide.md` shows HSTS only as SSR middleware with `includeSubDomains`.
- Audit: SEO Spider filter `Security:Missing HSTS Header` (`integrations/seo-spider/shared.ts`) checks presence only; triage rates it `error` and `auto-fixable`. No audit change needed.
- Media: `deploy-core.ts` routes audio/video (`MEDIA_ROUTE_PATTERNS`) worker-first through `media-range.mjs`; Cloudflare says `_headers` is not applied to Worker-generated responses (developers.cloudflare.com/workers/static-assets/headers, read 2026-10-21), so media lacks every baseline header today, not only HSTS.

## Fork F1: what HSTS value goes into the baseline?

- O1 (pick) `max-age=31536000`, no `includeSubDomains`, no `preload`. Covers the exact host the framework serves, which is already HTTPS-only on Cloudflare, so it cannot lock users out of anything. Clears the audit (presence check). Cost: no subdomain cookie protection; a client wanting more sets it through `security.headers`, which already overrides baseline names.
- O2 `max-age=31536000; includeSubDomains` (report's suggestion). Breaks later: on an apex host it forces HTTPS for a year on every client subdomain the framework does not own (mail portal, CRM funnel, legacy HTTP host). OWASP HSTS cheat sheet (read 2026-10-21): useful only if all present and future subdomains are HTTPS.
- O3 short max-age ramp (e.g. 86400). The framework cannot raise it later without another rebuild per site; with O1's scope the ramp guards nothing.
- preload ruled out by every source (OWASP: permanent consequences; Report URI: removal takes months).

## Practitioner questions

- Who owns the client's other subdomains? Not the framework; that decides O1 over O2.
- Does the workers.dev preview need it? Harmless: `.dev` is an HSTS-preloaded TLD.
- Can a project remove HSTS? Override to `max-age=0` works through `security.headers`; no new switch needed.

## Pitfalls

- Hand-copied header lists in tests (csp-compiler, emdash-kit, write-profile, deploy-core) drift; update the expectations that pin the exact `_headers` text and keep one red-first test for the new line.
- Docs listing "three baseline headers" go stale; update setup.md and the write-policy.ts comment in the same diff.

## Off route

- Media worker responses lack all baseline headers; a separate gap not seen in the report's audit. Record only.
- Rebuilding and redeploying the reporter's site is consumer work after a framework update.

## Split

One issue, one leaf: add the HSTS pair to `BASELINE_HEADERS`, update pinned expectations and docs. No external operation; deploy-time serving of `_headers` lines is already shown live by the other baseline headers on the reporter's site (intake).

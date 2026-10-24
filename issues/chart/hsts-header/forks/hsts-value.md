# HSTS baseline value

## Question

Q1: Which `Strict-Transport-Security` value does `BASELINE_HEADERS` in `write-policy.ts` add for every framework-built site?

### Carries

- Locks: none before this fork. Autopilot session (CHART.md Mode record); A answers.
- Related: slots/map-A.md, map-B.md, map-C.md, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.
- Operator words: INTAKE.md `Source: operator 2026-10-21 wA:pMT`. Report example value (#329): `max-age=31536000; includeSubDomains`, without `preload`.

## Findings

- better-than-training, inspected 2026-10-21: `write-policy.ts` `BASELINE_HEADERS` holds X-Content-Type-Options, Referrer-Policy, X-Frame-Options; `mergeSecurityHeaders` overrides a baseline name case-insensitively from analytics `security.headers`; `renderHeaders` writes the `/*` block. `dev-build-emdash/scripts/write-profile.ts` writes `src/emdash/security-headers.json` from `mergeSecurityHeaders` and `pattern-emdash-worker.ts` `wrapResponse` sets it outside `/_emdash`. One edit covers static and EmDash. (A,B,C)
- better-than-training: `integrations/seo-spider/shared.ts` full-export filters include `Security:Missing HSTS Header`, a presence check; `spider-findings-triage.md` rates it `error` and `auto-fixable` with framework values. No audit change. (A,B,C; C corrected its path claim in rebuttal)
- better-than-training: OWASP HSTS Cheat Sheet (https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html, read 2026-10-21): includeSubDomains is useful only if all present and future subdomains are HTTPS and blocks HTTP-only pages; preload can have permanent consequences. RFC 6797 §§6.1, 11.4 (B): subdomain coverage optional, HTTP-only descendants fail. Report URI docs: one year is the common settled max-age; preload removal takes months. hstspreload.org (C): preload must be opt-in.
- better-than-training: Cloudflare static-assets headers doc (https://developers.cloudflare.com/workers/static-assets/headers/, read 2026-10-21) lists no restricted names and says `_headers` is not applied to Worker-generated responses. Cloudflare's asset worker source bundled in miniflare 5.20260926.1 (`~/.bun/install/cache/miniflare@5.20260926.1-3db03a75bf16f64f@@@1/dist/src/workers/assets/assets.worker.js`, `handleRequest` ends with `attachCustomHeaders`, from `workers-shared/asset-worker/src/handler.ts`) applies any rule name with no restriction list, on the path `env.ASSETS.fetch` reaches; `dev-cf-workers-deploy/kit/media-range.mjs` copies ASSETS response headers on every branch. So worker-first media responses inherit the line. Limit: local bundled copy of the open-source worker, not an edge call. (A; C spot-checked; B accepted without local verification)
- better-than-training: `dev-build-astro/scripts/verify-csp-freshness.ts` `run` re-renders `_headers` and exits `HEADERS_STALE` for every site built before the change, returning it to the build owner. `deploy-core.ts` prep only compares `public/_headers` with `dist/_headers`, so identical old files still pass prep. (B correction, A verified 2026-10-21)
- Disagreements: C picked includeSubDomains in its map and withdrew it in rebuttal. B asked for a media test and served-header proof and withdrew both as leaf prerequisites in rebuttal; B keeps that the reporter's site is not claimed repaired until it rebuilds and serves the header.

### Round (written by A in pane wA:pMT, answered by A under autopilot)

This round settles the one value every framework-built site will send. It comes first because the leaf is a one-line baseline change around this choice.

1 · Which HSTS value should every framework site send?

HSTS tells a browser to use HTTPS only for this host for `max-age` seconds, and the browser remembers that for the full period. The framework controls the site's own host. It does not control the client's other subdomains, such as a mail portal or a CRM funnel. Evidence: `write-policy.ts` `BASELINE_HEADERS`. The audit only checks that the header is present.

Research: better-than-training · OWASP HSTS cheat sheet and RFC 6797 §11.4, read 2026-10-21 · includeSubDomains breaks HTTP-only subdomains and preload is near-permanent · removed preload and made subdomain scope the deciding question.

- 1a (recommended) `max-age=31536000` only. Covers the host the framework serves, which is already HTTPS-only on Cloudflare, so nothing can break. A client who wants subdomain cover sets it through `security.headers`.
- 1b `max-age=31536000; includeSubDomains`. Adds subdomain cover, but for one year every visitor's browser refuses HTTP on all client subdomains, including ones the framework never built.
- 1c Short `max-age` (one day) to be raised later. Nothing records when to raise it, so it stays weak forever.

Pitfalls avoided: a year-long lockout of client subdomains is removed by leaving includeSubDomains out. Preload creep is removed by writing "no preload" where the value is defined. Docs still showing includeSubDomains are fixed by updating the guide's HSTS section in the same leaf.

Reply `1a`, or a numbered free-text answer.

Challenge check: a scanner like Lighthouse's "strong HSTS" note or an SSL grade may still flag missing includeSubDomains and preload. That is advice, not the framework audit's error, and a client can opt in per project. B and C hold no remaining disagreement (slots/map-rebuttal-B.md, map-rebuttal-C.md).

## Taken

A's pick under autopilot, 2026-10-21: **1a**, `Strict-Transport-Security: max-age=31536000` with no includeSubDomains and no preload, added as the fourth `BASELINE_HEADERS` pair after X-Frame-Options.

Reason: the framework owns only the serving host, which is HTTPS-only already, so the header can break nothing it does not own, and the audit's presence check passes. Simplicity and removing risk over adding scope.

Rejected: 1b includeSubDomains (year-long lock on subdomains the framework does not control; OWASP, RFC 6797 §11.4); 1c short ramp (no state to raise it later); preload (near-permanent, opt-in by owner only); opt-in-only (ordinary builds keep failing their own audit).

Binding avoidance: the definition carries a "no preload, no includeSubDomains: the framework does not own client subdomains" note; override through `security.headers` stays the only way to change or zero it (`max-age=0`); `csp-security-guide.md` HSTS section and the docs naming the baselines change in the same leaf.

Consultant dissent: none standing (B, C rebuttals).

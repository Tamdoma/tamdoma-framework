# Map C: hsts-header

Destination (operator tier, INTAKE.md #329): a framework-built static site serves `Strict-Transport-Security` from its generated `_headers`, so the framework's own technical SEO audit stops rating every URL an HSTS error. Reporter example value: `max-age=31536000; includeSubDomains`, without `preload`.

Tier key: OP = operator/intake, PR = practitioner (inspected file named), BT = better-than-training (outside source, URL, read 2026-10-21), MK = model knowledge (no stronger source found in searches above).

## Ground facts

- F0a (PR) One author exists. `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `BASELINE_HEADERS`, `mergeSecurityHeaders`, `renderHeaders`: the `/*` block is CSP plus exactly 3 headers (nosniff, Referrer-Policy, X-Frame-Options DENY). No STS anywhere in `.claude` code except docs and audit text (grep 2026-10-21).
- F0b (PR) Adding one entry to `BASELINE_HEADERS` propagates to both consumers for free: static `_headers` via `renderHeaders`, and EmDash `src/emdash/security-headers.json` via `dev-build-emdash/scripts/write-profile.ts` calling `mergeSecurityHeaders` (then `dev-build-astro/kit/emdash/pattern-emdash-worker.ts` `wrapResponse` sets that map outside `/_emdash`). Order in the array becomes file order and JSON key order.
- F0c (PR) Per-project override already works: `mergeSecurityHeaders` replaces a baseline name case-insensitively from analytics `security.headers` (parsed by `_shared/libraries/csp/security-headers.ts` `parseSecurityHeaders`). Reserved-name refusal (CSP pair, X-Robots-Tag) lives only in `renderHeaders`, deliberately not in the EmDash path.
- F0d (PR) Freshness is byte-exact: `dev-build-astro/scripts/verify-csp-freshness.ts` re-renders the whole `_headers` and exits `HEADERS_STALE`; `dev-cf-workers-deploy/scripts/deploy-core.ts` prep halts `HEADERS_STALE` when `public/_headers` differs from `dist/_headers`. Any baseline change makes every existing consumer build stale until rebuilt. That is the intended forcing function, not a defect.
- F0e (PR) Audit side needs no new detection. `test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` Severity Table: missing HSTS on HTTPS = `error`; Fixability Table: `auto-fixable`, "use exact framework/config values". Ingest (`spider-findings-ingest.md`, `scripts/check-ingest-input-completeness.ts`) maps the Spider `Security:Missing HSTS Header` export and reads no header values, so it judges presence, not value quality. Note: the brief names `integrations/seo-spider/shared.ts`; that path does not exist in this repo. `security-audit.md` Security Headers Analysis rates missing STS "Medium", which disagrees in wording with the triage `error`; leave that alone.
- F0f (PR) Precedent value already in docs: `dev-build-astro/libraries/csp-security-guide.md` section "Strict Transport Security (HTTPS)" shows `max-age=31536000; includeSubDomains`, but only as SSR middleware code, so it never runs for static Workers-assets sites. This matches the reporter's suggested value.

## Material forks

### F1. What value?

- O1 `max-age=31536000; includeSubDomains` (OP example, PR guide precedent). Breaks/invites: this is the only baseline header browsers cache as client state. Every other baseline header is reversible on next deploy; STS is not. A visitor who saw it stays locked to HTTPS for a year, including on all subdomains. Any HTTP-only subdomain of a client domain (legacy host, vendor verification host, non-Cloudflare staging) becomes unreachable for those visitors. Cannot be recalled early; only `max-age=0` on a later HTTPS visit clears it.
- O2 `max-age=31536000` without `includeSubDomains`. Safer for unknown subdomains, still a year of lock-in on the exact host. Leaves subdomain downgrade open and fails preload eligibility and some scanner grades later (MK; no repo source grades value quality, per F0e).
- O3 Short ramp (days, then raise). Safest rollout, but the framework has no per-site state tracking when each site first served STS, so the ramp is manual per project or never raised. Spider presence check passes either way (F0e), so a forgotten short value looks fixed while giving weak protection.
- O4 Add `preload`. Rule off route (see R1). BT: hstspreload.org (read 2026-10-21, https://hstspreload.org/) says preload must be opt-in, removal is slow and painful, and list inclusion cannot easily be undone.
- My call: O1, because framework sites are custom-domain Cloudflare deploys where apex and www are HTTPS by construction (PR: `deploy-core.ts` go-live flow), and O2 invites a second audit/scanner complaint later. The deciding question is Q1 below, and it is a domain-inventory question, not a code question.

### F2. Where is it authored?

- O1 `BASELINE_HEADERS` in `write-policy.ts` (F0a/F0b). One change covers static and EmDash, travels with the build, and is what the triage "exact framework values" wording assumes. Invites: golden tests churn (F5) and the stale-build wave (F0d), both one-time.
- O2 Cloudflare zone HSTS setting. BT: Cloudflare documents zone HSTS serving the header for all HTTPS requests (read 2026-10-21, https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/). It would also cover Worker responses (F4), but it lives outside the repo, per zone, set by hand, invisible to `HEADERS_STALE` checks, and absent on workers.dev and any non-Cloudflare target. Combined with O1 later, it risks duplicate STS headers (R3). Reject as primary; it stays a per-site workaround.
- O3 Keep per-project `security.headers` (status quo workaround in intake). Rejected: forgotten per project, which is exactly how #329 happened.
- O4 Downgrade the audit severity instead. Rejected: hides a real gap and contradicts the triage table's own `auto-fixable` classification (F0e).

### F3. Override and opt-out semantics

- O1 Override-only, same as the other three baselines (F0c). An existing project that already set STS via `security.headers` (the documented workaround) keeps its value, one line, no break. A project that must not send STS overrides with `max-age=0`, which is the standard STS deletion value (MK; MDN syntax page read 2026-10-21, https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security, lists `max-age` as the required directive). Invites: no clean "remove the line" mechanism exists for any baseline header today, and an empty-string override would render an invalid empty header; do not invent removal syntax in this leaf.
- O2 Reserve STS like CSP in `renderHeaders`. Rejected: breaks every project using the current workaround on the static path, while the EmDash path (no refusal by design, F0c) would still accept it, creating a static/EmDash split for one header.

### F4. Coverage beyond `_headers` (Worker-generated responses)

BT: Cloudflare states `_headers` rules are not applied to responses generated by Worker code, including with `assets.run_worker_first` (read 2026-10-21, https://developers.cloudflare.com/workers/static-assets/headers/). So F2-O1 covers static asset responses only. Three Worker surfaces remain:

- EmDash (PR): already covered outside `/_emdash` via the merged map (F0b). Inside `/_emdash`, `wrapResponse` in `pattern-emdash-worker.ts` skips the whole map because the admin SPA and API set their own headers. STS does not break inline scripts, and once a browser has STS for the host from any public page it applies host-wide, so the skip costs little. Options: leave the skip (my call), or special-case STS inside `/_emdash`, which breaks the "one map, one owner" design in `pattern-emdash-middleware.ts` and the kit README for near-zero gain.
- Media worker (PR): `dev-cf-workers-deploy/kit/media-range.mjs` `serveMediaRange` copies headers from `env.ASSETS.fetch(...)` into new 200/206/416 responses; `deploy-core.ts` routes media extensions worker-first (`MEDIA_ROUTE_PATTERNS`). Whether the `ASSETS.fetch` subresponse carries `_headers` headers is unproven either way from the code. If it does not, audio/video URLs still fail the audit after the baseline fix. Fix options if proven broken: hardcode the STS value in the standalone `.mjs` kit (duplicates the constant, will drift), or accept media findings. Decide only after proof E2.
- Upload and lens review workers (PR): `kit/upload-worker.mjs` sets its own small header set on private `no-store` downloads; `kit/lens-review-worker.mjs` passes through `ASSETS.fetch` for review hosts. Neither is crawlable public content. Off route.

### F5. Test and doc churn (same leaf, not optional)

- PR exact-output pins: `.claude/hooks/tests/csp-compiler.test.ts` (two `/*` rule arrays), `dev-build-emdash/test/write-profile.test.ts` (`expectedBaseline` JSON and the merge test). Derived tests (`csp-headers-freshness.test.ts`, `csp-spine.test.ts`, `csp-build-materialization.test.ts` fixture, `deploy-core.test.ts` HEADERS_STALE cases) render or copy from the writer and should pass unchanged; the leaf must confirm, not assume.
- PR judgment call: `dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json` is a committed fixture map read dynamically by `worker-response.test.ts` and `cache-response.test.ts`. Adding STS there makes the fixture match what conversion now writes; not adding it leaves tests green but the fixture stops representing a real conversion. Add it.
- PR docs that enumerate the three baselines and must change together: `write-policy.ts` header comment, `csp-security-guide.md` "Project CSP: the Contribution Model", `dev-build-astro/subroutines/phases/setup.md` "Pre-build CSP policy" paragraph. `csp-security-guide.md` "Other Security Headers / Recommended Headers" snippet also omits STS (it sits in the next subsection) and shows `X-XSS-Protection` and `Permissions-Policy`, which are not baselines; fix the STS mention there only if touching that section is free, do not adopt the other two headers (R4).

## Practitioner questions

- Q1 Does every client domain the framework ships have all subdomains HTTPS-capable? This decides F1 O1 vs O2. The framework controls apex and www; it does not control a client's other subdomains. (PR basis: `deploy-core.ts` canonical host config; risk per F1.)
- Q2 Did any of the 140 flagged URLs in #329 include media extensions (mp4, mp3, etc.)? If none, F4 media is theoretical for audits but still true for browsers.
- Q3 Which live consumer sites already use the `security.headers` STS workaround or zone HSTS? They decide whether R3 (duplicate headers) is real. Not answerable from this repo.
- Q4 Is any framework site served on a plain-HTTP custom domain or a host where HTTPS is optional? Browsers ignore STS received over HTTP (MK), but one HTTPS visit locks the host for `max-age`.
- Q5 Does the Spider export flag STS on non-HTML assets at all, or did #329's 140 come mostly from HTML? Intake says images, fonts, JS, CSS, sitemap included, which are static-asset responses and covered by F2-O1.

## Pitfalls over the work's lifetime

- R1 Sticky client state: STS cannot be rolled back per visitor (F1). A later need to serve anything over HTTP on that host or a subdomain waits out the year.
- R2 Preload creep: someone later adds `preload` to chase a scanner grade. That is a separate, near-irreversible decision per hstspreload.org (BT, above). The leaf should state "no preload" where the value is defined so the next editor sees it was deliberate.
- R3 Duplicate STS: a site that enabled zone HSTS as a workaround, then rebuilds, may serve two STS headers. Proves out only with live curl (E3). Browsers process one; scanners may complain. (MK on browser behavior; CF docs do say `_headers` overrides what Cloudflare ordinarily sends, BT above, but zone HSTS interaction is not stated there.)
- R4 Baseline creep: this leaf will invite "also add Permissions-Policy" etc. Each new baseline restarts the stale-build wave (F0d) and the subdomain question class. Keep to STS.
- R5 EmDash divergence: because reserved-name refusal is static-only (F0c), any future attempt to lock the STS value centrally must touch both paths or accept the split. F3-O1 avoids creating that pressure now.
- R6 Fixture drift: if the emdash-kit fixture map is not updated (F5), future parity tests compare against a map conversion no longer writes.

## Ruled off route

1. `preload` directive and any preload-list submission (R2, BT).
2. Cloudflare zone HSTS as the fix (F2-O2): out of repo, per-zone, untestable here.
3. Audit severity downgrade or value-quality judging in spider ingest: ingest reads no values by design (F0e); adding value checks is a new capability, separate chart.
4. Bundling other headers (`Permissions-Policy`, `X-XSS-Protection`) from the guide's Recommended snippet (R4).
5. Staged `max-age` ramp machinery and new opt-out config schema (F1-O3, F3): no per-site state exists; override to `max-age=0` is the escape hatch.
6. Backfilling or redeploying consumer sites from this repo: they pick the header up on next build, forced by `HEADERS_STALE` (F0d).
7. SSR template `kit/pattern-middleware.template.ts` changes: it is an auth template example, not the static pipeline that failed. Note it as a known adjacent gap only.

## Leaf split

- L1 (one leaf, the whole core): add STS to `BASELINE_HEADERS` with the F1 value, update the exact-output tests and the emdash-kit fixture map (F5), update the three enumerating docs (F5), state "no preload" at the definition. EmDash and static are deliberately not split: they share `mergeSecurityHeaders`, so splitting guarantees a window where they disagree.
- L2 (conditional, only if E2 fails): media-worker STS in `media-range.mjs` plus its tests. Split because it duplicates the constant into a standalone kit file and needs its own live proof; do not build it speculatively.

## External operations a leaf must prove

- E1 Live or local-serve proof that a built static site's responses (HTML plus one CSS or image asset) carry the STS header from `_headers`. A wrangler/miniflare serve of the built `dist` is enough if it applies `_headers`; a deployed curl is stronger. Unit tests only prove file content.
- E2 Curl one worker-first media URL (or the existing media-range live harness, `dev-cf-workers-deploy/test/live/media-range-live.ts`) and record whether baseline headers survive `ASSETS.fetch`. This gates L2.
- E3 If any live site is known to use zone HSTS (Q3), curl it after a rebuild and check for duplicate STS headers (R3). Skip if none is known; state that.

Most important point: this is a one-line baseline change with two real decisions, the `includeSubDomains` lock-in across client subdomains (F1/Q1) and whether worker-first media responses inherit `_headers` at all (F4/E2). Everything else is mechanical churn in one leaf.

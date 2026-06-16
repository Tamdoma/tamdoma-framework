# Seeded Issue

## User Intent Snapshot

The operator needs the Cloudflare Workers deploy lane to diagnose production custom-domain readiness correctly. A failed public HTTPS check should tell the next agent whether the problem is stale DNS, Cloudflare authoritative DNS, TLS certificate deployment, or route serving. The framework should not collapse all of those into one ambiguous "liveness failed" result, and it should not recommend certificate-pack remediation before proving that normal DNS is reaching Cloudflare.

## Observed Symptom

During `landing-pages` go-live for `lp.reliableclinicalexperts.com`, the framework and follow-up report treated the public HTTPS failure as a stuck Cloudflare Workers Custom Domain certificate. Fresh checks showed a more precise state: Cloudflare authoritative DNS and major public resolvers returned Cloudflare edge IPs, and direct SNI checks against those Cloudflare IPs served a valid certificate for `lp.reliableclinicalexperts.com`; the local/default resolver still returned a stale CNAME to `hostedc40.carrierzone.com`, whose TLS endpoint presented no matching certificate.

The shared deploy code has no readiness step that records this distinction. `runGoLive` only performs a narrow DNS record preview through the Cloudflare API, applies the custom-domain mutation, and then calls `checkLiveness` against `https://${config.worker.canonical_host}/`. The evidence schema stores one `liveness_check`, so DNS convergence, resolver identity, SNI certificate details, and route-level HTTP results are not represented as separate facts.

## Expected Behavior

Workers custom-domain go-live should produce structured readiness evidence before classifying a failure. It should confirm Cloudflare authoritative DNS, compare multiple recursive resolvers including the system default resolver, verify TLS SNI certificate coverage only after DNS convergence, and then fetch the declared production routes over the normal public path. A stale resolver path to a non-Cloudflare origin should halt as DNS propagation or resolver-cache drift, not as a Cloudflare certificate-pack failure.

## Violated Intent

The deploy lane is supposed to be a go-live quality gate for outward-facing production changes. A quality gate that cannot distinguish "the request never reached Cloudflare" from "Cloudflare has no usable certificate" sends the operator toward the wrong remediation, risks unnecessary detach/reattach or certificate deletion, and leaves the downstream agent without the evidence needed to repair the actual failure.

## Why This Is Systemic

The defect lives in the shared `dev-cf-workers-deploy` implementation and schema, not in one landing page. Every project using Workers Custom Domains inherits the same post-cutover readiness model: a name-filtered Cloudflare API DNS preview followed by a single canonical-host HTTP fetch. That model is insufficient for any custom-domain deployment where DNS propagation, resolver caches, generated Advanced Certificates, and route serving are separate failure surfaces.

The landing-page run exposed the issue because it had both an index-less route model and a stale local resolver path, but the broken contract is broader: the framework does not model DNS/TLS/route readiness as separate deploy evidence.

## Broken Systemic Contract

`validation/custom-domain-liveness` promises to verify the canonical production host after custom-domain attach, but the implementation only fetches one URL and stores one liveness result. It does not verify that normal DNS reaches Cloudflare, that the TLS peer certificate covers the hostname, or that failures are classified before remediation guidance is chosen.

## Scope Of The Problem

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `checkLiveness` only performs fetch-based HTTP 200 validation; `runBringUp` calls it with `config.worker.workers_dev_url`; `runGoLive` hardcodes `https://${config.worker.canonical_host}/`; `runGoLive` only uses `client.dnsRecords` as a pre-mutation record-shape preview, not as a readiness or resolver-convergence check.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`: the Cloudflare REST client exposes DNS records and custom-domain attach, but it has no certificate-pack or readiness-oriented DNS/TLS helpers.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`: `HttpLivenessCheck` and `GoLiveEvidence` cannot represent authoritative DNS, recursive DNS, SNI certificate, or per-route readiness evidence.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`: project config has `workers_dev_url`, `custom_domains`, and `canonical_host`, but no custom-domain readiness or production route declaration surface.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`: go-live evidence requires `liveness_check` but has no schema for DNS/TLS readiness classifications.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`: the custom-domain liveness subroutine is documented as "Fetch the canonical host and require HTML 200," which bakes the underspecified readiness model into the skill contract.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: the landing-page workflow requires route existence validation and deployment through the shared Workers deploy lane, so the shared lane needs route-aware and DNS-aware production readiness evidence for this project shape.

## Recommended Direction

Add a Workers Custom Domain readiness evaluator and use it from go-live before reporting success or certificate remediation. The evaluator should classify readiness in ordered layers:

1. Cloudflare authoritative DNS for each custom domain.
2. Recursive DNS convergence across the system default resolver plus public resolvers such as `1.1.1.1`, `8.8.8.8`, and `9.9.9.9`.
3. TLS SNI certificate presentation and SAN coverage for the canonical hostname after DNS convergence.
4. Declared route HTTP checks over the normal public path.
5. Structured evidence and halt codes that identify the failing layer.

Add or reuse a project liveness route surface so index-less packages can declare the routes that must return HTTP 200. Keep the existing `/` probe as the default for projects that do not opt into route-level checks.

Certificate-pack API inspection should be a later branch, not the first diagnosis. Only run `GET /zones/{zone_id}/ssl/certificate_packs?status=all` after DNS convergence is proven and Cloudflare edge still fails to present a matching certificate. That branch requires a token with Zone SSL and Certificates permissions; the Workers deployment token alone should not be assumed sufficient.

## Acceptance Criteria

- Go-live evidence records authoritative DNS, recursive resolver answers, TLS SNI certificate status, and route HTTP results as separate structured fields.
- A stale default resolver answer such as `lp.reliableclinicalexperts.com CNAME hostedc40.carrierzone.com -> 64.29.151.221` produces a DNS-specific halt and does not recommend deleting or recreating Cloudflare certificates.
- When Cloudflare authoritative DNS and public resolvers return Cloudflare IPs but one resolver remains stale, the evidence names the resolver and observed stale target.
- When DNS has converged but Cloudflare edge does not present a hostname-covering certificate, the evidence classifies the failure as certificate/edge readiness and then allows certificate-pack introspection with the proper token scope.
- `curl --resolve` or edge-pinned checks are allowed only as diagnostic evidence, never final go-live success evidence.
- Landing-page packages can declare production routes for liveness; all declared routes must return HTTP 200 over the normal public path.
- Existing projects without the new route/readiness fields preserve current default behavior.
- Tests cover at least: stale resolver DNS, valid Cloudflare certificate path, DNS-converged certificate failure, and route-level success with a permissible root 404.

## Constraints And Exclusions

- Do not make one-off changes to `lp.reliableclinicalexperts.com` DNS or router cache as part of this systemic issue.
- Do not delete or recreate Cloudflare certificate packs unless DNS convergence has already been proven and the edge still fails SNI certificate checks.
- Do not treat `curl --resolve` as production readiness.
- Do not force a root index onto landing-page packages; route-level production liveness is the intended model for index-less landing pages.
- The existing `deploy-liveness-root-assumption.md` seed already covers the root-only liveness assumption. This seed focuses on custom-domain DNS/TLS readiness classification and evidence. Implementation may coordinate the two, but this seed should not duplicate the whole liveness-route issue.

## Sanitized Evidence Summary

- The go-live deploy path uses `client.dnsRecords(zone_id, hostname)` only to preview unexpected DNS record types before custom-domain attach; it does not query authoritative or recursive DNS after attach to prove public-path convergence.
- The go-live deploy path hardcodes a single fetch to `https://${canonical_host}/`, so TLS, DNS, root-route, and route-serving failures collapse into one liveness outcome.
- The deploy evidence schema only records `liveness_check`, not the DNS resolver path, certificate subject/SAN/issuer, or per-route results.
- Current live checks showed Cloudflare edge IPs serve a certificate covering `lp.reliableclinicalexperts.com` and the campaign route returns HTTP 200 when the request reaches Cloudflare.
- The same live checks showed the local/default resolver still returned a stale CNAME to CarrierZone, and TLS failed on that non-Cloudflare path.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.spec/workspaces/landing-pages/infrastructure/deploy.yaml`
- `CF-LP-CERT-STUCK-REPORT.md`
- `CF-LP-DNS-CERT-SYSTEMIC-FIX.md`
- `issues/open/deploy-liveness-root-assumption.md`

## Doc/Code Tensions

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` describes `validation/custom-domain-liveness` as fetching the canonical host and requiring HTML 200, but the live Cloudflare Custom Domain problem requires DNS convergence and TLS SNI evidence before a canonical-host fetch is meaningful.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` expects route existence validation for production-ready landing packages, while `deploy-core.ts` hardcodes the canonical-host root for go-live liveness.
- Cloudflare Workers Custom Domain documentation says Cloudflare creates DNS records and issues certificates for the hostname, but the framework currently does not verify whether the real client resolver path is using that Cloudflare-created DNS before diagnosing certificate readiness.

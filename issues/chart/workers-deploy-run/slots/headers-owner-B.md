# Slot B: headers owner

## 1. Pick, reason and cost

**Make the pre-build policy writer the sole author of the complete `public/_headers`: CSP, baseline security headers and preview-host noindex. Build copies it into the published artifact; deployment verifies and ships it without editing it.** Extend the existing `write-policy.ts` entry point rather than introduce a second appender. Remove prep's built-to-source overwrite, or replace it with a consistency check against the authoritative built artifact. Prep must not independently compose headers after the build identity was recorded.

Host inputs belong in the existing deployment intake/config, available before the policy/build step. Compile them with the security policy, not from handwritten appended text. If a required custom staging hostname is introduced later, return to this same writer and rebuild before publishing. A host-scoped rule allows the identical artifact to remain noindex on preview while becoming indexable on the canonical host at go-live, without a blanket noindex toggle.

Cost: wire deployment host inputs into the pre-build writer and its freshness proof, remove the reverse copy, and cover Worker responses explicitly. `_headers` ownership alone cannot solve the Worker half of #254. Use the same owned policy data for the review wrapper and EmDash response handling, rather than a second independent list of security/noindex rules. Preserve EmDash's admin/API-specific policy distinctions instead of imposing a new site-wide CSP on them incidentally.

## 2. Rejected options

- **Prep appends security/noindex after CSP generation:** a later CSP run erases the append, while a post-build edit invalidates what the build proof describes.
- **Preserve arbitrary old `_headers` text while replacing CSP:** perpetuates unknown owners, overlapping rules and stale hosts. Model the needed policy inputs explicitly and render deterministically.
- **Put every response behind a new Worker just for headers:** unnecessary for static assets. Use the existing Workers where they already generate or rewrite responses.
- **Only emit `_headers`:** cannot cover SSR or Worker-generated responses. Asset response headers retained by the review wrapper are useful but do not prove every Worker response is covered.
- **Global noindex, removed at go-live:** risks shipping noindex to canonical production or removing it from still-public preview URLs. Keep the preview policy host-scoped.

## 3. Evidence and current run order

All repository evidence below is **better-than-training**, inspected 2026-10-16. Paths are relative to `.claude/skills/` unless stated otherwise. Source #254 in the permitted intake is **operator** evidence: prep removed the custom header-producing Worker, and the CSP writer erased the replacement rules. The systemic-structure Taken requires one contract and checks before consumption. The settled remote-source and review-route choices remain unchanged.

| Order / surface | Writer or reader today | Result and precedence |
|---|---|---|
| Before initial build and later policy regeneration | `dev-build-astro/subroutines/phases/setup.md:88` invokes `_shared/libraries/csp/scripts/write-policy.ts:387-392` | The writer replaces the entire source file with one global CSP block. Last invocation erases any appended non-CSP policy. |
| Astro build | `dev-build-astro/libraries/csp-security-guide.md:76` documents source-to-dist copying | `public/_headers` becomes `dist/_headers` byte-for-byte. A source edit after build does not update that artifact. |
| Completed-build identity | `dev-build-astro/kit/pattern-build-origin.cjs:41-60` | Reads the first built CSP line plus policy contribution fingerprint. It does not currently bind all security/noindex rules. |
| Local audit | `_shared/libraries/csp/effective-policy.ts:454-491`; `test-audit-technical-seo/subroutines/validation/security-audit.md:43` | Reads built `_headers` for CSP. Matching is path-based, not a complete host-rule/security-header validator. |
| Deployment prep | `dev-cf-workers-deploy/scripts/deploy-core.ts:1237-1242,1886-1895` | If `dist_root` supplies a file, copies it back over `public/_headers`; missing file warns, absent input does nothing. This copy currently runs for both static and EmDash. It wins over newer source bytes until the next policy run. `SKILL.md:283` saying EmDash skips this write contradicts the code and `subroutines/prep/emit-deploy-config.md:111`. |
| Prep config | `deploy-core.ts:1902-1910` | Static prep installs the review wrapper and writes assets-only Wrangler config. It no longer relies on a consumer's custom Worker to provide headers. |
| Bring-up | `deploy-core.ts:2628,2677-2684` | Wrangler deploy and the remote build consume assets/config. No new `_headers` author here. A remote build's artifact is what eventually serves, so retained source must reproduce the complete policy. |
| Review deploy | `deploy-core.ts:651-659,2114-2139,2225`; `kit/lens-review-worker.mjs:30-55` | Enables Worker-first routing, commits/pushes source/config, builds, probes staging. Wrapper fetches ASSETS, preserves response headers when rebuilding HTML, and reconciles CSP. It does not add baseline security or noindex itself. Non-HTML responses return unchanged. |
| Go-live | `deploy-core.ts:2779-2811,3170-3204` | Review-off and cutover rerender Wrangler config, not `_headers`. Canonical served CSP is compared with published identity. No general preview/security-header proof exists in that CSP comparison. |
| EmDash responses | `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:31-66`, `pattern-emdash-middleware.ts:20-35` | Worker applies compiled CSP to redirects, 410s and handler responses. Middleware adds missing security headers from JSON outside EmDash-owned paths. Neither inspected path supplies host-based noindex. These are response writers, not `_headers` writers. |
| Separate Pages pitch pipeline | `dev-create-pitch/subroutines/finalize/assemble-pitch-page.md:7`; `dev-cf-pages-deploy/scripts/deploy-core.ts:204-206` | Pitch procedure writes its own noindex file and Pages preflight reads it. This is a different artifact owner and should not be converted as incidental work here. |

`loadAnalyticsHeaders` at `deploy-core.ts:1222-1234` reads an analytics header map, not `_headers`; the inspected prep path does not call it. It is not an active second policy writer.

**Cloudflare documentation, better-than-training, read 2026-10-16:** [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/) supports absolute-host rules and hostname placeholders. Matching rules combine headers; repeated header values are comma-joined. Rules apply to static asset responses, not responses generated by Worker code. Worker-first and SSR applications need explicit response handling. Redirects take precedence over asset header rules. This rules out treating `_headers` as a universal response filter.

### Hosts and when they are known

| Host | Required behavior | Source / timing |
|---|---|---|
| `<worker>.<account-subdomain>.workers.dev` | Noindex during bring-up/review and whenever still reachable after go-live | Intake seeds `workers_dev_url`; prep stores it (`local-business-website.md:1058`, `deploy-core.ts:399`). Account registry and worker name derive the host (`deploy-core.ts:1064`). |
| Version and alias URLs | Noindex whenever enabled, including old reachable versions | Names are created at upload, but the Workers domain pattern is known before build. Cloudflare uses `<version-prefix>-<worker>.<subdomain>.workers.dev` and analogous aliases. [Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/), read 2026-10-16. |
| Review/staging host | Noindex | Current review probe uses `config.worker.workers_dev_url` (`deploy-core.ts:2225`), so staging is not a separate hostname in this runner. Any additional custom staging host needs an explicit intake declaration before the writer runs. |
| Canonical host | No preview noindex on the published production site | Intake seeds `canonical_host` (`local-business-website.md:1061`), before build. Attach/cutover and proof occur at go-live (`deploy-core.ts:3189-3204`). Intentional page-level noindex remains a separate content decision. |
| Redirect aliases / custom domains | Redirect to canonical; no duplicate indexable HTML. If an alias serves site HTML before redirection, it needs preview noindex | Intake seeds `custom_domains` (`local-business-website.md:1060`); go-live installs canonical redirect (`deploy-core.ts:3189`). Asset rules cannot be assumed to decorate an edge redirect response. |

For Workers hosts, the documented `https://:version.:subdomain.workers.dev/*` pattern covers both the ordinary Worker label and version/alias labels without knowing a version ID. A narrow account-specific placeholder rule is also possible. Use a placeholder for the hostname label and one path splat, not two splats. If a project intentionally chooses a workers.dev hostname as its public canonical site, that exception must be settled rather than silently noindexing it.

## 4. Pitfalls and what removes them

- **P1: Regeneration loses policy.** One deterministic source writer, no deploy appender/reverse overwrite. Repeated policy generation and source builds must preserve all required headers.
- **P2: Freshness proof covers CSP alone.** Bind the full compiled header policy and its host/security inputs to build evidence. A host-rule change must invalidate old evidence even if CSP contributions are unchanged.
- **P3: Worker routing bypasses the asset policy.** Test the real review wrapper and EmDash paths, including rewritten HTML, passthrough assets, redirects and error responses. Preserve inherited headers and apply missing policy from the same source. Do not claim that ASSETS inheritance guarantees generated-response coverage.
- **P4: Host overlap poisons canonical production.** Test effective headers for ordinary workers.dev, a version URL, staging, canonical and redirects before and after review-off. Canonical production must have no preview noindex; preview must retain it. Do not rely on later duplicate headers overriding earlier values.
- **P5: Late hosts cause post-build hand edits.** Read host policy from early intake; changes return to the writer/build owner. Prep verifies the produced policy before config changes and any push that can trigger deployment.
- **P6: Docs alone do not prove service behavior.** Required operation proof before handoff: serve a throwaway static asset and review Worker under representative hosts, then read actual security/CSP/robots headers. Also prove the EmDash response path in its supported harness. This work is pending; no live mutation was performed for these notes.

## 5. Missing questions

- **Q1:** Is “non-canonical” intended to include every custom alias that temporarily serves HTML, and can workers.dev ever be the chosen public canonical host? An explicit preview-host policy needs that boundary.
- **Q2:** Which existing input owns the baseline security values, including Referrer-Policy and framing policy? Preserve the approved values in a declared input or fixed baseline rather than inventing new settings from #254's abbreviated list.
- **Q3:** Is response-level parity for EmDash and the review wrapper part of this fork's done criteria? It must be included to claim the requested protection survives all named stages; file generation alone proves only assets.

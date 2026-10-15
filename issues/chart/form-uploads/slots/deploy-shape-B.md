# Slot B: deploy-shape blind notes

Read 2026-10-15 on main `28d1f011c`. No peer returns or fork Findings read. No deployment, resource creation or form submission performed.

## Q1 — Pick, reason and cost

Choose the site Worker with an explicit upload capability in the existing deploy skill. Keep `runtime: static|emdash`, with static-without-uploads unchanged. The capability owns the upload/download entry, dedicated R2 binding and reserved paths. Do not infer permission to deploy arbitrary application code from a hand-edited Wrangler file, or label uploads as EmDash just to obtain a Worker.

This gives the browser the same relative upload endpoint on workers.dev and the production domain, one release, and no cross-origin upload configuration. Its cost is a real change to deployment proofs: “Lens is off” can no longer mean “no Worker exists” for an upload-enabled site. It must prove the expected application entry/bindings remain while Lens injection is absent. Preserve the current absence proof for plain static sites.

| Stage | Site Worker capability | Separate upload Worker |
| --- | --- | --- |
| workers.dev review | Same-origin API. Review entry dispatches upload paths before asset/Lens handling. | Browser calls another host, requiring explicit CSP and CORS, or the site Worker proxies through a binding. Production zone routes cannot supply paths on the site's workers.dev host. |
| Production custom domain | Same handler and R2 binding, with selective Worker-first routing for its reserved paths. Ordinary asset hits retain asset-first delivery. | A distinct upload hostname works with CORS/CSP. A same-host zone route is possible to investigate on the owned zone but adds routing absent from workers.dev review. |
| Go-live | Remove Lens behavior, retain upload capability and bucket. Persist the resulting config for later Builds. | Site can remain assets-only only with a browser-visible separate endpoint or suitable production route. Upload service needs its own deployment, health proof and rollback ordering. |
| No upload declaration | No upload code, binding, bucket allocation or upload CSP contribution on a new plain static site. | Do not provision a service or grant its origin. Existing retained files need a removal policy under either option. |

**Review-composition is not automatically removed by this answer.** My concrete recommendation settles its static-site ordering: review entry routes only the declared upload/download paths to the upload module, and applies Lens only to asset HTML. Production uses the upload entry without Lens. Preserve review's `run_worker_first: true`, use narrow routing in production, and keep one upload implementation. Do not claim this is already chosen by the operator. It does not authorize Lens around EmDash pages.

## Rejected options

O1 — Separate public upload Worker: valid when independent service ownership or isolation is required, but neither is in this intake. It adds a deployed resource, endpoint identity, CORS/preflight policy, CSP origin and coordinated release/retirement. A production-only route does not give equivalent review behavior. With a same-origin service-binding proxy, it still requires a persistent site Worker and adds another service.

O2 — Put uploads only in the existing Lens wrapper, or keep a manually edited Wrangler main: review-off currently strips that entry and regenerates config. The functionality would disappear during go-live or the next build.

O3 — Add a third runtime or a separate deploy skill: uploads are a capability, not another page runtime. This duplicates deployment decisions and conflicts with the existing-skill lock. Do not broaden the shared static renderer so Pages/shutdown callers acquire upload behavior by default.

## Evidence: tier, source and date

E1 — Operator, `issues/chart/form-uploads/INTAKE.md:24-39`, read 2026-10-15: the requested conditional upload flow and local prototype already use one Worker, R2 and hidden URL fields. The intake explicitly says real R2, custom domains, Builds and wrapper composition were not tested. That supports the small architecture, not a deployed-success claim. `issues/closed/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md:7-9` locks the existing deploy skill and static default, and keeps EmDash outside Lens review.

E2 — Better-than-training, current repository, read 2026-10-15: `deploy-core.ts:651-690` under `.claude/skills/dev-cf-workers-deploy/scripts` fixes review main to the verified wrapper and requires ASSETS plus Worker-first true. `:435-449` requires kit-identical wrapper bytes. `:2759-2775` rejects main/binding at review-off, `:2785` persists regenerated config, and `:2854` emits absence proof. `:3170-3174` regenerates config again at domain attachment. All must preserve the declared capability consistently. The shared renderer `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts:94-114` has no application entry or R2. EmDash's separate renderer (`scripts/libraries/emdash-profile.ts:35,99-118`) already owns a fixed entry and MEDIA binding, so it must not be overwritten with the static upload entry.

E3 — Better-than-training, provider documentation, checked 2026-10-15: [Worker script routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) supports selective Worker-first path patterns and ASSETS fallthrough. [Routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) requires patterns within the owned zone, whereas [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) describes a Worker as the hostname's origin. These support one same-origin handler on both site addresses and show why a separate service's production route is not a workers.dev review solution. [R2 Workers API](https://developers.cloudflare.com/r2/get-started/workers-api/) supplies direct bucket access through a configured binding. [Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) describes build then deploy commands, so a one-off successful CLI deploy cannot prove subsequent repository builds preserve the entry and binding.

E4 — Practitioner search, read 2026-10-15: searched for Cloudflare team's first-hand static-assets/API/R2 deployment guidance. Cloudflare's platform team describes frontend, API and storage in one Worker in [its 2025-04-08 engineering announcement](https://blog.cloudflare.com/full-stack-development-on-cloudflare-workers/). This supports the integrated deployment model but is vendor evidence, not an independent comparison of these two designs. No stronger named independent deployment account was found for this exact review/go-live constraint. Current provider docs and the inspected framework remain the decisive evidence.

## Pitfalls and what removes them

R1 — Review removal or the next build silently drops uploads. The leaf must exercise capability-preserving config through prep, bring-up, review, review-off and go-live, followed by a repository-triggered rebuild. Required pre-handoff probe: real bucket, upload and download on workers.dev and a test custom domain, with Lens absent after review-off and links reaching a disposable Formspark form. This remains pending and requires the door's authorized test identity.

R2 — CSP blocks same-origin uploads. The brief's “connect-src self today” is not a compiler guarantee: `csp/scripts/write-policy.ts:41-46` under `.claude/skills/_shared/libraries` supplies default-src self, while `:147-158` emits an explicit Botpoison connect-src. Upload declarations must contribute connect-src self explicitly beside the Taken API origin. A real browser proof must use generated enforced headers.

R3 — Competing entry owners. The deploy owner composes the capability and Lens deterministically, with exact reserved paths rather than swallowing all /api/* traffic. Coordinate the same retained-entry proof with video-range if it selects a Worker. Do not implement video routing or a generic plugin system here. Dynamic upload responses need their own declared headers rather than assuming static `_headers` covers them.

R4 — Links break when workers.dev is disabled, or a field is removed. Keep bucket data through code rollback and settle the link-host/retention policy before promising lifetime availability. Test an already-issued link after the actual go-live transition. Host rewriting for form success/error controls does not rewrite uploaded-file links already stored by Formspark.

R5 — Same origin is mistaken for abuse protection. Both deployments need the storage-abuse decision before public upload writes. Moving the handler to another Worker does not bound storage. Resource cleanup must delete only test-owned objects, not a shared or retained customer bucket.

## Questions this fork does not ask

Q2 — Are uploads supported through static-to-EmDash conversion now? If not, refuse that combination before conversion destroys a working upload entry. The emdash-scope decision must define preservation or an explicit unsupported boundary.

Q3 — Which URL survives for submitted files, and what happens to review-upload links when workers.dev is disabled? This is separate from the selected storage lifetime and form redirects.

Q4 — Which declaration produces the deploy capability, who provisions its bucket, and what disables uploads without deleting retained downloads? Settle these with declaration/storage-abuse. Keep one authoritative declaration rather than independent flags that can disagree.

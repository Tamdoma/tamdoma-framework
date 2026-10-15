# Slot B: EmDash attachments

## 1. Pick, reason and cost

**D1 — Keep the static-only decision for this delivery. For a later EmDash attachment feature, reuse the private R2 upload service inside the existing EmDash Worker.** Both choices use Cloudflare already. Choosing the media library changes how attachments are admitted, listed, served and deleted, not the hosting provider. A separate attachment bucket preserves the agreed expiry and download rules without changing CMS media.

Today this framework has no demonstrated EmDash contact/quote-form provisioning path. Its add-offer flow declares no new forms. Formspark can still receive an ordinary browser form from an EmDash page, but the framework must wire its rendering, credentials/declaration, Botpoison, CSP and submission verification. Existing converted forms are not proof that this works. A third-party Forms plugin exists, but is not installed by the kit and explicitly does not implement file uploads [E5].

**D2 — Native media is possible through a custom integration, not anonymous access to the existing upload endpoint.** The installed API requires a user with `media:upload`. Plugins can expose a public route and, with `media:write`, upload bytes into the media repository. That route must supply the anonymous-input and abuse controls itself. Files then enter MEDIA plus the media database/listing. The ordinary file URL is publicly served through the Worker, despite the bucket itself being private. It allows inline images and caching, unlike our attachment contract. No general 30-day attachment expiry was found in the inspected upload/media path. Selective object and database cleanup would be new work. The standard upload allowlist also excludes DWG/DXF.

**D3 — Rough incremental work after static uploads pass:** estimates below are engineering judgment, not measured throughput or a delivery promise. They assume one standalone EmDash site, existing Formspark delivery, and no hub joins or live migration.

| Option | Additional leaves and size | Rough engineering effort |
| --- | --- | --- |
| Reuse private R2 approach | 3 medium leaves: EmDash form integration; compose upload routes into the existing entry and add UPLOADS/rate bindings plus kit/resource checks; deployed form/download/expiry and CMS regression proof | 3–6 person-days |
| Put attachments in native media, retaining the current attachment rules | 4–5 medium/large leaves: form integration; anonymous media adapter with abuse/type/size rules; attachment-only serving and expiry including database cleanup; admin/submission association if wanted; deployed and CMS regression proof | 7–12 person-days, contingent on a successful pinned-version spike |

The R2 route reuses the settled handler/settings, browser behavior and lifecycle policy. It must preserve EmDash's fetch fallthrough, scheduled handler, PluginBridge, redirects and CSP. It adds a second bucket binding, never replaces MEDIA or EmDash's `main`. Conversion continuity is another medium leaf for either option: retain the recorded bucket and routes, prove old links after cutover, and address hostname changes. The media route is cheaper only if the operator deliberately accepts CMS media's different serving, retention and file-type behavior.

## 2. Rejected options

**O1 — Point the browser at the existing media POST.** Anonymous callers receive 401. Do not give visitors a CMS token or weaken the admin API.

**O2 — Treat the Forms plugin as attachment support.** Its author explicitly lists file uploads as unimplemented. Adopting it also changes the submission inbox and notification integration and still leaves attachment work.

**O3 — Apply the 30-day lifecycle rule to MEDIA.** That bucket holds site media too. Even a selective object rule alone leaves media rows and any cached URLs to handle. Native-library retention needs its own design.

## 3. Evidence

All sources read **2026-10-15**. Installed paths below use prefix `/home/ivan/tmp-u11-scratch/landing/node_modules/`. The inspected `emdash/package.json:3` reports **1.0.1**.

**E1 — better-than-training, installed source:** `emdash/src/astro/routes/api/media.ts:49-52,113-116` gates listing/upload; `emdash/src/api/authorize.ts:36-41` returns 401 without a user; `@emdash-cms/auth/src/rbac.ts:33` assigns upload to Contributor. `emdash/src/plugins/types.ts:925-931,1893-1900` defines upload access and public routes. `emdash/src/plugins/context.ts:1061-1098,1793-1800` writes bytes and creates media records under the write capability.

**E2 — better-than-training, installed source:** `@emdash-cms/cloudflare/src/storage/r2.ts:41-61` writes R2 objects. `emdash/src/astro/routes/api/media/file/[...key].ts:58-105` serves public keys with caching and inline safe types. `emdash/src/api/handlers/media.ts:359-394` coordinates row deletion and storage cleanup. `emdash/src/api/handlers/media-allowlist.ts:19-28` lists supported types without CAD. These are not the settled attachment-serving or expiry semantics.

**E3 — better-than-training, repository source:** `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:63,69` configures MEDIA and the email plugin. `pattern-package.emdash.json` pins EmDash/Cloudflare 1.0.1 and installs no forms package. `pattern-emdash-worker.ts:53-71` wraps EmDash fetch and preserves its scheduled handler. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:93-119` renders the existing bindings and entry.

**E4 — better-than-training, repository source:** `.claude/skills/dev-build-emdash/scripts/add-offer.ts:90,958` declares `formEntries: []`. This proves missing framework integration, not that EmDash cannot host forms. **Operator:** the fork's partial reply chooses static uploads now and asks about native media. Earlier Taken sections supply the private-bucket, CAD, 30-day and download-header requirements used in the estimates.

**E5 — better-than-training, author documentation:** [Forms registry listing](https://plugins.emdashcms.com/plugins/@netdollar.dev/forms) documents contact forms, entry management, notifications and a separate frontend package. [Charl Kruger's Forms repository](https://github.com/charl-kruger/emdash-forms), Development and Scope, says tested with EmDash 1.0.1/Astro 7 and explicitly excludes uploads. This is documented availability, not a deployment we verified. Searches for EmDash forms/media integrations found no practitioner account establishing this exact anonymous CAD/expiry use case. Installed source is the stronger evidence for the pinned runtime.

## 4. Pitfalls and removal

**R1 — Native media URLs bypass attachment-only serving or expiry.** Before choosing media, prove a visitor attachment cannot also be downloaded through the public media route after expiry. Do not assume a folder makes it private.

**R2 — A plugin API exists but cannot carry the promised files.** A required spike must upload a 15 MiB CAD file through the chosen integration on 1.0.1 and prove its type checks, transport limits, listing, download and expiry. The declared methods alone do not prove that path.

**R3 — Upload composition breaks the CMS.** Tests preserve scheduled work, PluginBridge, redirects, CSP and ordinary pages, plus real anonymous form submission and error behavior. Deployed proof checks UPLOADS is separate from MEDIA and CMS images survive retention.

## 5. Questions the fork does not ask

**Q1 — Is the desired outcome simply receiving drawing links, or browsing customer attachments in the CMS admin?** Only the latter justifies the extra media-library integration.

**Q2 — Must EmDash retain the same CAD support, 30-day expiry and attachment-only/no-store downloads?** The estimates retain them. Relaxing them is a product decision, not a free consequence of choosing native media.

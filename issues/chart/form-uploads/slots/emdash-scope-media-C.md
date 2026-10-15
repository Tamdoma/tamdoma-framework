# emdash-scope, EmDash attachments, blind notes slot C

Installed source cited is EmDash 1.0.1 at `/home/ivan/tmp-u11-scratch/landing/node_modules/`, read 2026-10-15. Repo paths are framework root relative, at 28d1f011c.

## Pick

When an EmDash site ever needs attachments, keep the same Cloudflare approach: the exact upload paths are handled in the kit worker wrapper before the EmDash handler runs, files go to a second private R2 bucket, and the same kit handler, settings file, browser script and Formspark link flow carry over unchanged. Do not use the EmDash media library. Nothing is built now, 1a stands.

Why, in plain terms: the media library is a staff tool. Every upload route in EmDash first checks a logged-in user with the `media:upload` permission, and an anonymous visitor gets 401 (`emdash/src/api/authorize.ts:36-47`, called at `emdash/src/astro/routes/api/media/upload-url.ts:52` and `.../api/media/[id]/upload.ts:75`). There is no visitor upload door to reuse. The one door a visitor could use, a custom plugin with a public route, means writing and maintaining a framework EmDash plugin just to re-implement the checks the static handler already has, and the files still land as public site media with no expiry. The kit worker wrapper already proves the cheaper shape: `pattern-emdash-worker.ts` checks its redirect table first and falls through to the EmDash handler for everything else (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-68`). Upload paths are one more check of the same kind.

Cost of the pick, and the honest blocker: an EmDash site has no lead form today, so attachments have nothing to attach to. EmDash 1.0.1 has comments (a public submission with moderation, no file field), and no forms feature or form plugin in the installed packages. The framework's EmDash path has no Formspark wiring: add-offer declares `NO_ADDITIONS` with `formEntries: []` (`.claude/skills/dev-build-emdash/scripts/add-offer.ts:90,958`). A static HTML form posting to Formspark would work inside an EmDash-rendered page, but no routine emits one after conversion. That forms work is needed for both options below, and it is bigger than the attachment work itself.

Rough sizes, after the static upload work ships:

- Same Cloudflare approach: 2 leaves. Leaf 1 (medium): `renderEmdashWranglerConfig` gains the second R2 binding and `ratelimits` only when `worker.uploads` is recorded, emdash prep records the declaration instead of halting, emdash bring-up creates the bucket and its 30-day lifecycle rule beside D1, KV and MEDIA, the entry proof expects the extra bindings only for upload sites, and the kit byte check and pre-DNS upload probe run in the emdash branches. Leaf 2 (small to medium): the kit worker wrapper dispatches the upload paths to the kit handler before the EmDash handler, emitted by write-profile for upload sites. Reused unchanged: handler logic, settings file, bucket name record, browser script, email link flow. Conversion then preserves uploads, because paths, bucket and binding names do not change.
- EmDash forms, needed either way: 1 large leaf, arguably its own chart. The EmDash build learns to emit the declared form (Formspark action, Botpoison, picker and upload script, the `connect-src 'self'` CSP contribution) and conversion carries the form instead of dropping it. None of this exists.
- Media library: 2 to 3 leaves and still a worse fit. Leaf 1 (large): a new framework EmDash plugin (package, sandbox via PluginBridge, public route, `media:write` capability granted at setup, version pinning against EmDash upgrades) that re-implements origin, type and size checks inside the plugin. The framework today installs exactly one plugin and authors none (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:69`). Leaf 2 (medium): a cron expiry pass deleting form media after 30 days, plus separating lead files from site media in the admin library. Even then the settled privacy rules cannot be met (see Rejected).

## Rejected options

- Media library through its own routes: impossible for visitors. Both upload routes require a logged-in user with `media:upload` (evidence above). Giving site visitors EmDash accounts to send a quote form is not a real option.
- Media library through a custom plugin's public route: possible (`emdash/src/astro/public-plugin-api-routes.ts:36` serves routes marked `public: true` without a session, and plugins can hold the `media:write` capability, `@emdash-cms/plugin-types/dist/index.d.ts:114,129`), but rejected on fit. Media files are served to anyone who has the file URL, images inline with cache headers (`emdash/src/astro/routes/api/media/file/[...key].ts:37-50`), not private `no-store` attachments. The global upload allowlist is images, video, audio and pdf, so dwg and dxf drawings are refused (`emdash/src/api/handlers/media-allowlist.ts:19-28`). Ready media items never expire: system cleanup deletes pending uploads and orphan files only (`emdash/src/cleanup.ts:26-40`), and a bucket lifecycle rule cannot be used because storage keys are flat ULIDs in the same bucket as site media (`upload-url.ts:112`). Identical bytes dedupe to one existing media URL (`upload-url.ts:95-110`), so two clients sending the same drawing share one public link. Client filenames become media records shown in the admin library. Each point breaks a settled storage-abuse rule.
- A separate upload Worker beside EmDash: foreclosed in deploy-shape, and reintroduces the second deploy and route lifecycle.
- Making the media library accept visitors by loosening EmDash auth or patching installed source: forks an upstream product the framework only pins and upgrades. Rejected outright.

## Evidence

- better-than-training · installed source, read 2026-10-15 · `emdash/src/api/authorize.ts:36-47` and `emdash/src/astro/routes/api/media/upload-url.ts:52`, `emdash/src/astro/routes/api/media/[id]/upload.ts:75,101` · `requirePerm(user, "media:upload")` returns 401 with no user, and the byte upload also requires the pending item's owner · anonymous media upload does not exist.
- better-than-training · installed source · `emdash/src/api/handlers/media-allowlist.ts:19-28,30-39` · global allowlist is image, video, audio and pdf MIME types, widening only per configured file or image field on the same gated routes · dwg and dxf, the core drawing types, are outside it.
- better-than-training · installed source · `emdash/src/astro/routes/api/media/file/[...key].ts:37-50` and `emdash/src/astro/routes/api/media/upload-url.ts:95-120` · media is served by storage-key URL with safe types inline, keys are flat ULIDs, and identical content returns the existing item's URL · public, shared and non-expiring by design.
- better-than-training · installed source · `emdash/src/cleanup.ts:26-40` · cleanup covers pending uploads, orphan files, tokens and revisions, nothing age-expires ready media · the 30-day rule has no EmDash equivalent.
- better-than-training · installed source · `emdash/src/astro/public-plugin-api-routes.ts:30-45` and `emdash/src/plugins/routes.ts:66-111` · a plugin route can be marked public and run without a session · the plugin door exists, which is what makes the media option buildable at all, at plugin cost.
- better-than-training · repo at 28d1f011c, read 2026-10-15 · `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:4-7,52-68` · the consumer `src/worker.ts` is a kit pattern that already dispatches redirects before the EmDash fetch handler and wraps responses · the same-Cloudflare approach extends an owned seam, it does not modify EmDash.
- better-than-training · repo · `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:61-69` and `pattern-package.emdash.json` · EmDash storage is `r2({ binding: 'MEDIA' })`, versions are pinned (emdash and @emdash-cms/cloudflare 1.0.1), and the only installed plugin is `cloudflareEmail` · a second R2 binding is a render change, while an authored plugin is a new framework surface.
- better-than-training · repo · `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:35,93-119` · both EmDash renders emit their own `main` and the single `MEDIA` bucket through one input type with asserted binding ids · conditional extra bindings for declared sites fit this shape without touching plain EmDash output.
- better-than-training · repo · `.claude/skills/dev-build-emdash/scripts/add-offer.ts:90,958` · joined offers declare no additions and no form entries, and no EmDash build routine emits a Formspark form · forms come before attachments on EmDash, for either option.
- No outside source was needed. The installed 1.0.1 source is the version the framework pins and deploys.

## Pitfalls and what removes each

P1. The static kit entry only makes sense with an ASSETS fall-through, so the EmDash wrapper cannot call it later and the handler gets forked. Removed cheaply now: shape the static entry to also export a named handler returning a `Response` for the exact paths and `null` for everything else, without reading the body on a miss. Static's default export wraps it with `env.ASSETS.fetch`. Cost now is near zero, and the EmDash wrapper later wraps the same function with its own fall-through.

P2. Adding upload dispatch to the one kit worker pattern changes every EmDash site's worker. Removed by emitting the dispatch only when the site records `worker.uploads` (a write-profile branch), keeping plain EmDash sites byte-identical, and keeping the `PluginBridge` re-export so the sandbox binding still resolves (`pattern-emdash-worker.ts:4-7,32`).

P3. The EmDash worker rebuilds every response to set the CSP header (`pattern-emdash-worker.ts:39-49`). Upload and download responses passing through that rebuild keep their status and headers, but the upload request body must reach the handler unconsumed. Removed by dispatching on path before the EmDash handler runs, proved by the same probe as static (POST a small file, GET it back, check headers) against the EmDash workers.dev host.

P4. The pre-launch Access gate on EmDash workers.dev blocks an unauthenticated upload probe. Removed by probing with the gate's Access headers where the entry proof already does, or after the gate closes, and never before the gate exists. The future leaf must name which.

P5. A plugin with `media:write` and a public route is an unauthenticated write into the site's media bucket if its own checks have a hole, and every EmDash upgrade can break it. Removed only by not building the media option. This is a standing cost the rough leaf sizes above do not capture.

P6. EmDash upgrades change the `@emdash-cms/cloudflare/worker` export shape, and the kit wrapper composition breaks silently for upload dispatch. The pattern header already records it was verified against 1.0.1 source (`pattern-emdash-worker.ts:4-7`). Removed by the existing entry proof at bring-up plus the upload probe, both failing loudly on the first upgraded site instead of in production forms.

## Questions the fork does not ask

Q1. Does any current or planned EmDash site need a lead form at all, with or without attachments? The forms leaf is the expensive part and no site is named. If EmDash sites take enquiries by phone or email sections, this whole question stays closed until one asks.

Q2. Should the static upload leaf export the named handler now (P1), accepting a small shape decision for a runtime that is refused today? My view: yes, because it is free now and a refactor later.

Q3. When the EmDash path lands and conversion starts preserving uploads, do links issued while static keep working after conversion? Paths, bucket and domain are unchanged under my pick, so they should. Does any fork need to promise and test that, or is 30-day expiry short enough that nobody cares?

Q4. EmDash comments already accept public submissions with moderation. If a future EmDash site wants quote requests inside EmDash instead of Formspark email, is that a forms feature to chart separately, and would attachments then belong to that feature rather than to the Formspark link flow?

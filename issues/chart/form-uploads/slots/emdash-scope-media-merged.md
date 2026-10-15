# emdash-scope EmDash attachments, merged notes

Sources: [A](emdash-scope-media-A.md), [B](emdash-scope-media-B.md), [C](emdash-scope-media-C.md). 2026-10-15 at 28d1f011c. NM = /home/ivan/tmp-u11-scratch/landing/node_modules, EmDash 1.0.1, the kit pin.

## Options for attachments on an EmDash site
- Same Cloudflare approach inside the EmDash Worker, later (A,B,C). The kit worker already dispatches its redirect table before the EmDash handler (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-68`), so the two upload paths go first the same way. The EmDash render adds a second private bucket and the `ratelimits` bindings beside `MEDIA` only when `worker.uploads` is recorded (`emdash-profile.ts:93-119`), and bring-up adds the same 30-day rule (A,B,C). Same handler, settings file, browser script and Formspark link flow (A,B,C). Conversion then keeps uploads because paths, bucket and binding names don't change (C).
  - Reason: client drawings are private, short-lived files, and the settled design already fits them. An EmDash site is still a Cloudflare Worker (A,B,C).
  - Size after static ships: attachments are 1 or 2 leaves (A), 2 leaves, one medium and one small to medium (C), or 3 medium leaves including EmDash forms and a deployed proof (B).
- EmDash media library, rejected (A,B,C).
  - Visitors can't use its upload routes: every route needs a logged-in user with `media:upload`, contributor or above, and an anonymous caller gets 401 (NM/emdash/src/api/authorize.ts:36-47, `astro/routes/api/media.ts:116`, `media/upload-url.ts:52`, NM/@emdash-cms/auth/src/rbac.ts:31-37) (A,B,C).
  - The only visitor door is a custom framework plugin with a public route and `media:write` (NM/emdash/src/astro/public-plugin-api-routes.ts:30-45, C). The framework authors no plugins today and installs one (`pattern-emdash-astro-config.mjs:69`, C). Plugin bodies cap at 8 MiB, 1 MiB per part by default (NM/@emdash-cms/plugin-types/dist/index.js:4-8), below 15 MiB (A).
  - Files land as public site media: served by key with images inline and cached (`media/file/[...key].ts:37-105`), listed to every editor, never expiring (`cleanup.ts:26-40,95-100`), deduplicated so two clients sending the same file share one link (`upload-url.ts:95-110`, C), and the type list has no DWG or DXF (`media-allowlist.ts:19-28`) (A,B,C).
  - The 30-day rule can't apply to `MEDIA` without deleting site images, since keys are flat ULIDs in one bucket (A,B,C).
  - Size: 4 to 5 medium or large leaves plus a spike on 1.0.1 (B), or 2 to 3 leaves plus a standing plugin maintenance cost on every EmDash upgrade (C).
- A third-party Forms plugin exists for EmDash 1.0.1 and explicitly excludes file uploads (https://github.com/charl-kruger/emdash-forms and https://plugins.emdashcms.com/plugins/@netdollar.dev/forms, read 2026-10-15) (B).

## The blocker: EmDash sites have no forms in this framework
- EmDash 1.0.1 ships no forms feature. Comments are its only public write, with no file field (A,B,C).
- The framework's EmDash path emits no Formspark form: add-offer declares `formEntries: []` (`dev-build-emdash/scripts/add-offer.ts:90,958`), and the kit block map has no form block (`dev-build-astro/kit/emdash/block-map.json`) (A,B,C). A plain HTML form posting to Formspark would work on an EmDash page, but no routine emits one (B,C).
- Forms on EmDash are needed for either option and are bigger than the attachment work: a form block, Formspark and Botpoison rendering in EmDash templates, CSP in the EmDash Worker, a forms declaration from EmDash content, and conversion carrying the form (A,B,C). One large leaf or its own chart (A,C).

## Evidence
- better-than-training: installed EmDash 1.0.1 source, read 2026-10-15 (paths above) (A,B,C). The docs at docs.emdashcms.com were not read. The installed source is the pinned runtime (A,B,C).
- better-than-training: repo kit worker, EmDash render, add-offer and block map at 28d1f011c (A,B,C).
- B's day estimates are engineering judgment, not measured (B).

## Pitfalls and what removes each
- Upload dispatch changes every EmDash site's worker: emit it only when `worker.uploads` is recorded, keep plain EmDash sites byte-identical, keep the `PluginBridge` re-export and scheduled handler (B,C).
- The EmDash Worker rebuilds responses for CSP: dispatch on path before the EmDash handler, proved by the same POST and GET probe on the EmDash host (C).
- The pre-launch Access gate on EmDash workers.dev blocks an anonymous upload probe: probe with the gate's Access headers or after the gate closes (C).
- The static upload file can't be reused because it ends in `env.ASSETS.fetch`: C proposes exporting a named handler now that returns a response for the exact paths and nothing otherwise.
- A converted site loses its form, not only its uploads: the conversion refusal stays until EmDash forms exist (A).

## Where slots differ
- How big the attachment work is after static ships: 1 to 2 leaves (A,C) vs 3 medium leaves counting EmDash forms and a deployed proof (B).
- Shaping the static upload file now for later EmDash reuse (C) vs adding nothing for a runtime that is refused today (A).

## Open questions raised
- Does any current or planned EmDash site need a lead form at all (C)? Should "forms on EmDash sites" be filed as its own seed (A)?
- Does the owner want to receive drawing links by email, or browse attachments inside the CMS (B)? Only the second justifies the media library.
- Should links issued while static keep working after conversion be promised and tested (C)?

## Rebuttals
- B R1, accepted: conversion keeping uploads is not automatic. It needs the recorded bucket and form preserved, the handler deployed and the old link hostname reachable, proven by an old-link check after conversion. B counts that as another medium leaf.
- B R2, accepted: the 8 MiB cap applies to the plugin route only. A custom route in the site Worker could write media too, but media serving, no expiry and the missing CAD types remain, so the separate private bucket stays the pick (A,B,C).
- B R3, accepted: a fixed quote form in the EmDash page template may be enough. A CMS-editable form is extra scope unless the operator asks. B is removed from "forms are bigger than attachments".
- C RB1, accepted: like for like, attachments are about 2 leaves once static ships (A 1 to 2, C 2, B's 3 minus forms and proof). EmDash forms are a separate piece needed either way.

# emdash-scope EmDash attachments, slot A notes

Written before reading B or C for this exchange. 2026-10-15 at 28d1f011c. NM = /home/ivan/tmp-u11-scratch/landing/node_modules (EmDash 1.0.1, the kit pin in `dev-build-astro/kit/emdash/pattern-package.emdash.json:4-5`). Kit paths under `.claude/skills/`.

## Pick: on EmDash, keep the same Cloudflare upload approach later, never the media library, and only after EmDash sites have forms
- An EmDash site in this framework has no working form today. EmDash 1.0.1 ships no forms feature (no form or submission route in NM/emdash/src, README silent). The kit block map has no form block (`dev-build-astro/kit/emdash/block-map.json`, no "form" match), and the conversion fixture renders the static contact-form section as the CTA block, "the form id is not rendered" (`dev-build-emdash/test/fixture/src/components/comp-contact-form.astro:1-5`). EmDash add-offer declares `formEntries: []` (`dev-build-emdash/scripts/add-offer.ts:958`). So attachments on EmDash first need forms on EmDash.
- When EmDash gets forms, attachments reuse the static upload code. The kit worker already dispatches its redirect table before the Astro handler (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-66`), so the two upload paths can go first the same way. The EmDash render adds a second private bucket binding and the `ratelimits` bindings beside `MEDIA` (`dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:93-119`), and bring-up adds the same 30-day lifecycle rule. Same handler, same limits file, same links.
- Reason: client drawings are private, short-lived files. The settled design (private bucket, 30-day expiry, no listing, rate limits) already fits them, and an EmDash site is still a Cloudflare Worker.
- Cost, realistic: forms on EmDash is its own chart, roughly the size of the original static forms work: a form block in the block map, Formspark and Botpoison rendering in EmDash templates, CSP in the EmDash Worker, a forms declaration from EmDash content, and conversion mapping the contact form to that block. Attachments on top are one or two leaves, because the handler, limits and lifecycle code are shared.

## Rejected: uploads into the EmDash media library
- Visitors can't upload there. Every upload route requires a logged-in user with `media:upload`, contributor or above (NM/emdash/src/astro/routes/api/media.ts:116, `upload-url.ts:52`, NM/@emdash-cms/auth/src/rbac.ts:31-37, upload routes absent from the public list in NM/emdash/src/astro/middleware/auth.ts:94-126).
- A plugin public route can accept anonymous posts, but its body limit is 8 MiB maximum, 1 MiB per part by default (NM/@emdash-cms/plugin-types/dist/index.js:4-8, NM/emdash/src/plugins/route-wire.ts:128-162), below the settled 15 MiB per file.
- Media files are public by key at `/_emdash/api/media/file/{key}` (`media.ts:42`, auth.ts:94-110) and listed to every editor in the admin. Ready media never expires (only unconfirmed uploads are cleaned after an hour, NM/emdash/src/cleanup.ts:95-100). The type allowlist has no CAD types (NM/emdash/src/api/handlers/media-allowlist.ts:19-28). Client drawings would sit forever in public site media next to site images.
- The settled 30-day rule can't apply to `MEDIA` without deleting site images.

## Evidence
- better-than-training, installed EmDash 1.0.1 source read 2026-10-15 (paths above). The README points to docs.emdashcms.com, not read. Model knowledge of EmDash is below this version, so the installed source is the authority.
- better-than-training, repo at 28d1f011c: kit worker, block map, conversion fixture, EmDash render (paths above).

## Pitfalls and what removes each
- A converted upload site loses its quote form, not only its uploads, because conversion turns the form into a button: the conversion refusal from the earlier merged notes stays until EmDash forms exist.
- Attachments built on EmDash before forms exist would have nothing to attach to: EmDash attachments are blocked by an EmDash forms chart.
- Two upload code copies drift: EmDash dispatch imports the same kit handler and limits file, byte-checked like the static kit.

## Questions the fork does not ask
- Should a seed be filed for "forms on EmDash sites", so the gap is tracked outside this chart?

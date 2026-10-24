# Brief: cms-sender-name

## What

The EmDash astro config pattern passes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })`, and `write-profile.ts` fills every `[SITE_NAME]` with the site title, so a converted site's `astro.config.mjs` sends from `{ email: 'cms@<sender domain>', name: '<site title>' }` and its admin `siteName` holds the same title. The dev-build-astro kit fixture `astro.config.mjs` changes to the object form with `name: 'Fixture Site'`, and `kit/README.md` and `kit/quickref.md` state that `[SITE_NAME]` fills both the sender name and the admin site name. (A,C)

## Why

Sites built from the pattern pass a plain string `from`. `@emdash-cms/cloudflare` 1.0.1 turns it into `{ email }` with no `name`, and the `send_email` binding at compatibility_date 2026-05-21 rejects that with a TypeError. Every CMS email fails, magic-link login included, which locks the operator out of the admin after go-live (Tamdoma/tamdoma-framework#353).

## Done-criteria

1. A first conversion run of `write-profile.ts` writes `astro.config.mjs` whose `cloudflareEmail` call receives `from: { email: 'cms@<sender domain>', name: '<site title>' }` and whose `admin.siteName` is the same title, with every `[SITE_NAME]` filled, including for a title holding a `$&` sequence. (C)
2. A rerun of `write-profile.ts` over a previously generated project writes the same `from` name and `siteName` it read, so the sender name never drifts from the admin site name across reruns. (C)
3. The dev-build-astro kit fixture `astro.config.mjs` passes `from` in the object form, and `kit/README.md` and `kit/quickref.md` state that `[SITE_NAME]` fills both the sender name and the admin site name. (B,C)

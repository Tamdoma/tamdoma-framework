# CMS sender

## Question

Q1. How does a site built from the framework pattern pass a sender that Cloudflare `send_email` accepts? Options seen so far: (a) the pattern line becomes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })` and `write-profile.ts` fills both from the values it already holds (sender domain, site title), with the kit test fixture and docs (kit/README.md, kit/quickref.md) following; (b) patch the installed `@emdash-cms/cloudflare` plugin so a string `from` reaches the binding as a string; (c) upgrade `@emdash-cms/cloudflare`; (d) a separate display-name value (agency label or a new env) instead of the site title.

Q2. What happens to sites already built from the old pattern? Options seen so far: (a) nothing in this chart: a convert rerun regenerates `astro.config.mjs`, and the two known live sites (see-beyond, clinique-la-roya) already carry the named sender by hand; (b) a fleet or upgrade-route step that rewrites the `from` line on existing sites; (c) a check that refuses a nameless `from` at deploy or upgrade time.

### Carries

- Lock (emdash-kit and emdash-launch designs, issues/closed/emdash-cms/emdash-build/*/design.md): `cloudflareEmail()` with a per-agency sender domain from `<LABEL>_EMAIL_SENDER_DOMAIN`; `write-profile.ts` sets `from` as `cms@<sender domain>`.
- Lock: `EMDASH_BASELINE` pins `@emdash-cms/cloudflare` 1.0.1 equal to `emdash` (kit/astro-baseline.mjs).
- Related fork: [admin-continuity](admin-continuity.md) (opened after this one is taken).

## Findings

Merged notes: [cms-sender-merged](../slots/cms-sender-merged.md); returns [B](../slots/cms-sender-B.md), [C](../slots/cms-sender-C.md); rebuttals [B](../slots/cms-sender-rebuttal-B.md) (none), [C](../slots/cms-sender-rebuttal-C.md).

- better-than-training: `@emdash-cms/cloudflare` 1.0.1 and 1.3.1 `createCloudflareEmailDeliver` both turn a string `from` into `{ email }` and pass an object through unchanged; `.d.mts` types `from: string | { email; name? }` (A,B,C), read 2026-10-21.
- better-than-training: https://developers.cloudflare.com/email-service/api/send-emails/workers-api/ (read 2026-10-21) declares `name?` optional; the #353 probe on compatibility_date 2026-05-21 rejected `{ email }` and delivered `{ name, email }`. The named object is valid under both (A,B,C).
- practitioner: clinique-la-roya `website/astro.config.mjs` runs `{ email: 'cms@cms.cliniquelaroya.com', name: 'Clinique La Roya' }` live, name = admin `siteName` (A,C).
- better-than-training: `write-profile.ts` holds `emailFrom` and `siteTitle` at the `.replace` chain; a second `[SITE_NAME]` needs replace-all (B,C); rerun reads `siteName` only (C).
- better-than-training: rerun regenerates profile files (`apply-change.md` Domain Notes); `convert-fit.ts` `generatedFileFindings` halts on a hand-edited `astro.config.mjs` when `.emdash/written-hashes.json` exists, and that folder is gitignored, so a fresh clone reruns silently over a hand fix (C rebuttal D1).
- better-than-training: `magic-link/send` returns success in its catch block; `POST /_emdash/api/settings/email` (admin, `settings:manage`) sends a test email and returns an error on send failure (A, confirmed C).
- Live proof: none for this leaf; it makes no outside call and its product is generated text (C rebuttal D2 accepted by A). A send proof belongs to whichever leaf names a send operation (fork admin-continuity).
- Open questions recorded: replyTo for the `cms@` sender (C) is Off route; site inventory beyond the two known live sites (B,C) is recorded only.

## Taken

A's pick under autopilot, 2026-10-21: **1a 2a**.

- Q1 1a: the pattern line becomes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })`; `write-profile.ts` fills `[SITE_NAME]` in every occurrence with a function replacer returning `escapeJsString(siteTitle)`; the kit fixture `test/emdash-kit/site/astro.config.mjs`, `kit/README.md` and `kit/quickref.md` follow and say `[SITE_NAME]` fills both the sender name and the admin site name; the first-run and rerun write-profile tests assert the generated `from` object. Reason: the exact shape proven live, from values the run already holds, no new state. Rejected: 1b plugin patch (lost on install, string-at-binding unprobed), 1c upgrade (1.3.1 identical, breaks the equal pin), 1d separate name value (new env for an existing value). No standing dissent.
- Q2 2a: nothing extra for existing sites; a convert rerun after this lands writes the named sender. Reason: no known broken site; both known live sites carry the hand fix. Rejected: 2b fleet rewrite (no target), 2c nameless-from refusal (new parsing surface against a docs-valid input). No standing dissent.

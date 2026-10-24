# cms-sender merged notes (A, B, C), 2026-10-21, main 042d4644d

## Q1 sender shape
- 1a named object `{ email: '[EMAIL_FROM]', name: '[SITE_NAME]' }`, filled by `write-profile.ts` from `emailFrom` and `siteTitle` (A,B,C). Reason: object `from` passes through the plugin unchanged; `{ name, email }` delivered in the #353 probe and runs live on clinique-la-roya with name = admin `siteName` (C). Cost: pattern line, fill change, fixture line, two doc lines, assertions in existing write-profile tests.
- 1b patch plugin: rejected (A,B,C). npm output, lost on install; raw string at the binding never probed (B,C).
- 1c upgrade: rejected on evidence (A,B,C). 1.3.1 has the identical string-to-`{ email }` line; breaks the equal-version pin.
- 1d separate display name: rejected (A,B,C). New env/registry state for a value the run already has; agency label is the wrong brand for a client login email (C).

## Q2 existing sites
- 2a nothing in this chart (A,B,C). Correction (B,C): the route that regenerates `astro.config.mjs` is a convert rerun through `write-profile.ts`, not `run-upgrade.ts` (which touches only the package pair and lockfile). Both known live sites carry the named sender by hand.
- 2b fleet rewrite: rejected (A,B,C), no known broken target, no framework path edits site config outside write-profile.
- 2c nameless-from refusal: rejected (A,B,C), new parsing surface against a docs-valid input; after 1a every generated config is named.

## Evidence
- better-than-training: plugin 1.0.1 and 1.3.1 `createCloudflareEmailDeliver` (A,B,C); `.d.mts` types `from: string | { email; name? }` (C).
- better-than-training: Cloudflare Workers API page (read 2026-10-21) declares `name?` optional and allows a string `from` (A,B,C). Runtime at compatibility_date 2026-05-21 rejected `{ email }` per #353 probe. Named object is valid under both (A,B,C).
- practitioner: #353 probe results (A,B,C); clinique-la-roya hand fix (A,C).
- better-than-training: `write-profile.ts` fill chain and rerun `siteName` read (A,B,C); `apply-change.md` Domain Notes: rerun regenerates profile files (B,C).

## Pitfalls
- Second `[SITE_NAME]` with single `.replace` leaves `siteName: '[SITE_NAME]'` literal (B,C): use replace-all with a function replacer so `$` sequences in a title stay literal (B,C).
- Rerun `siteName` regex must not match the sender: keep the sender key `name` (C); rerun test asserts the `from` object (B,C).
- Hand-copy docs: README and quickref say `[SITE_NAME]` fills both slots (C).
- Ordering: until the fix lands, a convert rerun on a hand-fixed site regenerates the string `from` and re-breaks email (C).
- Hand-fixed generated configs may refuse a rerun on the generated-file hash check (B); not a migration route.
- Non-ASCII display names unproven live (C): accepted.

## Open questions
- replyTo for the unmonitored `cms@` sender (C): A proposes Off route, no value source in the locks.
- Inventory: any third site built from the old pattern (B,C): A proposes record only, not blocking.

## Where slots differ
- Live proof before handoff: B and C say none needed for the decision. A: the Take rule needs one door-run real send with the leaf's identity for any external operation a brief names; A proposes one admin test email (`POST /_emdash/api/settings/email`, which propagates send errors, unlike magic-link send which always returns success) on a live named-sender site, shared with fork admin-continuity, under an operator grant.

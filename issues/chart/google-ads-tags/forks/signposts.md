# Signposts: google-ads-tags

Original, held in this chart (session opened 2026-11-30, door t1xr). Missed angles from slots/signposts-B.md and slots/signposts-C.md.

## Question

1. What counts as "proven by readback"? 1a the live GTM version holds the awct tags and Conversion Linker and matches the import (existing readback in `apply-gtm-api.ts`) (recommended) · 1b 1a plus a Google Ads API read of conversion actions · 1c 1a plus a browser-seen conversion request. Steers: keys, scopes, halt codes, the Done proof.
2. What may land before a client supplies an AW ID and labels? 2a nothing: charting finishes, leaves wait for the client input (recommended) · 2b code and fixture tests land now, only the live proof waits · 2c the operator's own Ads account stands in as the first client. Steers: chart wait, leaf readiness, handoff timing.
3. Can native tags run beside `ga4_import`? 3a one new exclusive `google_ads.method` value (recommended) · 3b both on one site. Steers: record shape, halts, blueprint text, CSP.
4. Consent for native tags? 4a reuse the current rule: native needs `advertising: on`, consent required, denied default (recommended) · 4b US-only sites run native tags with no banner. Steers: consent fork, banner mode, tag consent settings.
5. Which conversions get a label? 5a exactly `generate_lead` and `phone_call`, one label each (recommended) · 5b a free event-to-label map. Steers: record schema, desired-state tag list, readback checks.
6. Hard limit on extras and click IDs? 6a awct plus Conversion Linker only, no form click-ID capture, no enhanced conversions, no remarketing (recommended) · 6b also capture gclid/gbraid/wbraid in form fields · 6c also enhanced conversions. Steers: every leaf's scope, dev-build-astro and Formspark entry, CSP list, privacy text.
7. Where is native offered? 7a the advertising-landing-page blueprint only (recommended) · 7b every blueprint that runs the skill. Steers: record validation, blueprint edits, test surface.

## Taken

A's picks under Full autopilot (operator door message 2026-11-30), not operator words. Values used where the session's signposts are silent: simplicity, function over form, removing over adding, systems thinking, speed and price.

- 1a. The lock's Done when says "proven by readback through arch-create-analytics-config", which the skill's GTM readback already does; 1b adds a developer token and a sixth OAuth scope (`google-oauth.md` lists five, none for Ads). Rejected 1b (new credential, no lock need), 1c (browser proof belongs to dev-build-astro, outside the lock). Consultants: B 1a, C 1a (C would take a browser proof only if dev-build-astro were in scope).
- 2a. The lock says native tags "are not built now" and "Build native Ads tags when a client supplies an AW ID and conversion labels". Rejected 2b (builds now against plain words), 2c (operator's account is not a client and the lock names a client). Consultants: B 2a, C its A (hold until a client ID and the `ga4_import` base land).
- 3a. Both methods would report the same two key events to Ads twice. Rejected 3b. Consultants: B 3a, C 3a.
- 4a. `ga4_import` already requires `advertising: on` in the working tree; native adds no new consent case. Rejected 4b (reopens the consent rule the seed flags as open, for no client need). Consultants: B 4a, C 4a.
- 5a. These are the two key events the lock names. Rejected 5b (a map no client has asked for; removing over adding). Dissent: C picked 5b to avoid hard-coding two events.
- 6a. The lock names awct and Conversion Linker only; Conversion Linker's first-party cookie covers web attribution. Rejected 6b (form-layer change no lock asks for), 6c (sends personal data). Consultants: B 6a, C 6a.
- 7a. The `google_ads` record is required only there. Rejected 7b. Consultants: B 7a, C 7a.

Account: the session builds only what the lock and a client's real IDs prove, inside arch-create-analytics-config and the landing blueprint, and gives up Ads API readback, browser proof, click-ID capture and a free label map.

## Needs

- N1 pending: a client's Google Ads AW conversion ID (`AW-<digits>`) and one conversion label each for `generate_lead` and `phone_call`, from conversion actions the client or operator creates in that client's Ads account. Purpose: the tag inputs and the Done proof. Consumers: the native-tags leaf. Destination: the client's `google_ads` record in `google-analytics.yaml` with a `source` line, and the leaf's readiness input. Public IDs, not secrets. Done: the door has the ID, both labels and the client's GTM container ID.
- N2 pending: approval to write and publish a GTM version adding awct and Conversion Linker tags to that client's live container with the framework's existing Google OAuth identity (the three `.env` OAuth keys), tags staying live after the proof as the client's real tags. Purpose: the publish and readback in the Done proof are live changes. Destination: the leaf's `grants` entry. Done: the operator's words naming the container and approving publish and retention.
- N3 pending: `advertising: on` in that client's privacy record, through `admin-amend-business-records`. Purpose: consent rule 4a. Done: the record reads `advertising: on`.
- N4 pending (human-only prerequisite, owner operator): the uncommitted analytics work in the main checkout (`ga4_import`, `googleAdsLinks`, `ADS_LINK_MISSING`, 410 changed paths seen 2026-11-30) lands on main or is withdrawn. Purpose: the leaf branches from main and extends `google_ads.method`. Done: `git grep ga4_import origin/main -- .claude/skills/arch-create-analytics-config` matches.

## Corrections

- 2026-11-30T15:15Z operator correction (forks/seed-decision-948.md `## Taken` correction): pick 2a is superseded. The native-tags leaf is built now and proven with placeholder `AW-000000000` on a throwaway GTM target. N1 supplied by the operator's words (placeholder ID; labels are placeholders A writes). N3 dropped: nothing goes live on a client site. N2 narrowed: a throwaway GTM target only, deleted after the proof; the operator approved the throwaway route, and which GTM account holds the disposable container is still to be named (N2 stays pending for that one field). N4 unchanged.
- 2026-11-30T15:21:55Z late find (google-ads-tags, forks/native-shape.md Findings): N5 late: the proof target. The apply needs a GTM container plus a GA4 property with a web stream (`resolveTargets`) and writes key events `generate_lead` and `phone_call`; the token holds no `tagmanager.delete.containers` scope, so it cannot delete a container it creates. Needed from the operator: the GTM account and GA4 account to use, and either (a) one kept test container and test GA4 property with a web stream, reused for proofs, no site traffic (retention agreement: owner, purpose, no removal date), or (b) disposable ones the skill creates, with the operator deleting the container by hand after the proof. Covers the charting probes (awct/gclidw stored shape, conversionId form) and the leaf's publish and readback. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.0486ef74-066a-4326-ac7d-a013caa69ddb.json. N2 is folded into N5.

# Signposts angles, slot B: google-ads-tags

Skill paths are under `.claude/skills/arch-create-analytics-config/` unless stated. `google_ads`, `googleAdsLinks` and the consent `ad_signals` rule exist only in the uncommitted working tree, so every pick below builds on unlanded text.

## Signposts

S1. What counts as "proven by readback" for native tags?
- O1: the live GTM version holds the awct tags and Conversion Linker and matches the import file (the existing `readback` in `scripts/apply-gtm-api.ts`).
- O2: O1 plus a Google Ads API read of the conversion actions.
- O3: O1 plus a browser-observed conversion request on the built page.
- Recommend O1. O2 needs an Ads developer token and a sixth OAuth scope (`_shared/subroutines/connectors/setup/google-oauth.md` `## Required Scopes` lists five, none for Ads). Steers: keys, halt codes, verification gates, the Done proof.

S2. What may land before a client supplies an AW ID and labels?
- O1: nothing. Forks get settled now, leaves wait on the client input.
- O2: code and fixture tests land now, only the live proof waits.
- O3: the operator's own Ads account stands in as the first client.
- Recommend O1. The lock says "not built now", and the files a leaf would edit carry uncommitted `ga4_import` work (INTAKE `## Agent findings`: 410 changed paths). Steers: chart order, leaf readiness, whether any leaf is dropped or held.

S3. Is native exclusive or can it run with `ga4_import`?
- O1: one new `google_ads.method` value, exclusive with `ga4_import`.
- O2: both may run on one site.
- Recommend O1. Both methods would report the same `generate_lead` and `phone_call` to Ads twice. Steers: record shape, halts, blueprint text (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` step 6 and Analytics Apply Group), CSP.

S4. Consent for native tags.
- O1: reuse the current rule. Native needs `advertising: on`, which already makes consent required and sets a banner with a denied default, US-only sites included.
- O2: change the rule so US-only sites run native tags without a banner.
- Recommend O1. `ga4_import` already requires `advertising: on` (blueprint Phase 1 `ADS_CONSENT_MISSING`), `kit/contracts.md` maps it to `consent.ad_signals`, and `subroutines/prep/analyze-requirements.md` folds `ad_signals_risk` into `consent_required`. Native adds no new consent case. Steers: the consent fork in #948, banner mode, tag consent settings.

S5. Which conversions get a label?
- O1: exactly `generate_lead` and `phone_call`, one label each, both required.
- O2: a free event-to-label map.
- Recommend O1. These are the two key events the canonical method already uses. Steers: record schema, desired-state tag list, readback checks, fixtures.

S6. Hard limit on extras.
- O1: awct and Conversion Linker only.
- O2: also enhanced conversions (hashed user data).
- O3: also remarketing or Google call forwarding numbers.
- Recommend O1. It is the lock's wording, and O2 sends personal data, which reopens the privacy record. Steers: scope of every leaf, CSP list, privacy text.

S7. Where is native offered?
- O1: the advertising-landing-page blueprint only, where the `google_ads` record is required.
- O2: every blueprint that runs the skill.
- Recommend O1. Steers: record validation, blueprint edits, test surface.

## Operator-only needs

- N1. Client AW conversion ID and one label per conversion. Purpose: the tag inputs and the Done proof. Goes in the `google_ads` record of `/.spec/shared/business/integrations/google-analytics.yaml` with a `source` line. They are public IDs, not secrets.
- N2. Conversion actions created in the client's Ads account, by the client or operator. Purpose: the labels come from them. The skill does not create them under S1 O1.
- N3. Approval to publish a live GTM version that fires Ads tags on the client's container. Purpose: the publish step in `scripts/apply-gtm-api.ts` is a live change. Goes through the existing apply gate, per client.
- N4. `advertising: on` in the client's privacy record. Purpose: consent (S4). Goes in through `admin-amend-business-records`.
- N5. Only under S1 O2: Ads developer token, Ads scope and a re-minted refresh token. Goes in the project-root `.env`.
- N6. Only under S1 O3: a test click or test conversion on the live page, and Ads account read access to see it recorded.
- N7. Retention: none foreseen. Nothing beyond the record and the apply report is stored.

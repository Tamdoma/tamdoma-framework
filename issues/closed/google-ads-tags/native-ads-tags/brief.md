# Brief: native-ads-tags

## What

- `google_ads` in `/.spec/shared/business/integrations/google-analytics.yaml` gains a third method, `{method: native_tags, conversion_id: AW-<digits>, labels: {generate_lead: <label>, phone_call: <label>}, source}`, beside `ga4_import` and `none` (exclusive, signpost 3a). The record is offered only by the advertising-landing-page blueprint (7a). `load-handoff.md` validates it, and `analyze-requirements.md` halts `ADS_CONSENT_MISSING` for `native_tags` without `advertising: on` (4a) and `INVALID_CONFIG` for `native_tags` on a container type other than `gtm`. (B,C)
- For `native_tags`, `arch-create-analytics-config` adds to the GTM desired state, by a new step in `subroutines/planning/generate-desired-state.md` from kit templates:
  - one skill-signed `Google Ads - Config` tag, type `dest_aw`, `destinationId` = the record's `AW-<digits>`, on the existing `all_pages` pageview trigger;
  - one `awct` tag per label, `conversionId` = the record's digits without `AW-` (GTM refuses the prefixed form), `conversionLabel` = the label, firing on the trigger of the `gaawe` tag whose event equals that label's event, and sending no other parameter key;
  - one `Google Ads - Conversion Linker` tag, type `gclidw`, `parameter: []`, on `all_pages`. (B,C)
- `scripts/apply-gtm-api.ts` `build` posts tags whose type is in `CONFIG_TAG_LABEL` (now with `dest_aw`) before all other tags, and before any write:
  - halts when the import file's Ads tags disagree with the record `readGoogleAds` parsed (Q4): for `native_tags` a missing `dest_aw`, `awct` or `gclidw`, a wrong AW ID, digits or label, or an `awct` off its event's `gaawe` trigger; for `ga4_import` or `none` any `dest_aw`, `awct` or `gclidw`; (B)
  - halts `DUPLICATE_GOOGLE_TAG`, naming the AW ID, on a foreign unpaused config tag (`dest_aw` or `googtag`) whose ID equals the record's `AW-<digits>`;
  - halts on a foreign unpaused `awct` with the same conversion ID and a recorded label (Q5).
  `contentDiff` requires exactly one active config tag for the AW ID, beside the existing count for the measurement ID. `outputs.json` `google_ads` gains a `native_tags` shape.
- The planning step states the Q4 rule and halts on a label whose event has no goal, naming the event and the remedy (Q6). (B)
- `subroutines/output/security-hints.md` takes `google_ads` as input and emits Google's Ads CSP origins only for `method: native_tags`: `script-src` www.googleadservices.com, www.google.com; `img-src` and `connect-src` www.googleadservices.com, googleads.g.doubleclick.net, pagead2.googlesyndication.com, www.google.com; `connect-src` also ad.doubleclick.net. `kit/contracts.md` lists them. (B)
- `subroutines/apply/declined-import.md` reads the record on both arms (Step 2), names the new generator step (Step 4) and gains a native arm (Step 6); `execute-run.md` names the native output shape and the new halts. The advertising-landing-page blueprint and `connectors/setup/google-oauth.md` name the third method. (B)

## Why

Tamdoma/tamdoma-framework#948: landing pages exist for paid ads, but the skill can create only GA4 tag types, so Ads conversions reach Google Ads only through the GA4 key-event import. The operator's correction of the seed decision (2026-11-30) asks for native tags now, proven with the placeholder `AW-000000000`. Charting probes showed GTM refuses `AW-` in `conversionId` and adds an unsigned `dest_aw` of its own when an awct is created without one, which a rerun or a method switch would leave behind.

## Done-criteria

1. Seed `Done when:` (with the 2026-11-30 correction): on a never-published disposable GTM container and a disposable GA4 property with a web stream, a real `apply-gtm-api.ts` run with a `native_tags` record holding `AW-000000000` and placeholder labels, on a desired state produced by running the planning step as written, reports run `built`, publishes a version and writes `outputs.json` with `readback.matched: true`. The live version holds exactly one `dest_aw` for `AW-000000000` (signed), one signed `awct` per label with `conversionId` `000000000`, and one signed `gclidw`. Both disposable resources are then deleted and their absence is read back, as the grant states. (B)
2. On the same container before deletion, a run with no change reports `readback-only` with `readback.matched: true`; a run after one placeholder label is changed in the record and the import rebuilt reports `built`, publishes a new version with `readback.matched: true`, and the live version holds exactly one `dest_aw` for the AW ID, the new label on its `awct` and no tag with the old label. (B,C)
3. The record is accepted when valid and refused with a named error when `conversion_id` is not `AW-<digits>` or either label or `source` is missing, by both the `googleAdsSchema` parse and `load-handoff.md`. `analyze-requirements.md` halts `ADS_CONSENT_MISSING` for `native_tags` without `advertising: on` and `INVALID_CONFIG` on a non-`gtm` container. (B,C)
4. Before any write, the apply halts with a named error on each Q4 mismatch listed in What, for both `native_tags` and `ga4_import`/`none` records. (B)
5. Before any write, the apply halts with a named error on a foreign unpaused `dest_aw` or `googtag` for the record's AW ID (the message names the AW ID), and on a foreign unpaused `awct` with the record's ID and a recorded label. A foreign config tag or `awct` for another AW ID does not halt.
6. Against a stored version, `contentDiff` reports a difference when the AW ID has zero or two active config tags, and none when it has one.
7. `security-hints.md` holds a step gated on `google_ads.method == native_tags` that lists exactly the Ads origins in What per directive, and no Ads origin outside it; the contributions written for criterion 1's record hold those items. (B,C)
8. The advertising-landing-page blueprint, `load-handoff.md`, `analyze-requirements.md`, `execute-run.md`, `declined-import.md`, `kit/contracts.md` and `google-oauth.md` name `native_tags` with its fields, halts and `advertising: on` requirement. (B,C)

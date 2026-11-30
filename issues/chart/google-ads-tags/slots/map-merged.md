# Opening map, merged (A, B, C)

Base: working tree (uncommitted `google_ads` work, N4); HEAD has none (A,B,C).
Correction 2026-11-30T15:15Z: built now, proven with `AW-000000000` on a throwaway GTM target (seed-decision-948 `## Taken` correction). Picks below that waited on a client ID (B §4 order, C §4 holds) are superseded by it.

## Agreed

- Record: `google_ads: {method: native_tags, conversion_id: AW-<digits>, labels: {generate_lead, phone_call}, source}`, both labels required, no `customer_id` (A,B,C).
- Exclusive union arm in `googleAdsSchema` (`scripts/apply-gtm-api.ts`), `load-handoff.md` Step 6b and blueprint enum text; native skips the `googleAdsLinks` read (A,B,C).
- Tags: one `awct` per label on the same trigger as that event's `gaawe` tag, `oncePerEvent`, no value/currency/order (A,B,C); one `gclidw` (A,B,C; B Q1 keeps it per lock wording).
- Consent: no extra `consentSettings` (`notSet`), built-in consent mode governs (A,B,C). `ADS_CONSENT_MISSING` widens to native (B,C).
- Readback: `contentDiff` already covers any tag type (A,B G1); `googleAdsOutput` gains a native arm (A,B,C).
- `ensureKeyEvents` unchanged under native (B Q5, C §5).
- No new API method or scope (A,B,C).
- P2 (B) settled by A's read: `consent-lifecycle.md` offered scope adds `ad_storage`, `ad_user_data`, `ad_personalization` when `ad_signals: true`.

## Differ

- D1 Generator home: `generate-desired-state.md` new step from kit templates (B); goal-to-gtm/desired state with values carried in `_metadata.import_requirements.google_ads` (C); A unstated.
- D2 `gclidw` trigger: `all_pages` pageview (B); new `Init - All Pages` init trigger (C).
- D3 CSP list: Google guide combined table incl. pagead2.googlesyndication.com, ad.doubleclick.net, www.google.com (B); googleadservices, googleads.g.doubleclick, www.google.com, pagead2, gated on native (C); Google guide (A).
- D4 Record-to-import identity check: in `apply-gtm-api.ts` before any write (B); `GTM_IMPORT_ADS_MISMATCH` in `verify-gtm-import.js` (C); verify diagnostic (A).
- D5 Foreign `awct`/`gclidw` guard: skip, the landing container is its own (B); `DUPLICATE_ADS_TAG` halt (C).
- D6 Missing goal for a label: one halt (B); halt, omit, or skip open (C Q1).
- D7 `declined-import.md` Step 2/6 drops `google_ads` on `apply-elected` (C pitfall); not raised (A,B).
- D8 Split: one leaf (A,B); two leaves or one (C).

## Live observations before handoff (A,B,C)

- V1 `conversionId` stored as `AW-<digits>` or digits (B V2, C 1).
- V2 stored awct and gclidw parameters vs sent (defaults such as `enableConversionLinker: "true"` not in `DEFAULT_VALUES`) (B V1/V4, C 2).
- V3 `create_version` compiles; publish and `versions:live` readback match (B V3, C).
Target under the correction: a disposable container, created, applied, published, read back and deleted (N2 field pending).

# Opening map, slot A

Read in the working tree (uncommitted `google_ads` work); main has none of it (INTAKE `## Agent findings`).

## Forks still open after the lock and signposts

1. Record variant. `googleAdsSchema` in `scripts/apply-gtm-api.ts` is a discriminated union on `method` (`ga4_import`, `none`). Native adds `{method: native_tags, conversion_id: AW-<digits>, labels: {generate_lead, phone_call}, source}`. Open: does it keep `customer_id`? Pick no: the lock's readback is the GTM version, nothing reads the Ads account. Breaks later: a future Ads-side readback would add the field back.
2. Tag shapes. Per event one `awct` tag (`conversionId`, `conversionLabel`) firing on the same trigger as that event's GA4 `gaawe` tag (`serialize-gtm-import.js` `triggerIdsByReference`), plus one `gclidw` Conversion Linker tag on all pages. Open: consent settings. Pick: built-in consent checks only (consent mode default denied already gates `ad_storage`); an extra `consentSettings: needed` would double-gate and can block the linker after grant if misconfigured.
3. CSP origins. `subroutines/output/security-hints.md` pushes GTM and GA4 origins only. Native needs Google's documented Ads origins (googleadservices.com, googleads.g.doubleclick.net, www.google.com, google.com). Open: exact directive per origin. Source: Google tag platform CSP guide, https://developers.google.com/tag-platform/security/guides/csp (to read at the fork).
4. Readback and halts. `contentDiff` compares the expected container content with the live version (`runApply`, readback after publish). If the expected content carries the awct and gclidw tags, the existing readback proves them with no new code path. `verify-gtm-import.js` needs a mismatch diagnostic for a wrong ID or label (pattern: `GTM_IMPORT_MEASUREMENT_MISMATCH`). `googleAdsOutput` returns a `native_tags` output without the GA4-Ads link check.
5. Blueprint text. `advertising-landing-page.md` step 6 and Phase 1 halt text name `ga4_import | none`; native adds the third value and keeps `ADS_CONSENT_MISSING` for it (signpost 4a).

## External operations

GTM API v2: workspaces.tags create (via the existing import/apply path), versions create and publish, `versions:live` get. The pre-existing key part is that GTM accepts tag type keys `awct` and `gclidw` with parameter keys `conversionId`, `conversionLabel` (and linker defaults). Smallest observation: create both tags in a throwaway workspace of the client's container and delete the workspace, no publish. Needs N1 and N2.

## Pitfalls

- Double counting if native and `ga4_import` both run: removed by signpost 3a (exclusive union variant).
- Building on an unlanded base: N4.
- Tags firing before consent: built-in consent mode, signpost 4a.
- Wrong label silently published: removed by the verify diagnostic and the readback diff.

## Split

One leaf, `native-ads-tags`: one outcome, one owner skill plus the blueprint text. No dependency except N4.

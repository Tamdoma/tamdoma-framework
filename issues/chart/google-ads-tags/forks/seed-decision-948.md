# Seed decision: native Google Ads tags wait for a client AW ID

## Question

Tamdoma/tamdoma-framework#948 · `## Operator decision (Ivan Juras, 2026-11-30)`

## Findings

- Pull time 2026-11-30T14:56:52Z (`akrogon pull`, framework: 27 open issues pulled).
- `gh api graphql ... issue(number:948){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}` → author `ivanjuras`, `lastEditedAt: null`, `totalCount: 0`.
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission` → `admin`.

## Taken

## Operator decision (Ivan Juras, 2026-11-30)

- Native Google Ads conversion tags (awct with AW conversion ID + labels, Conversion Linker) are not built now: no client has supplied an AW ID and labels to prove them.
- The canonical method for landing pages is GA4 key events `generate_lead` and `phone_call` imported into Google Ads through a GA4-Ads link, recorded as `google_ads: {method: ga4_import | none, customer_id, source}` in `google-analytics.yaml` and verified by a `googleAdsLinks` readback (`ADS_LINK_MISSING`).
- Build native Ads tags when a client supplies an AW ID and conversion labels.

Done when: a client-supplied AW ID and labels can be configured, published and proven by readback through arch-create-analytics-config.

seed decision from Tamdoma/tamdoma-framework#948, taken at import on 2026-11-30, not asked, decided by ivanjuras

Correction 2026-11-30T15:15Z, operator in the door (t1xr), verbatim: "forget abour that now, we're focusing only on he actual issue. use the 00000000 one." Context: A offered (2) "Build now and prove it with a fake ID in a throwaway GTM workspace that gets deleted afterward." The operator's correction supersedes "not built now" and "Build native Ads tags when a client supplies an AW ID and conversion labels": native tags are built now and the Done when is proven with the placeholder AW ID `AW-000000000` and placeholder labels on a throwaway GTM target, not a client-supplied ID. Earlier text kept above.

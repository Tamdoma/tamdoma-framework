# Merged map: claim-gate-scope (#554, #559)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stocks, flows, loop (B,C,D)

- S1 dossier number set (`dossierNumberSet`: rating, review count, every digit run in fact claims, ranking evidence), read by `assertNumberCoverage` through `assertClaimBindings` (bodies) and `assertFieldClaimCoverage` (display copy).
- S2 page proper-noun allowlist: built by `buildPageProperNounAllowlist` and baked by `prepare-briefs`, then rebuilt differently by `assemble-page`, `verify-network` (`checkPage` and its repair briefs, which set `dilutors: []`), and `home-display.ts` (D).
- S3 review link-target multiset (`satelliteBody` in check-review-edit), compared exactly by `comparePage`.
- Broken loop: gates reject honest inline credit and honest names, so writers fall back to page-level `Source:` stacks and vague anchors. The operator rejects that output, and the review lane that would fix it is frozen by S3. Each fallback makes the next gate harder to pass (B,C,D).
- Duplicates (B,C,D): `unknownProperNoun` in assemble-page.ts copies `assertKnownProperNouns`, and heading handling already diverges between them (assemble downcases headings, verify does not). S2 has four builders with different extras.
- (B A3) in-memory probes on the real gate: "Perfect Med Spa 57" fails MISSING 57; "GLP-1" fails MISSING 1; a non-provider source host fails WRONG_PROVIDER; an unbound heading figure fails MISSING; inline GBP passes; a page-level Source line passes.

## #554

Q1 digits in names and codes (agree): mask provider and allowlisted name spans, keeping offsets, and do not read digits attached to letters or hyphens as figures; S1 keeps fact numbers (B O3, C O1a, D F1a). (B R1) mask name spans, not numeric assertions inside names. (B R2) coverage picks candidates by equal value only and never reads `binding.claim`, so equal values from different providers can false-credit: a pitfall to keep, not a widening.

Q2 heading figures (agree on no exemption; differ on how coverage is met):
- (C O2a) covered when the first prose sentence under that heading carries the inline credit for the same binding.
- (D F2a) covered by inline attribution for the same provider anywhere in the body.
- (B) a heading figure remains a claim; no specific rule proposed.

Q3 credit form (agree in substance): credit follows the binding's recorded source. Google-sourced figures need the inline profile link; a fact or ranking value read on another host is credited by naming that host in text, which the page-kind templates already tell writers. `urlHost` normalizes case and a leading `www.` once, and the printed-host match accepts the optional `www.` (B O2, C F3, D F3a). (C) the kind must decide, so that a Google figure cannot pass by naming a host.

Q4 review link targets (agree): compare unique target sets, and normalize old before-records too (B O2, C O4a, D F4a). `assertPageLinks` keeps dilutor, outbound, provider-target and client-link rules. Loss of a target's last occurrence still fails (B).

Q5 page-level `Source:` credit (`sharedProviders`) (differ):
- (B O2, D F5a) remove it once inline forms work. Existing Source lines then fail assembly until review inlines them.
- (C F5) keep it so shipped bodies pass on rerun, with no instruction to use it.

## #559

Q6 publisher names (agree on titles, differ on extra records):
- (B,C) the dilutor `source` field is the provenance value `fresh`, not a publisher. The signposts shorthand is wrong.
- (B,C,D) extract name runs from the page's own dilutor titles with `runEntries`, through the one builder.
- (D) also read the `publisher` per URL from `00-network/citations.json` when present.
- (B) never guess a brand from a domain.

Q7 region names (differ on sources):
- (B,C) the network region from config (`geography.region` and per-site `siteRegion`), already computed in prepare-briefs `siteGeos` for the smell gate.
- (D) also the frozen geo pools: neighborhoods and qa-geo-scopes.

Q8 one builder and one scan (agree): one exported S2 builder, called by prepare-briefs, assemble-page, verify-network (including repair briefs) and home-display, reading inputs that already exist so written briefs pass on rerun. `unknownProperNoun` is deleted, and heading handling is decided once.

## Where slots differ

- Q2 heading coverage (C vs D); Q5 remove or keep page-level Source credit (B,D vs C); Q6 citations.json publisher (D); Q7 geo pools (D).

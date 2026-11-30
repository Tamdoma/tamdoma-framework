# Native tags shape

## Question

Q1. Where are the Ads tags generated: (a) a new step in `subroutines/planning/generate-desired-state.md` from kit templates, values read from the `google_ads` record; (b) in `_shared/subroutines/mapping/goal-to-gtm.md` per goal; (c) injected by `serialize-gtm-import.js`?
Q2. Which trigger fires the Conversion Linker (`gclidw`): (a) the existing `all_pages` pageview trigger; (b) a new `Init - All Pages` init trigger?
Q3. Which CSP origins and directives does native add in `subroutines/output/security-hints.md`, gated on `method: native_tags`: (a) the two origins named in #948; (b) Google's documented Ads set from the tag platform CSP guide?
Q4. Where does the check live that the import file's awct and gclidw tags carry the record's ID and labels: (a) `verify-gtm-import.js` diagnostic; (b) `apply-gtm-api.ts` before any write; (c) both?
Q5. Foreign active `awct`/`gclidw` in the container (not signed by the skill): (a) ignore; (b) halt `DUPLICATE_ADS_TAG` like `DUPLICATE_GOOGLE_TAG`?
Q6. A label whose event has no goal (no trigger): (a) halt; (b) skip that awct tag?
Q7. `declined-import.md` Steps 2 and 6: does the native record reach the rebuilt desired state on the `apply-elected` arm, and if not, is fixing it in this leaf's scope?
Q8. One leaf or two (plan/import, apply/readback)?

### Carries

- Lock: forks/seed-decision-948.md `## Taken` with the 2026-11-30T15:15Z operator correction (build now, prove with `AW-000000000` on a throwaway GTM target).
- Signposts: forks/signposts.md `## Taken` (1a, 3a, 4a, 5a, 6a, 7a; 2a superseded) and `## Corrections`.
- Agreed in the maps (slots/map-merged.md `## Agreed`).

## Findings

Merged notes: slots/native-shape-merged.md. Rebuttals: slots/native-shape-rebuttal-B.md, slots/native-shape-rebuttal-C.md. Maps: slots/map-A.md, map-B.md, map-C.md, map-merged.md.

- Research: Google tag platform CSP guide `## Google Ads`, https://developers.google.com/tag-platform/security/guides/csp, read 2026-11-30 (better-than-training): script-src-elem googletagmanager, googleadservices, www.google.com; img-src adds googleads.g.doubleclick.net, pagead2.googlesyndication.com, www.google.<TLD>; connect-src adds ad.doubleclick.net. It decided Q3.
- Research: Conversion Linker help https://support.google.com/tagmanager/answer/7549390 (B,C, 2026-11-30): use the All Pages trigger. It decided Q2.
- Inspected: `declined-import.md` Steps 2, 4, 6 and `execute-run.md` Step 3b (A,B,C): the record never reaches the rebuilt desired state on apply-elected today.
- Inspected: `APPLY_SCOPES` in `scripts/google-targets.ts` holds no `tagmanager.delete.containers` (A,B,C); `resolveTargets` needs a GA4 property and web stream (B X1).
- Inspected: `DEFAULT_VALUES` in `apply-gtm-api.ts` tolerates only `"false"` and `"notSet"` (C rebuttal).

## Taken

A's picks under Full autopilot, not operator words. Deciding values: the lock with its 2026-11-30 correction, signposts 3a/5a/6a/7a, and where silent removing over adding and simplicity.

- Q1 (a): a new step in `generate-desired-state.md` from kit templates (`awct`, `gclidw`), values read from the `google_ads` record; each awct takes `firingTriggerId` from the `gaawe` tag whose event equals its label's event, never by goal index. Rejected (b) shared mapping serves every blueprint against 7a; (c) hides tags from the desired state. (A,B,C)
- Q2 (a): the existing `all_pages` pageview trigger. Google names All Pages and both conversions fire later. Each awct sends only `conversionId` and `conversionLabel`; any other parameter key is sent only where the charting probe shows GTM stores it as sent (C's `DEFAULT_VALUES` hazard). Rejected (b): an extra trigger and the goal-index shift for no ordering gain. Dissent: C kept (b).
- Q3 (b): Google's `## Google Ads` table, emitted only for `method: native_tags`, `script-src-elem` written as `script-src` (schema enum): script-src www.googleadservices.com, www.google.com; img-src and connect-src www.googleadservices.com, googleads.g.doubleclick.net, pagead2.googlesyndication.com, www.google.com; connect-src also ad.doubleclick.net. No `www.google.<TLD>` entries (US landing pages; no wildcards). Rejected (a): misses the pings. (A,B,C; C accepted ad.doubleclick.net in rebuttal)
- Q4 (b): one check in `apply-gtm-api.ts` before any write, comparing the import file's awct and gclidw tags with the record `readGoogleAds` parsed, halt on mismatch; helper may live in `gtm-import-rules.js`. Cost: on the declined arm the native import file is not value-checked, reported unverified as `ga4_import` already is. Rejected (a): the verifier never reads the record (B,C); (c): a metadata copy makes an agent-written copy the reference (B R4). Dissent: C kept (c).
- Q5 narrow (b): halt only on a foreign unpaused awct carrying the same conversion ID and label (constants resolved; non-constant variables count as no match). Foreign gclidw ignored: two linkers count nothing twice (B R6). Rejected (a): the blueprint lets an existing container be kept, so a hand-made tag for the same action double-counts (B,C). Dissent: C would also halt on foreign gclidw.
- Q6 (a): halt naming the missing event and remedy. Both labels stay required (5a), so a landing page with no phone link cannot use native (B X4, accepted as the cost of 5a). (A,B,C)
- Q7: fix in this leaf: `declined-import.md` Step 2 reads the record from the fixed integrations path on both arms (null when absent), Step 4 names the new generator step, Step 6 gains a native arm. (A,B,C)
- Q8: one leaf. (A,B,C)
- Not asked, A's: no `google_ads.method` copy in analytics-config (B R7); the record's `conversion_id` keeps `AW-<digits>` and the import writes the form the charting probe shows GTM stores.

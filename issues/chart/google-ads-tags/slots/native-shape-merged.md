# native-shape, merged notes (A, B, C)

- Q1 (a) new step in `generate-desired-state.md` from kit templates, values from the `google_ads` record, awct takes `firingTriggerId` from the `gaawe` tag whose event matches (A,B,C). Rejected (b) shared mapping serves every blueprint (A,B,C); (c) hides tags from desired state, `validateFidelity` compares names (B,C).
- Q2 (a) existing `all_pages` pageview trigger: Google help "use the All Pages trigger", conversions fire later (domReady, link click), each awct also sets `enableConversionLinker: true`, no new resource (A,B). (b) new `Init - All Pages` so `_gcl_aw` is stored before pageview tags; `init` already in `TRIGGER_TYPE_ENUMS`; cost one trigger and a goal-index shift risk (C).
- Q3 (b) Google CSP guide `## Google Ads`, gated on native, `script-src-elem` mapped to `script-src` (A,B,C). Differ: `connect-src https://ad.doubleclick.net` listed by the guide (A,B), omitted (C). No `www.google.<TLD>` (A,B; C silent).
- Q4 (a) `verify-gtm-import.js` (A); (b) `apply-gtm-api.ts` before any write, it already parses record and import, no new argument, declined arm unchecked (B); (c) both via a shared helper in `gtm-import-rules.js` and `_metadata.import_requirements.google_ads` (C).
- Q5 (a) ignore, landing container is its own (A); narrow (b) halt only on a foreign unpaused awct with the same ID and label, resolving constants (B); (b) also halt on any foreign unpaused gclidw (C). Evidence: blueprint Phase 1 step 6 lets the operator keep an existing container (B).
- Q6 (a) halt naming the event (A,B,C).
- Q7 today the record never reaches the rebuilt desired state on apply-elected (`declined-import.md` Step 2 reads only analytics-config, Step 6 skips on apply-elected); fix in this leaf: read the record in Step 2, name the new step in Step 4, native arm in Step 6 (A,B,C).
- Q8 one leaf (A,B,C).

## Evidence

- Google CSP guide `## Google Ads`, fetched 2026-11-30 (A,B,C): script-src-elem googletagmanager, googleadservices, www.google.com; img-src adds googleads.g.doubleclick.net, pagead2.googlesyndication.com, www.google.<TLD>; connect-src adds ad.doubleclick.net.
- Conversion Linker help https://support.google.com/tagmanager/answer/7549390 (B,C).
- `APPLY_SCOPES` in `scripts/google-targets.ts` has no `tagmanager.delete.containers` (A; B X2, C Q2-not-asked).

## Open questions raised

- Proof target: the apply needs a GA4 property and stream (`resolveTargets`) and writes key events (B X1); the token cannot delete a container or workspace (B X2, C).
- `conversionId` stored as `AW-<digits>` or digits (C); record pattern must accept `AW-000000000` (B X3).
- Proof privacy record needs `advertising: on` (B X6).
- Persist `google_ads.method` in analytics-config (C).

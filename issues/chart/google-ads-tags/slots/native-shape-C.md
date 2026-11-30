# Fork Notes: `native-shape` — Slot C

All picks build on `slots/map-merged.md` `## Agreed`, signposts (1a, 3a–7a), and the 2026-11-30T15:15Z operator correction (build now; prove with `AW-000000000` on a throwaway GTM target).

## Q1 · Where Ads tags are generated
- **Pick:** `(a)` New step (Step 2b) in `subroutines/planning/generate-desired-state.md` from kit templates (`kit/gtm-templates/awct-tag.json`, `conversion-linker-tag.json`), populated from `google_ads`. Mirrors Clarity's Step 2 pattern, keeps `gtm-desired-state.json` complete in both `plan` and `apply`, and keeps `_shared/mapping/goal-to-gtm.md` blueprint-agnostic (7a). *Cost:* two small kit templates + passing `google_ads` into `generate-desired-state.md` and `declined-import.md`.
- **Rejected:** `(b)` couples shared `goal-to-gtm.md` to landing-page-only `google_ads` and splits page-wide `gclidw` from per-goal `awct`; `(c)` hides Ads tags from plan-mode `gtm-desired-state.json` and violates `serialize-gtm-import.js`'s pure-serializer contract (`output/write-deliverables.md` Step 4).
- **Evidence:** `better-than-training` · `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` Steps 1–5, `kit/gtm-templates/clarity-tag.json`, `_shared/subroutines/mapping/goal-to-gtm.md` Inputs, `scripts/serialize-gtm-import.js` `buildGtmImport` (2026-11-30).
- **Pitfalls:** Plan-mode desired state drifting from `google-analytics.yaml` or mis-indexing `goal_N` refs → attach `awct` triggers by matching each event's existing `gaawe` `firingTriggerId` and carry `google_ads` into `_metadata.import_requirements`.

## Q2 · Trigger for Conversion Linker (`gclidw`)
- **Pick:** `(b)` New `Init - All Pages` trigger (`type: "init"`, `_trigger_ref: "init_all_pages"`), emitted only for `method: native_tags`. Fires before `pageview` tags so `_gcl_aw` is stored first; `TRIGGER_TYPE_ENUMS` (`gtm-import-rules.js`) already maps `init: 'INIT'`, `apply-gtm-api.ts` inverts it, and `triggerNamePrefixes('INIT')` (`verify-gtm-import.js`) already expects `"Init - "`. *Cost:* one extra trigger + live check of `init` round-trip.
- **Rejected:** `(a)` `all_pages` (`pageview`) can race other pageview tags and diverges from Google's Initialization guidance for Conversion Linker.
- **Evidence:** `better-than-training` · `scripts/gtm-import-rules.js` `TRIGGER_TYPE_ENUMS`, `scripts/verify-gtm-import.js` `triggerNamePrefixes`, `scripts/apply-gtm-api.ts` `TRIGGER_TYPE_API` (2026-11-30); Google Tag Manager Conversion Linker docs `https://support.google.com/tagmanager/answer/7549390` (2026-11-30).
- **Pitfalls:** Inserting `Init - All Pages` into `triggers[]` before goals shifts `goal_{index}` in `generate-desired-state.md` Step 3, and naming it `"Initialization - All Pages"` triggers `GTM_IMPORT_NAME_WARNING` → name it `"Init - All Pages"`, assign `_trigger_ref = "init_all_pages"` explicitly in Step 3, and index goals independently of baseline triggers.

## Q3 · CSP origins/directives in `subroutines/output/security-hints.md`
- **Pick:** `(b)` Google's documented Google Ads conversions set, gated strictly on `google_ads?.method == "native_tags"`: `https://www.googleadservices.com` (`script-src`, `img-src`, `connect-src`), `https://googleads.g.doubleclick.net` (`img-src`, `connect-src`), `https://www.google.com` (`script-src`, `img-src`, `connect-src`), and `https://pagead2.googlesyndication.com` (`img-src`, `connect-src`). Matches `security-hints.md` `## Provider Evidence` (anchored to Google's CSP guide) with zero impact on `ga4_import`/`none`. *Cost:* adds `www.google.com` and `pagead2.googlesyndication.com` on `native_tags` sites.
- **Rejected:** `(a)` only two domains risks blocked `google.com/pagead/1p-conversion` and `googlesyndication.com` beacons under compiled CSP (`_shared/libraries/csp/compile.ts`).
- **Evidence:** `better-than-training` · `subroutines/output/security-hints.md` Steps 2–4 & `## Provider Evidence`, `kit/contracts.md` `### CSP Contributions`, `_shared/libraries/csp/scripts/write-policy.ts` (2026-11-30); Google Tag Platform CSP guide `https://developers.google.com/tag-platform/security/guides/csp` (2026-11-30).
- **Pitfalls:** Invalid host-TLD wildcards (`https://*.google.*`) fail CSP3/`write-policy.ts`, and `security-hints.md` currently takes no `google_ads` input → emit explicit `https://` origins only and wire `google_ads` into `security-hints.md` in `SKILL.md` Phase 6.

## Q4 · Where import ID/label validation lives
- **Pick:** `(c)` Both: `verify-gtm-import.js` (`validateRequiredValues` → `GTM_IMPORT_ADS_MISMATCH`) checks `gtm-container-import.json` against `_metadata.import_requirements.google_ads`, AND `apply-gtm-api.ts` verifies the import file's `awct`/`gclidw` against `readGoogleAds(integrationsPath)` before any API call (`ADS_IMPORT_MISMATCH`). Closes both the `declined` console-import gate (`verify-analytics-apply.js`) and stale-desired-state drift against `google-analytics.yaml`. *Cost:* one small shared extractor in `gtm-import-rules.js`.
- **Rejected:** `(a)` alone never reads `google-analytics.yaml`, so stale desired-state IDs pass on `apply-elected`; `(b)` alone never runs on `declined`, leaving console imports unverified.
- **Evidence:** `better-than-training` · `scripts/verify-gtm-import.js` `validateRequiredValues`/`verifyGtmImport`, `scripts/verify-analytics-apply.js` `verifyDeclinedBranch`, `scripts/apply-gtm-api.ts` `runApply`/`readGoogleAds` (2026-11-30).
- **Pitfalls:** JS/TS rule drift between the two scripts → place `awct`/`gclidw` tag-inspection helpers in `scripts/gtm-import-rules.js` (already imported by both).

## Q5 · Foreign active `awct`/`gclidw` in target container
- **Pick:** `(b)` Halt `DUPLICATE_ADS_TAG` in `apply-gtm-api.ts` `build()` before any write when a foreign (`notes !== SIGNATURE`) active (`paused !== true`) `gclidw` exists, or a foreign active `awct` matches the same `(conversionId, conversionLabel)` (resolving `{{const}}` variables as `rules.configTagId` does). Prevents silent double-counted conversions and matches `DUPLICATE_GOOGLE_TAG`. *Cost:* ~15 lines in `build()` + one `ApplyHaltCode` + unit tests.
- **Rejected:** `(a)` silently double-reports conversions when a client container already has hand-created Ads tags, breaking the fail-closed posture of `DUPLICATE_GOOGLE_TAG` and `RESOURCE_NAME_CONFLICT`.
- **Evidence:** `better-than-training` · `scripts/apply-gtm-api.ts` `build()` (`DUPLICATE_GOOGLE_TAG`, `RESOURCE_NAME_CONFLICT`), `scripts/gtm-import-rules.js` `configTagId` (2026-11-30).
- **Pitfalls:** False halt on unrelated foreign `awct` (other conversion action) or paused legacy tags → check `paused !== true` and require exact `(conversionId, conversionLabel)` match for `awct` (only `gclidw` matches by type).

## Q6 · Label whose event has no derived goal (no trigger)
- **Pick:** `(a)` Halt `ADS_GOAL_MISSING` naming the missing event (`generate_lead` or `phone_call`) and `conversion.md`. Both labels are required by Signpost 5a and `map-merged.md`, and silent omission would publish a container missing a declared conversion without warning. *Cost:* landing pages choosing `native_tags` must have both CTAs in `conversion.md`.
- **Rejected:** `(b)` silently drops a declared conversion tag and conflicts with `verify-gtm-import.js` requiring both `awct` tags from `google_ads.labels`.
- **Evidence:** `operator` + `better-than-training` · `forks/signposts.md` `## Taken` (5a), `slots/map-merged.md` `## Agreed`, `subroutines/prep/analyze-requirements.md` Step 0a–0b, `libraries/goal-event-mapping.md` (2026-11-30).
- **Pitfalls:** Multiple triggers for one event type → attach every matching trigger ref to the single `awct` tag (duplicate event tag names already fail `serialize-gtm-import.js` `rejectDuplicateNames`).

## Q7 · `declined-import.md` Steps 2 and 6 on `apply-elected`
- **Pick:** **No — native `google_ads` does NOT reach rebuilt desired state on `apply-elected` today; fixing it is mandatory in this leaf.** `execute-run.md` Step 3b runs `declined-import.md` on both arms; today Step 2 reads only `analytics-config.yaml`, Step 4 rebuilds `gtm-desired-state.json` from that, and Step 6 (which reads `google-analytics.yaml`) executes `IF decision == "apply-elected": SKIP to Step 7`. Move the `google-analytics.yaml` `google_ads` read into Step 2 (both arms, null when absent), feed it into Step 4 + `_metadata.import_requirements`, and add the `native_tags` branch to Step 6 (`declined` log + return object). *Cost:* ~15 lines in `declined-import.md`.
- **Rejected:** Leaving `declined-import.md` unchanged makes `apply-elected` strip all `awct`/`gclidw` tags before `apply-gtm-api.ts` runs.
- **Evidence:** `better-than-training` · `subroutines/apply/declined-import.md` Steps 2, 4, 6; `subroutines/apply/execute-run.md` Steps 3b–3c (2026-11-30).
- **Pitfalls:** Breaking non-landing blueprints where `google-analytics.yaml` lacks `google_ads` → treat missing file/record as `null` in Step 2 (matching existing Step 6 and `apply-gtm-api.ts` `readGoogleAds`).

## Q8 · One leaf or two
- **Pick:** **One leaf.** With the 2026-11-30T15:15Z correction authorizing immediate build + throwaway `AW-000000000` proof, splitting plan/import from apply/readback adds merge overhead and risks Leaf 1 locking an unverified GTM wire shape (`awct.conversionId` prefix, `gclidw` `parameter: []`, `init` trigger) that Leaf 2's live API call must immediately patch. *Cost:* ~14 touched files in one PR (still bounded to one skill + landing blueprint + OAuth doc).
- **Rejected:** Two leaves — previously justified only when live proof was held indefinitely on a client AW ID; now creates cross-leaf churn across shared `gtm-import-rules.js`.
- **Evidence:** `operator` + `better-than-training` · `forks/seed-decision-948.md` `## Taken` (15:15Z correction), `forks/signposts.md` `## Corrections`, `scripts/gtm-import-rules.js` shared by serializer, verifier and `apply-gtm-api.ts` (2026-11-30).
- **Pitfalls:** Unobserved GTM normalization breaking `contentDiff` (`DEFAULT_VALUES` in `apply-gtm-api.ts` omits `"true"`) or leaving throwaway tags behind → run a 4-call non-publishing workspace probe first to lock stored JSON shapes, then run full publish+readback on the disposable throwaway container and delete it after proof.

## Questions Not Asked by the Fork
1. **`awct.conversionId` wire format (`AW-000000000` vs `000000000`):** If GTM REST API v2 strips `"AW-"` on store (or rejects `"AW-"`), should `serialize-gtm-import.js` normalize it to match stored readback while keeping `AW-<digits>` in `google-analytics.yaml`?
2. **Throwaway container deletion:** `APPLY_SCOPES` (`scripts/google-targets.ts`) carries no container-delete scope — who deletes the disposable throwaway container after the `AW-000000000` proof (operator UI delete vs dedicated reusable test container)?
3. **`analytics-config.yaml` visibility:** Should `kit/config-schema.yaml` / `analytics-config.yaml.j2` persist `analytics.google_ads.method` (without IDs/labels) for auditability, or read `google-analytics.yaml` directly everywhere?

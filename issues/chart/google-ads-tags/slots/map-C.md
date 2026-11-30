# Opening Territory Map — Slot C (`google-ads-tags`)

**Baseline read:** Working tree (uncommitted `ga4_import` / `googleAdsLinks` / `ADS_LINK_MISSING` across 228 analytics/blueprint files) compared with `HEAD` (`be77b7cccd`). On `HEAD`, `google_ads` does not exist anywhere in `arch-create-analytics-config`, and `advertising-landing-page.md` still references retired `ad-pixel-config.md`. All picks below target the working-tree `ga4_import` base (gated on Need N4).

## 1. Material Forks Still Open (After Lock + Signposts 1a–7a)

1. **Record shape for native method** (`subroutines/prep/load-handoff.md` Step 6b; `scripts/apply-gtm-api.ts` `googleAdsSchema`; `_shared/subroutines/connectors/setup/google-oauth.md` Step 6):
   - *A:* `{ method: "native_tags", conversion_id: "AW-<digits>", labels: { generate_lead: "<str>", phone_call: "<str>" }, source: "<str>" }` (no `customer_id`).
   - *B:* Flat keys (`aw_id`, `generate_lead_label`, `phone_call_label`, optional `customer_id`).
   - *Tradeoff:* B bloats top-level schema and risks confusing 10-digit `customer_id` with `AW-` `conversion_id`; A mirrors `ga4_import`'s discriminated union and scales cleanly if a third event ever arrives.
   - **Pick:** A (`conversion_id` `/^AW-\d+$/`, both labels non-empty, `source` required).

2. **Where client AW values enter desired state, CSP, and execute rebuild** (`subroutines/planning/generate-desired-state.md`; `subroutines/apply/declined-import.md` Steps 2 & 4; `subroutines/output/security-hints.md`; `kit/config-schema.yaml`; `scripts/serialize-gtm-import.js`):
   - *A (single source + literal params):* Keep AW ID/labels solely in `google-analytics.yaml`; persist only `analytics.google_ads.method` (no IDs/labels) in `analytics-config.yaml` (so `security-hints.md` and `declined-import.md` know the method); `declined-import.md` Step 2 re-reads `google-analytics.yaml` before Step 4 on *both* `apply-elected` and `declined` arms (currently Step 6 skips on `apply-elected`!); carry values into `_metadata.import_requirements.google_ads` and emit literal `conversionId`/`conversionLabel` on `awct` (matching `dest_ga`/`gaawe` in `gtm-import-rules.js` `MEASUREMENT_PARAMETER_KEYS`).
   - *B (copy IDs into `analytics-config.yaml` + GTM Constant variables like `const - Clarity Project ID`):* Risks plan-vs-apply drift if `google-analytics.yaml` is amended before execute, and adds 3 extra Constant variables + verifier indirection.
   - **Pick:** A.

3. **Desired-state tag shapes, triggers, and consent settings** (`_shared/subroutines/mapping/goal-to-gtm.md`; `planning/generate-desired-state.md` Steps 2–4; `scripts/verify-gtm-import.js` `validateTagShape`, `warnOnNames`):
   - *`gclidw` trigger:* (A) New `Init - All Pages` (`type: "init"`, `_trigger_ref: "init_all_pages"`, fires before `pageview` so `_gcl_aw` is set first); (B) reuse `Pageview - All Pages` (`all_pages`). Note `verify-gtm-import.js` `triggerNamePrefixes("INIT")` requires prefix `"Init - "`, not `"Initialization - "`.
   - *`awct` triggers:* Reuse existing `goal_N` triggers for `form_submission` (`domReady`) and `phone_click` (`linkClick`) — no duplicate triggers.
   - *Tag `consentSettings`:* (A) Omit / `consentStatus: "notSet"` (already allowed by `apply-gtm-api.ts` `DEFAULT_VALUES`), letting Google's built-in Consent Mode v2 checks govern `ad_storage`/`ad_user_data`/`ad_personalization` (preserves cookieless pings/modeling); (B) `consentStatus: "needed"` (blocks tag firing entirely when denied, breaking Consent Mode v2 modeling).
   - *Naming & params:* `"Google Ads - Conversion Linker"` (`type: "gclidw"`, `"parameter": []` required by `validateTagShape`), `"Google Ads - generate_lead"` and `"Google Ads - phone_call"` (`type: "awct"`, `tagFiringOption: "oncePerEvent"` matching `generate_lead`), all conforming to `NAME_SHAPE` (`<Type> - <Subject>`).
   - **Pick:** `Init - All Pages` (`init`) for `gclidw`, shared `goal_N` triggers for `awct`, `consentStatus: "notSet"`.

4. **CSP origins in `output/security-hints.md`** (`subroutines/output/security-hints.md`; `kit/contracts.md`; `_shared/libraries/csp/scripts/write-policy.ts`):
   - *A (minimal per `INTAKE.md`):* `https://www.googleadservices.com` and `https://googleads.g.doubleclick.net` (`script-src`, `img-src`, `connect-src`).
   - *B (Google Tag Platform CSP guide):* A plus `https://www.google.com` (`script-src`, `img-src`, `connect-src`) and `https://pagead2.googlesyndication.com` (`img-src`, `connect-src`), emitted **only** when `google_ads.method == "native_tags"`.
   - *Tradeoff:* A risks blocked `google.com/pagead/1p-conversion` redirects; B matches Google's CSP guide without widening `ga4_import`/`none` policies.
   - **Pick:** B (gated strictly on `method == "native_tags"`).

5. **Readback checks, `outputs.json`, and halt codes** (`scripts/apply-gtm-api.ts`; `scripts/verify-analytics-apply.js`; `scripts/verify-gtm-import.js`; `subroutines/prep/analyze-requirements.md` Step 6):
   - *A:* Add `native_tags` arm to `GoogleAdsOutput` (`{ method: "native_tags", conversion_id, labels, source }`), skip `googleAdsLinks` GET, keep GA4 `ensureKeyEvents` for GA4 reporting; widen `ADS_CONSENT_MISSING` in `analyze-requirements.md` Step 6 to `method in ["ga4_import", "native_tags"]` and halt `INVALID_CONFIG` if `native_tags` + `container_type != "gtm"`; add `GTM_IMPORT_ADS_MISMATCH` in `verify-gtm-import.js` (proves `gclidw` + both `awct` tags match `_metadata.import_requirements.google_ads`); halt `DUPLICATE_ADS_TAG` in `apply-gtm-api.ts` `build()` if a foreign active `gclidw` or same-`(conversionId, conversionLabel)` `awct` exists.
   - *B:* Skip `ensureKeyEvents` on `native_tags` (loses GA4 key-event reporting) and omit foreign `awct`/`gclidw` check (risks silent double-firing).
   - **Pick:** A.

6. **Blueprint & setup wording** (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` Phase 1 step 6 & Phase 6a; `_shared/subroutines/connectors/setup/google-oauth.md` Step 6):
   - *A:* Keep `ga4_import` as the documented canonical default; document `native_tags` only as the opt-in path when a client supplies an AW ID and both labels, requiring `advertising: on`.
   - *B:* Present both methods as equal prompts during Phase 1.
   - **Pick:** A (aligns with `seed-decision-948.md`).

## 2. External Operations & Pre-Handoff Live Observation

**APIs called (zero new OAuth scopes — reuses `APPLY_SCOPES` in `scripts/google-targets.ts`):**
- GTM API v2 (`https://tagmanager.googleapis.com/tagmanager/v2`, ref: https://developers.google.com/tag-platform/tag-manager/api/v2/reference/accounts/containers/workspaces/tags): `GET /accounts/containers:lookup`, `GET/POST /{containerPath}/workspaces`, `POST /{workspacePath}:sync`, `GET/POST/DELETE /{workspacePath}/{variables|triggers|tags}`, `POST /{workspacePath}:create_version`, `POST /{versionPath}:publish`, `GET /{containerPath}/versions:live`.
- GA4 Admin v1beta: `GET/POST /{propertyName}/keyEvents` only (`googleAdsLinks` skipped on `native_tags`).
- **Tag type keys** (ref: https://developers.google.com/tag-platform/tag-manager/web/restrict-tag-deployment): `awct` (Google Ads Conversion Tracking: `parameter` keys `conversionId`, `conversionLabel` as `template`/`TEMPLATE`), `gclidw` (Conversion Linker: `parameter: []`).
- **CSP reference:** Google Tag Platform CSP guide — https://developers.google.com/tag-platform/security/guides/csp.

**Must be observed live before handoff (smallest call):** In a throwaway workspace on an accessible container (**no `:publish`**), run 4 API calls using existing `.env` OAuth creds: `POST .../workspaces` → `POST .../triggers` (`type: "init"`) → `POST .../tags` (`type: "gclidw"`, `parameter: []`, and `type: "awct"`, `conversionId: "AW-<digits>"`, `conversionLabel: "<label>"`) → `GET .../tags` & `GET .../triggers` readback (then delete the created resources). Confirm:
1. Whether GTM stores `awct.conversionId` as `"AW-<digits>"` verbatim or strips `"AW-"` to digits-only (critical: `contentDiff()` in `apply-gtm-api.ts` fails `VERSION_CONTENT_MISMATCH` on any normalization!).
2. Whether GTM injects or omits default boolean params (e.g., `enableConversionLinker: "true"`, `enableNewCustomerReporting: "false"`) — `"true"` is **not** in `DEFAULT_VALUES` (`apply-gtm-api.ts` L186).
3. Exact stored shape of `type: "init"` trigger and empty `gclidw` `parameter` on readback.

## 3. Lifetime Pitfalls & Removals

- **`AW-` prefix normalization in `awct.conversionId` breaking `contentDiff`:** Removed by the 4-call live probe above + pinning the exact stored format in `gtm-import-rules.js` and `apply-gtm-api.test.ts`.
- **Omitted default-`true` booleans failing `DEFAULT_VALUES` (`apply-gtm-api.ts` L186):** Removed by emitting only non-default parameters (`conversionId`, `conversionLabel` on `awct`; `[]` on `gclidw`) and verifying via live probe.
- **`gclidw` missing `parameter[]` failing `verify-gtm-import.js` `validateTagShape` (L209):** Removed by emitting explicit `"parameter": []` (`leaves([]) === []`, so `contentDiff` passes even if GTM omits empty `parameter`).
- **Name/prefix lint drift in `verify-gtm-import.js` `warnOnNames` (L475–503):** `"Conversion Linker"` violates `NAME_SHAPE`, `"Initialization - All Pages"` violates `triggerNamePrefixes("INIT")` (`"Init"`). Removed by naming `"Google Ads - Conversion Linker"` and `"Init - All Pages"`.
- **`apply/declined-import.md` dropping `google_ads` on `apply-elected`:** Steps 2–4 rebuild `gtm-desired-state.json` from `analytics-config.yaml` only, and Step 6 skips on `apply-elected`. Removed by reading `google-analytics.yaml` in Step 2 before Step 4 on both arms.
- **Foreign `awct`/`gclidw` causing silent double conversions:** `apply-gtm-api.ts` `build()` only checks `DUPLICATE_GOOGLE_TAG` for GA4 config tags. Removed by adding foreign active `gclidw` / matching-`awct` conflict checks.
- **Dirty `main` baseline (N4):** Removed by blocking leaf branch creation until `ga4_import` lands on `origin/main`.

## 4. Proposed Leaf Split & Dependencies

Both leaves remain held until **N4** (`ga4_import` on `main`) and **N1–N3** (client AW ID/labels, live GTM publish grant, `advertising: on`) clear (per Signpost 2a).
1. **Leaf 1 — `google-ads-tags-plan-import`:** `load-handoff.md`, `analyze-requirements.md`, `goal-to-gtm.md`, `generate-desired-state.md`, `declined-import.md`, `security-hints.md`, `kit/contracts.md`, `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `gtm-import-rules.js`, `serialize-gtm-import.js`, `verify-gtm-import.js`, `google-oauth.md`, `advertising-landing-page.md`, plus fixtures. *Depends on:* N4, N1, live tag-shape probe.
2. **Leaf 2 — `google-ads-tags-apply-readback`:** `apply-gtm-api.ts`, `apply/execute-run.md`, `verify-analytics-apply.js`, `test/apply-gtm-api.test.ts`, and live publish + `versions:live` readback proof on the client container. *Depends on:* Leaf 1 + N2, N3.
*(Alternative: collapse into one leaf if the door prefers one merge cycle once N1–N4 are met; the surface is ~15 files in one skill + one blueprint.)*

## 5. Open Practitioner Questions

1. **Missing goal in `conversion.md`:** If a landing page has only a form (`generate_lead`) and no phone CTA (`phone_call`) — or vice versa — should `native_tags` halt `ADS_GOAL_MISSING`, allow omitting the unused label, or still require both labels in `google-analytics.yaml` and skip emitting the unmatched `awct`?
2. **GA4 key events under `native_tags`:** Should `apply-gtm-api.ts` still call `ensureKeyEvents` for `generate_lead` and `phone_call` (for GA4 reporting, since GA4-Ads import isn't linked), or skip key-event marking?
3. **Existing hand-built Ads tags in client container:** Halt (`DUPLICATE_ADS_TAG`) on foreign active `gclidw` or matching `awct` (mirroring `DUPLICATE_GOOGLE_TAG`), or allow coexistence?
4. **Optional `customer_id` on `native_tags`:** Forbid `customer_id` on `native_tags` to prevent confusion with `AW-` `conversion_id`, or allow it as optional metadata?
5. **CSP strictness:** Emit `https://www.google.com` + `https://pagead2.googlesyndication.com` proactively per Google's CSP guide, or start with `googleadservices.com` + `googleads.g.doubleclick.net` only?

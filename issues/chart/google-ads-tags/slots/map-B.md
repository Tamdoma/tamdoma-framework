# Territory map, slot B: google-ads-tags

Read: the working tree, not HEAD. HEAD has no `google_ads` text at all (INTAKE `## Agent findings`), so every anchor below moves until N4 lands. `S` = `.claude/skills/arch-create-analytics-config`. Outside sources: Google CSP guide (https://developers.google.com/tag-platform/security/guides/csp), Conversion Linker help (https://support.google.com/tagmanager/answer/7549390). Parameter keys for `gclidw` are from my memory and marked unverified.

## What the code already gives

- G1. Apply is type-agnostic. `toApiResource` and the create loop in `build` (`S/scripts/apply-gtm-api.ts`) POST any tag type. `contentDiff` compares every field the file sets except name, notes and trigger IDs, one-way, and tolerates stored defaults `"false"` and `"notSet"` (`DEFAULT_VALUES`). awct and gclidw are read back with no new diff code.
- G2. The structural gate already accepts awct. `S/scripts/fixtures/gtm-import/real-export/gtm-container-import.json` holds a real awct tag (keys `conversionId`, `conversionLabel`, `enableConversionLinker`, `rdp`, `conversionValue`, `currencyCode`, `orderId`, `consentSettings.consentStatus: NOT_SET`, `ONCE_PER_EVENT`) and the `verify-gtm-import.js` self-test passes it. No gclidw tag exists in the repo.
- G3. GA4-only code sits in three spots that other types pass through: `MEASUREMENT_PARAMETER_KEYS` (`S/scripts/gtm-import-rules.js`), `validateMeasurement` (`S/scripts/verify-gtm-import.js`), `CONFIG_TAG_LABEL` (`apply-gtm-api.ts`).
- G4. `method` is a closed enum in three places: the zod schema and `googleAdsOutput` in `apply-gtm-api.ts`, `S/subroutines/prep/load-handoff.md` Step 6b, and the blueprint (Phase 1 step 6, Phase 3e, Inputs notes).
- G5. Every apply deletes and recreates all resources with `notes === SIGNATURE` (`build`). A later switch from native back to `ga4_import` removes the Ads tags with no extra code.

## 1. Open forks

F1. Record shape.
- O1: `google_ads: {method: native, conversion_id: "AW-<digits>", labels: {generate_lead, phone_call}, source}`, both labels required, no `customer_id`.
- O2: flat keys (`lead_label`, `call_label`).
- O3: keep `customer_id` too.
- Pick O1. Keys named by event make a swapped label visible in the record (5a). `customer_id` only serves the `googleAdsLinks` check, which native skips. O3 invites a link halt on a method that needs no link.

F2. Where the Ads tags are generated.
- O1: `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`, per goal.
- O2: a new step in `S/subroutines/planning/generate-desired-state.md` next to Step 2 (Clarity), from templates in `S/kit/gtm-templates/`, reusing the trigger ref of the goal whose event is `generate_lead` or `phone_call`.
- O3: `serialize-gtm-import.js` injects them.
- Pick O2. The shared mapping serves every blueprint and 7a limits native to one. O3 hides tags from the desired state, which `validateFidelity` compares by name. O2 needs one halt when a label's event has no goal (no trigger to fire on).

F3. Tag shapes.
- awct x2: `type: awct`, `conversionId`, `conversionLabel`, `enableConversionLinker: true`, `rdp: false`, `tagFiringOption: oncePerEvent`, `firingTriggerId` = the same ref as the matching `gaawe` tag (domReady thank-you, linkClick `tel:` per `goal-to-gtm.md` Step 2b and `S/libraries/goal-event-mapping.md`). No value, currency or order ID (6a).
- gclidw x1: fires on `__TRIGGER_REF__all_pages__` (Google: "use the All Pages trigger"). Parameters `enableCrossDomain`, `enableUrlPassthrough`, `enableCookieOverrides`, all false (unverified keys; false values are tolerated by `DEFAULT_VALUES` if Google stores none).
- Consent. O1: no `consentSettings` on either tag, built-in consent checks govern. O2: additional consent `needed` for `ad_storage`. Pick O1. The import consent shape is proven only for the one-entry `analytics_storage` list (`hasSupportedImportConsentType`, Clarity only). O2 also blocks the consent-denied pings Ads uses for modeling.

F4. CSP origins (`S/subroutines/output/security-hints.md`, `S/kit/contracts.md` `### CSP Contributions`).
- O1: Google's combined Ads table. `script-src` googleadservices.com, google.com. `img-src` and `connect-src` googleadservices.com, googleads.g.doubleclick.net, pagead2.googlesyndication.com, google.com. `connect-src` also ad.doubleclick.net.
- O2: the two origins named in #948.
- Pick O1 without `google.<TLD>`. O2 leaves requests blocked, and under 1a nothing detects a blocked request. The schema's directive enum has `script-src`, not `script-src-elem` (`S/kit/config-schema.yaml`), so map to `script-src`. See Q3 for country TLDs.

F5. Readback and halt codes.
- Readback: nothing new in `contentDiff` (G1). `googleAdsOutput` gains a native branch that skips the link read and reports `{method, conversion_id, tags}` from the live version.
- Record errors: reuse `ADS_METHOD_MISSING` (load-handoff already uses it for a bad `customer_id`) and extend `ADS_CONSENT_MISSING` to native (4a, `S/subroutines/prep/analyze-requirements.md` Step 6).
- Identity check. O1: none, trust the agent-written desired state. O2: before any write, `apply-gtm-api.ts` (which already parses the record) requires the import file to hold one gclidw and one awct per label carrying the record's ID and label, else one new halt. Pick O2. Nothing today ties the record's values to the import file, the values are fixed references, and a wrong label publishes silently and still passes readback.
- Foreign duplicate awct guard like `DUPLICATE_GOOGLE_TAG`: skip. The landing site has its own container (blueprint Analytics Apply Group, first paragraph) and `RESOURCE_NAME_CONFLICT` covers same-name tags.

F6. Where client values enter. Only one path: the orchestrator writes the record in blueprint Phase 1 step 6, later edits go through `admin-amend-business-records` (blueprint Phase 3e). Format checks live in load-handoff Step 6b and the zod schema. No fork beyond F1.

F7. Blueprint and doc text. Edit each enum mention (G4), the record example in `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`, and the manual-import sentence in `S/subroutines/apply/declined-import.md` Step text naming the key-event import. No new phase.

## 2. External operations and live observations

No new API method. Existing calls carry the new tags: `POST {workspace}/tags`, `POST {workspace}:create_version`, `POST {version}:publish`, `GET {container}/versions:live` (all in `apply-gtm-api.ts`). Reference: https://developers.google.com/tag-platform/tag-manager/api/v2/reference/accounts/containers/workspaces/tags. It does not list per-type parameter keys, so these must be seen live before handoff:
- V1. gclidw parameter keys and whether an empty set is accepted. Smallest call: `GET versions:live` on any container that already holds a hand-made Conversion Linker.
- V2. Whether `conversionId` stores digits or `AW-<digits>`. Same GET, on a container with an awct tag holding a literal ID (the fixture uses a variable).
- V3. `create_version` compiles an awct tag with no `conversionValue`. One unpublished version in the skill's own workspace on the client container, covered by N2.
- V4. Stored awct fields do not differ from sent ones beyond `"false"` and `"notSet"`. Same run as V3, via `VERSION_CONTENT_MISMATCH`.

## 3. Pitfalls and what removes each

- P1. Double counting. The client's Ads account may still import the GA4 key events while native tags fire. 3a only makes the record exclusive. Removal: blueprint text tells the operator to remove the GA4 import in Ads. Not checkable without the Ads API (1b rejected).
- P2. Banner accept may not grant ad consent. `config-schema.yaml` `privacy.consent.default` says granted "grants analytics_storage only". If accept leaves `ad_storage` denied, awct sends only cookieless pings forever and readback still passes. Removal: confirm in the N4 work that `ad_signals: true` makes accept grant `ad_storage`, `ad_user_data`, `ad_personalization`. This is the largest silent-failure risk.
- P3. Swapped or stale labels. Readback proves the tag matches the record, not that the label is right in Ads. Removal: event-named keys (F1) and the `source` line. A stale label after the client edits conversion actions stays undetected.
- P4. Enum drift across three places (G4). Removal: one fixture per method in `S/test/apply-gtm-api.test.ts` and the contract test in `.claude/hooks/tests/analytics-config-contracts.test.ts`.
- P5. Repeat fires. A reloaded thank-you page and repeated `tel:` taps fire again. Removal: outside the skill, the conversion action's count setting "One" in Ads. Put it in the N1 request.
- P6. CSP blocks are invisible under 1a (F4). Removal: the full origin list. Residual risk accepted by the 1c rejection.
- P7. Base drift. The uncommitted work (N4) may land changed. Removal: re-anchor this map after N4 before the leaf starts.

## 4. Leaf split

One leaf, `native-tags`. The record value, the generator step, the apply branch and the CSP list have no use apart, and 2a lands nothing before the client input, so a code-only leaf has no earlier landing to gain. Order inside: record and halts, generator and templates, serialize and verify fixtures (a native-pass and a label-mismatch-fail), apply output, CSP, blueprint text, then the live proof. Depends on N4 first, then N1, N2, N3. V1 and V2 can be observed read-only before the leaf starts.

## 5. Questions the lock and signposts leave open

- Q1. Google says a container that loads a Google tag or destination tag on every page "does not also need a conversion linker tag". The skill emits `dest_ga` on All Pages. Keep gclidw because the lock names it, or drop it? I would keep it: one tag, no harm, lock wording.
- Q2. Conversion value: none, or a fixed value per label? I would send none and leave value to the Ads conversion action.
- Q3. `https://www.google.<TLD>` in CSP: US-only (`google.com`), or add the client's country TLD?
- Q4. On the declined (manual import) path, is native allowed? The file would hold the tags, but the Done proof needs the apply path.
- Q5. Under native, are the GA4 key events still created by `ensureKeyEvents`? I would leave that unchanged.
- Q6. Record ID format: store `AW-<digits>` as the client sees it and strip for GTM if V2 shows digits?

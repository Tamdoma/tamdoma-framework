# Rebuttal, slot B: native-shape

`S` = `.claude/skills/arch-create-analytics-config`. Working tree, 2026-11-30.

- R1. Q2, against C's Init trigger. No tag that fires on pageview reads `_gcl_aw`. Both awct tags fire on later events (domReady thank-you, `tel:` link click, `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` Step 2b), and each sets `enableConversionLinker: true`. C's own cost, the goal-index shift, is real: Step 1a puts `all_pages` first with `triggers.unshift`, and refs are `goal_{i}` (`S/kit/contracts.md` Trigger Reference). A second baseline trigger buys nothing and adds that risk. Google's help names All Pages (https://support.google.com/tagmanager/answer/7549390).

- R2. Q3, against C omitting `https://ad.doubleclick.net`. The guide's Google Ads table lists it under `connect-src` (https://developers.google.com/tag-platform/security/guides/csp). Under 1a no step sees a blocked request, so a trimmed list fails silently. Keep the documented set.

- R3. Q4, against A's (a). `verify-gtm-import.js` takes `--deliverable-dir` only (`S/subroutines/apply/execute-run.md` Step 3b) and never reads the integrations file. It cannot compare against the record without a new input.

- R4. Q4, against C's (c). Copying the record into `_metadata.import_requirements.google_ads` makes the agent-written desired state the reference. The verifier would then compare agent-written tags to an agent-written copy, and a wrong label in both passes. Only the script that parses the record itself proves the values, and that is `readGoogleAds` in `S/scripts/apply-gtm-api.ts`. I accept the helper living in `gtm-import-rules.js` as long as apply calls it with the parsed record. I do not accept the metadata copy.

- R5. Q5, against A's (a). The blueprint's Phase 1 step 6 lets the operator keep an existing container for the landing domain. Clients who hold an AW ID and labels are the ones tagged by hand before. `RESOURCE_NAME_CONFLICT` catches only the same name (`build` in `apply-gtm-api.ts`), so nothing stops a second tag for the same conversion action, and readback still passes.

- R6. Q5, against C halting on any foreign gclidw. Two Conversion Linkers write the same `_gcl_*` cookies and count nothing, so there is no double count. The halt would make the operator edit a client's container for no measurement gain.

- R7. Open questions, against C's "persist `google_ads.method` in analytics-config". The record lives in `google-analytics.yaml`, and the agreed Q7 fix reads it from that fixed path in `declined-import.md` Step 2. A second copy can disagree with the record, and `S/kit/config-schema.yaml` has no Ads field today.

- R8. Misstatement by omission. My X4 (must both labels stay required when a landing page has no phone link) and X5 (country `www.google.<TLD>` per client) are not in the open questions. X4 decides whether Q6's halt blocks every phone-less landing page from native.

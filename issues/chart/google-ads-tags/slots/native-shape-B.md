# Fork notes, slot B: native-shape

Blind notes. All file reads are the working tree on 2026-11-30. `S` = `.claude/skills/arch-create-analytics-config`. Evidence tiers used: inspected (file and section read today), outside (URL fetched today), memory (unverified).

## Q1. Where the Ads tags are generated

- Pick (a): a new step in `S/subroutines/planning/generate-desired-state.md`, templates in `S/kit/gtm-templates/`, values from the `google_ads` record. Reason: Step 2 already adds a provider tag (Clarity) from a kit template the same way, and the tags stay visible in `gtm-desired-state.json`. Cost: an agent writes the ID and labels into JSON, so Q4 must check them by script, and Q7's list must name the new step.
- Rejected (b): `goal-to-gtm.md` is shared by every blueprint and 7a limits native to one. It also takes only `goals` and `measurement_id`.
- Rejected (c): serialize could stamp the values with no agent in the path, but the tags would be absent from the desired state, and `validateFidelity` in `S/scripts/verify-gtm-import.js` requires import names to equal desired-state names. It also needs a new `--integrations-path` argument and hides the tags from the plan.
- Evidence: inspected, `generate-desired-state.md` Step 2. Inspected, `S/subroutines/apply/declined-import.md` Step 4 (mapping call inputs). Inspected by subagent, `validateFidelity`.
- Pitfall: the awct tag copies the wrong trigger. Removed by taking `firingTriggerId` from the `gaawe` tag whose `eventName` equals the label's event, never by goal index.

## Q2. Conversion Linker trigger

- Pick (a): the existing `all_pages` pageview trigger. Reason: Google's help says "use the All Pages trigger", and both conversions fire later than pageview (domReady thank-you, `tel:` link click). Each awct also carries `enableConversionLinker: true`. Cost: none, no new resource.
- Rejected (b): a new `Init - All Pages` trigger adds a resource and a name for no ordering gain here.
- Evidence: outside, https://support.google.com/tagmanager/answer/7549390. Inspected, `goal-to-gtm.md` Step 1a (`Pageview - All Pages`, type `pageview`). Inspected, `TRIGGER_TYPE_ENUMS` in `S/scripts/gtm-import-rules.js` holds `init`, so (b) is possible, only unneeded.
- Pitfall: the gclidw parameter keys are from memory (`enableCrossDomain`, `enableUrlPassthrough`, `enableCookieOverrides`). Removed by the read-only `GET versions:live` on a container holding a hand-made linker, or by sending an empty `parameter[]` if the first proof build accepts it. `validateTagShape` needs `parameter[]` to exist.

## Q3. CSP origins

- Pick (b): Google's combined Ads table, mapped to the schema's `script-src` (the enum in `S/kit/config-schema.yaml` has no `script-src-elem`).
  - `script-src`: `https://www.googleadservices.com`, `https://www.google.com`
  - `img-src` and `connect-src`: `https://www.googleadservices.com`, `https://googleads.g.doubleclick.net`, `https://pagead2.googlesyndication.com`, `https://www.google.com`
  - `connect-src` also: `https://ad.doubleclick.net`
  - `https://www.googletagmanager.com` rows already come from the GTM step. No `https://www.google.<TLD>` entries.
- Cost: nine contribution items instead of two. Reason: under 1a nothing sees a blocked request, so a short list fails silently.
- Rejected (a): the two origins in #948 miss `pagead2.googlesyndication.com` and `www.google.com`, which carry the consent-denied pings.
- Evidence: outside, https://developers.google.com/tag-platform/security/guides/csp, section "Google Ads". Inspected by subagent, `S/subroutines/output/security-hints.md` Steps 2 to 4 and `S/kit/contracts.md` `### CSP Contributions`.
- Pitfalls: (1) `security-hints.md` may not receive the `google_ads` record today. Removed by threading it as an input in the same leaf. (2) Visitors on a country Google domain get `img-src` blocks for `www.google.<TLD>`. Not removed. See X5.

## Q4. Where the ID and label check lives

- Pick (b): `S/scripts/apply-gtm-api.ts`, before any write, next to the existing read-only Ads check in `runApply`. For `native_tags` the import file must hold exactly one `gclidw` and one `awct` per label, each carrying the record's ID and that label, else one new halt. Reason: the script already parses the record and the import file, and this one check also backstops Q6 and Q7. Cost: one halt code, one function, two tests.
- Rejected (a): `verify-gtm-import.js` takes `--deliverable-dir` only and never sees the integrations file. Adding it means a new argument on a script that also runs inside the `analytics-apply-output` gate.
- Rejected (c): the same rule in two scripts will drift.
- Evidence: inspected by subagent, `googleAdsSchema` / `readGoogleAds` / `runApply` in `apply-gtm-api.ts`. Inspected, `S/subroutines/apply/execute-run.md` Step 3b and 3c (verify runs before apply, both before any Google call).
- Pitfall: the manual-import (declined) path gets no check. Accepted, since the Done proof is the apply path. Removed later only if a client uses manual import with native.

## Q5. Foreign active awct or gclidw

- Pick a narrow (b): halt only when a foreign, unpaused `awct` resolves to the same conversion ID and label as the record. Ignore foreign `gclidw` and foreign `awct` for other conversions. This changes my map position (skip). Reason: the clients who hold an AW ID and labels are the ones whose containers were tagged by hand before, and the blueprint lets the operator keep an existing container for the landing domain. A second tag for the same action double-counts paid conversions and still passes readback. Cost: one halt code, one rules function reusing the constant-variable lookup in `configTagId`, two tests.
- Rejected (a): `RESOURCE_NAME_CONFLICT` only catches the same name, so nothing else stops this case.
- Rejected full (b): a foreign Conversion Linker is harmless, and other conversion actions are the client's business.
- Evidence: inspected by subagent, `build` and `CONFIG_TAG_LABEL` in `apply-gtm-api.ts`, `configTagId` in `gtm-import-rules.js`. Inspected, blueprint Phase 1 step 6 ("keeping any existing IDs"). Inspected, the real-export fixture stores `conversionId` as `{{Google Ads Conversion ID}}`, so the guard must resolve constants.
- Pitfall: an ID held in a non-constant variable cannot be resolved. Accepted: treat it as no match.

## Q6. A label whose event has no goal

- Pick (a): halt in the new generator step, naming the event and the remedy (add the goal, or change `method`). Reason: both labels are required in the record, so skipping drops a conversion the record promises. The Q4 check is the script backstop. Cost: one halt code in the subroutine's table.
- Rejected (b): a skipped tag publishes a container that looks complete.
- Evidence: inspected, `goal-to-gtm.md` Step 2a (`form_submission` gives `generate_lead`) and `S/libraries/goal-event-mapping.md` (`phone_click` gives `phone_call`).
- Pitfall: a landing page with no phone number can never use native. See X4.

## Q7. Does the record reach the rebuilt desired state on apply-elected

- Finding: no. `declined-import.md` runs on both arms (`execute-run.md` Step 3b). Its inputs are `deliverable_dir`, `analytics_config_path`, `project_slug`. Step 2 reads only `analytics-config.yaml`, which has no Ads field. Step 4 rebuilds the desired state and applies `generate-desired-state.md` Steps 2 to 5 by an enumerated list. Step 6 reads the record, but only on the declined arm and only for the log note.
- Pick: fix it in this leaf. Step 2 reads the record from the fixed integrations path Step 6 already uses, Step 4's list names the new generator step, and Step 6 gains a native arm for `google_ads_output`. Reason: without it the apply path publishes no Ads tags and the Done proof cannot pass. Cost: three edits in one file.
- Rejected: leaving it for another leaf. The plan-mode desired state is replaced in Step 4, so the generator step alone never reaches the import file.
- Evidence: inspected, `declined-import.md` `## Input`, Steps 2, 4, 6. Inspected, `execute-run.md` Step 3b.
- Pitfall: Step 4's list and the generator's step numbers drift apart. Removed by the Q4 check, which halts when the record says native and the tags are missing.

## Q8. One leaf or two

- Pick one leaf. Reason: the union arm in `googleAdsSchema` is needed by both halves, the Q4 check has nothing to check without the generator, and the generator cannot reach Done without the apply path. Cost: one diff across about ten files.
- Rejected two: both leaves would edit `apply-gtm-api.ts` and `declined-import.md`, and the first leaf alone proves nothing.
- Evidence: inspected, the anchors under Q1, Q4 and Q7.
- Pitfall: review load. Removed by ordering the work: record and halts, generator and Q7, checks, CSP, blueprint text, proof.

## Questions the fork does not ask

- X1. The apply needs a GA4 property and stream (`resolveTargets`) and `ensureKeyEvents` POSTs key events. Which GA4 property does the throwaway proof use? A real one gets `generate_lead` and `phone_call` key events from the proof.
- X2. The token cannot delete a workspace (comment in `applyWorkspace`). Who deletes the throwaway container after the proof, and is that the operator by hand?
- X3. Does the record's ID pattern accept `AW-000000000` (nine digits) and real IDs of up to eleven digits?
- X4. Must both labels stay required when a landing page has no phone link?
- X5. Add one country `https://www.google.<TLD>` per client, or stay US-only?
- X6. The proof's privacy record needs `advertising: on`, since `ADS_CONSENT_MISSING` widens to native. Is that part of the proof fixture?

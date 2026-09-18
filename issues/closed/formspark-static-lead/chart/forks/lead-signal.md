# Lead signal and the form_submit name collision

## Question
Q2. Bind `generate_lead` to a Page View trigger on the thank-you path, replacing the native Form Submission trigger in `goal-event-mapping`?
Q3. Which false-positive mitigations does the thank-you trigger carry: exact path only, plus a referrer or landing-page condition, plus a session flag so refresh does not refire?
Q4. Drop the framework's `form_submit` dataLayer listener and `tracking.custom_events` entry, or rename it?

### Carries
- Formspark `_error` inherits `_redirect` when omitted; honeypot rejections are "silently ignored" and may land on `_redirect` (unverified, see INTAKE).
- Reporter's consumer fix: explicit `_error`, `_append=false`, `dlv - form_name`/`dlv - form_location` on the first Page View.

## Findings
- better-than-training: `goal-event-mapping.md:18,56-70` (formSubmission trigger, `checkValidation` not set, so it fires on a `submit` event even when a handler cancels it); `gtm.md:225-243` document `submit` listener pushing `form_submit`; `config-schema.yaml:238-243`; `spa-tracking.md:125-137`; `ga4-event-tag.json` `oncePerEvent`.
- practitioner: Julius Fedorovicius, Analytics Mania "Duplicate Events in GA4" (2025-10-30) and "Form Submit event on every page view" (2022-11-24): duplicates come from a second delivery path (gtag plus GTM, two containers, Enhanced Measurement overlapping a custom event of the same name); recommends disabling EM form tracking. Simo Ahava GA4 events guide (2020-11-16): never reuse automatically collected event names. Changed Q4 from optional to material.
- practitioner: Fedorovicius thank-you page tracking (updated 2025-03-30) and referrer guide (2026-02-11): thank-you Page View is workable with an exact Page Path match plus a referrer condition; referrer is often empty. Hunter Nelson (2024-06-21) rejects thank-you pages outright for bots, refreshes, direct hits. Ludde Nyström (2026-07-11): one fire in Preview but two in DebugView means duplication outside GTM.
- better-than-training: Formspark docs advise redirecting away on success so refresh cannot resubmit; a refresh of the thank-you page refires a Page View trigger unless a session flag guards it. A static site can only set that flag client-side on the thank-you page itself.
- practitioner (2026-09-18 research): Analytics Pros blog no longer exists (Adswerve since 2018); adswerve.com has no thank-you dedupe guidance. Analytics Mania thank-you tracking (2025-03-30) ships exact path only; its one-page-many-forms post (2024-03-06) uses a referrer condition and calls referrer increasingly limited; referrer guide (2026-02-11) lists empty cases (direct, bookmarks, noreferrer, messaging apps, Safari, Brave). Simo Ahava fire-once-per-session (2014-01-10) and prevent-repeat-transactions (2014-12-12): first-party flag plus "flag not set" trigger condition. Google marks "once per session" counting Legacy (support.google.com/analytics/answer/13366706). Formspark redirection docs: `_redirect` appends submitted fields to the query unless `_append=false`; preservation of a pre-existing query string on `_redirect` is undocumented.
- Contradiction shown: Nelson's advice (fire on submit) is unavailable once the form has no JavaScript, which is the ajax-retirement outcome. Recommendation follows Fedorovicius under that condition.

- 2026-09-18 operator partial: Q2 "2a" (thank-you Page View trigger replaces the Form Submission trigger), Q4 "4a" (delete the `form_submit` listener and `tracking.custom_events` entry). Q3 held: operator asked "Is this the best and most elegant solution? Do some research on this please. Look at Analytics Pros." Research in progress; fork stays open until Q3 is taken.

## Taken
2026-09-18 operator: Q2 "2a". `generate_lead` binds to a Page View trigger on the thank-you path; the native Form Submission trigger leaves `goal-event-mapping` for `form_submission`. Foreclosed: keeping the submit trigger.
2026-09-18 operator: Q3 "3a - Is this the best and most elegant solution? Do some research on this please. Look at Analytics Pros." then "q3 confirmed" on the revised shape: trigger condition is exact thank-you path AND the form-name query key present (the key the `_redirect` URL already carries under Q6, serving as proof of a real POST), plus a client-side sessionStorage flag set on first load so reload does not refire; `_append=false` on every form so submitted values never enter the URL. Back button needs no handling (bfcache restore runs no JavaScript). The leaf verifies once in staging that Formspark preserves a pre-existing query string on `_redirect`; if it does not, the per-form path alternative from Q6 carries the proof instead. Foreclosed: referrer conditions; GA4 once-per-session counting; exact path alone.
2026-09-18 operator: Q4 "4a". Delete the document `submit` listener in `gtm.md:225-243` and the `tracking.custom_events` `form_submit` entry in `config-schema.yaml:238-243`. Foreclosed: renaming it.

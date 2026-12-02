# Design: status-lead-seed

## Binding decisions, verbatim

From issues/chart/small-truths/forks/small-truths.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q3 a. Delete `dev-build-astro/kit/thank-you.astro`; `arch-create-analytics-config/test/open-event-items.test.ts`, `subroutines/analytics/ga4-direct.md` and `gtm.md` name `kit/status-lead.js`. Rejected: b (a second seed nothing ships), c (the test checks a file no site receives). Dissent: none.
- Split: three standalone issues in framework, parallel, no blocked-by: `flatten-variant-optional` (#993), `status-lead-seed` (#979), `small-truth-fixes` (#960, #968, #971, #976, #980, #985).

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code." 6a (A's summary): delete a legacy surface with no live caller; fix a live one only when the fix replaces hand-written scanning with less code.

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: `kit/form-error.astro` is in the same position but has no report; it is recorded for the operator, not deleted here. Generated pages named `src/pages/thank-you.astro` (`generate-status-pages.mjs`, its tests and fixtures) are a different file and stay.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Criterion 1 is a test repointed, not a deleted expectation: the `generate_lead` check stays and now reads the shipped emitter.
- No new test or fixture.

## Leaf architecture

Owned surfaces: `dev-build-astro/kit/thank-you.astro` (deleted), `arch-create-analytics-config/test/open-event-items.test.ts` (the `seedCode` read), `dev-build-astro/subroutines/analytics/ga4-direct.md` and `gtm.md` (one sentence each), `learnings/LESSONS.md` and its history file.

`kit/status-lead.js` holds `gtag('event', 'generate_lead', lead)` and the comment "Transport is the stamped argument only; never sniff the DOM for gtm.js". The test's only use of the seed is `emits(seedCode, event)` for the `gtag('event', 'generate_lead'` literal in `builder constants are sent by their container component`, which `status-lead.js` already holds, so only the path and its comment change. (B,C)

Lesson retired: learnings/LESSONS.md 2026-09-18 line, history `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md`. The only sniffing file is deleted and the emitter takes the transport as an argument, so the mechanism is stopped on every path.

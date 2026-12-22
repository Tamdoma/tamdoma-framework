# Intake: site-check-truth

## Scope

The website checks finish, save their result where the procedure says, measure what they claim, and report only real problems.

Grouping (A): eight reports, three destinations. site-check-truth (#1078, #1080, #1081, #1082, #1083), prime-project-name (#1084), docs-match-code (#1085, #1079).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1080
- GitHub: Tamdoma/tamdoma-framework#1081
- GitHub: Tamdoma/tamdoma-framework#1082
- GitHub: Tamdoma/tamdoma-framework#1083
- GitHub: Tamdoma/tamdoma-framework#1078
- Operator: door message 2026-12-17 (switch-on)

## Source: Tamdoma/tamdoma-framework#1080

# test-verify site-review record write is rejected by spec-path-malformed

Source: Tamdoma/tamdoma-framework#1080
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1080

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

`test-verify`'s `finished-site-review` procedure directs the reviewer to write its record to `<log_dir>/site-review/site-review.json`. The write is blocked with `spec-path-malformed`: the workspace `logs/` path validator accepts skill logs only in the form `[YYYY-MM-DD]-[task].md`. The review content was recorded inside the run log instead. This occurred in the 2026-12-16 runs and the 2026-12-17 `d7afc220` run; the latter also reports that the blocked path was not retried.

## Location

`.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (record output path); `.claude/hooks/validation/validate-spec-path.ts` (workspace log path pattern); logs under `.spec/workspaces/website/logs/testing/test-verify/`.

## Reproduction

Run `test-verify` through `finished-site-review` and attempt to write `<log_dir>/site-review/site-review.json`. The hook rejects the path as malformed. Observed in `.spec/workspaces/website/logs/testing/test-verify/2026-12-16-7a52b77a-1a8f-4e2c-91a4-f33647a936c2.md`, `2026-12-16-46571dc5-6db0-495e-8c33-a4632fded76b.md`, and `2026-12-17-d7afc220-9d90-410b-a1f7-ef0f7c653cb6.md`.

## Expected behavior

The site-review record can be written at the path specified by the verification procedure, or the prescribed output path conforms to the accepted workspace path format.

## Urgency

The procedure cannot persist its structured site-review record at its prescribed location. Runs instead keep the record in the Markdown log; capture/review reuse cannot bind a prior review when that expected JSON record is absent. This has recurred across multiple verification runs.

## Suspected cause

Supported hypothesis: the verification procedure prescribes a nested JSON output beneath `logs/`, while the hook's workspace log validation accepts only dated Markdown log files at `logs/<category>/<skill>/<YYYY-MM-DD>-<task>.md`. The prescribed path is therefore rejected by the validator.

Whose view: reporter and agent.
Files read: consumer logs `.spec/workspaces/website/logs/testing/test-verify/2026-12-16-7a52b77a-1a8f-4e2c-91a4-f33647a936c2.md`, `2026-12-16-46571dc5-6db0-495e-8c33-a4632fded76b.md`, `2026-12-17-d7afc220-9d90-410b-a1f7-ef0f7c653cb6.md`; installed consumer copies `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` and `.claude/hooks/validation/validate-spec-path.ts` (not the destination source).
Not inspected or would disprove: upstream framework versions and any separate approved namespace for structured runtime review records; a currently supported path matching the procedure's output would narrow or disprove the report.
Related reports: Tamdoma/tamdoma-framework#661 (closed; unrelated orchestrator-write rejection); #491 (closed; finished-site-review route capture rejects empty homepage route, different mechanism). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `spec-path-malformed site-review`, limit 8. No open report covering this exact record-path/validator mismatch found.

## Source: Tamdoma/tamdoma-framework#1081

# render-coverage reports technical tokens as RENDER_PARAGRAPH_MISSING across 25 routes

Source: Tamdoma/tamdoma-framework#1081
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1081

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

`test-verify` render coverage reports `RENDER_PARAGRAPH_MISSING` for technical values rather than missing visitor copy on 25 routes. Examples in the report include `wifi` icon identifiers, `apartman={n}` URL-query templates, `read-only-calendar-endpoint` and `2x2` calendar tokens, the `email` form field name, `FAQPage`, `_blank` / `noopener`, footnote ids, CSS values and button-style tokens. The 2026-12-17 run reports the same findings as earlier runs and passes only with per-route sanctions; the project sanctions register explicitly classifies these as technical data tokens and not missing copy.

## Location

`test-verify` route `render`, shared render-paragraph-coverage library; consumer evidence in `.spec/workspaces/website/logs/testing/test-verify/` and its `.render-coverage.json` reports; sanctions at `.spec/workspaces/website/sanctions.yaml`.

## Reproduction

Run `test-verify` render coverage on the site. It reports `RENDER_PARAGRAPH_MISSING` for technical token values in bound data on 25 routes. The 2026-12-17 `d7afc220` log and its `render-coverage.json` show the findings; its sanctions checks downgrade the known findings to WARN. The logs state the same token findings appeared in earlier verification runs.

## Expected behavior

Technical identifiers and configuration values that render as attributes, schema, styles or behavior are not counted as missing visitor-facing copy; genuine missing copy remains detectable.

## Urgency

The gate reports many false misses over 25 routes and requires sanctions to let an otherwise clean site continue, adding maintenance and making genuine copy omissions harder to distinguish. Workaround: sanctions register entries for the known findings.

## Suspected cause

Supported hypothesis: the extractor treats scalar values under bound section data as prose unless the data-extractor vocabulary recognizes their field or role as structure. It then compares those values with rendered text. The installed coverage-core confirms missing extracted paragraphs are matched against the mockup corpus; the shared library INDEX documents selected exclusions for known structural fields, while the observed token categories are still reported as missing.

Whose view: reporter and agent.
Files read: `.spec/workspaces/website/logs/testing/test-verify/2026-12-16-df8c8f06-e8b2-46d5-af53-677ca635371b.md`, `.spec/workspaces/website/logs/testing/test-verify/2026-12-17-d7afc220-9d90-410b-a1f7-ef0f7c653cb6.md` and `.md.render-coverage.json`, `.spec/workspaces/website/sanctions.yaml`; installed consumer copies `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts`, `data-extractor.ts`, and `INDEX.md` (not the destination source).
Not inspected or would disprove: upstream framework versions and all field/role classification branches in the current destination source; evidence that the observed values are visible visitor copy or already excluded upstream would narrow or disprove the report.
Related reports: Tamdoma/tamdoma-framework#766 (closed; action identifiers bound as data are classified as copy by the same library, a related but narrower field case); #767 (closed; breadcrumb data is compared as one separator-joined string, different rendering mismatch). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `render-paragraph-coverage RENDER_PARAGRAPH_MISSING`, limit 8. No open report found that covers the technical token categories reported here.

## Source: Tamdoma/tamdoma-framework#1082

# test-verify site capture does not measure per-route first-visit consent for in-flow banners

Source: Tamdoma/tamdoma-framework#1082
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1082

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

The `test-verify` site capture uses one browser state across routes. When it clicks the consent accept control on a route, stored consent hides the banner on later routes, so only routes visited before that click have a real first-visit measurement. The 2026-12-16 `a63f38da` log reports this caused only 2 of 24 captures to measure a first visit in one run and only 3 in another. The capture also recognizes/dismisses consent only when a covering overlay is detected; when the banner is an in-flow top bar, `overlay.found` is false, no accept click occurs, and `measurements.dismissed` remains null. The later `df8c8f06` log records this exact state on all captures.

## Location

`test-verify` `finished-site-review` site capture, `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (`EXPR_CONSENT_STATE`, `routeScrollEvidence`); consumer logs under `.spec/workspaces/website/logs/testing/test-verify/`.

## Reproduction

Capture multiple routes in one run with consent stored by a click on an earlier route; later routes no longer show first-visit consent. Also run with an in-flow consent bar: it is not classified as an overlay and the capture does not click it or record a dismissed state. Observed in `2026-12-16-a63f38da-80a9-4721-9ce8-a9136b34a294.md` and `2026-12-16-df8c8f06-e8b2-46d5-af53-677ca635371b.md`.

## Expected behavior

First-visit and dismissed consent measurements are available per route, including for in-flow consent banners, without a prior route's persisted consent state suppressing later routes' first-visit evidence.

## Urgency

First-visit coverage is incomplete across the route census after consent is accepted once, and dismissed-state evidence is missing for in-flow banners. A reviewer may therefore miss route-specific consent interactions or lack evidence for the dismissed state. Workaround used: a supplementary probe creating a fresh browser context for each route and viewport.

## Suspected cause

Supported hypothesis: `routeScrollEvidence` performs the dismissal click only if `EXPR_CONSENT_STATE` reports an identified overlay covering an action. It skips in-flow banners, while its browser context's accepted consent persists across successive route captures. Thus the capture does not isolate first-visit state per route and does not measure dismissal for non-overlay consent.

Whose view: reporter and agent.
Files read: consumer logs `.spec/workspaces/website/logs/testing/test-verify/2026-12-16-a63f38da-80a9-4721-9ce8-a9136b34a294.md` and `2026-12-16-df8c8f06-e8b2-46d5-af53-677ca635371b.md`; installed consumer copy `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (`EXPR_CONSENT_STATE`, `routeScrollEvidence`), not the destination source.
Not inspected or would disprove: upstream framework source/current behavior and whether any later release isolates route capture contexts; evidence that every route starts with fresh consent storage or that in-flow dismissal is measured elsewhere would disprove the current scope.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `consent in-flow capture`, limit 8. No related report found.

## Source: Tamdoma/tamdoma-framework#1083

# lighthouse-floor gate invokes Node on a helper that imports .ts and crashes before measuring

Source: Tamdoma/tamdoma-framework#1083
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1083

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

The `lighthouse-floor` gate fails before measuring when the JavaScript gate script runs under Node: its import of `.claude/skills/_shared/libraries/static-http.mjs` encounters that module's named import of `integrations/lens/mockup-types.ts`. The same gate succeeds when run under Bun. This is recorded in the 2026-12-16 `dev-build-astro` logs `1f5af32d` and `320d6ae6`.

## Location

`dev-build-astro` `lighthouse-floor` gate; `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` imports `static-http.mjs`, which imports `integrations/lens/mockup-types.ts`.

## Reproduction

Run `verify-lighthouse-floor.js` under Node: it crashes before measurement on the `.ts` named import in `static-http.mjs`. Run the same check under Bun: it completes and reports Lighthouse scores. Seen in `.spec/workspaces/website/logs/development/dev-build-astro/2026-12-16-1f5af32d-89cd-4a05-92d8-cd374eded527.md` and `2026-12-16-320d6ae6-9012-4a1f-a8d1-3d19182b8dc1.md`.

## Expected behavior

The gate runner selects a runtime that can load the gate's dependency graph, so the Lighthouse measurement runs rather than crashing before measurement.

## Urgency

The gate cannot produce a result under the Node invocation observed in these runs; a separate Bun invocation succeeds. The run log records the Bun rerun as a workaround.

## Suspected cause

Supported hypothesis: `verify-lighthouse-floor.js` is launched under Node, but its dependency `static-http.mjs` imports a `.ts` file. That import is supported by Bun but not by the Node runtime used in the observed invocation. The gate therefore terminates before measuring.

Whose view: reporter and agent.
Files read: consumer logs `.spec/workspaces/website/logs/development/dev-build-astro/2026-12-16-1f5af32d-89cd-4a05-92d8-cd374eded527.md` and `2026-12-16-320d6ae6-9012-4a1f-a8d1-3d19182b8dc1.md`; installed consumer copies `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` and `.claude/skills/_shared/libraries/static-http.mjs` (not the destination source).
Not inspected or would disprove: upstream framework source/current runtime selection and whether a Node release with TypeScript import support is supported for the gate; evidence that the actual gate invocation uses Bun or completes measurement under the reported Node mode would disprove the current scope.
Related reports: Tamdoma/tamdoma-framework#793 (closed; explicitly notes the same Node incompatibility in `static-http.mjs`, but judged it harmless because the gate runner used Bun; these consumer runs record the gate launching under Node and crashing before measurement, so they show the runtime condition is not harmless in this invocation). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `static-http node`, limit 8. #793 is closed and does not cover the observed Node invocation; no open covering report found.

## Source: Tamdoma/tamdoma-framework#1078

# composition-coverage reports N1_SOURCE_UNRESOLVED on /vodic/ sections that derive-page-data resolves

Source: Tamdoma/tamdoma-framework#1078
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1078

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

During `dev-build-astro` route `apply-change`, the composition-coverage gate reported four accepted `N1_SOURCE_UNRESOLVED` findings on sections in the `/vodic/` hub. The same run's report says these were checker defects and that no other composition-coverage findings occurred. The reported composition sections are resolved by `derive-page-data`, including `PROP_DUAL_SOURCE` findings where the same property is supplied through both composition props and a writer reference.

## Location

Apartments Zora consumer, `dev-build-astro` `apply-change` post-build composition-coverage gate; installed checker `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and derivation `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`.

## Reproduction

Run `dev-build-astro` `apply-change` with the affected `/vodic/` compositions and writer data, then compare the composition-coverage gate output with `derive-page-data` results. Seen in the 2026-12-16 logs `2026-12-16-65790423-7751-405a-bf20-bf0fd452c288.md` and `2026-12-16-1f5af32d-89cd-4a05-92d8-cd374eded527.md`. Frequency beyond these runs: Not provided.

## Expected behavior

The coverage gate and `derive-page-data` agree about whether the affected composition sections are resolvable.

## Urgency

The gate reports four accepted findings on the `/vodic/` hub although derivation resolves the sections. The run lists the findings as known and continues. Workaround: Not provided.

## Suspected cause

Supported hypothesis from the reporter: the coverage gate's N:1 matching does not account for the dual-source resolution accepted by `derive-page-data`, producing false unresolved findings for these sections. The checker source inspected emits `N1_SOURCE_UNRESOLVED` when it cannot select a derived custom key from props heading/eyebrow or when keys collide; the derivation source reports `PROP_DUAL_SOURCE` when a nonblank prop and reference both supply a field. Whether those branches fully explain the four observed warnings was not established from the available log excerpts.

Whose view: reporter and agent.
Files read: consumer logs `.spec/workspaces/website/logs/development/dev-build-astro/2026-12-16-65790423-7751-405a-bf20-bf0fd452c288.md` and `2026-12-16-1f5af32d-89cd-4a05-92d8-cd374eded527.md`; installed consumer copies `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` and `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (not the destination source).
Not inspected or would disprove: upstream framework versions and the exact affected composition/data entries; evidence that the gate's warning is for a different condition would disprove this hypothesis.
Related reports: Tamdoma/tamdoma-framework#1071 (closed; design composition refs use `#list-N` ids that derivation cannot resolve, distinct mismatch); #1075 (closed; shared-source slice selection ignores binding refs and requires matching props, distinct condition). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `composition coverage source`, limit 8. #1071/#1075 are closed and do not cover the current mismatch; no open covering report found.

## Source: operator door message 2026-12-17 (switch-on)

I just pulled the 8 issues. I need you to consolidate them and chart them out. Easiest, most elegant solutions that won't pollute the codebase. Simplicity, clarity, elegance. Slot b consultant: pi gpt 6.3 astra high. Full autopilot mode. After every chart, run akrogon next.

## Agent findings

- #1078 is already fixed on origin/main 09af4f9289. The reported runs are from 2026-12-16. Commit b0658add66 (2026-12-17 02:19, leaf of chart slice-refs, #1075) removed the heading/eyebrow slice rule and its code `N1_SOURCE_UNRESOLVED`. `git grep N1_SOURCE origin/main -- .claude docs integrations` finds nothing outside recorded fixtures. Coverage and derivation now both pick slices by binding refs.
- #1083 reproduced 2026-12-17 on Node v26.13.1: importing `.claude/skills/_shared/libraries/static-http.mjs` fails with "does not provide an export named 'LENS_MOCKUP_CONTENT_TYPES'". Bun imports it. Cause: the root package.json says `"type": "commonjs"`, so Node reads `integrations/lens/mockup-types.ts` as CommonJS. `.claude/hooks/infrastructure/verification-gates.ts` starts each gate with its own `process.execPath`, so the gate runs on Bun whenever the documented `bun run-verification-gates.ts` starts it. How the consumer came to start it on Node is not proven. The script's first line is `#!/usr/bin/env node`, which points at a direct run. `verify-first-paint.js` already carries a load-hook workaround for the same import; `verify-lighthouse-floor.js` does not.
- #1080: `test-verify/SKILL.md` Repairs epilogue already writes `findings.json` through `gate-repairs.ts write-findings` on stdin "so the same command works under guarded logs/ paths". `finished-site-review.md` Step 3 tells the reviewer to write `site-review.json` directly, which the `logs/` path rule in `validate-spec-path.ts` refuses. `capture/` is written by a script and is not refused.
- #1082: `site-capture.ts` `routeScrollEvidence` clicks accept only when `overlay.found` and `overlay.identified`, so an in-flow banner is never clicked. All routes and both widths share one browser, so one click ends first-visit state for the rest. `page-measure.mjs` already has `openCaseBrowser` / `closeCaseBrowser`: one isolated context (cookies, storage, service workers) per case on the shared browser.
- #1081: `render-paragraph-coverage/scripts/lib/data-extractor.ts` `classifyLeaf` ends with `if (entry.bound) return 'copy'`: any bound value the section vocabulary does not name is taken as visitor copy. Earlier fixes added one shape at a time (#766 action ids, links, table headers). The consumer repository is not readable from here (GitHub 404), so its token list is known only from the report.

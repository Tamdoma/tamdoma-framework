# Intake: parked-needs

## Scope

Door session 2026-12-03 evening, Full autopilot. Handed: the eight framework reports parked on needs N5-N9 (issues/chart/ownerless-reports/forks/signposts.md `## Needs`), whose rows the operator answered on 2026-12-03. Destination repo: framework. This folder holds the session's signposts and shared opening map; the map splits the work into charts.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#795, #809, #810, #811, #848, #855, #856, #858
- Operator: 2026-12-03 door messages (needs answers and switch-on)

## Source: operator 2026-12-03 door messages

Needs answers: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."

N8 follow-up: "try doing it without me, pleas"

Switch-on, answering A's question "Should I start the chart pass for #795, #809 to #811, #848, #855, #856 and #858 now, on Full autopilot with B and C?": "yes, go full autopilot"

## Source: Tamdoma/tamdoma-framework#795

# Analytics apply arm was agent-run curl markdown with no proof step: its googtag/gaawc shapes never compiled on a real container, and the thank-you lead trigger missed the page and fired before form_name

Source: Tamdoma/tamdoma-framework#795
URL: https://github.com/Tamdoma/tamdoma-framework/issues/795

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

- The Google API path is the default for the website analytics apply (`analytics-apply-preflight` / `analytics-apply-execute`). The operator only adds three keys to the project-root `.env`: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`. The JSON container import stays as the opt-out (declined) path.
- The phase, the skill and its subroutines prove in code that the run worked: scripts do the API calls, publish, and read the live version back. No agent-written API calls from markdown.
- The GA4 config tag moves off the legacy GA4 Configuration tag (`gaawc`), and the first live run goes to the client's real container, not a scratch container.
- Buffalo Exterminators is the first live test. Its repo, Tamdoma/buffalo-exterminators, is the reference implementation: copy or read its code instead of writing it again, so the framework does not do the same work twice.

Not in scope: the Search Console connector (`connectors/gsc-api`) still reads the keys as shell variables with curl.

Done when: the framework ships the reference code below (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean.

## Observation

On Buffalo Exterminators (2026-11-20), the analytics apply could not run through the Google APIs as shipped:

- The apply arm was markdown (`_shared/subroutines/connectors/gtm-api.md`, `ga4-admin-api.md`, `api/resolve-target.md`, `api/workspace-resolver.md`, `apply/execute-api-sequence.md`) telling the agent to make curl calls with shell variables. Nothing proved the published container matched the plan.
- The plan emitted the legacy GA4 Configuration tag (`gaawc`, `measurementId`) with event tags pointing at it by tag reference, and event parameters as `eventParameters` with `name`/`value` rows.
- The preflight said the check proved the account "can publish the GTM container and edit the GA4 property". A read-only check proves neither.

Live runs with the new code on GTM-WM22RG2N:

- Run 1: `create_version` returned `compilerError: true` with no message. A `quick_preview` of the same workspace said `false` (no compile error).
- Run 2: `create_version` returned `compilerError: true` again. The same by hand, once.
- By hand, on the same container: pausing or deleting either the `googtag` or the `dest_ga` made the version compile. A container holding only our own `dest_ga` plus the two `gaawe` event tags compiled, and Google added no tag of its own.
- Tag Manager stored every event tag's `eventParameters` as `eventSettingsTable` with `parameter`/`parameterValue` rows. 0 of 68 GA4 event tags in 13 real exports use `eventParameters`, and 34 use `eventSettingsTable`.
- When the API creates a `googtag`, Tag Manager adds its own tag "Google Analytics G-XT58L4S378" (`dest_ga`) for the same G-ID, on the built-in Initialization trigger.

- Run 3 (`dest_ga` shape) published version 7 and the readback matched. A headless Chromium check (CDP, every GA4 hit recorded then blocked so nothing reached GA4) saw one `page_view` on the home page and `phone_call` on a `tel:` click. `generate_lead` never fired: the trigger matched Page Path equals `/thank-you/`, but the site (Astro `trailingSlash: 'never'` on Cloudflare Workers static assets) serves `/thank-you` and 307-redirects `/thank-you/` to it.
- Run 4 (thank-you path matched as `^/thank-you/?$`) published version 8. `generate_lead` fired once on the thank-you page, with no `form_name`. In the console, `dataLayer` read `["gtm.start+event+gtm.uniqueEventId","form_name",...]`: the page pushes `form_name` after the GTM snippet, and the page view trigger fires on the `gtm.js` message before that push is read.
- Run 5 (lead trigger on DOM Ready) published version 9. The headless check saw `generate_lead` with `ep.form_name=<client> - Website - Quote Form`. A reload of the thank-you page sent `page_view` only, no second lead.
- Run 6 renamed the trigger to `Dom Ready - Thank You - <goal>` (the verifier warned `GTM_IMPORT_NAME_WARNING` on the old `Pageview - ...` name) and published version 10. The same headless check gave the same five hits. Version 10 holds exactly 3 active tags (`GA4 - Config` `dest_ga`, `GA4 - generate_lead` and `GA4 - phone_call` `gaawe`), and only the Default Workspace is left.
- Found while testing on the live container: an unpublished version newer than live that this skill did not make would have been built over; and a boolean parameter left out by Google because it holds its default `false` also drops its `.type`, which the content check read as a mismatch. Both are fixed in `f187d5f13`.
- Hand changes on the client container during diagnosis, disclosed: a `googtag` recreated by hand, a `PUT` renaming Tag Manager's own destination tag, probe versions 2-5 created and deleted, version 6 created as an empty reset base, and pause/unpause edits. None of them is in the published version.

## Location

`arch-create-analytics-config` apply arm (`analytics-apply-preflight`, `analytics-apply-execute`) in `local-business-website`, `national-brand-website` and `ecommerce-website`, plus `_shared/subroutines/mapping/goal-to-gtm.md`.

## Reproduction

Run `analytics-apply-preflight` then `analytics-apply-execute` on a website blueprint with the three `GOOGLE_OAUTH_*` keys set and a real GTM container and GA4 property. Seen on 2026-11-20 (runs 1 and 2, plus once by hand).

## Expected behavior

The execute phase builds the container from the plan, publishes it, reads the live version back, and fails before publishing when Google stores anything other than what was sent.

## Urgency

Every website client's analytics goes through this phase. Workaround: decline the API path and import `gtm-container-import.json` by hand in the Tag Manager console.

## Suspected cause

Agent view. Main condition: the apply arm was instructions, not code, so the run had no proof step and its tag shapes were never checked against what Tag Manager stores. Contributing: the templates were written for the legacy GA4 Configuration tag and `eventParameters`, which current Tag Manager rewrites or no longer produces.

Three later defects, each measured live (see Observation): the thank-you trigger used an exact path, so it depended on the build's slash form; the lead trigger fired on the `gtm.js` message, before the page's own `form_name` push is read (Tag Manager reads `dataLayer` messages first in, first out and fires an event's tags before reading the next message, per developers.google.com/tag-platform/tag-manager/datalayer); the content check could not see a second config tag added during the creates or a foreign unpublished version ahead of live. The kit comments in `dev-build-astro/kit/status-lead.js` and `kit/thank-you.astro` said the push runs "before gtm.js executes", which is true of the script file, not of the `gtm.js` event message.

The `compilerError` cause is known, measured on the live container (see Observation). One active `googtag` and one active `dest_ga` for the same G-ID never compile together. Creating a `googtag` through the API makes Tag Manager add its own `dest_ga` for that ID, so the API-built version always held both. The fix is to emit Google's own destination tag (`dest_ga`) as the GA4 config tag. Then Tag Manager adds nothing beside it.

Files read: the `arch-create-analytics-config` skill (SKILL.md, subroutines, scripts, kit, fixtures), `_shared/subroutines/connectors/*`, `_shared/subroutines/mapping/goal-to-gtm.md`, the three website blueprints, `dev-build-astro/subroutines/analytics/gtm.md`. Installed framework copy in the consumer repo, not the destination source.

Not inspected: the framework repo's own copy of these files at its current head.

Related reports: Tamdoma/tamdoma-framework#23 (closed, bound the lead goal to a thank-you Page View trigger, which this changes to DOM Ready), #20 (closed, the console import was rejected: same import file, different defect), #180 (closed, execute handoff needed API-derived paths, superseded by the scripted apply), #296 (closed, declined import guide had no publish step). #745 (open, ecommerce storefront events are not built or checked: different defect). Searched Tamdoma/tamdoma-framework, all states, for "analytics apply GTM", "googtag", "apply-gtm-api", "GA4 Configuration tag", "dest_ga destination tag", "thank-you trigger generate_lead" (limit 8 each) and the filing account's reports since 2026-11-18.

## Reference implementation in Tamdoma/buffalo-exterminators (proposed, not decided; Ivan Juras, 2026-11-20)

Status: <!--STATUS-->code and tests done at 12d61837f6e77a9597b144a3f5ca0b974e924cae; live: version 10 published on the client container and proven by readback and a headless hit check (2026-11-20).<!--/STATUS-->

Do not re-implement anything here. The working files exist; copy them (see "How to copy"). Paths are the framework paths.

Commits: https://github.com/Tamdoma/buffalo-exterminators/compare/f772a0b07...12d61837f

Base: `https://github.com/Tamdoma/buffalo-exterminators/blob/12d61837f6e77a9597b144a3f5ca0b974e924cae/` + path below. `SK` = `.claude/skills/arch-create-analytics-config`.

Design choice made by the lead agent, not by the operator: the GA4 config tag is Google's destination tag (`dest_ga`, parameter `destinationId`), named `GA4 - Config`, firing on the `Pageview - All Pages` trigger. Event tags (`gaawe`) carry the ID as a literal `measurementIdOverride`. Reason: see Suspected cause. The Google tag (`googtag`) and the legacy `gaawc` are never emitted. The client-container duplicate halt (`DUPLICATE_GOOGLE_TAG`) counts any active tag without this skill's note that is a `dest_ga`, `googtag` or `gaawc` for the same ID. Tag Manager's own auto-added tag no longer appears, so nothing is renamed.

### How to copy

1. New files (table "New code" and the new test): copy whole from the blob base.
2. Changed files: for each, check whether it also changed in the framework since the release this repo installed. In the framework repo: `git --no-pager diff <installed release>..HEAD -- <path>`. If that is empty, copy the file whole from the blob base. If it is not empty, apply this repo's change instead: in this repo run `git --no-pager diff f772a0b07..12d61837f6e77a9597b144a3f5ca0b974e924cae -- <path>` and merge the hunks (or save it as a patch and `git apply --3way`).
3. Removed files (list below): delete them in the framework.
4. Fixtures: copy the whole `SK/scripts/fixtures/{gtm-import,offer-import,analytics-apply}` directories. Leave `real-export` and recorded sessions as they are in the framework.
5. Run the commands in "Commands" and expect the results below.

Nothing needs rewriting. The only edits expected are where a framework path or an upstream change makes a hunk not apply. Unverified: the exact installed release number of this repo, which the maintainer can read from the repo's factory-update state.

### New code (copy whole)

| File | Purpose |
|------|---------|
| `.claude/skills/_shared/libraries/google-api/index.ts` | One Google client (GET/POST/DELETE): token refresh from `.env`, scopes from the token response, retries (rate limit, 5xx, network), 60 s timeout, Tag Manager pacing 4.2 s, secret redaction |
| `SK/scripts/google-targets.ts` | `APPLY_SCOPES`, `missingScopes`, `resolveTargets` (container path, web stream), `TargetHalt` |
| `SK/scripts/check-google-access.ts` | Read-only preflight: env names, scope check (`SCOPE_MISSING`), finds container and stream |
| `SK/scripts/apply-gtm-api.ts` | The apply run: converge rule (`readback-only` / `published-existing` / build), "Tamdoma apply" workspace (sync, never delete), `RESOURCE_NAME_CONFLICT` and `DUPLICATE_GOOGLE_TAG` halts, replace own noted resources, create, `create_version`, content check, publish, live readback, mark key events, `outputs.json` v2. Content check also requires exactly one active config tag for the target ID, treats a parameter Google leaves out for its default (`false`, `notSet`) as matching, and halts `UNPUBLISHED_VERSION_AHEAD` when a newer unpublished version not made by this skill holds other resources |
| `SK/test/apply-gtm-api.test.ts` | Stateful fake Tag Manager, 29 tests: happy path, reruns, failed publish, stale build, sync conflict, Google-style storage, dropped field, swapped rows, duplicate Google tag and duplicate destination tag (literal, `{{constant}}`, paused), a second destination tag added during the creates, a foreign unpublished version ahead of live (halt) and one with the same resources (built on), a default-false parameter left out, client retries and pacing, token refresh |

### Changed code (merge against the framework copy)

| File | Change |
|------|--------|
| `SK/scripts/gtm-import-rules.js` | `GA4_CONFIG_TAG_NAME`, `MEASUREMENT_PARAMETER_KEYS` (`dest_ga`: `destinationId`, `gaawe`: `measurementIdOverride`), `measurementParameter(tag)`, `configTagId(tag, variables)` (reads `dest_ga`, `googtag`, `gaawc`; resolves `{{constant}}`) |
| `SK/scripts/serialize-gtm-import.js` | Sets the ID per tag type through `MEASUREMENT_PARAMETER_KEYS`; landing path keeps a client's own `GA4 - Config` (`dest_ga`, `googtag` or `gaawc`) when its ID matches, else `SHARED_BASE_DRIFT` |
| `SK/scripts/verify-gtm-import.js` | `measurementFindings`: requires a `dest_ga` with the ID, rejects `googtag`, `gaawc`, an event tag with a legacy `measurementId` reference or `eventParameters`; offer params read `eventSettingsTable`; `apply-elected` now checks the import file like `declined` |
| `SK/scripts/prepare-offer-import.js` | Rewrites and checks the ID through `measurementParameter` |
| `SK/scripts/verify-analytics-apply.js` | Gate: import file passes, outputs tied to the branch targets, readback matched, no content differences, live = published |
| `.claude/workflow/scripts/run-execute-branch-live.ts` | Prompt text only: points at `apply/declined-import` and `scripts/apply-gtm-api.ts` instead of the removed subroutines |
| `SK/test/declined-import.test.ts`, `SK/test/click-selector.test.ts` | Tests on the new tag shapes |
| `.claude/hooks/tests/analytics-config-contracts.test.ts`, `.claude/hooks/tests/analytics-preflight-election.test.ts` | Contract and election tests on the new shapes and files |
| `.claude/hooks/tests/validate-handoff-schema.test.ts` | Drops the three removed subroutines from its handoff list |
| `.claude/hooks/tests/context-loading-coverage.md` | Load-coverage counts after the removals |

### Templates, docs, blueprints

- Tag shape: `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (the `dest_ga` config tag, `gaawe` event tags with `eventSettingsTable` and `measurementIdOverride`; the form-submission lead trigger is `domReady`, named `Dom Ready - Thank You - {goal.name}`, matching `{{Page Path}}` `matchRegex` `^<thank_you_path without one trailing slash>/?$`), `SK/kit/goals-schema.yaml` (`thank_you_path` description), `SK/libraries/goal-event-mapping.md`, `SK/libraries/spa-tracking.md`, `SK/subroutines/planning/generate-desired-state.md`, `SK/subroutines/planning/plan-summary.md`.
- Apply procedure: `SK/subroutines/apply/execute-run.md`, `SK/subroutines/apply/declined-import.md` (both arms build the one import file), `SK/subroutines/api/check-credentials.md`, `SK/subroutines/output/write-deliverables.md`, `SK/kit/contracts.md`, `SK/kit/quickref.md`, `SK/kit/config-schema.yaml`, `SK/SKILL.md`.
- Templates trimmed: `SK/kit/templates/README.md`, `SK/kit/templates/api-log.md.j2`, `SK/kit/templates/implementation-guide.md.j2` (call tables and created-resource sections that the scripts now write).
- Operator setup: `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md` (every step plus the pitfalls hit on these runs), `.env.example`.
- Connector index: `.claude/skills/_shared/subroutines/README.md`, `.claude/skills/_shared/subroutines/connectors/_principles.md` (drop the removed connectors).
- Doc: `.claude/docs/analytics-tracking.md` (both routes build the import file; destination tag).
- Blueprints: `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` (`analytics_election: apply` bound on preflight).
- Site build note: `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` no longer tells the operator to build tags by hand, and names the destination tag. `.claude/skills/dev-build-astro/kit/status-lead.js` and `kit/thank-you.astro`: comments only (the lead trigger fires on DOM Ready, after the push).
- Trim commit (`bebb975bc`): removed prose that restated what the scripts enforce (step lists, halt-code copies, rerun text, duplicate decision tables, the old `api-log` call tables, "creates GTM/GA4 resources" wording in the blueprints). Each doc now points at the script or subroutine that owns it.

### Removed files (delete in the framework)

- `.claude/skills/_shared/subroutines/connectors/gtm-api.md`
- `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md`
- `SK/subroutines/api/resolve-target.md`
- `SK/subroutines/api/workspace-resolver.md`
- `SK/subroutines/apply/execute-api-sequence.md`
- `SK/kit/gtm-templates/ga4-config-tag.json` and `SK/kit/gtm-templates/ga4-event-tag.json` (nothing read them; `clarity-tag.json` and `consent-mode-tag.json` stay)
- `SK/kit/templates/gtm-desired-state.json.j2` and `SK/kit/templates/outputs.json.j2` (nothing read them)

### Fixtures

128 files under `SK/scripts/fixtures/{gtm-import,offer-import,analytics-apply}` (102 changed, 26 new). 13 of them also carry the DOM Ready `^/thank-you/?$` thank-you trigger; the 5 that are serializer output were regenerated with `serialize-gtm-import.js`. They were moved to the new shapes by a one-off script: `gaawc` to `dest_ga` with `destinationId`, tag reference to a `measurementIdOverride` literal, `eventParameters` to `eventSettingsTable` `parameter`/`parameterValue`. `SK/scripts/fixtures/gtm-import/SCHEMA.md` is updated. Copy the directories. New cases: `analytics-apply/configured-wrong-target-fail`, `gtm-import/apply-elected-gtm-pass`, `offer-import/serialize-legacy-config-kept`, `serialize-constant-config-kept`, `serialize-destination-config-kept`, `serialize-config-id-drift-fail`. `analytics-apply/configured-pass` gained its import, desired-state and config files. Client exports that hold a `googtag` or `gaawc` stay on purpose (they are the "before" side of offer-import diffs). Leave `real-export` and recorded sessions alone.

### Tests

- `SK/test/apply-gtm-api.test.ts` (new) and the two changed skill tests are listed above.
- Skill test directory `SK/test/`: 43 tests. The hooks tests above: 7 + 5 + 298.

### Commands (results at 12d61837f6e77a9597b144a3f5ca0b974e924cae)

```bash
node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test
node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test
node .claude/skills/arch-create-analytics-config/scripts/prepare-offer-import.js --self-test
node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test
bun test ./.claude/skills/arch-create-analytics-config/test/ ./.claude/hooks/tests/analytics-preflight-election.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun run skills:typecheck && bun run hooks:typecheck && bun run hooks:verify
# live, read-only
bun .claude/skills/arch-create-analytics-config/scripts/check-google-access.ts --gtm-container GTM-XXXX --ga4-property 123 --ga4-measurement G-XXXX
```

Results:

- The four self-tests print `[PASS]`.
- The `bun test` line: 353 pass, 0 fail (43 + 7 + 5 + 298). With `.claude/hooks/tests/extension-selection-flow.test.ts` (12 pass) the total is 365.
- `skills:typecheck` and `hooks:typecheck` exit 0.
- `hooks:verify` exits 0: self-test 5503 pass, 0 fail; `hooks:parity` 23 pass; `contracts:verify` ok.
- `test:analytics-selftest-aggregation` fails because its test file was deleted upstream in release e3c55ccc7. Unrelated.
- The live `check-google-access.ts` command was not run for this body (it needs the `.env` keys). Its arguments match the script.

### Open items

- Proof of receipt: readback proves what Tag Manager stored. The headless check proved the browser sends the right hits; it blocked them, so GA4 receipt itself was not observed. There is no standing headless hit check for the base goals (the offer path has `SK/scripts/verify-offer-tracking.ts`). Readback said matched on version 7 while the lead could never fire.
- `form_location` is never sent: the Formspark `_redirect` carries only `form=`. By design; a site that wants it adds `&form_location=<place>` to the redirect.
- GA4 shows `form_name` in reports only after a custom dimension is made for it. The apply makes key events only.
- The offer and declined paths can still emit a second config tag next to a client's differently named one.
- `outputs.json` is not cleared when a run halts, so a stale file can outlive a failed run. Changes made before a halt are not rolled back. A retried `POST` after a timeout can create a duplicate.
- The blueprints bind `analytics_election: apply` on preflight.
- Stale text: `verification-gates.json:13`, a test message still says "GA4 Configuration tag", `SK/libraries/spa-tracking.md:40-43` tells the operator to remove the destination tag's trigger, the `dev-build-astro` `Analytics.astro` comment still describes hand-built config and page view tags, and `outputs.json` `property_name` holds the resource path.
- Importing a `dest_ga` file in the Tag Manager console (the declined path) has not been measured.
- The GA4 account link that a destination tag creates was not checked.

## Source: Tamdoma/tamdoma-framework#809

# Variant parity could not pass on a composed and client-reviewed site: it failed on scrollbar gutter, section order and height, runtime state classes, phone scenarios and stale footer selectors, and crashed on one failed click

Source: Tamdoma/tamdoma-framework#809
URL: https://github.com/Tamdoma/tamdoma-framework/issues/809

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed items 1 to 7 in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, post-build gate, 2026-11-20 and 2026-11-21. `verify-variant-parity.ts` failed on a correct build for these reasons:

1. Every section was 15px narrower at 360 and at 1440. The mockup measures 360 in a 360 viewport, while the kit's `scrollbar-gutter: stable` still takes 15px in dist.
2. Section `y` and `height` differed because compositions set section order and content sets height. Parity failed every one.
3. Sections the mockup lacks failed as "extra in dist". Block components carry `data-section` too.
4. Runtime state classes in the manifest (classes a script adds later) failed `code-selectors` because they match nothing after load, on the mockup too.
5. Phone-only scenarios ran at 1440px. The record put `viewport` inside action `args`, and the checker ignored unknown `args` keys without a word.
6. One failed click threw out of the whole run. Actions had no timeout.
7. A reveal scenario scrolled to a fixed `y` (`_motion-record.json` has `"y": 400`, `500`, `1000`). After section order changed, the target was not in view at that `y`.
8. A client-review footer redesign changed `SiteFooter.astro` but not `_variant-code/`. `code-selectors` failed on `.footer-top` and `.offices` from the old footer.

Evidence: the dev-build-astro parity runs of this walk and the consultant reviews (Claude Fable, AGY Neon).

## Location

All line numbers are at HEAD of this repo, before the local fix.

- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:124`: compares `x`, `y`, `width`, `height`.
- `verify-variant-parity.ts:130`: fails every "extra" dist section.
- `verify-variant-parity.ts:247`: every manifest selector must resolve in dist after load.
- `verify-variant-parity.ts:176-183`: actions run with no timeout and no catch. `scroll` uses `args.y` as given.
- `verify-variant-parity.ts:235,261`: one context at 1440x900. No per-scenario viewport.
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md:53`: `scrollbar-gutter: stable`.
- `.claude/skills/design-create-components/kit/contracts.md:260-310`: `_variant-code` and `_motion-record.json` schemas.

## Reproduction

Run the post-build gate on any site that carries `_variant-code/` and whose composition reorders or adds sections. Run `bun run test:variant-parity` at HEAD with the six new fixtures from the local diff. They fail.

Frequency: every site with `_variant-code/`. It blocks build-verify. It does not ship a defect.

## Expected behavior

Parity checks only what the mockup owns: carried code, horizontal layout of shared sections, motion and visibility. A wrong motion record or an action error fails one named scenario. A site component change that leaves `_variant-code/` stale is caught with a message naming its owner.

## Urgency

High. It blocks the gate on every composed site until fixed upstream. A framework update will also stop on these local edits.

## Suspected cause

Supported hypothesis: the checker and the contract treat `dist/` as a frozen desktop copy of the mockup with static classes only. Compositions, content, client review and the kit's own CSS all legally change things it checks.

Local fix (uncommitted, `git --no-pager diff`): 5 tracked files changed plus 6 new fixture folders.

- `verify-variant-parity.ts` (107 lines changed):
  - An init script resets `html { scrollbar-gutter: auto }` on both pages in every context.
  - `layout-<w>` fails only on missing sections and `x`/`width`. `y`, `height` and dist-only sections become notes.
  - `code-selectors` requires only selectors that match on the mockup after load. The rest are listed in a note.
  - Scenario `viewport` is honored (`page.setViewportSize(sc.viewport ?? VIEWPORT)` before load).
  - Unknown action types and unknown `args` keys fail the scenario by name.
  - Each action gets a timeout from the scenario deadline. A Playwright `TimeoutError` becomes that scenario's failure.
  - The header doc states what parity owns.
- `design-create-components/kit/contracts.md`: adds `scenarios[].viewport`, lists allowed `args` keys, and says a reveal scroll uses empty `args`. `args.y` is only for page-level effects.
- `design-create-components/subroutines/build/component-construction.md:179`: set `viewport` when the target shows only below a breakpoint.
- `dev-build-astro/subroutines/phases/post-build-gate.md:100`: states parity scope. Section order, set and height belong to compositions and content.
- Fixtures: `fail-layout-box` now fails on `x`. New: `composition-owned-changes`, `fail-action-hidden`, `fail-missing-selector`, `fail-unknown-action-arg`, `mobile-viewport-scenario`, `state-class-unmatched`.

Not covered by the local fix: item 8. Nothing ties a client-review change to a site component back to `_variant-code/` (`MC:260-264` makes design-create-components its owner). The current manifest no longer lists `.footer-top` or `.offices`. I did not confirm how it was updated.

Whose view: agent and both consultants. AGY Neon includes item 8 in this group. Claude Fable puts item 8 under "an approved change lives in one layer only".

Files read: the diff of all files above, `verify-variant-parity.ts` at HEAD (lines cited), `tailwind-setup.md:50-54`, `_motion-record.json`, `_variant-code/manifest.json`.

Not inspected: I did not run `bun run test:variant-parity`. `apply-site-annotations.md` (the client-review step Neon cites).

Related reports:
- Tamdoma/tamdoma-framework#141 (closed): background parity could not pass on templates with conditional sections. Earlier case of the same class.
- Tamdoma/tamdoma-framework#579 (closed): parity self-test flake on a fixed 300 ms wait. Different mechanism.
- Searched "variant parity", "verify-variant-parity", "motion record scenario", "_variant-code", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#810

# A build-verify CSP compile on a mini-blueprint walk dropped the font and embed sources and still exited 0

Source: Tamdoma/tamdoma-framework#810
URL: https://github.com/Tamdoma/tamdoma-framework/issues/810

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed the embed part in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results. The font part is not fixed.

## Observation

Buffalo Exterminators, client-review mini-blueprint, build-verify, 2026-11-21 (dev-build-astro log `2026-11-21-561facb2-…md:22-26`).

- The pre-build CSP compile ran `write-policy.ts --analytics --forms`. It had no `--font-delivery`, because the handoff had no `font_delivery_path`, and no `--embed`, per the contract. It exited 0.
- The new header dropped three pairs: `style-src https://fonts.googleapis.com`, `font-src https://fonts.gstatic.com`, `frame-src https://www.google.com`.
- The agent restored `csp-policy.json` and `public/_headers` from the previous copies. The freshness check then reported `CSP_STALE`.
- The docs disagreed. `phases/setup.md` said to pass one `--embed` per note. `phases/build-verify.md` said "never pass `--embed`".

## Location

At HEAD of this repo:

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:377-394`: `collectContributions` adds only the inputs the caller passes.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:148-157`: same inputs.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:138`: "never pass `--embed`". `phases/setup.md:88` said to pass one per note.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md:133`: a phase's `inputs` are "Planner-known inputs only".
- `.claude/workspaces/website/blueprints/local-business-website.md:234`: the full blueprint's build-verify handoff carries `font_delivery_path`.

## Reproduction

1. Have a site with `_font-delivery.json` and a `csp-embed-*.json` note.
2. Run build-verify from a mini-blueprint whose phase `inputs` omit `font_delivery_path`.
3. The compile drops the font and embed origins and exits 0.
4. The freshness check later reports `CSP_STALE`, or the narrower policy ships if the record was rewritten.

Frequency: every targeted walk on a site with hosted fonts or an embed.

## Expected behavior

The CSP compile includes every contribution the project has, or fails when one is missing. It never exits 0 with a narrower policy because a caller left out a path.

## Urgency

Medium to high. It blocks build-verify with `CSP_STALE`, or ships a policy that blocks fonts or embeds.

## Suspected cause

Supported hypothesis: the policy is built only from paths the caller passes. A missing path gives a narrower policy and exit 0. Two callers got it wrong:

- Embeds: `build-verify.md` forbade `--embed` while `setup.md` required it.
- Fonts: the mini-blueprint planner passes planner-known inputs only (`admin-design-mini-blueprint/SKILL.md:133`). It left out `font_delivery_path`, which the full blueprint carries (`local-business-website.md:234`).

Local fix for embeds (uncommitted, `git --no-pager diff`, 8 files +86/-83, plus the CSP pre-check paragraph in `post-build-gate.md`):

- `write-policy.ts`: new `findEmbedNotes(project)` reads every `csp-embed-*.json` directly in the project root, sorted. `collectContributions` uses it. The `--embed` flag is removed.
- `verify-csp-freshness.ts`: uses `findEmbedNotes` the same way. `--embed` is removed.
- `phases/setup.md`, `phases/build-verify.md`, `post-build-gate.md`, `libraries/csp-security-guide.md`: drop `--embed` and say notes are found by file name.
- `.claude/hooks/tests/csp-compiler.test.ts`: new tests "csp-embed-*.json in the project root contributes without a flag; another name does not" and "--embed is an unknown argument and exits 2".
- `.claude/hooks/tests/csp-spine.test.ts` and `fixtures/csp-spine/scripts/live-worker-proof.ts`: updated to the flagless form.

Not covered by the local fix: the font path. A caller that omits `--font-delivery` still gets a narrower policy and exit 0.

Whose view: agent and both consultants.

Files read: the diffs above, `write-policy.ts` and `verify-csp-freshness.ts` at HEAD (lines cited), `admin-design-mini-blueprint/SKILL.md:128-136`, `local-business-website.md:234`, dev-build-astro log `561facb2`.

Not inspected: the restore rule code (`build-verify.md:140` per Fable). Why the mini-blueprint phase lacked `font_delivery_path` beyond the planner rule. I did not run the CSP tests.

Related reports:
- Tamdoma/tamdoma-framework#246 (closed): forms contributions missed hosts. Different input.
- Tamdoma/tamdoma-framework#175 (closed): deploy CSP copied only from analytics-config. Earlier case of a missing contribution source.
- Searched "csp embed", "font_delivery_path", "CSP_STALE", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#811

# Section headings rendered small and dark because the typography plugin's .prose beat the carried mockup .prose and .h2, and the guide's @layer utilities role classes cannot take variants in Tailwind v4

Source: Tamdoma/tamdoma-framework#811
URL: https://github.com/Tamdoma/tamdoma-framework/issues/811

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

## Observation

Buffalo Exterminators, Tailwind v4 site, 2026-11-21.

- On the home page and about page, section headings inside a `prose` wrapper rendered small and dark instead of the mockup `.h2` style (browser review tile `home/1440-02.png`).
- The wrapper class `prose` comes from the carried mockup styles (`website/src/styles/variant.css:73-74`). The same class name belongs to the Tailwind typography plugin, registered at `website/src/styles/app.css:5`. The carried styles load in the components layer (`app.css:7`).
- The site had to define the role text classes with `@utility` so variant forms such as `prose-headings:text-role-heading` compile. Its comment says so (`website/src/styles/app.css:181-186`).

## Location

- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md:9`: "custom utilities inside `@layer utilities`".
- `tailwind-integration.md:73-88` (Runtime Binding, from line 70): surface and `text-role-*` classes defined as plain rules inside `@layer utilities`.
- `tailwind-integration.md:123`: the guide then uses them with a variant (`prose-headings:text-role-heading`, `prose-a:text-role-link`).
- `tailwind-integration.md:124`: register `@tailwindcss/typography` when prose classes use `prose`.
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md:52`: carried `variant.css` is imported into `layer(components)`.

## Reproduction

1. Follow `tailwind-integration.md:73-88` in a Tailwind v4 project and use `prose-headings:text-role-heading` as line 123 says. The variant class does not compile.
2. Carry a mockup that defines its own `.prose` and `.h2`, register the typography plugin, and import the carried CSS into `layer(components)`.
3. A heading inside `.prose` takes the plugin's `.prose h2` style instead of `.h2`.

Frequency: the variant failure, every site that follows line 123. The `prose` clash, sites whose mockup uses a class named `prose`.

## Expected behavior

Guide CSS compiles in Tailwind v4 with the variants the guide itself uses. A carried mockup heading style is not overridden by the typography plugin.

## Urgency

Medium. Visible styling defects that no gate catches.

## Suspected cause

Supported hypothesis: the guide gives Tailwind v3 patterns. In Tailwind v4 a class used with a variant must be registered with `@utility`, not written inside `@layer utilities` (`tailwind-integration.md:73` vs `:123`). The plugin's `.prose` rules sit in the utilities layer, above carried styles imported into `layer(components)` (`tailwind-setup.md:52`), so `.prose h2` beats `.h2`.

The cascade part is inferred from the CSS. I did not inspect the computed style in a browser.

Whose view: agent and both consultants.

Files read: `tailwind-integration.md:66-126`, `tailwind-setup.md:50-54`, `website/src/styles/app.css:1-10,176-186`, `website/src/styles/variant.css:70-76`.

Not inspected: the built CSS, the Tailwind v4 `@utility` docs, `SectionAboutStory.astro` and `SectionPreventionPlans.astro` wrappers.

Related reports:
- Tamdoma/tamdoma-framework#453 (closed): Check 12 never applied proseClasses. Different mechanism.
- Searched "tailwind prose", "layer utilities", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#848

# A forked test-audit-deliverable run finished its review but wrote no log and no QA report, so the completion hook recorded a killed run

Source: Tamdoma/tamdoma-framework#848
URL: https://github.com/Tamdoma/tamdoma-framework/issues/848

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

Buffalo Exterminators, 2026-11-23, mini-blueprint 86f6ed0f. Two `test-audit-deliverable` runs were dispatched in parallel on Sonnet, each through its own handoff and log path:

- `239a9716-9751-419e-a4ff-041ce6936300` (audit-missed) wrote its log (`result: DONE`) and its QA report `qa-reports/2026-11-23-write-content-audit-missed.md`.
- `dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea` (audit-quality) forked, read about 940 changed values, and returned 10 findings (5 High) in its reply. It never created `outputs.log_path` or a QA report. Nothing under `.spec` names `dbdc902c` except the handoff JSON.

The completion hook reported:

```
Skill test-audit-deliverable blocked: NO_LOG — file: /.spec/workspaces/website/logs/testing/test-audit-deliverable/2026-11-23-dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea.md, field: outputs.log_path — killed run: no log on disk
```

The audit's findings survive only in the calling agent's chat output. The phase has no durable record, and the walk would need a paid rerun to get one.

## Location

- `.claude/skills/test-audit-deliverable/SKILL.md:179` (Step 0 names `handoff.outputs.log_path` as required)
- `.claude/hooks/posttool/skill-completion.ts:285-304` (the killed-run branch that fired)

## Reproduction

1. Dispatch two `test-audit-deliverable` handoffs at the same time, each with its own `outputs.log_path`, with objectives that end "Repair nothing" and do not say "write the log before replying".
2. One of the two forked runs returned findings with no log.

Frequency: 1 of 2 runs here. Not provided whether it repeats without the parallel run.

## Expected behavior

Every forked audit run writes `outputs.log_path` and its QA report before it returns, whether it runs alone or beside another run of the same skill.

## Urgency

Medium. A full audit's cost is spent and its record is lost, so a checkpoint decision rests on chat text. Workaround: put "You must write the log at outputs.log_path before replying" in the objective (the #731 workaround) and avoid two parallel runs of one skill.

## Suspected cause

- No supported hypothesis. The hook keys completion by the Skill call's own `args` path (`posttool-skill.ts:84`, `:105-108`), so it read the right handoff and correctly saw no log. The defect is in the forked worker skipping its log, as in #731. Whether the parallel run plays a part is not shown.
- Whose view: agent.
- Files read: `skill-completion.ts`, `posttool-skill.ts`, `test-audit-deliverable/SKILL.md`, the two handoffs, the one written log.
- Not inspected: the forked worker transcript for `dbdc902c`; it would show whether the worker tried to write the log and was refused.
- Related reports: Tamdoma/tamdoma-framework#731 (closed; write-content forked apply-change runs skipped their log in 3 of 6 runs, the same symptom in another skill, so its fix did not reach this skill). Searched Tamdoma/tamdoma-framework, all states, queries "NO_LOG killed run", "parallel same skill log" and "completion wrong handoff", limit 5.

## Source: Tamdoma/tamdoma-framework#855

# Satellite deploys end "live" with http:// answering 200 instead of redirecting and www not resolving on all 5 sites; no purchase, deploy or smoke step sets or checks either

Source: Tamdoma/tamdoma-framework#855
URL: https://github.com/Tamdoma/tamdoma-framework/issues/855

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

Network `everis-milpitas-ca-2026-11` (satellite-network-v2, framework release 9c8aae0f4) completed 17/17 on 2026-11-23 with all 5 sites `live` and liveness and url_smoke passing. Right after the deploy, on all 5 domains:

- `http://<domain>/` answered 200 with no redirect to https.
- `https://www.<domain>/` did not connect. The zone held one DNS record, AAAA `100::` for the apex, and none for www.
- Zone setting `always_use_https` read `off`.

After the operator asked, an agent set `always_use_https` to `on` per zone and added one redirect Worker per account on the www host. Both now answer 301. The network's deploy tokens listed `#zone_settings:edit`, `#worker:edit` and `#dns_records:edit`. Reading the zone's dynamic redirect ruleset returned 403.

## Location

- `.claude/skills/dev-cf-domain-purchase` (zone steps)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` and `validation/liveness/index.ts`
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (routes)

## Reproduction

Deploy a new-mode satellite network, then run `curl -I http://<domain>/` and `curl -I https://www.<domain>/`. Seen on 5 of 5 sites of one network. Other networks were not checked.

## Expected behavior

A deployed satellite answers http and www with a permanent redirect to its canonical https apex URL, or the deploy reports that it does not.

## Urgency

Medium. Every page is reachable at two addresses (canonicals point at https), and www visitors get a connection error. Workaround: change each Cloudflare account by hand. Hand-made www Workers are not recorded in the ledger, so shutdown will not know about them.

## Suspected cause

No network step owns zone HTTPS or www setup: Wrangler routes come only from `customDomains`, the deploy test config registers the apex only, and a search of the purchase, deploy, audit and seo workspace folders at upstream main 093980a491 finds no `always_use_https`. url-smoke requests only URLs emitted in the dist (sitemap, canonical, og:url, anchors and forms), which are all https apex URLs, so neither gap can fail it.
Whose view: agent.
Files read: url-smoke/index.ts, cf-workers-deploy/index.ts (search hits), deploy-core.test.ts (search hits), all from the fetched upstream ref 093980a491.
Not inspected or would disprove: the shutdown Worker paths, and whether account provisioning outside the repo is meant to set these.
Related reports: Tamdoma/tamdoma-framework#601 (closed, redirect-continuity never requests the deployed host; website lane, not satellite). Searched Tamdoma/tamdoma-framework for "satellite www", "satellite https", "always use https", "www redirect", "http redirect", "url-smoke", all states, limit 5-6.

## Source: Tamdoma/tamdoma-framework#856

# Satellite network-research worker built its pools from another client network in a sibling folder; build-pools and every check passed and only the operator caught it

Source: Tamdoma/tamdoma-framework#856
URL: https://github.com/Tamdoma/tamdoma-framework/issues/856

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11`, the first `network-research` run (2026-11-17, release 9c8aae0f4) read other client repositories next to the consumer repo. The worker transcript shows it loading `provider-observations.json` and `pool-observations.json` from one sibling med spa client, listing that network's page records by group, and then loading QA questions from three sibling networks and citations from a list of ten. The resulting page records, subjects and sources were reused from the sibling network. The run logged `result: DONE`, `coverage: complete`, and all checks passed. The operator rejected the topics and the phase was redone.

The r1 handoff did not tell the worker to use other networks. It did mention that prior networks halted INSUFFICIENT_AUTHORITIES and asked for enough citations. The r2 handoff explicitly forbade reading, copying or adapting other networks' pools. The r2 result shared 2 of 65 topics word for word with the sibling network.

## Location

- `.claude/skills/arch-discover-providers/SKILL.md`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`

## Reproduction

Run `network-research` in a consumer repo whose parent folder holds other consumer repos with satellite networks in the same industry. Seen once. Whether it repeats is not known.

## Expected behavior

Research for a network comes from that network's own web search, and reuse of another client's research is not recorded as complete.

## Urgency

High. Reuse gives different clients' networks the same topics, titles and sources, and crosses client boundaries. Workaround: put a "do not read other networks" line in the research handoff by hand and compare afterward.

## Suspected cause

The worker has Bash and can read the parent folder. The skill has no text naming other networks or sibling folders as out of bounds: a search of arch-discover-providers at upstream main 093980a491 for "other network", "another client", "sibling", "other client" and "cross-network" returned one unrelated hit. The pool rules require an https `source_url` and `observed_at` on each entry. A copied entry also has these, so it can satisfy them. The citation quantity pressure in the handoff may have contributed.
Whose view: both. The operator rejected the reuse, and the agent traced the mechanism.
Files read: search-pools-citations.md (search hits) and the SKILL.md tools line, from upstream ref 093980a491; the r1 worker transcript, handoff and log.
Not inspected or would disprove: whether `build-pools.ts` compares observations to the session's own searches.
Related reports: Tamdoma/tamdoma-framework#730 (closed, another client ranked as a provider), #732 (closed, editorial identities repeat across one operator's networks), #575 (closed, design recipes converge across clients); different mechanisms. Searched Tamdoma/tamdoma-framework for "research reuse", "page records another client", "topic reuse networks", "sibling network pools", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#858

# network-build worker waits with a background pgrep loop that matches its own command line, so the shell never ends and the finished build cannot close

Source: Tamdoma/tamdoma-framework#858
URL: https://github.com/Tamdoma/tamdoma-framework/issues/858

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11` (release 9c8aae0f4, 2026-11-18), the `dev-render-satellite` network-build r2 worker ran `run-sites.ts`. About 3 minutes in, it started this as a background shell:

`until ! pgrep -f "run-sites.ts --network everis-milpitas" >/dev/null; do sleep 5; done; cat <output file>`

The build finished and the worker handed back DONE at 00:46:52Z. The loop kept running because the pattern matches the loop's own command line. The phase stayed at `network-build`, and `recheck-completion.ts --step network-build` printed `unresolved: background shell bhdvg797j still running`. After TaskStop on that shell at 00:49:01Z, the completion closed and the phase advanced.

## Location

- `.claude/skills/dev-render-satellite/subroutines/phases/run.md`
- `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

From another worker wait on a build with `pgrep -f` on a string that is part of the wait command. Seen once. Later build handoffs carried a hand-written warning.

## Expected behavior

A network build that finished and handed back DONE closes its phase without the operator finding and stopping a leftover wait shell.

## Urgency

Medium. The blueprint stalls with no visible cause until someone reads the recheck output. Workaround: TaskStop the named shell, then rerun recheck-completion.

## Suspected cause

The build runs for minutes, and a search of dev-render-satellite's SKILL.md, subroutines and kit at upstream main 093980a491 for background, timeout, foreground and pgrep finds no guidance on waiting for `run-sites.ts`, so the worker invents its own wait. Completion waits for open background shells, so one that can never end holds the phase.
Whose view: agent.
Files read: run.md and search hits from upstream ref 093980a491; the header of the installed recheck-completion.ts (installed copy, not verified against upstream); the worker transcript.
Not inspected or would disprove: the open-shell logic in the completion hooks.
Related reports: Tamdoma/tamdoma-framework#514 (closed, record kept ended background shells as running), #534 (closed, dispatch killed mid-run by a session restart), #567 (closed, harness-ended child left a Bash open), #803 (open, build hang from missing node_modules). In this case the shell really was still running. Searched Tamdoma/tamdoma-framework for "run-sites wait", "pgrep", "background wait", "build hung", "stuck phase background shell", "still running shell", all states, limit 5-6.

## Agent findings

- Each report was mapped before by issues/chart/ownerless-reports (CHART.md `## Map`, 2026-12-01) and parked on a need. Earlier drafts: analytics-port (#795), truthful-gates slots/leaves/ (#809 parity-mockup-scope, #810 csp-embed-notes, #811 tailwind-v4-guide), walk-stop-truth (#848, #858 refusal halves cut), satellite-live-edge (#855), satellite-state-truth (#856). They are re-audited against current main, not reused unread.
- Seed decision sections on #795, #809, #810, #811 are byte-equal to the forks taken on 2026-11-22; carried as forks/seed-*.md.
- N8 observed 2026-12-03: nested `claude -p` launches that name their allowed tools run; `--permission-mode bypassPermissions` is still denied by the auto-mode classifier.

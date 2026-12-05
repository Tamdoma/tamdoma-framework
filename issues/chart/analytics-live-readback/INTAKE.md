# Intake: analytics-live-readback

## Scope

Split from parked-needs at its shared opening map, 2026-12-03 (A, Full autopilot). Reports: Tamdoma/tamdoma-framework#795. Destination repo: framework. Base: analytics-port/slots/leaves/buffalo-live-readback and analytics-live-readback.ISSUE.md (waiting on N1 since 2026-11-22; N5 supplies it); analytics-port/forks/live-clause.md.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#795
- Operator: 2026-12-03 door messages (needs answers and switch-on), copied from parked-needs/INTAKE.md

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

## Agent findings

- Shared opening map: parked-needs/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md (2026-12-03, main 7277b65be1).

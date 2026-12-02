# Intake: ownerless-reports

## Provenance

- GitHub: Tamdoma/tamdoma-framework#677
- GitHub: Tamdoma/tamdoma-framework#682
- GitHub: Tamdoma/tamdoma-framework#723
- GitHub: Tamdoma/tamdoma-framework#789
- GitHub: Tamdoma/tamdoma-framework#791
- GitHub: Tamdoma/tamdoma-framework#795
- GitHub: Tamdoma/tamdoma-framework#809
- GitHub: Tamdoma/tamdoma-framework#810
- GitHub: Tamdoma/tamdoma-framework#811
- GitHub: Tamdoma/tamdoma-framework#848
- GitHub: Tamdoma/tamdoma-framework#852
- GitHub: Tamdoma/tamdoma-framework#855
- GitHub: Tamdoma/tamdoma-framework#856
- GitHub: Tamdoma/tamdoma-framework#858
- GitHub: Tamdoma/tamdoma-framework#893
- GitHub: Tamdoma/tamdoma-framework#896
- GitHub: Tamdoma/tamdoma-framework#953
- GitHub: Tamdoma/tamdoma-framework#954
- GitHub: Tamdoma/tamdoma-framework#955
- GitHub: Tamdoma/tamdoma-framework#956
- Operator: door message 2026-12-01 (switch-on)

## Source: operator door message 2026-12-01 (switch-on)

Reply to A's plan (A1 look at report-owner-sweep and local-landing-services and resume or end each; A2 close the no-owner reports that are already fixed or duplicates with the reason; A3 chart what is left with #953-#956; A4 commit the akrogon chart folder; consultants B t4mt and C t4mv kept), verbatim:

"go, autopilot, full automated mode."

Earlier in the same conversation, verbatim: "We need a pipeline that removes the human from the loop as much as possible. But at the same time, it needs to be elegant and clear without cramming on more unnecessary code. If anything, we should remove redundant code."

## Source: Tamdoma/tamdoma-framework#677

# Every dev-build-astro build-verify gate fails GATE_DIST_ROOT_FOREIGN_BUILD on sites set up before build-origin existed, because framework:update never adds build-origin.cjs and its astro.config integration

Source: Tamdoma/tamdoma-framework#677
URL: https://github.com/Tamdoma/tamdoma-framework/issues/677

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

On glowbyelenareitmanmd.com (built by local-business-website, launched 2026-07-16, framework updated today to release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`), `technical-seo-fix` phase `redirect-rebuild` dispatched `dev-build-astro` scope `build-verify` with every required input present (component library, composition maps, analytics config, schema recommendations, meta mapping). `npm run build` succeeded (50 pages), but `run-verification-gates.ts` recorded none of the 18 gates as passing:

- 16 gates failed `GATE_DIST_ROOT_FOREIGN_BUILD`: `website/.build-published.json` is never written, because `website/astro.config.mjs` has no build-origin integration and no `build-origin.cjs`.
- composition-coverage failed `PAGE_MAP_MISSING`: no page-map integration, no `page-map-writer.cjs`, no `.page-bindings.json`.
- motion-coverage failed `MOTION_JS_PARSE_ERROR` on an unused specimen component.

The phase ended `PARTIAL` (residue `post-build-gate`). Accepting the residue does not help, because skipped required checks re-run against the accepted revision before close. The walk could not reach `redirect-continuity-verify`, `verify-applied-fixes` or `consumption-finalize`. The fixes were verified and deployed outside the framework.

## Location

`.claude/hooks/infrastructure/verification-gates.ts` (`resolveGateDistRootUncached`, `GATE_DIST_ROOT_FOREIGN_BUILD`), `.claude/skills/dev-build-astro/subroutines/phases/setup.md:78` (copies `pattern-build-origin.cjs` and `pattern-page-map-writer.cjs` only during new-project setup), `.claude/skills/admin-factory-update/` (no step for consumer project files), blueprint `technical-seo-fix` with extension `redirect-continuity`, phase `redirect-rebuild`.

## Reproduction

1. Take a consumer site whose `astro.config.mjs` was generated before the build-origin record (kit file first added in 8e907f897, 2026-09-29).
2. Run `bun run framework:update`.
3. Dispatch any `dev-build-astro` `build-verify` route, for example `technical-seo-fix` `redirect-rebuild`.
4. 16 gates report `GATE_DIST_ROOT_FOREIGN_BUILD`.

Frequency: every build-verify dispatch on such a site.

## Expected behavior

Not provided.

## Urgency

Blocks every gate-checked rebuild on sites launched before late September 2026, so blueprints that rebuild an existing site (technical-seo-fix with redirect-continuity, likely others) cannot finish. Workaround: verify and ship by hand, leaving the walk parked. Retrofitting by hand means adding build-origin and the page-map writer, and page bindings come only from page assembly, so that is a large rebuild.

## Suspected cause

The build-origin record and page map became gate inputs after these sites were set up. `phases/setup.md` installs `build-origin.cjs`, `page-map-writer.cjs` and their `astro.config.mjs` integrations only on new projects, and `framework:update` updates framework-owned paths but never migrates consumer project files. So existing sites have no `.build-published.json` and no `.page-map.json`, and the gate binder refuses `dist_root` for all dist-bound gates.
Whose view: agent.
Files read: `verification-gates.ts:250-305`, `dev-build-astro/subroutines/phases/setup.md:78`, `kit/pattern-astro-config-template.mjs`, `kit/pattern-build-origin.cjs`, `kit/pattern-page-map-writer.cjs`, the phase log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-redirect-rebuild.md`. These are unchanged on `tamdomasource/main`.
Not inspected: whether any other consumer-migration path exists; the motion-coverage parse error's root (it is on an unused component).
Related reports: Tamdoma/tamdoma-framework#676 (same phase blocked on a hand-built site by missing required inputs; here all inputs exist and the gates fail on build identity instead). Tamdoma/tamdoma-framework#240 (closed, earlier GATE resume issues). Searched Tamdoma/tamdoma-framework, all states, limit 5: "GATE_DIST_ROOT_FOREIGN_BUILD", "build-origin astro.config migration", "redirect-continuity existing redirects".

## Source: Tamdoma/tamdoma-framework#682

# Technical SEO schema-value flags miss JSON-LD that points to another domain and template placeholder values like "[Email]", so schema-values.json reports 0 flags and the findings fall outside findings.json

Source: Tamdoma/tamdoma-framework#682
URL: https://github.com/Tamdoma/tamdoma-framework/issues/682

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

A `technical-seo-audit` run on https://sorispainvascular.com (crawl `2026-11-17T10-28-07Z-24e65dce`, Screaming Frog 24.3, structured-data extraction enabled) wrote `schema-values.json` for 82 pages with **0 flags** and 0 unplaced rows.

Two conditions were present in that same data:

1. **Foreign host in JSON-LD on every page:** 655 schema values use `https://www.vascspecialists.org/` (273 BreadcrumbList `item` URLs, 236 `@id`s such as `https://www.vascspecialists.org/#organization`, 145 `url`s and 1 `parentOrganization`), while every canonical, sitemap entry and link is on `sorispainvascular.com`.
2. **Template placeholders as values on the homepage MedicalClinic entity:** `"email": "[Email]"`, `"priceRange": "[PriceRange]"` and `"sameAs": ["[Facebook_URL]", "[Instagram_URL]"]`.

The `seo-analysis` triage noticed both only by reading `schema-values.json` and listed them under "Reviewer Observations (not in findings.json)". Its Data Gaps table states that `schema-value-rules.yaml` has no foreign-host or placeholder rule. Neither condition got a finding ID, severity or fixability.

(On this site the operator later marked the foreign host and placeholders as intentional per the client. The report is about detection, not about this site's decision.)

## Location

`test-audit-technical-seo`, crawl/analysis: `scripts/extract-schema-values.ts` driven by `data/schema-value-rules.yaml`. The ingest emits `schema-review` findings only from `flags[]`. Framework release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`.

## Reproduction

1. Crawl a site whose JSON-LD `@id`/`url`/`item` values use a host other than the crawled site's, and/or whose schema holds bracketed template tokens as values.
2. Run the crawl phase (schema-values extraction) and `seo-analysis`.
3. `schema-values.json` shows 0 flags, and `findings.json` has no schema finding for either condition.

Seen once.

## Expected behavior

Not provided as a spec. The reporter expects both conditions to reach `findings.json` as classified findings, rather than relying on the triage agent noticing them.

## Urgency

Medium. A JSON-LD base URL pointing to another domain affects every page's breadcrumbs and entity identity in search. Placeholder values are published as real structured data. Both pass the audit silently unless a reviewer reads the raw values. Workaround: manual review of `schema-values.json`.

## Suspected cause

Supported hypothesis (agent view): `data/schema-value-rules.yaml` defines rule families `identity`, `main_entity`, `self_rating`, `hours_conflict` and `incomplete_entity`. `incomplete_entity` checks only whether required and recommended properties are **present** (for example `email`, `priceRange` and `sameAs` on Organization/LocalBusiness), so a placeholder string counts as present. No rule compares schema URL hosts against the crawled site's host. With no rule firing, `extract-schema-values.ts` pushes no `flags[]` entry, and the ingest contract emits `schema-review` findings only for flags.

Whose view: agent. The triage output itself also names the gap.

Files read (the consumer's installed copies at the release above):
- `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` (rule families, lines ~176-215)
- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` (`flags.push` sites only)
- The run's `remediation-plan.md`, "Reviewer Observations" and "Data Gaps" sections

Not inspected: the full flag logic in `extract-schema-values.ts`. Disproof would be an existing rule meant to catch either condition that failed to fire on this data.

Related reports (searched `Tamdoma/tamdoma-framework`, states all, queries "schema-values flags", "JSON-LD domain", "placeholder schema", "extract-schema-values", limit 4-6 each):
- #592 (closed): old hosts left in satellite JSON-LD after a domain change, "no check catches it". Same missing host check, but on the satellite renderer side, not the technical SEO audit.
- #487 (closed): unresolved slot markers shipped in satellite JSON-LD with the audit passing. Similar placeholder-as-value pattern in a different pipeline.

## Source: Tamdoma/tamdoma-framework#723

# bun test commands written with a bare path (no ./ prefix) run no tests: bun reads the path as a name filter

Source: Tamdoma/tamdoma-framework#723
URL: https://github.com/Tamdoma/tamdoma-framework/issues/723

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md

Unverified intake.

## Observation

A lifecycle worker brief told the worker to run `bun test .claude/hooks/tests/blueprint-phase-split.test.ts`. The path has no `./` prefix, so bun treated it as a test-name filter, found no test and exited 1. The same file run as `bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` passed 8 tests.

This is the second recorded case. In the first, on 2026-09-13, `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` matched nothing and the run exited green, so it passed with no test run.

## Location

`bun test` commands written into lifecycle briefs, plans and proof commands. This case was the leaf `mockup-content-closes`, worker brief-3, on 2026-11-19. The lesson is `learnings/LESSONS.md:61`.

## Reproduction

Run `bun test .claude/hooks/tests/blueprint-phase-split.test.ts` from the repo root. No test runs: this case exited 1, and the earlier case exited 0. Running the same path with a `./` prefix runs the file. It happens every time.

Logs: `issues/open/mockup-content-evidence/mockup-content-closes/implementation/check-u3-blueprint-split-1795064328687-3882997.log` (bare path, exit 1) and `check-u3-blueprint-split-1795064335230-3884155.log` (`./` prefix, 8 pass).

## Expected behavior

A `bun test` command that names a test file runs that file.

## Urgency

When the bare-path run exits 1, it fails loudly and costs one rerun. When it exits 0, the check passes with no test run, so a proof can look green without proving anything. The workaround is to prefix the path with `./`.

## Suspected cause

The cause is how bun reads arguments: a `bun test` argument that does not start with `./` or `/` is matched against test names, not used as a file path. Authors writing commands into briefs and plans use repo-relative paths without `./`, and nothing checks those commands for the bare-path pattern. A fixed pattern check could detect it.

View: agent.

Files read: `learnings/LESSONS.md:61` and `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`.

Not inspected: whether the current bun version exits 0 or 1 for a filter with no match in every setup. The two cases differ (0 in September, 1 now).

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "bun test prefix" (limit 8) and "dot-slash name filter" (limit 6), plus the filing account's reports from the last two days (limit 30).

## Source: Tamdoma/tamdoma-framework#789

# PageSpeed collect takes one lab sample per URL and strategy, so before/after comparisons swing by about 3 s on the same unchanged page and can show a false regression

Source: Tamdoma/tamdoma-framework#789
URL: https://github.com/Tamdoma/tamdoma-framework/issues/789

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

sunaesthetic.com had page speed collected before fixes (run `2026-11-20T10-51-42Z-7f3ccfb8`) and after fixes (run `2026-11-20T12-46-02Z-7cd05a44`). Each run has 66 pages, mobile and desktop lab results. Ranking both with `rank-pagespeed.ts` and comparing gave:

- mobile median LCP 3.96 s -> 5.24 s
- pages rated poor 27 -> 38

That looked like a regression. Several pages whose hero image had shrunk from 46 KB to 4-10 KB moved from about 3.0-3.8 s to 6.6 s. Median FCP was unchanged (1.65 s -> 1.66 s).

Re-testing 3 of those pages directly with the PSI API, twice each, minutes apart and with no site change:

```
1 /treatments/body-contouring/ LCP 3.6
1 /treatments/eyes-jawline-chin/ LCP 3.4
1 /medspa/onda-pro-bellevue/ LCP 3.8
2 /treatments/body-contouring/ LCP 3.6
2 /treatments/eyes-jawline-chin/ LCP 6.4
2 /medspa/onda-pro-bellevue/ LCP 3.5
```

The same page measured 3.4 s and 6.4 s. The "regression" in the collected run was single-sample noise.

## Location

- `integrations/pagespeed/commands/collect.ts:311` (`runPsiSlot`) and `:390-391`: one PSI call per URL per strategy.
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`: bands each single value.

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux.

## Reproduction

Collect page speed twice for the same unchanged site, then compare the per-URL mobile LCP. Seen on this site. Not measured elsewhere.

## Expected behavior

A before/after page speed comparison should not report a regression or an improvement that is within the lab test's run-to-run spread.

## Urgency

It can mislead operator and client reports both ways: a real fix can look like a regression, and noise can look like a win. Earlier client reports in the same project quote single-run medians. Workaround: re-test suspicious pages by hand and report per-page results with a variance caveat.

## Suspected cause

Each URL and strategy gets exactly one Lighthouse lab sample, and PSI lab LCP on mobile varies by several seconds between runs. Nothing in collect or rank records how stable a value is, so a single draw is treated as the page's speed.

- Whose view: agent.
- Files read: `integrations/pagespeed/commands/collect.ts` (call loop), `pagespeed-ranked.json` from both runs. These are the operator repo's vendored copy, not the destination source.
- Not inspected: whether the noise comes from PSI's own infrastructure or from page-side variance such as third-party scripts.
- Related reports: none found. Searched `Tamdoma/tamdoma-framework`, all states, for "pagespeed variance" and "lab variance single run", limit 6.

## Source: Tamdoma/tamdoma-framework#791

# Audit plans recommend a Content-Security-Policy-Report-Only rollout, but the verification re-crawl still reports CSP missing on every URL, so the finding can never clear

Source: Tamdoma/tamdoma-framework#791
URL: https://github.com/Tamdoma/tamdoma-framework/issues/791

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

The 2026-11-20 sunaesthetic.com remediation plan (W3, missing Content-Security-Policy, 197 URLs) said: "Add the policy to `public/_headers` as `Content-Security-Policy-Report-Only` first", and switch to enforcing later. That was applied and is live:

```
content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline' ...
```

The verification re-crawl (`2026-11-20T12-46-02Z-7cd05a44`, `seo-spider resolve`) still lists every URL in `security_missing_contentsecuritypolicy_header.csv`: 247 rows. That is more than the 197 before, because the new AVIF/WebP image variants added URLs. The other four security header exports went from 197 to 0.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `security-header` rows: missing CSP maps to `warning`, `review-needed`.
- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts`, `security` handler. Screaming Frog's missing-CSP export does not count the Report-Only header.

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux.

## Reproduction

Follow a plan's report-only CSP recommendation, deploy, and re-crawl. The CSP finding stays on every URL. Seen once.

## Expected behavior

A verification crawl can tell "no CSP" from "report-only CSP in rollout", so the recommended first step shows as done and only the switch to enforcing stays open.

## Urgency

Every audit that follows its own advice keeps one warning on every URL and looks unfixed, both in the plan and in before/after comparisons. Workaround: explain it by hand in each report.

## Suspected cause

Triage maps the Screaming Frog missing-CSP export straight to the finding. That export only looks for the enforcing `Content-Security-Policy` header, and no rule or ingest step reads the response headers for `Content-Security-Policy-Report-Only`.

- Whose view: agent.
- Files read: the audit's `remediation-plan.md` (W3), both crawls' `raw/security_missing_*` exports, and the live response headers. These are the operator repo's vendored copy, not the destination source.
- Not inspected: whether `security_all.csv` carries the report-only header in any column. This audit's data gaps say it has no header-evidence columns.
- Related reports: #329 (closed, generated `_headers` had no HSTS) and #587 (closed, CSP blocked Formspark). Both are related but different defects. Searched `Tamdoma/tamdoma-framework`, all states, for "report-only CSP missing" and "Content-Security-Policy-Report-Only", limit 6.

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

## Source: Tamdoma/tamdoma-framework#852

# dev-cf-domain-purchase hard-codes auto_renew: true on every registration, but the human gate approves only a first-year spend cap and the purchase log does not record that renewal was requested

Source: Tamdoma/tamdoma-framework#852
URL: https://github.com/Tamdoma/tamdoma-framework/issues/852

Origin repo: MDConsultingNY/gill-aesthetic-institute

Unverified intake.

## Observation

On network `gill-aesthetic-lodi-ca-2026-11` the operator approved caps of 150 USD (network) and 15 USD (account). `per-site-domain-purchase` then registered 10 domains at 11.17 USD each on 2026-11-23. Every registration request carries `auto_renew: true`, so all 10 accounts are set up for a yearly charge. The operator learned this only from the worker's report after the purchase.

- The recorded `purchase_approval` holds `approved_at`, `currency`, `gate_handoff_id`, `max_account_spend`, `max_network_spend` and the sites. Nothing covers renewal.
- `STATUS.html` contains the word "renew" 0 times. `admin-satellite-approve` contains it 0 times.
- In all 10 `purchase_log.json` files `registration_response.auto_renew_requested`, `auto_renew_returned` and `expires_at` are absent, although the log type declares them. No other code in the skill writes `auto_renew_requested`.

## Location

Blueprint `satellite-network-v2`, phases `network-human-gate` and `per-site-domain-purchase`. `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:474`; `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md:11`; `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:162` and `:701`; `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`.

## Reproduction

1. Take a network with `new` domains to `network-human-gate` and approve it with both caps.
2. Run `per-site-domain-purchase`.
3. Read `registration_response` in each `site-N/08-domain/purchase_log.json`, and the recorded approval in the ledger.

Frequency: 10 of 10 sites.

## Expected behavior

The operator knows about a recurring charge when approving the purchase, and the purchase log records the renewal setting requested.

## Urgency

Recurring yearly cost the operator did not explicitly approve, on every account in every network. It also affects decommissioning. No workaround inside the framework. The operator can turn renewal off per account in the Cloudflare dashboard.

## Suspected cause

`purchase-domains.ts` passes a literal `auto_renew: true`. The approval contract models only registration cost, so renewal has no field at the gate or in the written log.

Whose view: agent.

Files read: the files under Location, the ledger approval, all 10 purchase logs. The consumer copy was read, then `purchase-domains.ts`, `admin-satellite-approve/SKILL.md` and `resolve-gate.ts` were searched on this repo's `main` at 093980a491389ecea929508622a8f7195a79c978, with the same result.

Not inspected: Cloudflare's actual renewal setting on the registered domains, and raw API replies for a renewal field. An approval prompt that states renewal somewhere else would disprove it.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "auto renew", "auto_renew domain" and "renewal", limit 4 to 6, plus the account's own reports since 2026-11-16, limit 60.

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

## Source: Tamdoma/tamdoma-framework#893

# The EmDash build links two render-blocking stylesheets on every content page

Source: Tamdoma/tamdoma-framework#893
URL: https://github.com/Tamdoma/tamdoma-framework/issues/893

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Every converted content page linked two stylesheets: the layout plus `app.css` (shared with `404.astro`), and the block CSS behind Sections and the block registry. The static build linked one. On one site that was 43,524 B + 7,292 B.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (no CSS chunking)
- Release c0a508e25.

## Reproduction

Convert a site and look at the `<link rel="stylesheet">` tags of a content page vs the 404 page.

Seen on one consumer site.

## Expected behavior

One site stylesheet per public page, as on the static build.

## Urgency

An extra render-blocking request on every page. The local fix puts every stylesheet reachable from `src/` into one "site" chunk (Vite `manualChunks`). Admin CSS stays separate.

## Suspected cause

Suspected: Vite splits CSS by entry graph. The 404 page has no Sections, so the shared CSS splits in two.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#896

# The fleet watch alert sender is fixed to the CMS sender domain plus the account label

Source: Tamdoma/tamdoma-framework#896
URL: https://github.com/Tamdoma/tamdoma-framework/issues/896

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

watch-install sets the alert sender to `alerts@<senderDomain>` with name `<account label> alerts`. The domain comes from the same env the CMS sender and preflight use. An agency cannot send fleet alerts from its own domain without changing the CMS sender of the sites. One watch serves all sites with one sender.

## Location

- `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts:62`
- Release c0a508e25.

## Reproduction

Not a failure. Install the watch and read the sender of an alert.

## Expected behavior

Not provided.

## Urgency

Low. The local change adds an optional registry `emdash.alert_sender` (name and email), and watch-install halts when that domain has no zone or no Email Sending.

## Suspected cause

No defect. The sender is derived by design. Reported because the local change would otherwise be lost on update.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#953

# Satellite claim-binding scanner splits "$1,800" into 1 and 800, so a correctly formatted sourced price fails claim_binding_missing

Source: Tamdoma/tamdoma-framework#953
URL: https://github.com/Tamdoma/tamdoma-framework/issues/953

Origin repo: MDConsultingNY/modern-medical-aesthetics

Unverified intake.

## Observation

A sourced price printed with a thousands separator fails claim binding. On network
modern-medical-aesthetics-st-petersburg-fl-2026-11, the site-2 chemical peel cost page quotes a WebMD
figure of "$1,800". The scanner read it as the two numbers 1 and 800 and failed `claim_binding_missing`,
so the page had to ship "$1800". It is live that way at https://stpetemedspaanswers.com.

The same scanner also forced "three to four" and "nine to twelve" on the site-1 hub, because a printed
digit 4 matched a dossier figure. The copy review log records both:
.spec/workspaces/seo/logs/writing/write-review-copy/2026-11-26-content-review-modern-medical-aesthetics-st-petersburg-fl-2026-11.md line 112.

## Location

write-satellite-content: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
(claim binding during page assembly, content-review and content-verify).

## Reproduction

1. Give a dossier fact a claim containing a comma-grouped number, for example "$1,800".
2. Write a satellite page that prints "$1,800" with a claim binding to that fact.
3. Assemble the page. It fails `claim_binding_missing`.

Frequency: every number of 1,000 or more printed with a comma.

## Expected behavior

"1,800" and "12,500" parse as one value each, in both dossier claims and page text, so a correctly
formatted sourced figure binds.

## Urgency

Published pages print prices in an unnatural format ("$1800"), or spell numbers out to avoid matches.
Workaround: drop the comma or spell the number out, which changes the sourced wording.

## Suspected cause

Every number scan in content-weaver-contract.ts uses `/\d+(?:\.\d+)?/g`, which stops at a comma:
- line 860, 1047 and 1083: `fact.claim.matchAll(...)` (dossier side)
- line 1143: `reviewText.matchAll(...)`
- line 1177: `printedNumbers(text)` (page side)

So "1,800" yields the tokens "1" and "800" on both sides, and neither binds as 1800. The same lines are
unchanged in tamdomasource/release 5ab08952c1 (2026-12-01), and this file has no local edits (git status clean).
View: agent, from the reporter's log.
Files read: content-weaver-contract.ts (lines 860, 1035–1100, 1140–1190) and finding-records.ts line 36.
Not inspected: assemble-page.ts claim_bindings resolution, and whether a binding can declare a raw value that would bypass the scan.
Related reports: Tamdoma/tamdoma-framework#566 and #554 (claim-binding check over-fires on ranking totals; a
different trigger). Searched "printedNumbers", "claim binding number", "1,800", "thousands comma" and
"dollar amount split" (state all).

## Source: Tamdoma/tamdoma-framework#954

# Lens resolve rejects a whole mockup manifest written before update 5ab08952 when one closed-round entry uses the old applied_text/replaced_text shape

Source: Tamdoma/tamdoma-framework#954
URL: https://github.com/Tamdoma/tamdoma-framework/issues/954

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Operator decision (Rudolf Novak, 2026-12-01)

- On this project, convert the one legacy entry by hand (dispatched through design-create-mockup, since the orchestrator-write hook blocks the manifest) instead of running `resolve.md#pre-upgrade-mockup-recovery`.

## Observation

- After framework update to 5ab08952 (2026-12-01), `dev-lens-connector` resolve could not close any annotation on an existing K-Beauty mockup review.
- `_applied-annotations.json` had 4 rounds. Round 1 entry `2ab2dd46-602d-408f-8678-11c24bcd6750` (`applied_content`) used the single-pair shape `applied_text: "Ann Arbor, MI"`, `replaced_text: "K-Beauty in Ann Arbor, MI"`. It was written by the previous release.
- `parseAppliedAnnotationsManifest` throws `LENS_CLOSURE_PROOF_INVALID` for the whole file on that entry, so round 4 (37 new-format entries written by the current refine) was also unresolvable.
- The documented remedy, `resolve.md#pre-upgrade-mockup-recovery`, rebuilds every round in a separate workspace copy.
- Converting the entry to `replacements: [{"replaced_text": "K-Beauty in Ann Arbor, MI", "applied_text": "Ann Arbor, MI"}]` (no other change) made the parser accept the file. Resolve then closed all 37 round-4 ids with valid proofs.
- The orchestrator could not make that conversion directly. Edit on `_applied-annotations.json` is blocked with `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool`.

## Location

- `integrations/lens/closure-proof.ts` `parseEntry` / `parseReplacements` (mockup `applied_content` claim requires `replacements`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` "Pre-upgrade mockup recovery".
- Workflow: design-create-mockup `mockup-refine`, then dev-lens-connector `resolve`, on a mockup review started before the update.

## Reproduction

1. Have a mockup review whose `_applied-annotations.json` has a closed round containing an `applied_content` entry with `applied_text`/`replaced_text` and no `replacements`.
2. Update the framework to 5ab08952.
3. Run pull and refine for a new round, then resolve.
4. Resolve halts `LENS_CLOSURE_PROOF_INVALID` before reaching the new round.

Frequency: every manifest with one such legacy entry. Seen once.

## Expected behavior

Not provided by the reporter beyond: legacy entries in closed rounds should not block resolving later rounds, or the updater should migrate them.

## Urgency

Blocks resolving any later round on every pre-update mockup review. Workaround: dispatch a skill to rewrite the legacy entry as a one-item `replacements` array. It passes the same present/absent checks because the old pair's text is already in `edit_evidence`.

## Suspected cause

Agent view. The parser validates every entry in every round, and the mockup `applied_content` branch only accepts `replacements`, with no reading for the retired pair. The pair maps 1:1 to one replacement. The `parseReplacements` checks (`applied_text` in `present`, `replaced_text` inside an `absent` literal) held for this entry once converted.

Files read: `integrations/lens/closure-proof.ts` (lines ~244-330), `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`. Not inspected: the updater, or whether other legacy shapes exist. A manifest whose old pair fails the new present/absent checks would disprove the 1:1 mapping in general.

Related reports: Tamdoma/tamdoma-framework#708 (closed; the same entry `2ab2dd46` on the same review, an evidence-path failure whose fix appears to have introduced `replacements`). Searched Tamdoma/tamdoma-framework, all states: "LENS_CLOSURE_PROOF_INVALID", "closure-proof replacements", "single-pair manifest", "pre-upgrade mockup recovery", "applied_content replacements mockup", and my reports since 2026-11-29.

## Source: Tamdoma/tamdoma-framework#955

# technical-seo-audit takes about 5 hours for a 131-page site; 96% is PageSpeed lab sampling run one call at a time

Source: Tamdoma/tamdoma-framework#955
URL: https://github.com/Tamdoma/tamdoma-framework/issues/955

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-01)

1. File one report that holds every finding and proposal from the speed review.
2. Integrate now only the changes that cut time immediately. Integrated in consumer commit `be742d9ba` and ported uncommitted to the framework working tree (`integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md`, `integrations/tests/pagespeed.test.ts`):
   - The PSI lab pass runs six URLs at a time. A URL's mobile and desktop calls stay in turn, never at the same time.
   - The CrUX field pass runs alongside the lab pass instead of after it.

Not in scope: the other proposals below. They are background for a later decision.

## Observation

A `technical-seo-audit` blueprint run on https://buffaloexterminators.com (131 HTML-200 pages, 236 internal URLs, 270 crawled) took about 5 hours of machine and agent time before the analysis phase. The run is `seo/buffaloexterminators-com/crawls/2026-12-01T07-10-18Z-9aa5cd02/`, from crawl handoff `0c029aff`.

Measured time budget:

| Step | Time | Basis |
|---|---|---|
| Preflight dispatch | about 56 s | Agent transcript: 21 s model time over 6 turns, 15 s `seo-spider doctor` plus `pagespeed doctor`, 14 s for a second `seo-spider doctor` |
| Two Sonnet QA agents after preflight (operator's standing QA rule) | 47 s and 83 s, in parallel | `.hook-state.json` timestamps |
| Dispatch, hooks, context injection | under 4 s | Handoff 07:10:04Z, first model request 07:10:07.7Z |
| Screaming Frog pull | 9 min 52 s | 7 s upload, 14 s JVM and Chrome pool boot, 8 min 37 s crawl with 5 Chrome renderers, 20 s save and export, 33 s scp download and manifest |
| Crawl verification | 16 s, 3 model turns | Transcript |
| Schema extraction | 0.3 s | Transcript |
| Analysis directory | 0.2 s | Transcript |
| Crawl-step agent model time | about 35 s over 12 requests | The rest of the agent turn was waiting on commands |
| PageSpeed lab pass, old code | projected 4 h 38 min | 1,310 PSI calls at 12.72 s mean (median 12.66, p90 15.6, max 36.4) from `fetch_time` spacing of 942 attempts. Rounds took 52.9, 55.8, 56.9 and 34.4 min (partial). 0 duplicates, 0 errors, 0 429s |
| PageSpeed field pass, old code | estimated 2-4 min | 264 CrUX calls with a 500 ms pause each |
| Analysis | not run yet. Estimated 4-7 min | Fixture recordings in `kit/fixtures/recordings/*/01-ingest/captures` took 246-435 s on an older skill version |

The collect process used 14 s of CPU in 3 h 20 min, so over 99.9% of the lab time was waiting on Google.

After the integrated change, the same run resumed at 12:14:29 local time and made 186 calls in 6.6 min, about 28 calls per minute against 4.7 before. QA compared the 125 concurrent samples with each slot's earlier samples: median LCP ratio 1.01 (p10 0.96, p90 1.11), with 4.0% of samples over 1.5x, against 1.00 (0.93 / 1.10, 4.4% over 1.5x) for 318 sequential samples. No skew from concurrency. 0 duplicate `fetchTime`, 0 page errors, no retries or 429s in the log.

Also seen in this run:

- The forked agent that ran the crawl step started `pagespeed collect` in the background (C3), said it would wait, and ended its turn. The step was never closed or logged. The declared output window (`DECLARED_OUTPUT_WINDOW_TTL_MS = 3_600_000`, `.claude/hooks/infrastructure/hook-state-tracking.ts:88`) expired at 08:10:07Z, 3.5 h before collect would end. The orchestrator gate now reports `NO_LOG` for the dispatch.
- When that agent was resumed, it started a second `pagespeed collect` on the same run folder while the orchestrator's collect was running. Both write `pagespeed-samples.json.tmp` and rename it, so one crashed with `ENOENT ... rename pagespeed-samples.json.tmp`. No data was lost because the sidecar is written atomically, but nothing stops two collects on one run folder.
- The first crawl attempt (`10e1a871`) failed on VPS DNS and cost a 3 min dispatch plus about 9 h blocked. See #952.

## Location

- Project: Tamdoma framework, seo workspace, blueprint `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (phases seo-spider-preflight, seo-spider-crawl, seo-analysis, seo-review).
- Skill: `.claude/skills/test-audit-technical-seo/` (`subroutines/phases/whole-skill-setup.md`, `subroutines/phases/whole-skill-crawl.md`, `subroutines/validation/spider-findings-ingest.md`, `subroutines/validation/spider-findings-triage.md`, `scripts/ingest-spider-findings.ts`, `scripts/check-ingest-input-completeness.ts`, `scripts/build-page-inventory.ts`, `scripts/map-sitemap-membership.ts`, `scripts/rank-pagespeed.ts`, `SKILL.md`).
- Integrations: `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/shared.ts`, `integrations/seo-spider/shared.ts`, `integrations/seo-spider/profiles/technical-audit-v1.seospiderconfig`.
- Commands: `bun run integration seo-spider pull --url <url> --config technical-audit-v1`, `bun run integration pagespeed collect --site <slug> --run <run-id>`.

## Reproduction

Run the technical-seo-audit blueprint on any site of about 100 pages or more with the old `collect.ts` (before `be742d9ba`). PageSpeed collection takes about 2 × pages × 5 × 12.7 s. Seen once end to end on this site. The agent-turn and window problems happen on every run where collect outlasts the agent turn or the 60 min window.

## Expected behavior

A 131-page audit reaches seo-review in well under an hour with the same findings quality, and the crawl step closes with its log whatever PageSpeed's duration.

## Urgency

Every audit blocks the operator for hours, and the crawl step cannot close cleanly when PageSpeed outlasts the agent turn or the output window. Workaround in place: the concurrency change in `be742d9ba` cuts PageSpeed to about 45 min for this size. The step still has to be closed by a fresh dispatch, which only fills unfinished slots because collect is resumable (`integrations/pagespeed/README.md:25-26`).

## Suspected cause

Main condition: before `be742d9ba`, `labPass` awaited one PSI call at a time inside nested loops over URLs and strategies (`integrations/pagespeed/commands/collect.ts:556-603`, call at `:566`), at about 2% of the published PSI per-minute quota. `fieldPass` ran only after `labPass` (`:750-751`).

Contributing conditions:

1. Every lab slot takes 5 samples whatever their agreement (`collect.ts:590`). In this run, 249-250 of 262 slots had all of the first 3 LCP samples in one Core Web Vitals band, and 261 of 262 for CLS. The 5-sample rule came from #789 (single-sample noise).
2. C3 runs a multi-hour command inside an agent turn (`subroutines/phases/whole-skill-crawl.md:56-60`), so the turn, not the command, decides when the step closes, and the 60 min declared output window can expire first.
3. Analysis waits for PageSpeed, but 30 of 32 ingest handlers read only crawl CSVs. Only the `pagespeed` handler reads PageSpeed data (`scripts/ingest-spider-findings.ts:509-550`), and `check-ingest-input-completeness.ts:17-19` exempts pagespeed from the completeness stop. Nothing gates ingest on a finished collect: it ranks whatever `pagespeed.json` exists (`check-ingest-input-completeness.ts:77-83`), and triage would treat pending slots as info coverage notes (`spider-findings-triage.md:153`).
4. Ingest emits one finding per link row (`ingest-spider-findings.ts:125-132`, `:450-461`). This site has 20,267 inlink rows and 22,269 outlink rows, so `findings.json` holds roughly 45,000-47,000 findings (estimate, about 25-35 MB). Over 90% are healthy 200 links that triage rolls into a count (`spider-findings-triage.md:62-67`). There is no deterministic pre-triage script, so the triage agent writes its own.
5. The approved crawl profile renders every page in headless Chrome (5 processes, `[Chrome] Clearing Pool. [pool=5]` in the crawl log), 8 min 37 s for 131 HTML pages, while `javascript_all.csv` shows 0 of 131 pages with any HTML-versus-rendered difference on this static Astro site. Exact profile values are unreadable: the file is Java-serialized.
6. `pull` downloads `.seospider` and `.dbseospider` with `crawl/` and then deletes them locally (`integrations/seo-spider/shared.ts:612`, `:808-810`, `:825`, `:933-938`), about 20-25 s of the 33 s post-crawl transfer (estimate).
7. `seo-spider doctor` opens 6 SSH and PowerShell sessions in sequence (`integrations/seo-spider/shared.ts:1361-1529`), about 14.7 s per run. It ran 3 times during preflight (twice by the agent, once by a QA agent).
8. `collect` rewrites the whole `pagespeed-samples.json` (up to about 3.4 MB) and `pagespeed.json` (575 KB) after every call (`collect.ts:471-482`, `:597`, `:601`, `:648`, `:658`), about 2,600 to 2,900 full writes per audit (about 2.9 GB written). CPU cost was only 14 s.
9. Analysis re-reads the same inputs: `internal_all.csv` is parsed about six times across scripts, `all_inlinks.csv` (6.2 MB) two or three times, `check-ingest-input-completeness.ts:44` reads whole 6 MB CSVs to get line 1 and is spawned as a child process (`ingest-spider-findings.ts:607`), and `findings.json` is written three times and parsed twice (`ingest-spider-findings.ts:692`, `build-page-inventory.ts:89`, `:158`, `:175`, `:200`, `map-sitemap-membership.ts:93`, `:101`, `:189`, `:457`). Seconds on this site, growing with site size.
10. Setup and crawl phases load all 8 SEO reference libraries (about 44 KB, about 11k tokens) into a 65k-token first prompt although neither reads audit criteria (`SKILL.md:186-215`). `SKILL.md:339-348` runs `inject-context.ts` 10 times, once per page, for about 0.34 s total.
11. Deterministic phases (preflight, crawl) run through a high-effort agent plus two QA agents. Model time is small (35-60 s per phase), so this costs minutes, not hours.

Whose view: agent. Two independent read-only reviews (Gemini 4 Neon High and Claude Fable 5.2 High) reached the same main cause, and two Sonnet QA agents reviewed the integrated change.

Files read: those listed above plus `integrations/pagespeed/README.md`, the crawl agent transcript, `manifest.json`, `crawl_overview.csv`, `javascript_all.csv`, `pagespeed-samples.json`, `pagespeed.json` and `.hook-state.json` for this run.

Not inspected or would disprove: the real PSI and CrUX quota on the key's Google Cloud project (published figures disagree: 25,000 per day and 240 per minute or 400 per 100 s in most sources, 60 per 100 s in one older source; CrUX 150 per minute). The PSI result-cache lifetime for a repeated URL and strategy. Analysis-phase run time on this site. The numeric crawl settings inside `technical-audit-v1` (need the Screaming Frog GUI).

QA notes on the integrated change (low severity, recorded and not changed):

- Q-A: with few URLs, the gap between two samples of one slot shrinks. Old gap was N × 2 calls; new gap is ceil(N/6) × 2 calls. For 2-6 URLs that is about 26 s instead of 52-156 s, which could raise duplicate `fetchTime` results if PSI caches longer than that. Duplicates are still detected and stay uncounted (`collect.ts:581-590`). For 1 URL the gap is unchanged.
- Q-B: after a HoldError in one worker, the other workers still start their URL's remaining strategy call (up to 5 extra calls). All are awaited and recorded.
- Q-C: a hold in one API no longer stops the other, so failure-case files differ from the old code. A bad key or disabled API fails both quickly.
- Q-D: on a 429 each worker runs its own 10/30/60 s retry ladder, so up to 24 calls over about 100 s can be spent before the stop, against 4 before. The stop and resume stay correct.
- Q-E: the `LAB_CONCURRENCY = 6` comment cites the 60 per 100 s figure, which is unverified for this project.

Related reports:

- #789 (open): introduced the 5-sample rule after single-sample noise. Any change to the sample count must keep its reason.
- #931 (closed): a PSI environment shift moved results despite 5 samples. Relevant to sample-count and concurrency risk.
- #952 (closed): doctor has no DNS check and `pull` reports ok on a dead crawl. It caused the failed first crawl here.
- #788 (closed): preflight did not check `PAGESPEED_API_KEY`, which also broke C3 after a full crawl.

Searched Tamdoma/tamdoma-framework: the filing account's reports since 2026-11-29 (state all, limit 30), "pagespeed collect" (state all, limit 8), "PSI concurrent sequential" (state all, limit 5), "seo audit slow" (state all, limit 5). None covers this slowness.

## Proposed, not decided (Ivan Juras, 2026-12-01)

Proposals from the two reviews, ranked by time saved. Times are for this 131-page site. P1 and P4 are already integrated (see the decision above).

### P1. Bounded concurrency in the lab pass (integrated, pool of 6)

- Change: run a round's eligible URLs through a worker pool, with mobile and desktop of one URL in turn.
- Time: 4 h 38 min to about 45 min at 6 workers (35 min at 8, 23 min at 12, 17 min at 16), assuming per-call latency holds, which it did at 6.
- Quality: none seen. QA measured no LCP skew.
- Risks: quota (R1), cached repeats (R2), hidden burst limits (R3), and origin load on small non-CDN sites, where many simultaneous Lighthouse loads could raise TTFB and LCP. Options raised: a `--concurrency` flag (2-4 for fragile origins), halving concurrency on a 429 and recovering slowly, a per-URL in-flight guard (the integrated per-URL task already gives this).

### P2. Stop a slot at 3 samples when they agree

- Change: close a slot after 3 counted samples when all 3 share one LCP band and one CLS band. Otherwise continue to 5. Neon also proposed a boundary guard (keep sampling when the median is within about 15% of 2,500 or 4,000 ms LCP, or about 0.03 of 0.10 or 0.25 CLS) and a spread guard ((high - low) / median <= 0.25).
- Time: 1,310 calls to about 810-820. With P1 at 6 workers, about 28 min.
- Quality: none for the LCP band, because if 3 of 5 values share a band the median of 5 is in that band. Small elsewhere: CLS value, score, TBT, opportunities and the LCP diagnosis come from the median-LCP sample of 3 instead of 5 (`shared.ts:351-361`), and the reported low/high spread narrows. One sample is not enough: it gave a different LCP band from the median of 3 in 5 of 262 slots (spikes up to +6.6 s). Median of 3 against median of 4 flipped the LCP band in 1 of 161 slots (mobile `/contact`, values 2112, 3320, 10670, 2112).
- Risks: the band thresholds live in the skill (`data/cwv-thresholds.yaml`, `scripts/rank-pagespeed.ts:42-46`), not the integration. Late rounds would hold few slots and finish quickly, so cached repeats (R2) become likely unless a minimum gap per slot is kept. Must keep the reason for #789.
- Simpler option: cap every slot at 3 (786 calls) with a small loss on about 5% of slots.

### P3. Take PageSpeed off the agent turn and off the critical path

- Change: C3 starts `pagespeed collect` detached and the crawl step closes at once, recording that collection is running. Analysis starts on crawl data in parallel. Ingest refuses PageSpeed data until the collect run has ended (`pagespeed.json` records it in `collected`, `collect.ts:755`, or `processed === true`). After it ends, rerun ingest and triage only the `pagespeed` category. Finding order stays stable because collect seeds every slot as pending at start (`collect.ts:720-731`, `:746`) and the handler emits one finding per slot (`ingest-spider-findings.ts:532-548`).
- Alternative: a deterministic crawl runner script for C1 to C4 that fails fast on 0 HTML-200 rows and runs C2a, C4 and C3 in parallel, so the agent runs one command and arms a monitor instead of ending its turn. Or extend or heartbeat the output window.
- Time: removes the stuck-step and window-expiry failure. Saves the smaller of PageSpeed time and analysis time.
- Quality: none, provided the gate exists. Without the gate a plan could be built on partial samples.
- Risks: the remediation plan is written in two passes, and the second must only add the speed section.

### P4. Field pass alongside the lab pass (integrated)

- Also proposed: query the 2 origin slots first and, when an origin has no CrUX record for a form factor, mark that form factor's URL slots on that exact origin `no_data` without 131 calls each (verify on a live site first, or gate behind a flag). Replace the 500 ms serial pause with a token bucket at about 140 per minute and 3-4 in flight. Do not switch to PSI `loadingExperience`, because it lacks the collection period that `FieldSlotMeasured` requires (`shared.ts:61-65`). There is no CrUX batch endpoint that saves quota.
- Seen here: all 262 URL slots and both origin slots were `no_data`, which is normal for a small site.

### P5. Script the mechanical triage rows

- Change: a `precompute-triage.ts` reads `findings.json` once, applies the rule rows that need no judgment (healthy-inventory collapse including the about 42,500 link rows, AMP and orphan merges, 3xx pairs, `crawl_budget_impact`, PageSpeed band to severity, for example `spider-findings-triage.md:90`, `:98`, `:106`, `:114`, `:137`, `:142`, `:151-153`, `:157`, `:162`), and writes a compact summary (about 50-150 KB) with the 131 pages' raw titles, H1s and meta descriptions. The agent judges the rest and writes the plan. `findings.json` stays unchanged.
- Time: estimated 2-5 min saved. Unknown until analysis is timed on this site.
- Quality: none if the script covers only rows with no judgment words. Real if it absorbs rows such as "obvious" or "intent is unclear".
- Risks: rule table and script drift. The ingest registry drift check (`ingest-spider-findings.ts:628-640`) could be copied, plus tests against the recorded fixtures.

### P6. Catch a dead crawl before and after it runs

- Change: a doctor step that resolves and fetches the target from the VPS, and `pull` failing when the crawl has no 2xx HTML row. See #952 (closed) for whether this already landed.
- Time: none on a healthy run. Prevents the 3 min failed dispatch and long block seen here.

### P7. Static-site crawl profile or render tuning

- 7a: a second approved profile (for example `technical-audit-static-v1`, text-only) used only when the site is known static or a 3-URL probe shows no rendered-HTML differences. Crawl 8 min 37 s to an estimated 1-2 min. Real quality loss if used on a client-rendered site (missed titles, H1s, canonicals, JSON-LD, links, JS errors). Text-only runs would lack rendered columns in `javascript_all.csv`, so ingest and the completeness check must handle them. A new profile needs an approved digest (`integrations/seo-spider/docs/spider-config.md`).
- 7b: keep rendering but tune AJAX timeout, threads and Chrome pool on the VPS. Estimated 3-5 min. Needs the GUI to read current values.

### P8. Collect persistence

- Append each attempt to an NDJSON sidecar and flush `pagespeed.json` every 10-15 s and on exit, instead of two full pretty-printed rewrites per call. Saves an estimated 30-90 s and the write volume. Resume must replay the NDJSON tail. Not needed for P1 inside one process, because writes between awaits are synchronous.
- Add a lock or per-process temp name so two collects on one run folder cannot clash (seen in this run).

### P9. Smaller items

- Stop downloading `.seospider` and `.dbseospider` (move `--save-crawl` output out of `crawl/`, or zip only the CSVs on the VPS). About 20-25 s.
- Run all doctor checks in one SSH and PowerShell session returning JSON, plus the DNS check from P6. 14.7 s to an estimated 2-3 s per run.
- Ingest: read only the CSV header in the completeness check, import it instead of spawning it, cache parsed CSVs, and pass the in-memory document to `buildPageInventory` and `mapSitemapMembership` so `findings.json` is written once. Seconds now, more on large sites.
- Load no SEO reference libraries in the setup and crawl phases (`SKILL.md:186-215`). About 11k tokens per launch.
- Replace the two LLM QA agents on purely mechanical phases with a verification script, keeping LLM QA for analysis (this is the operator's standing rule, so the operator decides).

### Combined estimate

P1 to P5 bring the audit from about 5 hours to about 25-30 minutes. Adding P7a on static sites gives about 17-25 minutes.

### Risks

- R1 quota: a 429 is retried after 10, 30 and 60 s (`collect.ts:34`, `:145-151`), then the lab pass stops and marks open slots `quota_exhausted` (`:567-570`). The run stays resumable.
- R2 cached repeats: PSI can return a cached result for a repeated URL and strategy. The code closes a slot after 2 repeats (`collect.ts:581-590`). This run had 0 repeats in about 1,290 attempts. Cache lifetime is unverified.
- R3 burst limits: Google may return 500s under burst load inside quota. Retried, then recorded as `api_error`, which a rerun fills.
- R4 lab noise comes from Google's machines and throttling, not the call pattern. Lighthouse's variability doc says the median of 5 runs is about twice as stable as 1.
- R5 partial data in a plan if P3 lands without its gate.
- R6 daily quota: 1,310 calls is about 5% of 25,000. A 2,000-page site at 5 samples needs 20,000 calls, where P2 matters for quota too.

### Open questions

1. What are the real PSI and CrUX per-minute and per-day limits on the key's project (Cloud Console, Quotas)?
2. Does per-call latency stay near 12.7 s at 8, 12 and 16 workers?
3. How long does PSI cache a result for one URL and strategy?
4. How long does analysis take on this site, and how big is `findings.json`?
5. Is JavaScript rendering needed for static sites, and what are the crawl speed settings in `technical-audit-v1`?
6. For P2: adaptive stop with guards, or a flat cap of 3?
7. Which sites are typical: CDN-backed static sites, or uncached shared hosting? This sets the default concurrency.

Sources for quota and variance figures: https://unlighthouse.dev/learn-lighthouse/pagespeed-insights-api/rate-limits, https://groups.google.com/g/pagespeed-insights-discuss/c/dB7hWmGAGsw, https://groups.google.com/a/chromium.org/g/chrome-ux-report/c/JNTwYPJiS2g, https://developer.chrome.com/docs/crux/api, https://github.com/GoogleChrome/lighthouse/blob/master/docs/variability.md

## Source: Tamdoma/tamdoma-framework#956

# framework:update stops on 90 local edits in Stopsol even where the release already fixed the same problem another way

Source: Tamdoma/tamdoma-framework#956
URL: https://github.com/Tamdoma/tamdoma-framework/issues/956

Origin repo: Tamdoma/stopsol

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-01)

- `framework:update` has to allow for a local edit that the release already fixed in a different way. A local edit like that must not stop the update.

## Observation

Running `bun run framework:update` in Stopsol (default ref `tamdomasource/release`, release `a0818c8a3`, installed release `dbfc9b7db72852a9f1d65367c8cdbc4dae9a54e9`) went through two stops, in this order.

### Stop 1: exit 1, `consumer-path`, nothing written

```
refusal: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/schema-recommendations.md consumer-path
... (10 schema-conformance fixtures: dangling-id, double-jsonld, ecommerce, local, malformed-jsonld, missing-entity, missing-id, national, residual-token, wrong-scope)
refusal: .claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-no-eyebrow/fixture.json consumer-path
error: script "framework:update" exited with code 1
```

- Each refusal line printed twice, and the output gave no next step.
- Stopsol had created these 11 paths locally in commits `d7488c340` / `c96e6bf98` (multi-scope-conformance work). The installed release had `schema-recommendations.json` at those paths, not `.md`. The new release ships the same `.md` paths with different content (for example, the release adds about 36 lines to `local/schema-recommendations.md`).
- `--overwrite` does not clear `consumer-path` (`planUpdate` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` pushes the refusal before any equality test, and only `localEdits` respond to `--overwrite`).
- Workaround used: `git rm` on the 11 paths, commit `4514ff1fb`, then rerun.

### Stop 2: exit 2, 90 local edits

```
<90 framework-owned paths>
Run /seed-issue with the diff, then rerun with --overwrite
```

The paths again printed twice (180 lines for 90 unique paths). Diff from the installed release to HEAD for those paths: 90 files, +699 / -279.

How the edits got there:
- The previous update commit `7dd49a22f` ("framework: update to release dbfc9b7...", 2026-10-04) matched the release exactly. `git diff dbfc9b7 7dd49a22f -- <90 paths>` is empty.
- Every one of the 90 edits came from two later commits in Stopsol, both titled "add issues": `273f342af` (2026-10-05, 10 of the paths) and `2564e34e7` (2026-10-19, 82 of the paths). Those commits mixed project data (`seo/...`, `website/.page-bindings.json`) with framework fixes made during client work. Some of these fixes were reported upstream at the time (for example #129). Others were not.

Paths by area: `dev-build-astro` 27, `hooks/tests` 12, `_shared` 9, `design-create-compositions` 6, `test-audit-design-impeccable` 5, `dev-lens-connector` 5, `design-create-mockup` 5, `hooks/infrastructure` 5, `design-create-components` 3, `hooks/validation` 3, `integrations/lens` 2, and one each in the website and landing-pages blueprints, `workflow/scripts/advance-phase.ts`, `dev-extract-batch`, `dev-cf-workers-deploy`, `design-shape-extraction-batch`, `settings.json` and `hooks/posttool`.

### Compared with the new release

An agent-made comparison grouped the 90 paths into fixes and checked each against `tamdomasource/release` by targeted `git grep`. This is unverified and mostly medium confidence.

**Already in the release, done another way:**
- L26 Lens `.mp4`. Local adds `.mp4` to `LENS_MOCKUP_EXTENSIONS` in `integrations/lens/shared.ts:574-577` and the README. The release instead has `LENS_MOCKUP_CONTENT_TYPES` in `integrations/lens/mockup-types.ts:19` with `'.mp4': 'video/mp4'` (from #129).
- L27 `dev-cf-workers-deploy` `review-deploy` route (release SKILL.md:176-177).
- L19 `dev-build-astro` `offer-data-extraction-prep` route key (release SKILL.md:266, content not compared).
- L20 `component-build` route key (release SKILL.md:276). The local "Scope: component-build" section in `whole-skill-default.md` is absent from the release.
- L14 `render-paragraph-coverage` `dist_root` (release handoff.ts:58).
- L17 `dev-extract-batch` `[spec_path, context_paths]` (release SKILL.md:20-21). The other compute-batch-assignments files were not checked.
- L6 `skill-completion.ts` resolving `log_path` through `resolveRepoPathField` (release :23, :391). Local also resolves `deliverable_dir`, which was not confirmed upstream.
- L11 video poster/source in image-slot coverage (release INDEX.md:25 plus video fixtures). Code was not compared.

**Not found in the release:**
- L9 `batch-lane.ts` `review_only` / sync / status regex.
- L16 design-components prep/execute/finalize phase split in `local-business-website.md` and the `shape-manifests` step.
- L18 composition rules: CTA present instead of CTA terminal, `merged_sources` accepted, `CTA_MISSING` fixtures.
- L21 `propsSupplyRequiredFields` in `section-contract.js` and `readFencedJsonBlocks` in `verify-schema-conformance.js`.
- L23 `test-audit-design-impeccable` `chosen_variant_path` and `review-variants.mjs --only`.
- L24 `advance-phase.ts` `logHasResidueCoverage` exemption.
- L25 `design-create-mockup` `bundle-photos` step.
- L1 browser-core repo-relative entrypoint.
- L5 hook-state `active_skill` regex.

**Same area, different behavior (needs judgment):**
- L2 `browser-path-policy.ts` `appliesTo.tools` (local `[]`, release `['Skill','Agent']`).
- L7 `validate-log-route.ts` patterns (local anchors on `/[^/]+\.md$`, release has no `.md` anchor).
- L22 `verify-sitemap.js` `index.html` handling.

**Not compared:** L3 deliverable path extraction, L4 phase match on `repairs_with`, L8 spec-path workspace gates, L10 hero `required_fields` dropping `eyebrow`, L12 paragraph normalizer, L13 motion vocabulary script filter, L15 media-asset-preparation `.mp4` WARN instead of HALT.

So the stop list mixes three kinds of local edit: ones the release already covers, ones it lacks, and ones that conflict. The updater gives them all the same treatment, so the operator has to sort 90 files by hand before running `--overwrite`.

## Location

Project Tamdoma/stopsol, `bun run framework:update` → `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planUpdate`, `printRefusalsAndExit`, local-edit stop and `SEED_LINE`). Skill: `admin-factory-update`.

## Reproduction

1. In a consumer, edit framework-owned files after an update and commit them.
2. Let upstream fix the same problems another way in a later release.
3. Run `bun run framework:update`.

Seen once in Stopsol on 2026-12-01. Any consumer that fixes framework code locally would hit it.

## Expected behavior

The update should not stop on a local edit that the release already fixed another way. Only edits the release does not cover should block or need `--overwrite`.

## Urgency

It blocks Stopsol's framework update. The workaround is to sort 90 files by hand, or run `--overwrite`, which also throws away local fixes the release still lacks (L9, L16, L18, L21, L23-L25). Every consumer that patches framework code locally between updates gets the same stop.

## Suspected cause

- Main: the updater decides "local edit" purely by blob comparison (HEAD vs installed). It has no notion that the release resolved the same problem differently, so a superseded fix and a missing fix look the same.
- Contributing: framework fixes made in Stopsol were committed inside unrelated "add issues" commits, and only some were seeded upstream, so neither side can tell which local edits are already handled.
- Contributing: `consumer-path` refusals can't be cleared with `--overwrite`, give no next step, and print each line twice.
- Whose view: agent, with the operator decision above.
- Files read: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (local copy in Stopsol, installed from release `dbfc9b7`, so not necessarily the current source), `.claude/skills/admin-factory-update/SKILL.md`, `git diff dbfc9b7..HEAD` for the 90 paths, targeted `git grep` on `tamdomasource/release`.
- Not inspected: whether the release's own updater (`a0818c8a3`) behaves differently from the installed copy, and the full bodies of release files for the "not compared" groups. Grouping and upstream status come from one agent pass and should be spot-checked.
- Related reports: #932 (closed, the same `consumer-path` exit 1 with no way out via `--overwrite`, seen again here), #799 (closed, a local consumer edit blocking `framework:update`), #129 (closed, the Lens `.mp4` fix that shows a local edit superseded upstream). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-29 (limit 30), "framework update local edit" (limit 8), "LENS_MOCKUP_EXTENSIONS mp4" (limit 5).

## Agent findings

- 2026-12-01 pull at 2026-12-01T12:46:38Z; `akrogon status --reports` printed these 20 as `none` (16 naming ended charts, #953-#956 new).
- Decision sections counted (author admin or write, no body edits, read 2026-12-01): #795 #809 #810 #811 #955 #956 (ivanjuras, admin), #954 (CastrumS, write).

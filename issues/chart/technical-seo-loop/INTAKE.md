# Intake: technical-seo-loop

## Scope

The technical SEO fix and audit loop: named meta rows change without regenerating the plan (#938, operator decision), the fix flow's finalize log and handoff paths resolve, added schema nodes are checked for required properties, and LCP diagnosis and before/after comparison measure the site rather than PSI noise.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#926
- GitHub: Tamdoma/tamdoma-framework#928
- GitHub: Tamdoma/tamdoma-framework#929
- GitHub: Tamdoma/tamdoma-framework#930
- GitHub: Tamdoma/tamdoma-framework#931
- GitHub: Tamdoma/tamdoma-framework#938
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#926

# technical-seo-fix consumption-finalize (skill: manual) has no writable log: orchestrator-write blocks every workspace logs/ path whose skill name is not a registered skill

Source: Tamdoma/tamdoma-framework#926
URL: https://github.com/Tamdoma/tamdoma-framework/issues/926

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On release `c0a508e`, the `website/technical-seo-fix` blueprint for sanaramedicine.com reached `consumption-finalize` after `verify-applied-fixes` passed. The phase is `skill: manual`, `actor: system`, `checkpoint: true`, and its intent says to "Record the consumption outcome in the workspace run state and logs only after verification PASS".

The main session tried to write the finalize log with the Write tool and was refused:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=.../.spec/workspaces/website/logs/manual/technical-seo-fix-finalize.md type=log windows=none caller=main owning_route=none
```

No skill runs this phase, so no Skill lane opens an output window for it. The outcome was written to `.spec/workspaces/website/user/technical-seo-fix/sanaramedicine-com/consumption.md` instead, which is not a log path. The checkpoint was approved and the blueprint completed with no finalize log.

## Location

Blueprint `.claude/workspaces/website/blueprints/technical-seo-fix.md`, phase `consumption-finalize` (frontmatter lines 31-35, intent lines 117-120). Write guard `.claude/hooks/validation/validate-orchestrator-work.ts:257-271` (`decideSkillOutputPath`, logs branch).

## Reproduction

1. Run `website/technical-seo-fix` through `verify-applied-fixes` PASS.
2. At `consumption-finalize`, write any log under `.spec/workspaces/<ws>/logs/` from the main session.
3. The guard refuses it.

Seen once. The exact log path was chosen by the agent, because the blueprint names none.

## Expected behavior

Not provided. The phase intent asks for a log record, so either a supported log path for this manual phase or intent text that does not ask for one.

## Urgency

The consumption outcome has no log record, only a file under `user/`. Any reader that looks for the finalize log in `logs/` finds nothing. Workaround: write the outcome under `.spec/workspaces/<ws>/user/...`.

## Suspected cause

The logs branch of `decideSkillOutputPath` allows a write only when `parseCanonicalLogPath` yields a skill name that `exactSkillLookup` finds as a registered skill with a matching category and output type. `manual` is not a registered skill, so no log path exists for any `skill: manual` phase. The blueprint intent still asks this manual phase for a log. Related: #661 changed main-session writes and, per its delivery note, removed the promotion.yaml consumer append from this phase, but the "and logs" wording remained.

Whose view: agent.
Files read: `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `.claude/hooks/validation/validate-orchestrator-work.ts` (installed framework copy in the consumer project, synced from release `c0a508e`).
Not inspected: `parseCanonicalLogPath` and `exactSkillLookup` bodies, and whether other manual phases declare logs.
Related reports: Tamdoma/tamdoma-framework#661 (closed, main-session writes for declared deliverables, removed the consumer append from this phase), Tamdoma/tamdoma-framework#693 (closed, the consumer record write from the same phase was blocked). Searched Tamdoma/tamdoma-framework, all states: "manual phase log" (limit 8), "parseCanonicalLogPath" (limit 5), "consumption-finalize" (limit 5), and own reports from the last two days.

## Source: Tamdoma/tamdoma-framework#928

# technical-seo-fix verify passed a new Physician JSON-LD node that Google rejects for a missing address: remediation-coverage checks only that the @type string is present

Source: Tamdoma/tamdoma-framework#928
URL: https://github.com/Tamdoma/tamdoma-framework/issues/928

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On release `c0a508e`, the `technical-seo-audit` pack for sanaramedicine.com (finding I1) recommended adding a `Physician` entity on `/team/dr-ruby-gill/`. The `technical-seo-fix` execution plan entry P3 specified a `Physician` node with `@id`, name, job title, `worksFor` and `url`, with the proof "built `/team/dr-ruby-gill/index.html` holds a JSON-LD block with `"@type":"Physician"`".

`verify-applied-fixes` (test-verify, remediation route) passed and the fix was deployed. The verification re-crawl (`seo-spider resolve`, SF 24.3) then reported one structured-data error on the live page:

```
"https://sanaramedicine.com/team/dr-ruby-gill/","Physician","JSON-LD","Error","Google Local Business Listing", address required for Physician
```

`Physician` is a `MedicalBusiness`/`LocalBusiness` subtype, so Google's Local Business check requires `address`. A later crawl also flagged `telephone` as recommended. Both were fixed by hand in a second deploy. The error count went to 0 only after that.

## Location

- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` (INTEGRITY CHECK, lines 52-67)
- `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` (line 205 lists `Physician` under `MedicalBusiness`, with no required-property list for subtypes)
- Blueprint `website/technical-seo-fix`, phases `review-and-plan` and `verify-applied-fixes`

## Reproduction

1. Run an audit whose remediation recommends a `Physician` (or other LocalBusiness subtype) entity.
2. Plan the fix with only identity fields and a proof that the `@type` string is present.
3. Verify passes. The re-crawl reports a Google Local Business error.

Seen once.

## Expected behavior

Not provided. A schema node added by the fix flow should not first be found invalid by the re-crawl after deploy.

## Urgency

A rich-result error shipped to production and needed a second fix-and-deploy cycle. Workaround: run the verification re-crawl and fix what it reports.

## Suspected cause

The remediation verify checks that expected content strings are present in the rendered HTML. It has no step that validates added JSON-LD against required properties. The plan's proof was a `@type` string match, so it passed. The schema guide says to use LocalBusiness subtypes but gives no required properties for them, so neither the audit recommendation nor the plan named `address` for `Physician`. The site-wide `MedicalClinic` node built in the same fix had an address and passed.

Whose view: agent.
Files read: `remediation-coverage.md`, `schema-structured-data-guide.md`, the pack's `remediation-plan.md` (I1), the consumer's `execution-plan.md` (P3), SF `structured_data_error_report.csv` from two re-crawls. These are installed framework copies in the consumer project, release `c0a508e`.
Not inspected: whether `test-audit-technical-seo` has a schema-validation script that verify could reuse.
Related reports: Tamdoma/tamdoma-framework#682 (open, schema-value flags miss off-domain and placeholder values, a different check). Searched Tamdoma/tamdoma-framework, all states: "Physician address" (limit 5), "structured data required properties" (limit 5), "remediation-coverage schema" (limit 6), "JSON-LD validation verify" (limit 6), "rich result error" (limit 6), and own reports from the last two days.

## Source: Tamdoma/tamdoma-framework#929

# Technical SEO audit attributed poor mobile LCP to hero images only and named a hero component the slow pages do not render, while head-loaded GTM (the #786 cause) went unreported on an existing site

Source: Tamdoma/tamdoma-framework#929
URL: https://github.com/Tamdoma/tamdoma-framework/issues/929

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

On release `c0a508e`, the `technical-seo-audit` pack for sanaramedicine.com reported finding E2: 21 of 28 pages had poor mobile lab LCP (4.2 to 8.2 s). The remediation said the cause was full-size hero images, and that "the LCP `<img>` in `website/src/components/heroes-banners/HeroImage.astro:20` has no `srcset`...". It also noted that Lighthouse flagged `unused-javascript` (up to 1,200 ms) on all 21 pages, but made no finding or fix from it.

What the fix flow then found:

1. `HeroImage.astro` renders only on `/`, which already passed. The 21 slow pages use `SectionHeroCenteredImage.astro` and `SectionHeroMinimalImage.astro`. The pagespeed LCP element snippets point to those pages' hero `<img>`.
2. After responsive hero images shipped, poor pages fell from 21 to 8, then rose to 13 on the next run with no relevant change. The 5 lab samples per page split into two groups, about 2.3 to 3.5 s and about 6.5 to 7.8 s. On `/services/hormone-optimization/` the three slow samples each carried `unused-javascript` ~1,050-1,200 ms, and the two fast samples carried none.
3. A local Lighthouse network list showed `gtm.js` (162 KB) and `gtag/js` (178 KB) loading from a GTM snippet in `<head>`. Inserting `gtm.js` after the window `load` event brought poor pages to 3 and median mobile LCP to 3.0 s, with GA4 collect requests still sent.

This site's GTM snippet predates the `deferred-gtm-start` fix for #786, which changed only the `dev-build-astro` GTM subroutine for new builds.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (lines 151-153, `pagespeed` rows)
- Pack remediation for finding E2
- `integrations/pagespeed` output (`pagespeed.json` keeps the median-LCP sample, and `pagespeed-samples.json` keeps every attempt)

## Reproduction

1. Audit an existing Astro site whose `BaseLayout` loads GTM in `<head>` and whose inner pages use a different hero component from `/`.
2. Read the E2 remediation.

Seen once on this site. #786 reports the same GTM effect on two other sites.

## Expected behavior

Not provided.

## Urgency

The audit's plan fixed one of two causes and pointed at the wrong file. Reaching the real result took three extra deploy and re-test cycles (about 1 hour of PSI collection each) and a local Lighthouse run. Existing sites built before #786 keep the head-loaded GTM unless something reports it.

## Suspected cause

The `pagespeed` triage rows band the metrics and leave the diagnosis to the agent. Nothing asks the agent to (a) map the LCP element from `lcp_diagnosis` to the component that renders it on the failing pages, or (b) read the per-attempt spread in `pagespeed-samples.json` and the opportunity URLs before naming a cause. The median sample hides a two-group split. The #786 fix covers new builds only, so the audit is the only place an existing site's head-loaded GTM would be caught.

Whose view: agent.
Files read: `spider-findings-triage.md`, `dev-build-astro/subroutines/analytics/gtm.md` (lines 152-182), the pack's `remediation-plan.md` (E2), four runs' `pagespeed.json` and `pagespeed-samples.json`, a local Lighthouse 12 JSON. These are installed framework copies in the consumer project, release `c0a508e`.
Not inspected: `scripts/rank-pagespeed.ts`, and whether `pagespeed-samples.json` keeps per-attempt opportunity URLs (only ids and savings were read).
Related reports: Tamdoma/tamdoma-framework#786 (closed, head GTM in dev-build-astro, fixed for new builds only), Tamdoma/tamdoma-framework#789 (open, single-sample swings in collect, a related variance report), Tamdoma/tamdoma-framework#679 (closed, LCP element now kept). Searched Tamdoma/tamdoma-framework, all states: "pagespeed LCP" (limit 5), "unused-javascript" (limit 6), "pagespeed samples spread" (limit 6), "LCP remediation component" (limit 6), "HeroImage" (limit 5), and own reports from the last two days.

## Source: Tamdoma/tamdoma-framework#930

# handoff-resolver returns MISSING deliverable_dir for the seo/technical-seo-audit crawl and analysis phases, so the orchestrator hand-picks the path every run

Source: Tamdoma/tamdoma-framework#930
URL: https://github.com/Tamdoma/tamdoma-framework/issues/930

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

On two runs of the `seo/technical-seo-audit` blueprint (2026-11-24 and 2026-11-25), drafting the handoff for the `seo-spider-crawl` and `seo-analysis` phases returned `status: MISSING`:

```
bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint seo/technical-seo-audit --phase seo-analysis --workspace seo --overlay <file>
```

```json
"missing_fields": [
  { "key": "deliverable_dir", "status": "MISSING", "source": "skill_manifest", "verification_required": true, "producer_skill": null },
  { "key": "outputs.deliverable_dir", "status": "MISSING", "source": "handoff_contract", "verification_required": false }
]
```

The orchestrator had to choose the path and pass it in the overlay each time. The values picked by hand were `seo/` on the crawl phase and `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site_slug>/` on analysis. The analysis output then ended up promoted to `.spec/shared/deliverables/seo/technical-seo-audit/<site_slug>/`.

## Location

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (phases `seo-spider-crawl`, `seo-analysis`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` around line 1225-1243 (output-key check)
- `.claude/skills/test-audit-technical-seo/SKILL.md` line 26 (`technical_seo_audit_pack` "written to the blueprint deliverable_dir")

Framework release `83337098519237724d2114872a1cd7d8821bd3ed`. Linux.

## Reproduction

1. Activate the `seo` workspace and enter `seo/technical-seo-audit`.
2. Approve preflight, then draft the crawl or analysis handoff with an overlay that has no `deliverable_dir`.
3. The resolver returns MISSING for `deliverable_dir` and `outputs.deliverable_dir`.

Seen on every crawl and analysis dispatch in two runs on this project.

## Expected behavior

Not provided. The resolver fills `outputs.log_path` from the registry when the overlay omits it. No equivalent source exists for `deliverable_dir` here.

## Urgency

Low to medium. Each run needs a hand-chosen directory. Different operators can pick different paths for the same pack, and the choice affects where the analysis writes and what gets promoted. Workaround: pass `inputs.deliverable_dir` and `outputs.deliverable_dir` in the overlay.

## Suspected cause

Agent's view. The resolver builds `outputs.log_path` itself (`skillLogPath`) but only reports `deliverable_dir` as missing with a `provide_output` next step. The blueprint declares `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/` but no deliverable path per phase. The skill's `technical_seo_audit_pack` entry names "the blueprint deliverable_dir" yet has no `output_path_pattern`, unlike its `existing-url-inventory` entry. So no declared source exists for the value the resolver requires.

Files read: the blueprint frontmatter, `SKILL.md` lines 1-60, `handoff-resolver.ts` lines 1215-1250, `subroutines/validation/spider-findings-ingest.md` line 245. Read from this project's installed framework copy, not the upstream source tree.

Not inspected: how `getRequiredOutputKeys` decides `deliverable_dir` is required for these routes, and whether another blueprint supplies the value through a binding.

Related reports: Tamdoma/tamdoma-framework#541 (closed; stale promoted copy vs new workspace output, a neighbouring promotion problem), #181 (closed; leading-slash deliverable_dir paths). Searched Tamdoma/tamdoma-framework, all states: "deliverable_dir handoff_contract", "provide_output deliverable_dir", "seo-analysis deliverable_dir", "resolver MISSING deliverable_dir", limit 5-8 each.

## Source: Tamdoma/tamdoma-framework#931

# Follow-up technical SEO audit reported a mobile LCP regression from the fixes (poor pages 3 to 64) that a same-time PageSpeed test of the pre-fix build showed was a PSI environment shift, despite 5 samples per URL

Source: Tamdoma/tamdoma-framework#931
URL: https://github.com/Tamdoma/tamdoma-framework/issues/931

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

The follow-up `seo/technical-seo-audit` run for newbeautycompany.com (crawl `2026-11-25T11-16-07Z-3afc6515`, analysis given `prior_audit_path` to the 2026-11-24 pack) put this at the top of `remediation-plan.md` (E3): "Mobile LCP got much worse. 64 mobile lab results are now poor (over 4 s), up from 3 ... This is the one regression and the top priority." It pointed at the fix commit (EP10) as the likely cause.

Both runs used 5 PSI lab samples per URL and strategy. The shift was large and consistent:

| | 2026-11-24 run (20:39-03:30 UTC) | 2026-11-25 run (11:28-17:41 UTC) |
|---|---|---|
| Lab samples with simulated FCP > 2.5 s | 2 of 825 | 310 of 679 |
| Mobile LCP poor (median per URL) | 3 | 64 |

Follow-up checks:

1. The same page on the same build returned PSI scores from 0.42 to 0.9. Slow runs all had `observedFirstContentfulPaint` after `observedLoad` (e.g. paint 1312 ms, load 392 ms), fast runs painted first (256 ms, load 336 ms).
2. A reference site with almost no JavaScript (astro.build) showed the same late first paint on PSI the same evening (paint 2290-2326 ms, load 450-740 ms) and kept a 0.98 score only because nothing heavy ran before the paint.
3. The audit's suggested check (local Lighthouse on `fa09da82c` vs HEAD) did not reproduce the slow mode on a fast local machine, so it could not decide the question.
4. The pre-fix build (`fa09da82c`) and the fixed build were deployed to two throwaway workers.dev Workers and tested by PSI at the same time, 8 pages x 4 runs each: pre-fix 17 of 29 runs with LCP over 4 s, average score 0.68, median LCP 11.4 s; fixed 17 of 32, 0.72, 4.1 s. The fixes had not caused the regression.

## Location

- `seo/technical-seo-audit` `seo-analysis` phase (`test-audit-technical-seo`, route analysis) with a `prior_audit_path` comparison
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`
- `integrations/pagespeed/commands/collect.ts`

Framework release `83337098519237724d2114872a1cd7d8821bd3ed`. Linux.

## Reproduction

Run a technical SEO audit, apply fixes, and run a follow-up audit on another day with `prior_audit_path` set. Compare mobile lab LCP between the two packs. Seen once on this site. How often PSI's test environment shifts like this is not known.

## Expected behavior

Not provided.

## Urgency

Medium. The finding was an error at the top of the report and named the fix commit as the probable cause. Without the side-by-side test, the operator would have undone working fixes or told the client the fixes made the site slower. Settling it took about two hours of manual PSI runs and two temporary Worker deploys. Workaround: deploy the prior build to a temporary URL and test both builds with PSI at the same time, plus a reference site.

## Suspected cause

Agent's view. Comparing lab runs from two different days measures the site and PSI's test environment together. Taking 5 samples per URL (the approach in #789) reduces noise within a run, but it does not cover a shift between runs, so a before/after delta has no control. Contributing: the analysis states the regression as a fact and names the fix commit, while its own data shows the change on every page type and in every hour, which fits an environment-wide change as well as a site change.

Files read: `.spec/shared/deliverables/seo/technical-seo-audit/newbeautycompany-com/remediation-plan.md` (E3 section, lines 31 and 112-129), the two runs' `pagespeed.json` and `pagespeed-samples.json`, and `collect.ts` sample handling (lines 405-467). Read from this project's installed framework copy.

Not inspected: how the analysis subroutine turns the `prior_audit_path` comparison into severity. Not measured: how often PSI shifts between days, or whether a reference-URL control would have flagged it here.

Related reports: Tamdoma/tamdoma-framework#789 (open; single-sample noise causing false before/after regressions, a different mechanism, since both runs here used 5 samples), #929 (open; audit misattributes poor mobile LCP and misses third-party scripts). Searched Tamdoma/tamdoma-framework, all states: "pagespeed", "PageSpeed variance", "LCP regression", "regression prior run", "rank-pagespeed compare", "lab drift control", limit 5-6 each.

## Source: Tamdoma/tamdoma-framework#938

# meta-mapping.md has no targeted change path: a business-record decision left 33 "guaranteed" meta descriptions live, and the only fix is regenerating all 63 rows

Source: Tamdoma/tamdoma-framework#938
URL: https://github.com/Tamdoma/tamdoma-framework/issues/938

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-27)

- For this walk, fix only the 9 writer page frontmatter descriptions that still say "guaranteed" (cheshire, darien, brookfield, greenwich, plymouth, wallingford, ant-control, rodent-control, home-protection-plan). Leave `meta-mapping.md` untouched. Do not regenerate the SEO plan.
- The framework needs a step that can fix single meta rows: a targeted meta change path that edits named rows in `meta-mapping.md` without regenerating the whole plan.

Not in scope: regenerating all titles and descriptions to remove one claim.

## Observation

During a direct walk, the operator decided there is no blanket guarantee, recorded in `.spec/shared/business/facts/trust.yaml`: on protection plans and termite work, Yale comes back to assess and re-treat as needed. `write-review-copy` and `admin-amend-business-records` brought the page copy and business records in line. `admin-amend-business-records` then listed in its `still_stating` that 33 meta descriptions in `.spec/workspaces/website/deliverables/testing/seo-planning/meta-mapping.md` still promise "guaranteed" results or extermination (for example the greenwich, darien, brookfield, wallingford, cheshire, bethany, plymouth and woodbury rows). Its log is `/.spec/administration/logs/admin-amend-business-records/2026-11-27-geo-redesign-02-amend-records.md`.

The site build takes page descriptions from that file, so the claim stays live on the built site. No framework step edits only those rows.

## Location

- `test-audit-technical-seo` (owner of `meta-mapping.md` via `planning-local` → `planning/meta-tag-generation`)
- `dev-build-astro` `scripts/build-entry.ts` (`--meta-mapping <path>`, line ~11, ~103, ~200)
- Consumer: Yale Pest Control website workspace

## Reproduction

1. Change a business fact that `meta-mapping.md` descriptions repeat (here: drop a blanket guarantee).
2. Fix the page copy with `write-review-copy` and the records with `admin-amend-business-records`.
3. Try to fix the affected rows in `meta-mapping.md` through a framework skill.

Result: no route edits named rows. The only path is rerunning `planning-local`, which regenerates titles and descriptions for all 63 pages.

## Expected behavior

A targeted path updates only the named `meta-mapping.md` rows to match the changed fact, leaving every other title and description byte-identical, before the next build.

## Urgency

Medium. The built site keeps showing a claim the client does not make in up to 33 Google descriptions until a full regeneration runs. A full regeneration risks changing titles that rank today. Workaround: leave the rows stale, or regenerate everything.

## Suspected cause

Supported hypothesis: `test-audit-technical-seo` declares no `apply-change` or targeted route. Its `routes:` map (`.claude/skills/test-audit-technical-seo/SKILL.md`, ~line 297) holds `default`, `setup`, `crawl`, `analysis`, `planning-ecommerce`, `validation-ecommerce`, `planning-local`, `validation-local`, `planning-national`, `validation-national`, `prep`, `finalize` and `redirect-inventory`. `subroutines/planning/meta-tag-generation.md` has no keep-existing-rows or named-rows mode. Contributing condition: `write-content` `targeted/apply-change` and `admin-amend-business-records` stop at their own artifacts, so a record change has no follow-on that reaches the SEO plan, and `build-entry.ts` reads the stale file as is.

Whose view: agent, from the reporter's statement.

Files read: `.claude/skills/test-audit-technical-seo/SKILL.md` (routes), `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` (grep for existing/preserve/targeted: no match), `.claude/skills/dev-build-astro/scripts/build-entry.ts` (meta-mapping flag), `.claude/skills/write-content/SKILL.md` (routes), the amend log above.

Not inspected: whether `planning-local` can be steered by objective to change only named rows. Would disprove: a documented route or input on `test-audit-technical-seo` that edits named rows.

Related reports: none found. Searched Tamdoma/tamdoma-framework: filing account's reports since 2026-11-25 (all states, limit 20: #937, #936, #933, #932, unrelated), and keyword "meta-mapping targeted" (all states, limit 8: #187, unrelated).


## Background from a second project (proposed, not decided; Rudolf Novak, 2026-11-28)

Seen again in Tamdoma/korvat, an e-commerce site at the end of its blueprint, on 2026-11-28. It adds two facts to this report.

- **The "regenerate everything" workaround is not available on every project.** The `planning-ecommerce` route requires `page_plan_path` and `wireframes_path` (`.claude/skills/test-audit-technical-seo/SKILL.md`, `variants`, `scope: planning`, ~line 80). This project was planned before the IA page plan existed and has no `page-plan.yaml`, and the skill forbids inventing one. The handoff is refused before the skill starts: `[tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed: - Missing required input: page_plan_path (IA page plan (page-plan.yaml); its routes[] are the planned pages.) - Missing required input: wireframes_path (Wireframes dir, read per route through read-wireframes.ts.)`. So on such a project no route can write `meta-mapping.md` at all.
- **On the "Not inspected" point above:** steering the planning route by objective did work once. A planning dispatch whose objective listed exact lines and said every other entry stays byte-identical changed only those lines in this project on 2026-11-14. The same handoff pattern on 2026-11-28 is the one refused above.

What happened: the operator approved new titles, H1s and meta descriptions for 6 pages after keyword research, plus one product description fix. The site data file `website/src/data/shared/meta-lookup.json` was corrected by hand and the writer pages through `write-content` `targeted/apply-change`. The 17+ matching lines in `meta-mapping.md` could not be written, because the orchestrator-write hook blocks every other writer on that path (`[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=<path> type=artifact ... owning_route=none`). A read-only compare then found 20 mismatches between the two files, 9 of them older hand fixes. The project now avoids `build-entry.ts`, because a full re-derive would bring the old text back.

Suggestion for the targeted path: it should not need the page plan or the wireframes, only the named entries with old and new text.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md. 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).

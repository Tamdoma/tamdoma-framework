# Intake: seo-audit-lane

## Scope

Handed chart of the session (signposts Taken 1, original in issues/chart/verify-red-tests/forks/signposts.md): #784, #785, #788, #789, #790, #791. Destination and grouping are written by fresh A after its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#784
- GitHub: Tamdoma/tamdoma-framework#785
- GitHub: Tamdoma/tamdoma-framework#788
- GitHub: Tamdoma/tamdoma-framework#789
- GitHub: Tamdoma/tamdoma-framework#790
- GitHub: Tamdoma/tamdoma-framework#791
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#784

# map-sitemap-membership counts the child sitemap file (/sitemap-0.xml listed in sitemap-index.xml) as a sitemap member and then reports it as a sitemap_only_orphan

Source: Tamdoma/tamdoma-framework#784
URL: https://github.com/Tamdoma/tamdoma-framework/issues/784

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

On an Astro site with `sitemap-index.xml` pointing at `sitemap-0.xml`, the technical-seo-audit analysis wrote one `sitemap-membership` orphan finding for `/sitemap-0.xml` with fact `sitemap_only_orphan`. It is the child sitemap file, not a page. The triage worker had to reclassify it as info and noted it as a pipeline defect (remediation plan "Pipeline Notes" P1).

## Location

`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, member collection at ~lines 229-236 and the orphan loop from ~line 330.

## Reproduction

1. Crawl a site whose sitemap is an index plus child sitemaps (Astro `@astrojs/sitemap` default).
2. Run spider-findings-ingest and the sitemap mapper.
3. `findings.json` `sitemap_membership.orphans` contains the child sitemap URL.

Frequency: every site with a sitemap index.

## Expected behavior

Only HTML page URLs are sitemap members. Child sitemap files listed by an index are not members and never orphans.

## Urgency

One false orphan per child sitemap on every audit. Workaround: triage reclassifies it by hand.

## Suspected cause

Agent view, read from code: members are every distinct `Destination` of link rows with `Type` = `XML Sitemap`. The index's link to the child sitemap is such a row, and nothing filters members by content type (`text/html`) or by the child being a sitemap, so it enters the orphan check with no HTML inlinks.
Files read: `map-sitemap-membership.ts` (member and orphan loops), the audit's `remediation-plan.md` P1.
Not inspected: whether a bad-member path is a better fit than dropping the row.
Related reports: Tamdoma/tamdoma-framework#683, #687 (other orphan-rule defects, closed), #538 (sitemaps_all.csv membership, closed). None covers child sitemap files. Searched Tamdoma/tamdoma-framework, all states, "sitemap orphan", "sitemap_only_orphan", limit 6.

## Source: Tamdoma/tamdoma-framework#785

# spider ingest adds js_error_present to every javascript-rendering row when the JS Error cell is "0"

Source: Tamdoma/tamdoma-framework#785
URL: https://github.com/Tamdoma/tamdoma-framework/issues/785

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

All 14 `javascript-rendering` findings in an audit carried the fact `js_error_present`, while the `JS Error` column in the Screaming Frog export was `0` on every row. The triage worker treated the rows as context and recorded the defect (remediation plan "Pipeline Notes" P2).

## Location

`.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts`, line 434: `if ((c["JS Error"] ?? "") !== "") facts.push("js_error_present");`

## Reproduction

1. Crawl any site with JavaScript rendering on (Screaming Frog 24.3 writes `0` in `JS Error` for clean pages).
2. Run spider-findings-ingest.
3. Every javascript-rendering finding has `js_error_present`.

Frequency: every rendered crawl.

## Expected behavior

`js_error_present` only when the JS Error count is above 0.

## Urgency

A false JS-error fact on every page of every audit, which triage must discard by hand. Workaround: ignore the fact.

## Suspected cause

Agent view, read from code: the check tests for a non-empty cell instead of a numeric value above 0. The neighbouring `Word Count Change` check uses `num(...) !== 0`.
Files read: `ingest-spider-findings.ts` lines 425-440, the audit's `remediation-plan.md` P2.
Not inspected: other count columns using the same non-empty test.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "js_error_present", limit 6.

## Source: Tamdoma/tamdoma-framework#788

# technical-seo-audit preflight passes without checking PAGESPEED_API_KEY, so seo-spider-crawl ends PARTIAL at C3 after the full remote crawl has run

Source: Tamdoma/tamdoma-framework#788
URL: https://github.com/Tamdoma/tamdoma-framework/issues/788

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On 2026-11-20, the technical SEO audit of https://sunaesthetic.com passed `seo-spider-preflight` with every required doctor step ok. The operator approved the checkpoint, and `seo-spider-crawl` ran the full remote crawl (run `2026-11-20T10-51-42Z-7f3ccfb8`, about 6 minutes). It then failed at C3:

```
$ bun integrations/_runner.ts pagespeed collect --site sunaesthetic-com --run "2026-11-20T10-51-42Z-7f3ccfb8"
Missing required credential env var: PAGESPEED_API_KEY
error: script "integration" exited with code 1
```

The crawl log ended `result: PARTIAL` with residue "C3 pagespeed collect (missing PAGESPEED_API_KEY)", and the phase could not close. After the operator added the key, a second dispatch of the same phase was needed to finish C3 and C4.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`: S1 runs only `bun run integration seo-spider doctor`.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:56-58`: C3 requires `bun run integration pagespeed collect`.
- `integrations/pagespeed/config.yaml`: `api_key_env: PAGESPEED_API_KEY`. `integrations/pagespeed/commands/doctor.ts` checks it.

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux.

## Reproduction

1. Have a project whose `.env` has the SEO Spider variables but no `PAGESPEED_API_KEY`.
2. Run the technical-seo-audit blueprint. Preflight passes, and the crawl runs to completion.
3. C3 fails, and the crawl phase ends PARTIAL.

Seen once.

## Expected behavior

The preflight checkpoint reports a missing PageSpeed key before the operator approves the crawl, so the key can be added before any crawl runs.

## Urgency

It costs one blocked phase and a second dispatch per affected project. Workaround: add the key, then rerun the crawl phase while telling the worker to skip C1.

## Suspected cause

The setup route treats the SEO Spider doctor as the whole readiness check, while the crawl route has a second hard dependency (the PageSpeed integration and its key) that the setup route never runs `bun run integration pagespeed doctor` for.

- Whose view: agent.
- Files read: the two subroutines and the pagespeed config and doctor listed above. These are the operator repo's vendored copy, not the destination source.
- Related reports: #219 (closed, added PageSpeed to audits), #376 (closed, ranked page speed missing at ingest). Both are different defects. Searched `Tamdoma/tamdoma-framework`, all states, for "PAGESPEED_API_KEY doctor" and "pagespeed preflight", limit 6: nothing else found.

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

## Source: Tamdoma/tamdoma-framework#790

# Spider triage has no Rule Table rows for healthy inventory, so 9,558 rows of clean links, canonicals, H1s, titles and images become unclassified-finding errors in every remediation plan

Source: Tamdoma/tamdoma-framework#790
URL: https://github.com/Tamdoma/tamdoma-framework/issues/790

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

The 2026-11-20 sunaesthetic.com audit (crawl `2026-11-20T10-51-42Z-7f3ccfb8`) ingested 22,827 findings. Triage found 9,558 inventory rows that match no Rule Table row. Under the Runtime Safety Rule, each of them had to become a visible `unclassified-finding` marker with severity `error` and fixability `review-needed`. The remediation plan listed them as 8 groups:

| Marker | Category | Rows | What the rows show |
|--------|----------|------|--------------------|
| U1 | `internal-link` | 9108 | one row per internal link, no defect |
| U2 | `canonical` | 66 | fact `self` on every page |
| U3 | `h1` | 66 | one unique H1 per page |
| U4 | `page-title` | 65 | titles 30-59 characters, all unique |
| U5 | `pagination` | 66 | no rel next/prev |
| U6 | `javascript-rendering` | 66 | source and rendered identical |
| U7 | `content-quality` | 42 | 200+ words and not "Hard" readability |
| U8 | `image-asset` | 79 | images at or under 100 KB with dimensions |

The worker left them out of the severity table "rather than marking 9,558 rows as errors", so the plan's error count depended on a judgment the rules do not give.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:82`: the `unclassified-finding` row, `error`.
- `spider-findings-triage.md:180-186`: the Runtime Safety Rule.

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux.

## Reproduction

Run the analysis route on any healthy site crawl. The healthy-state rows of these 8 categories have no matching rule. Seen once here. It probably applies to every audit, because the rows are inventory present in every crawl.

## Expected behavior

Healthy inventory rows get a rule (for example `info`, no action), so `unclassified-finding` only marks real classification gaps, and the plan's error count is the same however the worker reads it.

## Urgency

Every remediation plan has to carry thousands of false error markers, or the worker has to depart from the rule by hand. Either way the error totals are not comparable between audits. Workaround: the worker lists U1-U8 separately and leaves them out of the counts.

## Suspected cause

The Rule Table has rows only for defect states of these categories, for example dead-end links or over-length titles. Ingest emits a row for every inventory item, healthy or not, so healthy rows fall through to the Runtime Safety Rule.

- Whose view: agent and the analysis worker.
- Files read: `spider-findings-triage.md` (Rule Table and Runtime Safety Rule) and the audit's `remediation-plan.md` (Unclassified Findings). These are the operator repo's vendored copy, not the destination source.
- Related reports: #330 (closed, a missing fixability row for sitemap-only orphans, a different gap). #785 (open) is the separate `js_error_present` false positive on the U6 rows. Searched `Tamdoma/tamdoma-framework`, all states, for "unclassified-finding", "unclassified inventory rows" and "Rule Table inventory", limit 6.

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

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

- Pending fresh A map. Needs rows N4 (PageSpeed, #788, #789) and N9 (Screaming Frog security export, #791) are pending in forks/signposts.md.

# Intake: spider-triage-rows

## Scope

Destination: the technical-seo-audit triage classifies spider findings by the framework's own rules: an orphan URL found only in the sitemap gets a fixability row instead of `unclassified-finding` (#330), and the meta-description length warning agrees with the framework's meta-tag planning range (#331). Part of the autopilot handed list (#313-#341). A grouped these two by audit triage rules on 2026-10-21; the chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#330
- GitHub: Tamdoma/tamdoma-framework#331
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT


A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#330

# Spider triage has a severity row but no fixability row for an orphan URL found only in the sitemap, so it is reported as unclassified-finding

Source: Tamdoma/tamdoma-framework#330
URL: https://github.com/Tamdoma/tamdoma-framework/issues/330

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

In the technical-seo-audit seo-analysis phase, the triage step marked finding SF-0149 (`/blog/`, original category `sitemap-membership`, fact `orphan_url_only_found_in_sitemap`) as an `unclassified-finding` error. The page is indexable and listed in `sitemap.xml`, but no other page links to it. The audit output (`remediation-plan.md`, section E4) labels it a pipeline coverage marker, not a site defect, which raised the site's error count by one.

## Location

`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, Severity Table line 107 and Fixability Table line 168. Run through the `test-audit-technical-seo` skill in the seo-analysis phase.

## Reproduction

1. Crawl a site where one indexable page is reachable only through `sitemap.xml`.
2. Run the seo-analysis phase (spider-findings-ingest, then spider-findings-triage).
3. The orphan finding gets a severity but no fixability, and triage emits it as `unclassified-finding`.

Seen once. Deterministic given the tables.

## Expected behavior

The Fixability Table covers every pattern the Severity Table rates, so a sitemap-only orphan gets a normal fixability (likely `review-needed`) instead of the unclassified safety marker.

## Urgency

Low. It adds one false "unclassified" error to the audit pack and the remediation plan. Workaround: read past E4 by hand.

## Suspected cause

The Severity Table row for `sitemap-membership` (line 107) covers "indexable URL missing from sitemap or orphan URL only found in sitemap". The only `sitemap-membership` Fixability row (line 168) covers "removing non-indexable URLs from sitemap or adding obvious indexable URLs". The orphan-only-in-sitemap case has no fixability match, so the runtime safety rule turns it into `unclassified-finding`.
Whose view: agent (the seo-analysis run reported it, and the agent confirmed both table rows).
Files read: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, the run's `remediation-plan.md`. These are the installed copies in the consumer repo, not the framework source repo.
Not inspected: the triage script's matching code, if any exists beyond the table.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "orphan fixability triage" limit 5, and the filing account's reports since 2026-10-18 limit 20).

## Source: Tamdoma/tamdoma-framework#331

# Technical SEO audit warns on meta descriptions over 155 characters while the framework meta-tag planning targets 150-160

Source: Tamdoma/tamdoma-framework#331
URL: https://github.com/Tamdoma/tamdoma-framework/issues/331

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

The technical-seo-audit seo-analysis phase reported 18 `meta-description` warnings for descriptions over 155 characters. 16 of the 18 are 156 to 160 characters, which is inside the range the framework's own meta-tag planning calls optimal. Only 2 (170 and 176 characters) are clearly too long. The plan marked all 18 as auto-fixable trims.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` lines 143 and 158 ("150-160 characters optimal")
- `.claude/skills/test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md` line 147 and `ecommerce-meta-tag-generation.md` line 147 ("hard max: 160")
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` line 89 ("too long" `warning`, no number)
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` line 51 ("~155-160 characters")

## Reproduction

1. Write meta descriptions to the framework planning target (150-160 characters).
2. Crawl the site and run the seo-analysis phase.
3. Every description of 156 to 160 characters is reported as too long.

Seen once, 16 findings on one site.

## Expected behavior

The planning target and the audit's "too long" threshold agree, so descriptions written to the framework's own target do not come back as audit warnings.

## Urgency

Low. It creates warning noise and trim work on descriptions that met the framework's own target. Workaround: ignore findings at 156-160 characters.

## Suspected cause

The triage table says only "too long" with no number, so the threshold comes from the crawl export's own filter (the SEO Spider "over 155 characters" export, `meta_description_all.csv`). The planning subroutines target 150-160. No framework file sets one shared limit for both.
Whose view: agent.
Files read: the four files listed under Location and the run's `remediation-plan.md` (W4 table). These are the installed copies in the consumer repo, not the framework source repo.
Not inspected: the SEO Spider export configuration that sets the 155 limit, and whether a pixel-width check (985 px) would be the better shared rule.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "meta description length" limit 5, and the filing account's reports since 2026-10-18 limit 20).

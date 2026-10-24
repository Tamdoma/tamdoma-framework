# Opening map: spider-triage-rows, slot A

Read 2026-10-21. All repo paths under /home/ivan/Work/infra/tamdoma/framework.

## Live surface facts

- Triage is model-executed markdown, no script reads its tables: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` Severity Table and Fixability Table are two separate tables; Runtime Safety Rule turns any finding without both a severity and a fixability match into `unclassified-finding` `error`. Validation checklist already says "Every ingest category has both severity and fixability coverage" (category level, which `sitemap-membership` passes). `grep fixability scripts/ test/` finds only `test/schema-values.test.ts`, which replays a recorded `findings-triaged.json` (better-than-training).
- #330 confirmed in source: Severity row `sitemap-membership` "indexable URL missing from sitemap or orphan URL only found in sitemap" `warning`; the only `sitemap-membership` Fixability row covers "removing non-indexable URLs from sitemap or adding obvious indexable URLs". The orphan half has no fixability.
- Same class elsewhere (rated patterns with no fixability row): `page-title` and `meta-description` too short/too long (fixability rows cover only missing, empty, duplicated, placeholder), `image-alt` very long, `structured-data-summary` warnings only, `structured-data-detail` Warning, `security-header` mixed content, `redirect-chain` loop or broken target, `redirect` inventory, `external-link` high outlink count, `inlinks` low-count context, `h2` inventory-only, `hreflang` inventory-only. The model fills most by judgment; #330 is the one that tripped the safety rule. The #331 run marked over-length descriptions `auto-fixable` without a matching row.
- #331 confirmed: the framework cap is 160 characters nearly everywhere: `libraries/on-page-elements-guide.md` Meta description section ("Too long: Over 160 characters", but also "Maximum display: ~155-160"), the three planning subroutines, `kit/meta-mapping-template.md` (">160"), `dev-build-astro/kit/pattern-content.config.template.ts` (`max(160)`), `test-verify/scripts/test-meta-content-coverage-cases.ts` (`> 160` → `META_DESCRIPTION_OVERCAP`), `test-verify/scripts/verify-spec-contracts.ts` ("description cap", "160 characters"), the three website blueprints. The triage Severity row says only "too long". Recorded plans (`kit/fixtures/recordings/technical-page-inventory/01-ingest/output/remediation-plan.md` W5) show the model applying Screaming Frog's defaults: "Over 155 characters and/or 985 px", and titles "over 60 chars, over 561 px".
- Outside: Screaming Frog issue pages define "Over 155 Characters" and "Over 985 Pixels" as its own defaults and call the pixel limit an approximation of Google's truncation (https://www.screamingfrog.co.uk/seo-spider/issues/meta-description/over-155-characters/, .../over-985-pixels/, read 2026-10-21, better-than-training). Google Search Central: no length limit, snippets truncated to device width (https://developers.google.com/search/docs/appearance/snippet, read 2026-10-21). So 155 is a tool default, not a search-engine rule; the framework is free to set its own cap. Orphan practice: Screaming Frog's orphan guide (https://www.screamingfrog.co.uk/find-orphan-pages/) treats sitemap-only URLs as needing internal links unless intentionally unlinked (thank-you pages), or removal when broken. That is a destination choice, so `review-needed`.

## Forks

1. Fix shape for #330 (and the class).
   - 1a (A's lean) Merge the two tables into one rule table: one row per evidence pattern with severity and fixability columns, so a rated pattern without a fixability cannot be written. Removes the class. Cost: rewrite of about 60 rows; risk of silently changing existing classifications, removed by a criterion that every existing severity/fixability pair is preserved and only the gap rows gain a value. Invites: later edits stay complete by construction.
   - 1b Add one Fixability row for the orphan case. Smallest diff. Leaves the other dozen gaps to trip later, one report each.
   - 1c Default rule "severity matched but no fixability → review-needed". Rejected: a quiet default the Governing Rules forbid ("visible defects, not quiet downgrades").
2. Orphan-only-in-sitemap classification: `warning` + `review-needed` (needs a choice of which page links to it, or whether it should exist). Keep severity as is. Alternative `auto-fixable` rejected: link destination is IA judgment (Fixability `internal-link` "deciding where new links belong" is `review-needed`).
3. #331 threshold source.
   - 3a (A's lean) Triage row states "over 160 characters by `Meta Description 1 Length`", naming `libraries/on-page-elements-guide.md` as the framework cap, and says the crawler's own over-155 / over-985 px filters are not the rule. Also fix the guide's "Maximum display: ~155-160" so the library states one number. Writer and checker then share one stated rule.
   - 3b Change the framework cap to 155 to match the crawler. Touches about 15 files plus Astro schema and test-verify scripts; rewrites every planned description. Rejected: larger, and 155 is only a tool default.
   - 3c Reconfigure Screaming Frog preferences to 160. Outside tool setting on a remote Windows host; needs a proof with the same key; fragile across SF updates. Rejected.
   - Sub-question: pixel width. Keep chars only (writers cannot control pixels); pixel width becomes no rule. Alternative: keep 985 px as `info`. A leans chars only.
4. Same mismatch for titles? Recorded plan used 60 chars/561 px; framework title cap is 60 chars, so chars agree; pixel 561 px is SF-only. Out of the destination; record under Off route unless the merged table (1a) makes the title row restate its cap anyway, which is cheap.

## Practitioner questions

- Does an orphan in the sitemap duplicate an `inlinks` zero-inlinks finding for the same URL? Possibly double counted; the merged table can note it, not material.
- Which number does Google use? None; pixel truncation varies. A framework-owned cap is legitimate.

## Pitfalls

- P1 Table rewrite changes an existing classification unseen. Removed by: done-criterion that every pre-existing (category, pattern) keeps its severity and fixability, checked by diffing old and new tables in review.
- P2 Proving model behavior would need a fresh paid triage run (instructions changed). Removed by: criteria on the rule text plus a mechanical table check (every row has a severity in {error, warning, info} and a fixability in {auto-fixable, review-needed, external}); model adherence stated as unproven. No grant, no autopilot wait.
- P3 A second copy of 160 drifts. The framework already has many copies; this leaf names the guide as the source in triage. Agreement test is an existing pattern (`verify-spec-contracts.ts` specRequires) but adding one here is optional.
- P4 Consumer repos carry installed copies; fix lands through the framework update path, nothing to do in this chart.

## Split

One issue, one leaf `triage-rule-table` covering #330 and #331: both edit the same triage rule table, and with 1a the #331 row is a row of the merged table. Two parallel leaves would rewrite and edit the same rows; this is not a dependency but splitting adds a rebase conflict for no independent value. Alternative: two leaves if 1b is chosen.

## Proof needs

No external operation, no key, no grant, no live run. Proof: `bun test` in `checks` (`framework:verify:cheap`) for a table check if the leaf adds one; text criteria reviewed.

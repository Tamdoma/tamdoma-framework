# Map brief, slot D: seo-audit-lane

You are slot D, a consultant for the chart-issues door (slot A, hc t1xr) on repo /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main, HEAD ea587806d7). The session runs full autopilot: A answers every fork; you give your own independent view. Do not edit any file outside your return path. Do not edit any consumer repo. Make no paid call and no outside call that writes anything (no PageSpeed, DataForSEO or Screaming Frog remote call); reading framework files, git objects and public docs is fine.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later. Ground every claim in inspected files (path and function) on framework main. Look at the technical SEO audit as a system: what the crawl and PageSpeed collect produce, what ingest turns into findings, what triage classifies, what the remediation plan and the before/after comparison report, and where a false finding or a stuck phase comes from.

None of the six seeds carries an operator decision section. Session signposts bind (see Inputs): 4a fix the producer of the wrong state or the false check itself, no new acceptance path, gate or fallback unless nothing else catches the failure; 5a recordings and synthetic fixtures, no paid call; 6a consumer repos are evidence, never edited. Consumer run artifacts (remediation plans, raw CSV exports, pagespeed-ranked.json) are not on this machine: A searched /home/ivan/Work for the run ids and found only the seeds.

Cover at least:
1. #784: member collection and the orphan loop in `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`. How does the mapper know a sitemap index from its children (the crawl's sitemap exports, `Type`, `Content Type`, the index URL in robots or config)? Drop the row, or a bad-member path? Existing tests in `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`.
2. #785: the `javascript` handler in `scripts/ingest-spider-findings.ts`. Which other handlers test a count column for non-empty instead of a number above 0 (the seed's "Not inspected")? One fix class or one cell?
3. #790: the Rule Table and Runtime Safety Rule in `subroutines/validation/spider-findings-triage.md` and what ingest emits for healthy inventory. Fix at the producer (ingest stops emitting healthy inventory as findings, or tags it) or at the rule (healthy rows get an info rule)? What else reads healthy inventory rows (page inventory, sitemap mapper, rank, remediation counts, audit-merge)? Who decides "healthy" for each category, and is that a one-right-answer rule a script may apply or a model's call (standing design's model-choice line, /home/ivan/.claude/skills/chart-issues/assets/standing-design.md)?
4. #791: the `security` handler in ingest and the `security-header` rows in triage. Does any crawl export or the seo-spider integration (`integrations/seo-spider/`, its profiles) carry response headers, so Report-Only can be seen? If nothing on main can observe Report-Only, what is the smallest change: a crawl profile setting that exports the header, a custom extraction, or a plan wording change so the audit stops recommending a step it cannot verify? What does a Screaming Frog version's export actually contain (primary docs)?
5. #788: `subroutines/phases/whole-skill-setup.md` S1 versus `whole-skill-crawl.md` C3, and `integrations/pagespeed/commands/doctor.ts`. Does preflight run every integration doctor the later phases need, and is there a shared mechanism (skill dependencies, `.claude/workflow/skill-dependencies.yaml`, an integration list) that should drive it instead of one more hardcoded line?
6. #789: `integrations/pagespeed/commands/collect.ts` (`runPsiSlot`, the call loop) and `scripts/rank-pagespeed.ts`. Is the fix more samples (median of N, with PSI quota and run time), a stability field, or a comparison rule that refuses to call a change inside the spread? Who compares before and after today (a script, the plan writer, a report)? What is the PSI API quota and documented lab variance (Google's docs)? Any count or threshold must name its source.
7. Whether the seeds share a consumed output (a real dependency) or only files; one leaf per independently checkable outcome. Overlap with open or handed work under /home/ivan/Work/infra/tamdoma/framework/issues/open/ (search test-audit-technical-seo, ingest-spider-findings, pagespeed).
8. Proof: existing tests under `.claude/skills/test-audit-technical-seo/test/` and their fixtures, recorded crawl CSVs in the repo, `bun run hooks:verify`. What needs a real PageSpeed call (needs row N4) and what needs a real Screaming Frog security export (needs row N9)?

Per finding: the pick with reason and cost, rejected options with reason, evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date, pitfalls with what removes each, and any question the chart should ask that the list above misses.

## Inputs

- Intake (seed reports verbatim, operator door words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-lane/INTAKE.md
- Session signposts (A's picks, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-lane/forks/signposts.md, sections Taken and Needs
- Live surface, framework main: .claude/skills/test-audit-technical-seo/ (SKILL.md, scripts/, subroutines/phases/, subroutines/validation/, test/, schemas/, data/), integrations/pagespeed/, integrations/seo-spider/, .claude/workflow/skill-dependencies.yaml.
- Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-lane/slots/map-D.md. Do not read any other map-*.md file in that folder. Then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-lane/slots/map-D.md"

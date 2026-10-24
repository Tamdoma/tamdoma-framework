# Brief: pagespeed-rank-preflight

## What

`.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts`, which the analysis route's ingest already runs at step 2, ranks `<crawl root>/pagespeed.json` into `pagespeed-ranked.json` on every tier whenever `pagespeed.json` exists, always rewriting the ranked file. `rank-pagespeed.ts` exports its ranking so both callers share one definition. The crawl route's separate C3 rank command is removed. An analysis run on a crawl folder that holds measured PageSpeed data then always reads a fresh ranked file, and `pagespeed` `data_not_available` means no PageSpeed data was collected.

## Why

Tamdoma/tamdoma-framework#376: ranking was a second prose command in the crawl route (`subroutines/phases/whole-skill-crawl.md:62`). When it was skipped, ingest emitted `data_not_available` for `pagespeed` (`subroutines/validation/spider-findings-ingest.md:175`) although `pagespeed.json` held a measured 18 s mobile LCP, and the audit called a slow site healthy.

## Done-criteria

1. Running the preflight on a crawl folder that holds `pagespeed.json` and no `pagespeed-ranked.json` writes `pagespeed-ranked.json` at core, extended and full tiers. Every measured lab and field Core Web Vitals value carries `band` and `source`, every slot that is not `measured` keeps its status, and the preflight's exit code and stdout are the same as without `pagespeed.json`.
2. An existing `pagespeed-ranked.json` that does not match what the current `pagespeed.json` ranks to is replaced by the next preflight run.
3. A crawl folder without `pagespeed.json` gets no `pagespeed-ranked.json`, and the preflight's exit code and stdout are unchanged from today.
4. An unparsable `pagespeed.json` makes the preflight exit 2 with a message naming the file, and no ranked file is written.
5. `bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts <run folder>` still writes the same `pagespeed-ranked.json` from the command line.
6. The crawl route's C3 step no longer tells the agent to run a separate rank command.

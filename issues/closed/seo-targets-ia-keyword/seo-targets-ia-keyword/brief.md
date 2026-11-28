# Brief: seo-targets-ia-keyword

## What

SEO planning targets the IA keyword. Meta-tag P1 sets each route's Target Keyword to the page plan entry's `keyword`. One title tag rule lives in `on-page-elements-guide.md` with the ` - ` separator. Scope subroutines keep only their slot values. The 60-character title tag failure is removed everywhere. `check-seo-plan.ts` runs the one keyword check against the plan keyword. Then every recording that this leaf or market-region-pick makes stale under its re-record trigger is re-recorded by real runs (B,C): ia-spine stage 4 (Buffalo, the audits, `titles`, `keyword-intent`, and e-commerce once its IA guides change), the stage 5 $0 files, Buffalo stage 6, stage 7 for all three cases, and the three schema-spine producer stages. Buffalo stage 5 is re-recorded only if its parse list changes, which this leaf stops on for the operator.

## Why

Seo-planning takes the read query as the keyword, so a borrowed-read page's title tag names a sibling's place (Tamdoma/tamdoma-framework#707). The recordings still hold "near me" cells and the old rules. It is blocked by market-region-pick and consumes its output: `market_regions` and the `/` and `/<service>` cells built from it, which the fresh Buffalo IA recording must hold.

## Done-criteria

1. Seed decision #707 item 6, as corrected by A: `check-seo-plan.ts` reads the stamped page plan and fails loud on an unstamped one, naming the stamp script (C). It faults a row whose `primary_keyword` differs from the plan entry's `keyword`, or whose title tag misses a word of it, ignoring case and punctuation. It skips routes whose plan keyword is `-`. Proven on a synthetic meta-mapping: a wrong-place title fails, a `-` row is skipped, a correct row passes, and one deliberate break turns a case red.
2. Items 0 to 5, read by the reviewing seat:
   - The separator rule and the one title tag rule are in `on-page-elements-guide.md`. Every other copy of the title tag rule is deleted (the copies listed in the design), and no title tag example in a planning template, audit template or IA guide uses `|` (B,C).
   - The place words of the keyword form the place segment.
   - No title tag length failure or 50-60 character title tag target remains in the planning rules, the deliverable audit rules, the live-site audit rules or the blueprints (the sites listed in the design). Description caps are unchanged (B,C).
   - The planning gate's fault list in `test-audit-technical-seo/SKILL.md` names the new item 6 fault code (B,C).
   - The H1 rule is loose, with no script check.
3. Item 7: meta-tag P1 in all three planning subroutines takes the Target Keyword from the plan entry's `keyword`. Read by the reviewing seat.
4. Every ia-spine stage 4 case whose README re-record trigger fired since its recording (Buffalo, the accept and refuse audits, `titles`, `keyword-intent`, and e-commerce when its IA guides change) is re-recorded by one real run at the leaf's head (B,C). Every re-recorded Buffalo IA cell follows the Keyword Cells rule, including the `/` and `/<service>` region from `market_regions`, and holds no "near me" (read by the reviewing seat on the recording). The stamped plan passes check-page-plan. The README exception names exactly the cases left unrecorded and why (national for local-route rule changes and script-stamped plan fields).
5. After criterion 4, `evidence/buffalo/scope.yaml` and the two Buffalo wireframe input scopes are re-cut (README hand edits reapplied), and the $0 stage 5 files are rebuilt. Then stage 6 Buffalo and stage 7 buffalo, national and ecommerce are re-recorded by one real run each, after criterion 4. When the fresh `parse-list.yaml` differs, the leaf makes no DataForSEO call and takes the operator-blocker stop, naming the changed entries. The same stop applies to a stage 8 or 9 replay that only an unnamed capture could fix. The schema-spine family page plans are stamped by `stamp-page-plan.ts`, and the three schema-spine producer stages are re-recorded by one real run each, so their meta-mappings pass the item 6 check (C). Nothing is hand-patched. Every replay and check that reads a re-recorded output passes at the final commit: the ia-spine suite including the stage 7 replays under the item 6 check, the schema-spine replays, and the live-site audit and page-identity checks that read the Buffalo plan (B,C).
6. The report lists each re-recorded case with its `meta.json` cost and wall time, and each case found still valid with the reason.

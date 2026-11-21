# Brief: healthy-inventory-rules

## What

The Rule Table in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` gains the inventory rows A's healthy-inventory pick names, each with its literal condition and applying only when no defect row of its category matches, counted per category in the plan and never one plan item per row. `internal-link` 3xx targets get their own `warning` row collapsed with a matching `redirected-inlink` finding. A `javascript-rendering` row whose only fact is `word_count_change` gets an `info` / `review-needed` row. The `page-title` inventory and length rows both name the 30 and 60 bounds from `libraries/on-page-elements-guide.md`. Ingest and the Runtime Safety Rule are unchanged. Observable: triage has a named rule for every ordinary row ingest emits for the eight categories.

## Why

Ingest emits one literal row per inventory item, but the table has rows only for defect states of `internal-link`, `canonical`, `h1`, `page-title`, `pagination`, `javascript-rendering`, `content-quality` and `image-asset`, so healthy rows fall to `unclassified-finding` as errors (9,108 internal links on the seed site) (#790).

## Done-criteria

1. The `page-title` length bounds in the Rule Table equal the guide's Title Tags "Character Limits" (30 and 60); changing either value in one file only turns the check red. Proof: the leaf's own case beside the existing "meta-description lengths of 70 to 160" case in `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` (B F4).
2. Each new row states the literal condition from the pick (link types and status classes, `self` canonical facts, empty rel cells, rendered title present, only `word_count_change`, no facts) and the precedence line, and the `page-title` rows name 30 and 60 with the guide as source. Proof: the reviewing seat reads the table against `forks/healthy-inventory.md` Taken.
3. Stated unproven in this leaf: the triage model applying the rows on a run. The held re-record leaf `triage-rule-edges-rerecord` records it on the `triage-inventory-rows` case (needs row N1) (B F2, D G1).

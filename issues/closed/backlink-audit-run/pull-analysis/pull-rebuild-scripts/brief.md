# Brief: pull-rebuild-scripts

## What
Normalize, classify, cluster and share computation become one deterministic module called by the pull and analysis phases. Analysis rebuilds its inputs in memory from the run's raw CSVs plus manifest instead of receiving `backlink_pull_result`. Target `classification.csv`, `cluster.csv` and `analysis/shares.json` (bucket shares, cluster shares and brand share, each as referring-domain count over total referring domains) become declared writer outputs. No normalized copy is persisted. Competitor discovery keeps rows without `cluster_id` in classification evidence and leaves them out of SERP queries. The pull records its completion time and each competitor's host in the manifest. A scrubbed slice of the Comfort First raw CSVs becomes the input data these proofs and the spine run on.

## Why
#227 items 1 and 3, #228 items 3 and 4: `backlink_pull_result` is in-memory only (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md:18-20,47`), so a separate analysis dispatch refuses it (`whole-skill-analysis.md:17,42`); `classification.csv` and `cluster.csv` have no writer; the agent normalizes, classifies and clusters by hand every run; discovery queries a bogus `undefined` cluster (`scripts/run-ahrefs.ts:518-555`).

## Done-criteria
1. Given a run folder holding only raw CSVs and a manifest, the rebuild entry returns the normalized rows in memory and writes target `classification.csv`, `cluster.csv` and `analysis/shares.json` at their declared run paths with no `backlink_pull_result` input.
2. A missing or invalid raw CSV refuses the rebuild with its path and never starts a pull.
3. Each cluster row carries the `cluster_signature` defined in `libraries/run-diff-contract.md`, and competitor processing leaves the target files unchanged.
4. `analysis/shares.json` holds bucket, cluster and brand shares as referring-domain counts over total referring domains, computed once by the module.
5. Competitor discovery sends no SERP query for rows without a `cluster_id` and keeps them in classification evidence. Before the change an `undefined` cluster is queried.
6. After a pull, the manifest records the pull completion time and each competitor's host from discovery, never reversed from a folder slug.

# Brief: prior-pack-diff

## What
The diff becomes a deterministic script. Inputs: four prior files from the promoted pack (`findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`) and, for every RunDiff dimension, the current run's pre-consolidation file: `classification.csv` (buckets), `cluster.csv` (cluster shape), `analysis/surge-findings.json` (surge clusters, newly written by patent-surge-detection), `analysis/shares.json` (brand share), `raw/toxic-links-summary.json` (toxic tail) and `analysis/coverage-findings.json` (coverage). It writes `analysis/diff.json`; consolidation then writes findings. The toxic-tail diff uses `flagged_hosts`. Consumes: the promoted pack from promotion-script, the CSVs and `shares.json` from pull-rebuild-scripts, `flagged_hosts` from disavow-evidence-scope, `coverage-findings.json` from coverage-unavailable-guard, the spine test and capture script from backlink-audit-spine.

## Why
#227: the diff needs files no writer produced, and its fixture verifier reads keys the real writer never emits (`.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py:88-92,161-195,227-229`), defaulting a missing coverage cluster to `zero`. The comparison is agent prose (`subroutines/analysis/diff-vs-prior-run.md:49-59`).

## Done-criteria
1. Across two spine audits in a row, the second audit's diff reads the four files from the first audit's promoted pack and reports per-cluster, competitor and toxic-tail changes.
2. A missing or invalid prior file, or a prior pack without `flagged_hosts`, refuses the diff and names the file or field.
3. A host absent from the current `flagged_hosts` is reported as not seen in this window, never as clean.
4. A cluster missing from either side is reported as missing, never defaulted to a state, and a coverage state the run-diff contract does not list refuses.
5. In the replayed audit spine, the diff script on the second audit runs for real on its upstream stage's output and its output feeds the next stage; the agent-run comparison procedure in `diff-vs-prior-run.md` and the fixture-only schema in `verify-diff-fixture.py` is deleted.

# Pull handoff notes, Slot A

Read 2026-10-12 at main 1b8d3a437. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`, R = run folder.

## Q2 first (it decides Q1): scripts with declared disk outputs
Normalize, classify and cluster are closed rule sets, not judgment: alias map and parse rules (`S/subroutines/data/csv-normalise.md:200-215`), ordered bucket rules over manifest tokens (`anchor-classification.md:53-75`), first-matching keyword by declared order (`anchor-cluster-keywords.md:92,106,115`). One script per step (or one normalize-classify-cluster script) writes `classification.csv` and `cluster.csv` to R and declares them in `outputs_written`. Reason: deterministic, testable, fills the two missing writers promotion-layout maps, and stops the agent re-deriving rows inline each run (#228 item 4). Cost: port three prose procedures to code, with the fixture oracle (`expected-normalised.json`) as the check.

## Q1: analysis rebuilds from raw CSVs plus manifest, no persisted pull object
Raw CSVs for target and competitors are already on disk under R/raw/ (`data/ahrefs-*-pull.md` outputs_written), and normalization reads only them plus the manifest (`csv-normalise.md:205-215`). With a script, analysis reruns normalize itself and reads the classified and clustered rows from the CSVs the pull phase wrote (`whole-skill-analysis.md:39-40` today expects them in the handoff). Drop `backlink_pull_result` as a required input (`whole-skill-analysis.md:13-14`) and as the pull phase's output (`whole-skill-pull.md:19-22`). Reason: nothing to version, no second copy to drift, no paid repull. Cost: rebuild cost per analysis run (seconds, local).
Rejected: persisting a versioned normalized JSON (a second copy of raw data with its own schema and staleness rules); passing the object in the handoff (the #227 workaround, oversized and unbound).

## Q3: diff reads
Prose says `RunArtifacts` (findings, classification, cluster, competitor-benchmark, toxic) (`diff-vs-prior-run.md:16,47`); fixture requires the same four plus toxic summary (`scripts/verify-diff-fixture.py:12`). Pick: the diff declares exactly those prior-pack reads, paired with promotion's map under systemic 2a.

## Evidence
better-than-training, repo source above, 2026-10-12.

## Pitfalls
- Scripts disagree with the prose rules: the prose becomes a pointer to the script, one rule.
- Classification depends on manifest tokens that competitor-evidence may change: script reads tokens from the manifest only.
- Proof on fabricated data: use the recorded canonical fixture under systemic 3a if it is real recorded output; otherwise a real recorded pull is a required probe.

## Questions not in the fork
- Is `canonical-pull-fixture` recorded real Ahrefs output or hand-built?

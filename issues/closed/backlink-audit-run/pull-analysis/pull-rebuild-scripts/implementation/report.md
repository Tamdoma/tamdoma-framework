# Implementation report: pull-rebuild-scripts

## Resumed pass

This pass resumed mid-implement. Prior state on arrival: test commit `7e965040e` on the branch; wave-1 workers U1–U3 had committed in detached worktrees (`pull-rebuild-scripts-u1/-u2/-u3`) without landing; wave-2 unit U4 had not run. Resumed work: refresh, cherry-pick U1–U3, run U4 as a worker, repair surfaced defects, final proof.

## Branch state

- Refresh: prior base `92b9f3131`, new base `d09a6f323` (`akrogon config` AKROGON_BASE); prior head `7e965040e`, rebased to `6e7a34a9e`. Committed head `672d47437`.
- Commits on the branch (newest last): `6e7a34a9e` red proofs (prior pass); `ab960c3b1` rebuild module + entry (U1, cherry-picked); `28f7b5af2` discovery cluster_id skip (U2, cherry-picked); `c053d84e7` doc rewrite (U3, cherry-picked); `2b78b9694` smoke-promotion via rebuild entry (U4, cherry-picked); `8fee3c135` restore `clustered_anchors` handoff phrase; `f50f53d69` handoff-schema catalog update; `ea4c7a0b7` test-changed paths map; `672d47437` sidecar host records + byte-pin revert.

## Changed files and reasons

- `scripts/lib/pull-rebuild.ts` (new, 877 lines) — normalize/classify/cluster/shares module per D1–D6, N1–N3 (U1).
- `scripts/rebuild-analysis-inputs.ts` (new) — `--manifest`/`--record-pulled-at` entry, refusal exits (U1).
- `scripts/run-ahrefs.ts`, `subroutines/analysis/competitor-discovery.md` — `cluster_id` optional; unclustered rows excluded from SERP queries, kept as evidence (D7, U2).
- `SKILL.md`, `csv-normalise.md`, `anchor-classification.md`, `anchor-cluster-keywords.md`, `whole-skill-pull.md`, `whole-skill-analysis.md`, `backlink-portfolio-audit.md` — subroutines now call the rebuild entry; `backlink_pull_result` handoff removed; `outputs_written` declared (U3).
- `scripts/smoke-promotion.ts` — `createRun` writes run manifest and spawns the rebuild entry; `bucketForAnchor`/`createClassification`/`createClusterCsv`/`csvRows`/`CanonicalPull`/`CanonicalAnchor` deleted; `promote()` excludes `analysis/` from unknown-top-level check (D8, U4).
- `kit/fixtures/canonical-pull/raw/competitors/acme-services-test/manifest.json` — added `target_url`; `raw/competitors/northside-services-test/manifest.json` (new) — sidecar `target_url`, brand still falls back to host second-level label (D5 second tier).
- `kit/fixtures/canonical-pull/INDEX.md` — both sidecar rows.
- `scripts/verify-canonical-pull-fixture.py` — sidecar `brand_tokens` read is `.get()` so a sidecar carrying only `target_url` still exercises the fallback.
- `subroutines/phases/whole-skill-pull.md` — step 6 names `target clustered_anchors` again (verifier contract phrase; see findings below).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — removed 4 stale `KNOWN_OBJECT_INPUT_DEFECTS` entries, removed 1 stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entry, added the two new `manifest_path` conflicts (same pattern as every sibling subroutine).
- `.claude/workflow/scripts/test-changed-paths.json` — regenerated entries for the new `test/` folder via `test:changed-paths:write`.
- `kit/fixtures/canonical-pull/manifest.json`, `kit/fixtures/canonical-pull/expected-normalised.json` — U4 added `competitors[]`, reverted in `672d47437` because `verify-single-cohort-benchmark-fixture.py` byte-pins the manifest against the legacy golden.

## Defects found and repaired in this pass

1. `test:backlink-canonical-pull-fixture` red after U3: `assert_pull_phase_analysis_handoff_docs` requires the literal `` target `clustered_anchors` `` in `whole-skill-pull.md`; U3's rewrite dropped it. Restored in step 6 (`8fee3c135`); verifier green.
2. `selftest` red: `validate-handoff-schema` catalog sets stale for removed inputs and missing the two new `manifest_path` required-vs-optional conflicts. Catalogs updated (`f50f53d69`, Test-Change trailer); file green (322 pass).
3. `cheap` red: `test:changed-reads` found no map entry for `.claude/skills/test-audit-backlink-portfolio/test/`. Regenerated with `test:changed-paths:write` (`ea4c7a0b7`); check green.
4. `test_changed` red on first final run: `test:backlink-single-cohort-benchmark` — canonical `manifest.json` is byte-pinned to the legacy golden, so U4's `competitors[]` addition broke it. Repaired by reverting the manifest/oracle and recording competitor hosts on sidecar `target_url` instead (`672d47437`); `test:backlink-single-cohort-benchmark`, `test:backlink-canonical-pull-fixture`, `test:backlink-promotion-smoke` all green after.

## Commands run and results

| Command | Head | Result |
|---|---|---|
| `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` | `ae993deb0` | 10 pass, 0 fail (criteria 1,2,3,4,6 + wiring) |
| `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` | `ae993deb0` | 29 pass, 0 fail incl. "runner sends no SERP query for rows without cluster_id" (criterion 5) |
| `bun run test:backlink-promotion-smoke` | `672d47437` worktree | `promotion smoke passed` (writer-produced pack) |
| `bun run test:backlink-canonical-pull-fixture` | `672d47437` worktree | `canonical pull fixture verification passed` |
| `bun run test:backlink-single-cohort-benchmark` | `672d47437` worktree | `single-cohort legacy byte fixture verification passed` |
| `bun run test:backlink-diff-fixture` | `672d47437` worktree | `diff-vs-prior-run fixture verification passed` |
| `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `f50f53d69` | 322 pass, 0 fail |
| `bun run test:changed-reads` | `ea4c7a0b7` | `test:changed-reads: ok` |
| `akrogon run-check --name selftest` | `f50f53d69` | rc=0; 3732 pass, 0 fail (~88s; log `check-selftest-final.log`) |
| `akrogon run-check --name cheap` | `ea4c7a0b7` | rc=0 (~3 min; log `check-cheap-final.log`) |
| `AKROGON_BASE=d09a6f323… akrogon run-check --name test_changed` | `672d47437` | rc=0, `EXIT=0` (~18 min; log `check-test-changed-final.log`) |

Red-before for the leaf: `pull-rebuild.test.ts` 10/10 red and the ahrefs-runner SERP-skip case red on the pre-U1 head (`7e965040e`), per plan.md "Red-before". First `test_changed` on wave-1 commits: `test-changed-wave1.log`, EXIT=0.

## Criterion map

- C1 (rebuild + 3 target files, no `backlink_pull_result`): pull-rebuild test 1 + U3 doc diff removing the input/output.
- C2 (refusal with path, no pull): refusal cases; smoke-promotion now propagates entry failure.
- C3 (cluster_signature, competitor invariance): signature recompute + byte-identical target files cases.
- C4 (shares = refdomain shares, computed once): shares case recomputing from written classification.csv.
- C5 (no SERP query without cluster_id): ahrefs-runner "skips SERP" case, red on base, green now.
- C6 (pulled_at + host from discovery record): `--record-pulled-at` stamp, manifest host, ghost-folder refusal cases.

## Known limitations

- `test:changed` full-selection wall time ~18–20 minutes; earlier two detached attempts at this pass died on the 600 s tool timeout before flushing output (no recorded results).
- Lint emits ~1,954 pre-existing warnings/infos across the repo; unchanged by this leaf.
- Plan gap items (`analysis/patent-branded-share` row-count vs refdomain-count reading of shares; `cluster.csv` `link_count` column name) are recorded for review, not worked.

## Unverified criteria

None. All six done-criteria have passing proof on the committed head.

# Brief 1 — diff script, lib and contract (plan D1, D2, D3)

Worktree: use the checkout you were spawned in.
Leaf: prior-pack-diff. Wave 1, unit U1.

## 1. Goal

Create the deterministic diff stage: `scripts/diff-vs-prior-run.ts` plus `scripts/lib/run-diff.ts`, and update `libraries/run-diff-contract.md` so schema, hard-fails and semantics match code. You own the script, the lib and the contract file only.

## 2. Acceptance criteria

- `bun .claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts --manifest <run>/manifest.json` exits 0, writes `<run>/analysis/diff.json` atomically and prints the same RunDiff JSON on stdout.
- Prior pack root: `join(runRoot, "..","..","..","..", ".spec","shared","deliverables","seo","backlink-portfolio-audit", site_slug)` — mirror `scripts/promote-deliverable.ts` lines ~66-75.
- Prior pack reads exactly: `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`. Missing pack dir → baseline sentinel. Missing artifact → refuse `prior pack incomplete; missing <name>`.
- Current run reads: `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `analysis/shares.json`, `analysis/surge-findings.json`, `raw/toxic-links-summary.json`, `analysis/coverage-findings.json`. Any missing or unparseable input refuses naming the file. `manifest.json` missing `run_id` refuses.
- `toxic_tail`: current from `raw/toxic-links-summary.json.flagged_hosts`; prior from `findings.json.toxicity_summary.flagged_hosts`. Absent or non-array on either side refuses naming file+field.
- `cluster_shape.per_cluster[sig]`: `{current_count, prior_count, delta}` each `number | null` — absent side reports `null`, never 0. `added_clusters`/`removed_clusters` sorted signature lists.
- `service_page_coverage`: every `coverage_status` on both sides must be `zero|one|covered|unavailable`; other values refuse naming file + cluster signature. Missing entry on a side → `unavailable`; `changed` false when either side unavailable.
- `surge_clusters`: current from `analysis/surge-findings.json`, prior from `findings.json.patent_findings`, both filtered `detector_id === "patent-surge-detection"`; identity = `surge_id` metric else `ISOweek(window_start)|floor(log2(window_link_count))`; sets `new_surges`/`resolved_surges`/`persisting_surges` hold the full findings sorted by signature.
- `bucket_distribution.target`: counts from each side's `classification.csv` (`bucket,count` rows, bucket names underscored); `delta` per bucket.
- `brand_share`: from each side's `classification.csv` (branded/total). Never `findings.json`, never `analysis/shares.json` for the prior side (the pack has none; current `analysis/shares.json` is read for validation but brand_share is computed identically from CSV on both sides — if it disagrees with `shares.json.brand_share` refuse `INVALID_INPUT` naming shares.json).
- `competitor_benchmark` (new dimension): `{ [row_key]: { target: {current,prior,delta}, competitor_median: {current,prior,delta} } }`; `row_key` = `metric`, or `cluster_id|metric` when the CSV leads `cluster_id`. Values `number | null` (null on absent side); non-numeric cell refuses naming the file. Baseline leaves it `{}`. Segmented-current + blended-prior → migration baseline with `migration_baseline.reason = "prior competitor-benchmark.csv is blended and current run is segmented"`, checked after pack presence, before schema-version checks.
- Baseline sentinel: `baseline: true`, `prior_run_id: null`, `current_run_id` = `manifest.json.run_id`, empty sets/dimensions, current bucket + brand values with prior 0.
- `schema_version`: prior `findings.json` without it = 0; expected 1; mismatch refuses `prior findings.json schema_version=<v>, expected 1`.
- `DiffRefusal` error class mirrors `RebuildRefusal` (`code`, `detail`, stderr `CODE: detail`, exit 1). Codes: `USAGE`, `MISSING_INPUT`, `INVALID_INPUT`, `MISSING_PRIOR_ARTIFACT`, `INVALID_PRIOR_ARTIFACT`, `MISSING_PRIOR_FLAGGED_HOSTS`, `MISSING_CURRENT_FLAGGED_HOSTS`, `PRIOR_SCHEMA_VERSION`, `MISSING_RUN_ID`, `UNKNOWN_COVERAGE_STATE`.
- Reuse `parseCsvRows`, `readJsonFile`, `writeJsonAtomic` from `scripts/lib/pull-rebuild.ts`. No second CSV parser.
- Contract file updated to the schema above: nullable per_cluster, `competitor_benchmark` block, flagged_hosts sources + refusal, unknown-state refusal, `current_run_id` from manifest, new hard-fail entries, and the sentence: `no_longer_flagged` means the host was not seen in this window; it is never evidence the host is clean.

## 3. Read-first

- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` — current schema to revise.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — reuse exports; `RebuildRefusal` pattern; `writeTargetOutputs` shows bucket/CSV conventions.
- `.claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts` — entry-point pattern (args, stdout JSON, stderr refusal).
- `.claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts` — pack-root derivation, identity via `resolve-run-identity.ts --manifest`.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — the red tests your code must turn green (blocks `second-audit diff stage`, `diff refusals`, plus baseline behavior the promotion-stage tests rely on).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — what the spine seeds/overlays.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- NEW `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts` — pure functions building `RunDiff` from parsed inputs.
- NEW `.claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts` — CLI entry (`#!/usr/bin/env bun`, `--manifest` arg parsing identical shape to rebuild entry).
- EDIT `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` — schema + hard-fails per section 2.
- Must land before U4 (capture unit). Disjoint from U2/U3.

## 5. Do-not

- Do NOT write or edit any test file; a red planned test is a mismatch returned to A.
- Do NOT touch `subroutines/` docs, `SKILL.md`, `package.json`, fixtures or recordings — those are U2/U3/U4.
- Do NOT invent fallback values for missing inputs; every absence refuses.
- Do NOT add dependencies or docstrings to unchanged code.
- Return a mismatch with evidence instead of changing an interface or criterion; the exception is a revised brief from A.

## 6. Ordered steps

1. Write `lib/run-diff.ts` (parsers for each input file, builders per dimension, baseline + migration sentinels, refusals).
2. Write `diff-vs-prior-run.ts` entry (arg parse, manifest read, pack resolve, call builder, write `analysis/diff.json`, print RunDiff).
3. Rewrite `run-diff-contract.md` sections per section 2.
4. Smoke on a hand-made temp tree is fine for iteration only — final green comes from the spine suite run by A; do not add test files.

Advisory size: ~2 files + 1 doc, under 40 turns.

## 7. Commands

- `bun run hooks:typecheck` — must pass.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — expect only the planned red failures to change (many stay red until U4 recordings land; the `missing current diff input`/`coverage-state`/pack-corruption cases exercise your script once the spine seeds run-2 — if they fail for a script-side reason like wrong message text, fix the script).

## 8. Done-when, evidence and report

Script + lib + contract committed on your worktree's branch; typecheck clean; the six refusal tests in the spine suite reach your script (status/message asserts run, not just seed errors). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

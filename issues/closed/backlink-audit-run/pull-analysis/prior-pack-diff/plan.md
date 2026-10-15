# Plan: prior-pack-diff

Debate off (`debate: "no"`): direct synthesis from brief and design. All five blockers merged; worktree carries their outputs.

## Decisions

- **D1** — `scripts/diff-vs-prior-run.ts --manifest <run>/manifest.json`: prior pack root is `join(runRoot, "..","..","..","..", ".spec","shared","deliverables","seo","backlink-portfolio-audit", site_slug)`, mirroring `promote-deliverable.ts:66-75`. Stdout: the RunDiff JSON (mirroring `rebuild-analysis-inputs.ts`). Refusals exit 1 with `CODE: detail` on stderr via a `DiffRefusal` class mirroring `RebuildRefusal`. Reuses `parseCsvRows`, `readJsonFile`, `writeJsonAtomic` from `scripts/lib/pull-rebuild.ts`; diff logic lives in `scripts/lib/run-diff.ts`.
- **D2** — Inputs: prior pack reads exactly `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv` (5a). Current run reads `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `analysis/shares.json`, `analysis/surge-findings.json`, `raw/toxic-links-summary.json`, `analysis/coverage-findings.json`. Writes `analysis/diff.json`. Design's six-file list predates the contract's segmented-benchmark rule; the competitor-benchmark dimension needs the current CSV to satisfy "reports ... competitor changes" (design wins on the benchmark machinery; noted for review).
- **D3** — Contract (`libraries/run-diff-contract.md`):
  - `cluster_shape.per_cluster[sig]` fields become `number | null`: a signature absent on a side reports `null` for that side's count and `null` delta, never 0.
  - `service_page_coverage`: every `coverage_status` on both sides must be one of `zero|one|covered|unavailable`; any other value refuses naming the file and signature.
  - `toxic_tail`: prior side reads `findings.json.toxicity_summary.flagged_hosts`; current side reads `raw/toxic-links-summary.json.flagged_hosts`. Missing or non-array on either side refuses naming the file and field. `no_longer_flagged` entries mean "not seen in this window", never evidence the host is clean; the clause lands in the contract.
  - New `competitor_benchmark` dimension: rows keyed by existing row key (`metric`, or `cluster_id|metric` when segmented); `target`/`competitor_median` carry `{current, prior, delta}` with `null` on an absent side. Segmented-vs-blended keeps the migration baseline.
  - Baseline sentinel's `current_run_id` reads `manifest.json.run_id` (current `findings.json` does not exist pre-consolidation; contract currently cites it — resolved to manifest).
  - Hard-fail list gains: current input file missing or invalid names the file; prior `flagged_hosts` absent names `findings.json: toxicity_summary.flagged_hosts`; unknown coverage state names the file and signature.
- **D4** — Docs/stages: `diff-vs-prior-run.md` becomes script invocation (input `manifest_path`, agent procedure deleted); `patent-surge-detection.md` gains `analysis/surge-findings.json` as an `outputs_written` file holding the emitted `PatentFinding[]` for target and competitors; `findings-consolidate.md` reads `run_diff` from `analysis/diff.json` verbatim (write order: script writes diff, consolidation embeds it); `phases/whole-skill-analysis.md` step 13 names the script; `SKILL.md` subroutine-table row updated to `manifest_path` input; `docs/diff-resolution.md` restates writer/script behavior; `verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/` and the `test:backlink-diff-fixture` package.json script plus its `framework:verify:rest-b` entry are deleted.
- **D5** — Second audit: `make-slice.py` gains a `--run second` variant writing `kit/fixtures/pull-slice-second/` (target `run_id` `2026-10-14T00-00-00Z`): deterministic row rewrites, adds and drops so the rebuilt run yields added and removed clusters, changed bucket counts, changed `flagged_hosts`, and changed competitor rows; `PROVENANCE.md` extended.
- **D6** — `capture-audit.ts` parameterized by case: `analysis-second` seeds the second slice, materializes run-1's `input`+`output` files inside the consumer, runs the real `promote-deliverable.ts` to produce the prior pack, records it under `recordings/analysis-second/prior-pack/` (tokenized), then launches the real `claude -p` session. `analysis-happy` and `review-promote` are re-captured: run-1's `output/` gains `surge-findings.json` and a script-produced `diff.json`, and `review-promote`'s `input` mirrors the new run-1 output.
- **D7** — Spine test additions (`backlink-audit-spine.test.ts`, helpers local to the file): `recordings/analysis-second/` provenance and nine-artifact pack checks; run-2 replay `seed → rebuild → coverage → overlay agent outputs (diff.json excluded) → build-disavow → run diff script → overlay findings/reports → completion`; fresh `analysis/diff.json` equals recorded `diff.json` byte-for-byte and equals `findings.run_diff` verbatim; `diff.baseline === false`, `prior_run_id === RUN_ID`, non-empty `cluster_shape` and `competitor_benchmark` deltas, `toxic_tail` covering criterion 3; refusal cases on a real pack/tree for missing prior artifact, unparseable prior `findings.json`, `schema_version` mismatch, absent prior `flagged_hosts`, missing current input, and unknown coverage state; run-1 replay and transcript assert `diff-vs-prior-run.ts` ran for real.

## Read-first

- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` — RunDiff schema, hard-fails, signatures.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — reuse exports; writer output shapes.
- `.claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts` — pack-root derivation to mirror.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — dispatch order; diff stage is step 13, disavow at 12, consolidation at 14.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` — `flagged_hosts` source (build-disavow writes `raw/toxic-links-summary.json` and manifest summary).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` + `scripts/capture-audit.ts` + `scripts/capture-review.ts` — recording layout, `<consumer>` tokenization, launch/replay helpers.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — spine structure, `DETERMINISTIC_OWNED`, promotion stage.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/{make-slice.py,PROVENANCE.md,manifest.json}` — slice writer and taxonomy keys.
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` — what gets deleted (fixture-only schema, key drift at lines 88-92, 161-195).
- `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md` — pack path resolution doc.

## Interfaces

- `bun scripts/diff-vs-prior-run.ts --manifest <run>/manifest.json` → stdout `RunDiff`, stderr `CODE: detail`, exit 0|1; writes `<run>/analysis/diff.json`.
- `analysis/surge-findings.json` — `PatentFinding[]` written by the agent stage, consumed by the script for `surge_clusters`.
- `recordings/analysis-second/` layout: `meta.json`, `session.json`, `handoff.json`, `transcript-child.jsonl`, `captures/`, `input/`, `output/`, `prior-pack/` (nine artifacts).
- `DiffRefusal` codes: `USAGE`, `MISSING_INPUT`, `INVALID_INPUT`, `MISSING_PRIOR_ARTIFACT`, `INVALID_PRIOR_ARTIFACT`, `MISSING_PRIOR_FLAGGED_HOSTS`, `PRIOR_SCHEMA_VERSION`, `MISSING_RUN_ID`, `UNKNOWN_COVERAGE_STATE`, `MISSING_CURRENT_FLAGGED_HOSTS`.

## Waves

Wave 1 (independent):
- **U1** — `scripts/lib/run-diff.ts`, `scripts/diff-vs-prior-run.ts`, `libraries/run-diff-contract.md` edits (D1-D3).
- **U2** — `subroutines/analysis/diff-vs-prior-run.md`, `patent-surge-detection.md`, `findings-consolidate.md`, `phases/whole-skill-analysis.md`, `SKILL.md`, `docs/diff-resolution.md`, deletions (`verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/`, `test:backlink-diff-fixture` script + `rest-b` entry) (D4).
- **U3** — `kit/fixtures/pull-slice/make-slice.py` variant, `kit/fixtures/pull-slice-second/` output, `pull-slice/PROVENANCE.md` (D5). No shared test resource; disjoint paths.

Wave 2 (needs wave 1's script, stage docs and second slice):
- **U4** — `scripts/capture-audit.ts` parameterization + `analysis-second` capture; re-capture `analysis-happy`; re-capture `review-promote` via `capture-review.ts`; any replay-side adjustments inside the spine test file (D6, D7 leftovers). Shared test resource: the real `claude -p` capture lane — one unit serializes it.

## Done-criteria → proof

- **C1** (two audits, real pack, per-cluster/competitor/toxic-tail changes): new tests in `backlink-audit-spine.test.ts` — recorded pack equals nine artifacts, `prior_run_id === "2026-10-13T00-00-00Z"`, non-empty `cluster_shape.per_cluster`/`added`/`removed`, `competitor_benchmark` and `toxic_tail` entries on the fresh script diff. Proof: `akrogon run-check --name 'cheap' -- sh -c '... bun run framework:verify:cheap ...'` (contains `test:backlink-audit-spine`). Size: minutes. Rerun trigger: any change under `diff-vs-prior-run.ts`, `lib/run-diff.ts`, slice fixtures or recordings. Catches: pack not really promoted, prose-produced diff, empty delta claims.
- **C2** (refusals naming file/field): four pack-side and one current-side refusal tests above. Same command. Size: seconds inside the suite. Catches: silent defaulting, vague errors.
- **C3** (absent host = not seen this window): assert `toxic_tail.no_longer_flagged` contains exactly a host present in prior `flagged_hosts` and absent from current `raw/toxic-links-summary.json` — slice authored to produce this. Same command.
- **C4** (missing cluster = null, never default; unknown coverage state refuses): `per_cluster` null-side asserts on the real run-2 diff; corrupted `coverage-findings.json` refusal. Same command.
- **C5** (script runs for real, feeds consolidation, prose+verifier deleted): run-2 replay equality `diff.json`↔`findings.run_diff`, transcript token `diff-vs-prior-run.ts`, run-1 transcript token; grep-style assertions the deleted paths are absent and `diff-vs-prior-run.md` names the script. Same command.

Red evidence (commit `5c4c7661d`, `akrogon run-check --name 'spine-diff-red' -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`, 15 fail / 19 pass):

- C1: `the recorded prior pack is the promoted nine artifacts` → `prior-pack/` empty vs `PACK_DEST`; `the script reproduces the recorded diff` → run-2 rebuild fails on missing `manifest.json` (no `analysis-second/input/`); `a cluster missing on one side reports null` and `a host absent from current flagged_hosts` → same seed failure.
- C2: `a missing prior pack artifact`/`an unparseable prior findings.json`/`without flagged_hosts`/`schema_version mismatch`/`a missing current diff input`/`a coverage state outside the contract` → all red at `expect(rebuild.status).toBe(0)` on the unrecorded second slice; the script file does not exist.
- C3: covered by `a host absent from current flagged_hosts lands in no_longer_flagged` red above.
- C4: `a cluster missing on one side reports null for that side` and the unknown-coverage-state refusal, both red above.
- C5: `analysis-second carries meta, session, handoff...` → `analysis-second/meta.json missing`; `the recorded transcript shows the diff script ran` → ENOENT `transcript-child.jsonl`; `the first-audit recording transcript shows the diff script` → transcript lacks `diff-vs-prior-run.ts` (prose-written diff.json); `the agent-run comparison procedure is gone` → doc lacks `diff-vs-prior-run.ts`; `the fixture-only verifier and its fixture tree are deleted` → both still exist.

## Slow-run / restart boundaries

One blocking suite (`test:backlink-audit-spine`, inside `framework:verify:cheap`). Captures are the slow lane: one `analysis-second` capture plus `analysis-happy` and `review-promote` re-captures, each rerunnable end-to-end via `capture-audit.ts` / `capture-review.ts` (they refuse a dirty tree and wipe untracked case leftovers).

## Env / grants

`akrogon status` shows no `Missing:` env lines; `env_names` empty. `claude -p` capture grant proven by readiness.yaml (session 6dce2365, 2026-10-12) — reused for the two required captures, recorded in this pass's artifacts.

## Implementation notes (2026-10-14)

- `analysis/surge-findings.json` content: the `PatentFinding[]` value the `patent-surge-detection` stage already emits (target + competitors), written verbatim to disk so the diff script can read it pre-consolidation; `surge_clusters` reads it filtered to `detector_id === "patent-surge-detection"`.
- Prior `brand_share`: computed from prior `classification.csv` (branded/total), never from `findings.json` (no such top-level key in the writer's schema) and never from prior `diff.json` (not a declared prior read).
- `RunDiff.competitor_benchmark`: `{ [row_key]: { target: {current,prior,delta}, competitor_median: {current,prior,delta} } }`; `row_key` is `metric`, or `cluster_id|metric` when segmented. Non-numeric cell refuses naming the file. Baseline leaves it `{}`.
- `baseline` `current_run_id` reads `manifest.json.run_id`; the contract's `findings.json`-based rule is pre-consolidation-impossible and is corrected in D3's edit.
- Capture driver: `capture-audit.ts` gains `--case analysis-second` (default keeps `analysis-happy`); second case seeds `kit/fixtures/pull-slice-second`, materializes `recordings/analysis-happy/{input,output}` into the consumer run dir, runs `promote-deliverable.ts`, snapshots the pack into `recordings/analysis-second/prior-pack/`, then launches.
- `Test-Change` trailers: one per `src/test-files.ts`-matched path changed, added or deleted; workers generate the full list per commit.

## Docs affected

`.claude/skills/test-audit-backlink-portfolio/` SKILL.md, docs/diff-resolution.md, libraries/run-diff-contract.md, subroutines/analysis/{diff-vs-prior-run,patent-surge-detection,findings-consolidate}.md, subroutines/phases/whole-skill-analysis.md, kit/fixtures/pull-slice/PROVENANCE.md, kit/fixtures/pull-slice-second/PROVENANCE.md (new), `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` (recording index). No doc outside the skill/test fixture tree.

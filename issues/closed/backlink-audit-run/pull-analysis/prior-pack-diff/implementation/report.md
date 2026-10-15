# Implementation report: prior-pack-diff

## Base and head

- Base (AKROGON_BASE): `3f0cf70f7985a0e2685fbdd174220f32b6006aa9` (origin/main at implement start).
- Refresh: rebase onto `origin/main` before first unit (clean, 1 commit replayed) and after the last unit (clean, 11 commits replayed onto same base tip).
- Final head: `7456309732b19a29e37ca070b0d95457520796eb`.

## Waves and workers

| Unit | Brief | Commit(s) | Result |
|---|---|---|---|
| U1 diff script+lib+contract | brief-1 | `2ac04f504` | worker green; smoke-verified all refusal paths |
| U2 stage docs + deletions | brief-2 | `8479fa53c` | worker green; 95 Test-Change trailers |
| U3 second slice | brief-3 | `4df3dd895` | worker green (flagged_hosts `[]→[spam-src-101]`) |
| U3b run-1 toxic host | brief-3b | `ce3d75e30` | run-1 `["spam-src-100.test"]` → run-2 drops it, satisfying `no_longer_flagged` |
| U4 capture driver + 3 recordings | brief-4 | `fc4dfcd2b`, `2c45c01fd`, `0dcc97317`, `641e99035`, `745630973` | real `claude -p` sessions; spine 34/34 |
| A correction | — | `a9002b3ed` | dead CSV pair dropped from cohort verifier + aggregation case removal |

Worker worktrees `prior-pack-diff-u{1,2,3,4}` all removed. Every worker commit cherry-picked; `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` rerun after picks.

## Changes and reasons

- `scripts/diff-vs-prior-run.ts`, `scripts/lib/run-diff.ts` (new): deterministic diff; `--manifest`; prior pack = promoted nine at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site>` reading exactly findings.json/classification.csv/cluster.csv/competitor-benchmark.csv; current reads the six pre-consolidation files plus current `competitor-benchmark.csv`; writes `analysis/diff.json`, prints RunDiff, `CODE: detail` refusals.
- `libraries/run-diff-contract.md`: nullable `per_cluster` sides, `competitor_benchmark` dimension, flagged_hosts sources+refusals, unknown-coverage-state refusal, `current_run_id` from manifest, `no_longer_flagged` = not-seen clause.
- `subroutines/analysis/{diff-vs-prior-run,patent-surge-detection,findings-consolidate}.md`, `phases/whole-skill-analysis.md`, `SKILL.md`, `docs/diff-resolution.md`: stage calls the script; surge writes `analysis/surge-findings.json`; consolidation embeds `analysis/diff.json`.
- Deleted: `scripts/verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/` (95 files), `test:backlink-diff-fixture` + `rest-b` token — criterion 5.
- `verify-single-cohort-benchmark-fixture.py` + `fixture-runner-aggregation.test.ts`: dead CSV byte pair and verifier case removed (its left side lived in the deleted fixture; no committed writer output carries those bytes).
- `kit/fixtures/pull-slice{,-second}/` + `make-slice.py` + PROVENANCE: `--run second` variant; run-1 gains in-window toxic host `spam-src-100.test`, run-2 drops it and adds `spam-src-101.test`.
- `capture-audit.ts` `--case` parameterization; recordings `analysis-happy` re-captured, `analysis-second` new (incl. `prior-pack/` nine artifacts produced by real `promote-deliverable.ts` inside the consumer), `review-promote` re-captured over the new run-1.

## Proof (each criterion → command → result)

All criteria proven by `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` (34/34 pass, 1.24s) inside the blocking check:

- `akrogon run-check --name 'cheap' -- sh -c 'flock ... bun install ... && akrogon guard own-modules && bun run framework:verify:cheap'` → exit 0, 0 failures on `745630973` (~3 min wall each run, run twice).
- `akrogon verify` → `verify leaf 745630973...: green` on a fresh checkout (~2 min wall). Receipt log: `implementation/check-cheap-1792019297130-3117390.log`.

| Criterion | Proof | Result |
|---|---|---|
| 1 two audits, real pack, per-cluster/competitor/toxic-tail changes | `second-audit diff stage` + `recorded prior pack is the promoted nine artifacts` | pass: baseline false, `prior_run_id` run-1, added+removed clusters, `competitor_benchmark` non-empty |
| 2 refusals name file/field | six `diff refusals` cases on the real pack/tree | pass, naming artifact/field/state |
| 3 absent host = not seen this window | `no_longer_flagged` assert on real diff | pass: `spam-src-100.test` reported not-seen |
| 4 missing cluster null; unknown coverage state refuses | `per_cluster` null-side asserts + corrupted coverage refusal | pass |
| 5 script real, feeds consolidation, prose+verifier deleted | byte-equality diff↔recorded, `findings.run_diff` embed, transcript token, deletion asserts | pass |

## Slow runs

- Three real `claude -p` captures by the U4 worker (~10 min each, serial): `analysis-happy` re-capture, `analysis-second` capture, `review-promote` re-capture. One `analysis-happy` attempt was killed by a harness cell timeout; worker cleaned the partial state and re-ran under `setsid` — final captures all exited 0 with `evidence_dir_gone=true trust_entries_under_root=0`.
- `akrogon verify`: background run `/tmp/run.XHCrrX`, exit 0.

## Grant reuse

`claude -p` headless capture under the readiness.yaml proof (session 6dce2365, 2026-10-12, operator Claude Code login, no API key). Operations: three skill-dispatch captures on the leaf worktree — inside the grant's operation/identity. Created session IDs recorded in each recording's `meta.json`/`session.json`.

## Known limitations

- `pull-slice` run-1 bytes changed (added synthetic `spam-src-100.test`); neighboring slice consumers (`pull-rebuild.test.ts`, `coverage-unavailable.test.ts`) re-verified green.
- The cohort verifier's CSV byte pair had no surviving committed counterpart after the fixture deletion; the pair (and its aggregation case) was dropped — recorded above for review visibility.
- Recorded `analysis-happy` diff.json is the script's baseline output; run-1 replay overlays it rather than re-running the script (no prior pack exists for run-1).

## Unverified criteria

None.

## check.fix — 2026-10-15 (red merge ending)

Merge attempt `b00ef851-163f-4cc5-9d61-6b2ba661e6e7` went red on `02025944e` (base `9c83efac607b3305778d6657099d1a63129c4376`). Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock ... bun install ... && akrogon guard own-modules && bun run framework:verify'`, log `implementation/check-verify-1792019801778-3350263.log`, three `hooks:selftest` failures all caused by this leaf's diff.

Reproducing command (narrowest): `akrogon run-check --name 'checkfix-red' -- sh -c 'bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/verify-aliases.test.ts'` → 3 fail on rejected head `02025944e` (M1 stale `current_run_artifacts` debt entry; M2 uncatalogued `manifest_path` required-vs-optional conflict; M3 `runsOnlyDeletedFiles` not seeing the retired python3 script).

Repairs (A corrections, one commit each):
- `c626bfdaa` — M1: remove stale `KNOWN_OBJECT_INPUT_DEFECTS` entry. `m1-green`: object-inputs test pass.
- `4c8e93b52` — M2: catalogue `analysis/diff-vs-prior-run:manifest_path` beside its 24 identical sibling debt entries. `m2-green`: required-vs-optional test pass.
- `6c9309f0e` — M3: `runsOnlyDeletedFiles` treats `python3 <file>` like `bun <file>` (flags skipped), plus three expects in the existing detector test. `m3-green`: both files 339 pass / 0 fail.

Refresh: rebase check clean, branch already on merge base. Proof rerun: `akrogon run-check --name 'cheap' -- ... framework:verify:cheap` exit 0 (spine 36/36). `akrogon verify` on `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9` → `verify leaf ...: green`, log `implementation/check-cheap-1792020008465-3493338.log`. Rerun head/base: head `6c9309f0e`, base `9c83efac6` — green. No merge_checks run by A beyond the recorded reproducer rerun inside cheap/verify; the merge attempt reruns the full chain itself.

## check.fix — F3 (merge verify rerun)

F3 correction: the exact configured merge command, run as recorded in merge attempt b00ef851 — `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''` — executed on rerun base `9c83efac607b3305778d6657099d1a63129c4376`, rerun head `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9` (unchanged since repair). Rejected base `9c83efac607b3305778d6657099d1a63129c4376`, rejected head `02025944eacfe95ec80e6d8e19541348e3c9eb4c`. Result: exit 0, 0 `(fail)` lines across the full fast+core chain. Log: `implementation/check-verify-1792020477183-3595364.log` (run dbdb17fc-826f-4206-bd6b-d1e3c1d34d5f, ~4 min wall).

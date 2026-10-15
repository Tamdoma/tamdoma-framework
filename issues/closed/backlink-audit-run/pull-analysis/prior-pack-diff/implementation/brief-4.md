# Brief 4 — capture drivers and recordings (plan D6, D7 leftovers)

Worktree: use the checkout you were spawned in.
Leaf: prior-pack-diff. Wave 2, unit U4. Prerequisites landed on the leaf lane: the diff script (`scripts/diff-vs-prior-run.ts`, `lib/run-diff.ts`), the rewritten stage docs, the deleted verifier/fixtures, and `kit/fixtures/pull-slice-second/`.

## 1. Goal

Extend `scripts/capture-audit.ts` with `--case analysis-second`, re-capture `analysis-happy` (its session now writes `analysis/surge-findings.json` and a script-produced `diff.json`), capture `analysis-second` (seeds `pull-slice-second`, first promotes run-1's recorded output inside the consumer), and re-capture `review-promote` (its `input` mirrors the new run-1 output). Recordings commit with `Test-Change:` trailers per file.

## 2. Acceptance criteria

- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` re-captures `analysis-happy` unchanged (no flag = old behavior).
- `bun .../capture-audit.ts --case analysis-second`:
  - seeds `seo/fixture-heating.test/backlink-pulls/2026-10-14T00-00-00Z/` from `kit/fixtures/pull-slice-second` (manifest + raw), adding the same `toxicity_window_days: 90` + `disavow_justification` manifest seed fields run-1 gets,
  - materializes run-1 into the consumer by copying `recordings/analysis-happy/input/**` and `output/**` into `seo/.../2026-10-13T00-00-00Z/` with `<consumer>` restored to `consumer.root` (copy the `capture-review.ts` `seedRun` pattern),
  - runs `bun <consumer>/​.claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts --manifest <run1>/manifest.json` inside the consumer; non-zero = fail,
  - snapshots the produced pack into `recordings/analysis-second/prior-pack/` (tokenized, run-tree-relative names under the pack root),
  - then launches the real `claude -p` analysis session on run-2 and records `input/`, `output/`, session/captures/meta exactly like `analysis-happy` (meta.case `analysis-second`, handoff `run_id` `2026-10-14T00-00-00Z`),
  - transcript must contain `diff-vs-prior-run.ts` and `surge-findings.json` (fail otherwise, like the existing token check).
- `bun .../capture-review.ts` re-captures `review-promote` on the new run-1 recording (existing driver already reseeds from `analysis-happy`; run it after the new `analysis-happy` lands).
- After all three land, `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` is fully green (34 tests).
- Recording commits carry `Test-Change: <path> <reason>` per added/changed file under `fixtures/` (one trailer per path; generate the list mechanically).

## 3. Read-first

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` and `capture-review.ts` — the drivers; `capture-review.ts` `seedRun`/`packAbs`/`recordPack` patterns show materializing a recorded run and snapshotting a pack.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — the red tests that must turn green; `rec2*` helpers define the `analysis-second` layout (`input/`, `output/`, `prior-pack/`).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — tokenization/restore rules.
- `.claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts` — what the pack write produces.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned: `scripts/capture-audit.ts`, `scripts/capture-review.ts` (if needed), `recordings/analysis-happy/**`, `recordings/analysis-second/**`, `recordings/review-promote/**`, `fixtures/backlink-audit-spine/README.md` (recording index). `replay.ts` is NOT yours — spine test helpers already handle run-2.

Requirements: worktree clean+committed before each capture (the consumer archives HEAD); each capture prints an absence check at the end (evidence dir gone, trust entries 0); run each capture once, serially.

## 5. Do-not

- Do NOT edit `backlink-audit-spine.test.ts`, `replay.ts`, or any test file — a red planned test is a mismatch to report, not a test edit.
- Do NOT hand-patch recording files; every output byte comes from a real session.
- Do NOT run captures in parallel or detached without waiting on exit; capture wall time ~10 min each is expected — run them with a long timeout or the shell `nohup` + `exit` file pattern and wait for the exit file.
- Do NOT commit without the `Test-Change` trailers.
- Do NOT create or touch `.env` files.
- Return a mismatch with evidence instead of scope changes; exception is a revised brief from A.

## 6. Ordered steps

1. Parameterize `capture-audit.ts` (`--case`, per-case `SLICE`/`RUN_ID`/`RECORDING_DIR`/`CASE`; add the pack-construction step for `analysis-second`). Commit the driver alone first — captures need a clean committed tree.
2. Run `capture-audit.ts` (default) → re-record `analysis-happy`. Verify transcript contains `diff-vs-prior-run.ts` and `output/analysis/surge-findings.json` exists.
3. Run `capture-audit.ts --case analysis-second` → record `analysis-second` incl. `prior-pack/`.
4. Run `capture-review.ts` → re-record `review-promote`.
5. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` → fully green; if any planned test is red for a recording-shape reason, that's a mismatch — report it, don't edit the test.
6. Commit recordings (trailer per file). If a capture fails mid-way, clean up and report the error; never fabricate output.

Advisory size: 1 driver + 3 recording runs, under 60 turns; captures dominate wall time.

## 7. Commands

- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (×2: default and `--case analysis-second`)
- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`
- `bun run hooks:typecheck` after driver edits.

## 8. Done-when, evidence and report

Driver parameterized; three recordings committed; spine suite 34/34 green. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Verification — parallel-selftest

## Checks (leaf head `68ea710cc`, all via `akrogon run-check` with the configured commands)

| Check | Result | Evidence |
|---|---|---|
| parity | pass | `implementation/check-parity-*.log` (newest) |
| contracts | pass | `implementation/check-contracts-*.log` (newest) |
| test | pass | `implementation/check-test-*.log` (newest) |
| test_changed | pass | `implementation/check-test_changed-*.log` (newest) |
| selftest | pass ×3 consecutive | `implementation/check-selftest-1791740843180-99826.log` is the one recorded flake; three consecutive greens precede/follow in the newest logs |
| cheap | pass | `implementation/check-cheap-*.log` (newest) |

## Criterion-by-criterion

1. Three consecutive `hooks:selftest` runs exit 0: **met** — 104.90s, 133.35s, 93.37s walls; one mid-sequence flake retried green per the comparison-record protocol (`compare-selftest.md`).
2. Forced-failure case exits non-zero: **met** — `parallel-selftest-exit.test.ts` green in every run; pre-wiring it was red on `--parallel` absence (proof in plan).
3. `--parallel=<N>` below core count with per-file timings: **met** — `--parallel=8` on a 32-core host; `--timings=.claude/hooks/selftest-timings.json` committed, keys are repo-relative, 250 files.
4. Isolation failures fixed without changing assertions: **met** — all failures traced to shared-state writers/renamers (u4-skill, stage-1, SKILL.md swaps, `violations.md`, `data/*.json`, lane argv, TMPDIR parent); every fix routes state private, trailers cite the source.
5. Keep/drop by measured `framework:verify`: **KEEP** — re-measured under check.fix (B's F1): baseline revision `6c1869090` = head minus wiring/proof only (documented measurement treatment, reconstructable via `git revert --no-commit 577acd5ee 1dda0b16e 445a5a7b5` on `af9dc7daf`), `fast` 381.7s + `core` 255.6s = 637s green; after = reviewed head, `fast` 124.4s + `core` 290.7s = ~415s green. Logs `implementation/baseline-verify-6c1869090.log` and `implementation/review-B-parallel-verify.log`.

## Shared-context refresh

`git fetch origin` at head `68ea710cc`: `origin/main` still `1a9e863f6` (unchanged since `AKROGON_BASE`).

## Merge-verify replay (F2)

- Rejected: attempt `7246e583`, base `f325a605`, top `fc096feb` — `implementation/merge-verify-console.log` (B preserved), exit 1 on the `page-line-missing`/`context-page-cli` race.
- Intermediate: `implementation/merge-verify-rerun-red-slot-render.log` — exposed `slot-render` + `variant-parity` races on the same base.
- Rerun: base `f325a605`, head `50bccfcb5`, `bun run framework:verify` exit 0 — fast 89.9s, core 242.3s — `implementation/merge-verify-rerun-green.log`.
- Round 3: post-repair selftest ×3 green on `d789cff75` (`selftest-post-f2-{1,2,3}.log`); replay on base `f325a605`/head `f9082debe` green after one `playback-probe` CDP-timeout flake retried green (`merge-verify-rerun-green-2.log`, `merge-verify-run9-playback-flake.log`).

## Out-of-scope repair

None. The `session-trace.ts` probe issue is documented as a residual risk for its owner, not repaired (un-owned file).

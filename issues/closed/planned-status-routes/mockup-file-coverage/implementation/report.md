# Implementation report: mockup-file-coverage

Serial-solo run (one unit in one wave per plan.md). No workers, no sub-briefs.

## Changed files

- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` — ported consumer 61909e327: `checkComponentCoverage` resolves a file `--mockup-path` to `[mockupPath]` instead of `walkFiles(mockupPath)`, which threw ENOTDIR on a file. Folder paths unchanged.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — planned test commit: `coverage-file-path-normal`/`coverage-file-path-strict` cases in `runSourceChecksSelfTest` (file mockup path → exit 0, `Component coverage: 0/2`).

Docs: none affected — `pre-page-gate.md` already documents `mockup_path` as a path input; no doc claimed folder-only.

## Commits

- `38f062d899` test(mockup-file-coverage): file --mockup-path runs check 7 on that file only (planned test, `Test-Change:` trailer carried)
- `1d53c9c0a0` fix(mockup-file-coverage): check 7 accepts a file --mockup-path

## Refresh

Fetch + rebase onto `origin/main`: branch already up to date; `AKROGON_BASE` = `901d53ef75ce342bac843220f365dde570acefc1`; head `1d53c9c0a0d99a4b988d8940c8eb644f594ca48b`.

## Setup

`bun install --frozen-lockfile --backend=copyfile` under the install flock — worktree had no `node_modules` on first check run (module-not-found on `@babel/parser`); installed 803 packages, then the suite ran.

## Commands and proofs

| Command | Commit | Result | Log |
|---|---|---|---|
| `npm run -s test:sb-arch-source-checks` (planning red) | `38f062d899` pre-product | FAIL: `coverage-file-path-normal`/`coverage-file-path-strict` red, ENOTDIR crash, exit 1; all folder cases green | `implementation/check-sb-arch-source-checks-1795231601781-2101104.log` |
| `npm run -s test:sb-arch-source-checks` (criterion proof) | `1d53c9c0a0` | PASS: 22/22 including `coverage-file-path-*` (exit 0, `0/2`) and folder cases | `implementation/check-sb-arch-source-checks-1795231642195-2161598.log` |
| `akrogon verify` (checks: cheap) | `1d53c9c0a0` | green receipt | `verify leaf 1d53c9c0a0d99a4b988d8940c8eb644f594ca48b: green` |

Done-criterion 1 proven: file path runs check 7 counting that file's sections only (`0/2` over a folder holding 4 sections), folder path walks as before (`coverage-ratio-*` green in the same runs).

## check.fix 2026-11-21 (review-B F1, handed to A)

F1: the folder cases matched any ratio line, so a partial folder scan would pass. Correction of a test expectation under the implement exception, citing brief criterion 1 / plan C2.

- Break shown red on head before commit: `structure-checks.js` walk reduced to `slice(0, 1)` → `coverage-ratio-normal`/`coverage-ratio-strict` FAIL with `Component coverage: 0/2`, `coverage-file-path-*` still green. Log: `implementation/check-sb-arch-source-checks-1795231903468-2299309.log`.
- Repair commit `7e8de2f0b`: `coverage-ratio-*` now requires `Component coverage: 0/4` in normal and strict modes, exit-0 kept. `Test-Change:` trailer carried. Prior commits `38f062d899`, `1d53c9c0a0`.
- Proof rerun on repaired head `7e8de2f0ba520e6261dac75664565d4d9098d45f`: `npm run -s test:sb-arch-source-checks` 22/22 green (`check-sb-arch-source-checks-1795231912777-2302386.log`); `akrogon verify` green (`verify leaf 7e8de2f0ba520e6261dac75664565d4d9098d45f: green`).

## Known limitations / unverified criteria

None. One criterion, proven. No model stage, no paid or live operation, no grants consumed.

## Count lines

No paid or live launches; no grant bounds touched.

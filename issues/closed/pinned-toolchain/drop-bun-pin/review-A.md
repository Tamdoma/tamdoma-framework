# Review A: drop-bun-pin

Base `25b9ba5ad3f090dc8980720babc44c53b1b164c1` (origin/main), reviewed head `55d7bcd955ba19c62a60a08c1473514fba50550c`. Initial review, blind of B.

## Scope check

9 files, +148/−253 across 3 commits:

- `1dedc71949` test commit: `bun-pin-drop.fixtures.ts` (new), `fixture-harness.ts` maxBuffer, `render-pinned-runtime.test.ts` PATH bun.
- `90748cd21` empty commit carrying the fixture-harness `Test-Change` trailer (split trailer block in the first commit missed citation; allowed form).
- `55d7bcd955` product commit: manifest, lock, script+test deletions, repro file, timings entry.

Plan checklist items 1-8 all land; D1-D9 hold. `engines.bun >=1.3.4` untouched (binding). `ffprobe-static`/`ffmpeg-static` trust entries untouched. `.github/workflows/release-branch.yml` `setup-bun` pin untouched (out of leaf surface per plan).

## Criterion-by-criterion judgment

1. **No node_modules/bun, no .bin/bun, cheap green without pin check.** Diff removes devDep + trust name + script + cheap token; lock diff drops `bun` and all 11 `@oven/bun-*` entries. Green: `check-c1-install-1794485255106` (frozen install, 804 pkgs, no bun paths), `check-cheap-1794485284442` exit 0. Red at base recorded: `check-c1-install-red-1794485134885`. Grep at head: no `verify-bun-pin`, no `bun:verify-pin`, no `@oven` refs outside the two deleted files' history. Conforms.
2. **Selftest runs the repro on the running bun.** `bun-runtime-pin.test.ts` keeps the `a spawnSync after…` test byte-identical (only header, describe name and the pin test changed); `check-hooks-selftest-1794485351080` runs it green (log line 9707, 116.7ms) inside 5047 tests; direct-file run `check-c2-repro-1794485257771` green. Silent-drop case was shown red at planning (`check-c2-repro-red-missing`). Timings entry correctly keeps the live file and drops the deleted one. Conforms.
3. **Consumer end-to-end.** `bun-pin-drop.fixtures.ts` reproduces the real broken state (published release `16d679d8`, `--ignore-scripts`, placeholder `bun.exe` and absent ffmpeg binary both asserted before the update), then asserts absent bun package/bin, present ffmpeg binary, and `bun run framework:update --check` exit 0 through the real runner. Green: `check-c3-consumer-1794485367464` `bun-pin-drop-ok`. Red at base: `check-c3-consumer-red4` — pinned package persists post-update, exactly the criterion's missing behavior. Conforms.
4. **Fixture harness maxBuffer change** — `gitTry` 64MB `maxBuffer`, Test-Change trailer cites the real ENOBUFS on ~19k-path `ls-tree`. Matches runner-side `GIT_MAX_BUFFER`; widens no behavior beyond output size. Conforms.
5. **render-pinned-runtime** — spawn moved to PATH `bun`, title updated; red shown on the simulated post-leaf state (`check-d6-render-red3`, ENOENT), green after (`check-d6-render-1794485258216`). Conforms.

## Docs/AREA check

One grep pass over `docs/`, `.claude/docs/`, `README.md`, `.claude/hooks/AREA.md`, `.claude/guides/`, `admin-factory-update/SKILL.md`: no text names `bun:verify-pin`, the pin, or `framework:verify:cheap` contents. Remaining `pin` hits are unrelated (integration CLI pin, fixture recordings, renderer bundle pins). No documented behavior changed beyond the check contents themselves — one line stands: docs unaffected.

## Test trailers (diff-level)

- `bun-runtime-pin.test.ts` (M) — cited in `55d7bcd955` with design Q3/3a source.
- `verify-bun-pin.test.ts` (D) — cited same commit, deletion with reason.
- `fixture-harness.ts` (M) — cited in `90748cd21`, real ENOBUFS evidence.
- `render-pinned-runtime.test.ts` (M) — cited in `1dedc71949`, real consequence (path cannot exist).
- `bun-pin-drop.fixtures.ts` (A) — new file, no citation required.
- `selftest-timings.json` — outside the test-file path rule, correctly uncited.

## Observations (not findings)

- The c3 fixture resolves the published release via `ls-remote <WORKTREE_ROOT> refs/remotes/origin/release`; a checkout that never fetched `origin/release` fails loudly with a named error (`no published release advertised`). Consequence today: none — the fixture suite runs only in framework checkouts that carry that ref, same constraint `publishRelease` already has (builds `main` locally).
- Bare `bun test`/`bun` spawns in this worktree resolve system bun 1.4.4, not a `.bin` binary — consistent pre/post leaf; recorded in report.

## Verdict

`ready` — all three done-criteria shown on the committed head with red-before/green-after evidence; no Fixes, no Nits.

Verification evidence: `check-c1-install-1794485255106-567100.log`, `check-cheap-1794485284442-567468.log`, `check-hooks-selftest-1794485351080-577411.log`, `check-c2-repro-1794485257771-567204.log`, `check-d6-render-1794485258216-567279.log`, `check-c3-consumer-1794485367464-633931.log`, `akrogon verify` green receipt on `55d7bcd955`.

# Brief: spawn-deadlines U4b — repair C8 test's missing-dependency simulation

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/spawn-deadlines-u2
All paths below are relative to that worktree.

## 1. Goal

Repair `video-intake-optimizer.test.ts` C8 under the brief's in-branch repair clause (no lock/feature/acceptance change; fail-first evidence recorded by A). The test currently renames `node_modules/ffmpeg-static` / `node_modules/ffprobe-static` directories and expects the spawned optimizer to fail naming the dependency. In a leaf worktree nested inside the registered checkout, Bun's require walks ancestors and finds the package in `/home/ivan/Work/infra/tamdoma/framework/node_modules/` — the child exits 0 and the test fails. This was reproduced red before any change.

## 2. Acceptance criteria

1. C8 hides the resolved binary files instead of the package directories, so the optimizer's `binaryPath` "no usable binary" branch fires: the child exits non-zero and its stderr+stdout names the package.
2. The mechanism works when the package resolves from ANY ancestor `node_modules` (leaf worktree nested in the registered checkout, detached worktree outside it, or the main checkout) — it resolves the binary path through the same `createRequire` anchored at the test file, then hides that resolved path.
3. Hidden path restores in `finally`, with the existing `process.pid` suffix convention.
4. The test still asserts BOTH the non-zero exit AND the package name in output, unchanged.
5. `bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts -t "C8"` passes in the worktree (after `bun install`).

## 3. Read-first list

- `.claude/hooks/tests/video-intake-optimizer.test.ts` — C8 test ~lines 623-640; module-level `require_ = createRequire(import.meta.url)` at ~line 32; `FFMPEG`/`FFPROBE` constants ~lines 33-34.
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` ~lines 178-195 (`require_('ffmpeg-static')` default export string; `require_('ffprobe-static').path`; throws when require fails OR when the resolved path is not a usable existing file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/tests/video-intake-optimizer.test.ts` C8 only: replace the per-package `pkgDir` rename with hiding the resolved binary path. Compute the paths like the module does:
  - `ffmpegPath = require_('ffmpeg-static') as string` → hide `ffmpegPath`
  - `ffprobePath = (require_('ffprobe-static') as { path: string }).path` → hide `ffprobePath`
  Iterate over `{ pkg: 'ffmpeg-static', bin: ffmpegPath }` and `{ pkg: 'ffprobe-static', bin: ffprobePath }`; rename `bin` to `bin + '.hidden-' + process.pid`, run `spawnSync('bun', [OPTIMIZER_SRC, '--spec-root', specRoot], { encoding: 'utf8' })`, assert `proc.status !== 0` and output contains `pkg`, restore in `finally`.
- Owns: `.claude/hooks/tests/video-intake-optimizer.test.ts` only.
- Shared test resource: the ffmpeg/ffprobe binaries this worktree's `node_modules` resolves to. The hidden window is one ~250 ms child spawn per package; the same hazard existed in the old code (hiding the package dir breaks `require('ffmpeg-static')` for parallel files identically). Do not widen the window; keep the try/finally tight around the single spawnSync.
- Must land after: nothing; independent of the other unit.

## 5. Do-not, reasons and exceptions

- Do not rename the whole package directory: ancestor resolution bypasses it (that's the bug).
- Do not change `binaryPath` or any production file: the repair scope is the test's simulation mechanism; production behavior (resolve project-local binaries) is unchanged — a worktree legitimately resolves its own or ancestor node_modules.
- Do not use env-var tricks (BUN_INSTALL_CACHE_DIR, NODE_PATH): verified not to prevent resolution — Bun still finds ancestor node_modules.
- Do not change the assertions or add new cases.
- If `spawnSync` output no longer names the package, return a mismatch with the child's stderr pasted.

## 6. Ordered steps

1. `bun install --frozen-lockfile` in your worktree.
2. Reproduce red (should take ~0.3 s): `PATH=$PWD/node_modules/.bin:$PATH bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts -t "C8"` — paste the failure into your report.
3. Apply the edit (criteria 1-4). Run the same command — green.
4. Run the full file once: `PATH=$PWD/node_modules/.bin:$PATH bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts` — all pass (the file has heavy ffmpeg tests with explicit timeouts; expect under ~3 min unloaded).
5. Run changed-test command (section 7).

Advisory size: 1 file, under 20 turns (the full-file run is the slow part).

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/spawn-deadlines-u2
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188 sh -c 'bun run hooks:parity && bun run contracts:verify'
```
This is the resolved test_changed command (AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188). If it is red, report the failing output verbatim.

## 8. Done-when, evidence and report

C8 green on the pinned runtime, full file green, section-7 command exits 0. Commit on the detached HEAD with message `test(video-intake): C8 hides the resolved binary so missing-dep simulation works in nested worktrees (spawn-deadlines)`. The commit changes an existing test file, so end the message with this trailer in the final trailer block:

Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts C8 simulation repaired because leaf worktrees resolve ancestor node_modules; no existing expectation changed

Report:
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

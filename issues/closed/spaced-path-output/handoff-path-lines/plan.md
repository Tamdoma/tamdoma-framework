# Plan: handoff-path-lines

## Decisions

- D1 (Q1c, locked): `batch-lane.ts` `emitHandoffs` prints each handoff's absolute path alone on its stdout line, shared by `create`, `rewrite` and `repair`; `repair`'s `OPERATOR_DISPOSITION:` lines stay on the same stdout. The `order` entries drop the `count` field. Header comment line reads `create/rewrite/repair print one absolute handoff path per line.`.
- D2 (Q2b, locked): every reader of that stdout takes the whole trimmed `.json` line. Shape becomes `.filter((line) => line.endsWith('.json'))` with no space-cut `.map`, at: `prepare-rendered-review.ts:433-437`; `record-composition-spine.ts` (two sites), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `run-extract-worker-reads-proof.ts`, `run-lookup-tools-proof.ts`, `run-variant-count-proofs.ts`, `run-batch-lane-trace.ts` (create + repair sites), `run-satellite-live-replay.ts` (repair; drop `slice(0, lastIndexOf(' '))`); fixture captures `capture-landing-composition.ts`, `capture-website.ts` (`path.relative(root, line)`), `schema-spine/capture.ts` create site. `capture.ts:235` `line.split(' ')[0]` reads pgrep output, not batch-lane: untouched. `prepare-briefs.ts` re-prints create stdout verbatim: pass-through, untouched. `gate-repairs.ts` `WRITTEN <path> <unit-count>` is a different producer: untouched.
- D3 (Open Q1 answered): the spaced `prepareRenderedReview` case gets its own scratch root inside the case. Spacing the shared module root runs every case under a spaced path and forces a global root rebind. The case builds `mkdtempSync(join(tmpdir(), 'test-audit-satellite-network spaced-'))`, mirrors the module setup (per-entry `.claude` symlinks, `node_modules` symlink, `git init`), binds it through `setRepoRootOverride` + `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` + `process.chdir` (the deliberate module binding from lesson 2026-10-10), calls `writeReviewNetwork` whose roots derive from `repoRoot()`/`rootSpecDir()` at call time, and restores cwd, env and `resetRepoRootCache()` in `finally`.
- D4 (Open Q2 answered): one live string-compare exists: `client-voice-spine.test.ts:1962` compares live `batch-lane create` stdout to the recorded `batch-lane create` `stdout` in the ecommerce `scripts.json`. Recorded batch-lane stdout strings holding `<path>.json <count>` are refreshed by dropping the trailing ` <count>` (expectation refresh, not a re-record): `ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}/scripts.json` (required by the test), `ecommerce/missing-fact/scripts.json`, `website/{happy,repair,rewrite}/scripts.json`, `local/recording/scripts.json` (stale-format same-line refresh). `verify-network.json` `WRITTEN ... 0` is verify-network's own producer output: untouched. `create.txt` artifacts under `composition-spine`, `mockup-bundle`, `mockup-video` recordings are capture documentation read by no test: refreshed the same way for consistency.
- D5: tests in `batch-scripts.test.ts` spawn the real `batch-lane.ts` by repoRoot path inside a spaced `createScratchRepo` (symlinked `.claude` resolves to the edited worktree copy), skill `write-batch`, so the same single test file is red at base and green after D1 without fixture-dependency ordering.

## Read-first

- `.claude/skills/_shared/scripts/batch-lane.ts` (`emitHandoffs` ~160-199, header ~14, `repair` 415+)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`prepareRenderedReview` 236+, `main` 440+)
- `.claude/hooks/tests/batch-scripts.test.ts` (harness, `writeFixture`, repair fixtures) and `.claude/hooks/tests/batch-lane-rewrite.test.ts` (`write-batch` + symlinked `.claude` pattern)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (scratch setup 75-105, `captureCase`, `withCaptureStub`, `writeReviewNetwork` 1911+)
- `.claude/hooks/tests/harness/scratch-repo.ts`; `.claude/skills/_shared/libraries/repo-paths/index.ts` (`setRepoRootOverride`, `resetRepoRootCache`)
- `issues/chart/spaced-path-output/forks/spaced-path-readers.md` (Taken Q1c/Q2b)

## Interfaces

- `emitHandoffs` stdout contract: `<absolute handoff path>\n` per emitted handoff; `repair` interleaves `OPERATOR_DISPOSITION:<unit>:<judgment>\n` before them.
- Reader contract: `stdout.trim().split('\n').map(trim).filter(line => line.endsWith('.json'))` — no space cut.
- `createScratchRepo(prefix)` already accepts a prefix containing a space.

## Waves

Serial-solo: every wave holds one unit.

| Wave | Unit | Owns | Needs |
|---|---|---|---|
| 1 | Producer + all readers + new criterion tests | `batch-lane.ts`, `prepare-rendered-review.ts`, 9 `.claude/workflow/scripts/` files, `batch-scripts.test.ts`, `run-fixtures.ts` | — |
| 2 | Fixture capture scripts + recorded stdout refresh | 3 `fixtures/*/scripts/capture*.ts`, 8 `scripts.json`, 4 `create.txt` | wave 1 (readers grep compares against new format) |

Docs affected: `batch-lane.ts` header comment only. `rendered-review-prep.md` and other prose do not describe the line shape; no other agent or human doc changes.

## Criterion mapping

### C1 — spaced scratch: create/rewrite/repair print one `.json` absolute-path line each; repair keeps `OPERATOR_DISPOSITION:`

- Test (new, red on base): `batch-scripts.test.ts` case `handoff stdout lines are bare absolute paths under a spaced root`:
  - `const spaced = createScratchRepo('batch scripts spaced-')`; `spacedRun` spawn with `cwd`/`CLAUDE_PROJECT_DIR = spaced.root`.
  - Fixture under `spacedFixture = join(spaced.root, '.temp/batch-scripts-spaced')`: manifest (units w1..w4, `unit_type`s from `write-batch` vocab, `spec_path`/`source_paths` pointing at staged files, `status: pending`), `assignments.yaml` with batches b1=[w1,w2], b2=[w3,w4], `objective.txt`, spec files, `gate-spaced/repairs.yaml` (envelope with `gate_handoff_id: gate-spaced`, `operator_dispositions: [{unit_id: w9, judgment: deferred}]`, one `violations` repair entry), `gate-handoff.json` (`outputs.log_path` → staged `gate-log.md` success log), so `dirname(repairs.yaml)` = `dirname(log_path)/gate-spaced` receipt dir.
  - `create`: expect code 0; `.json` lines count 2; each `=== join(spacedHandoffDir, emitted file)` and `existsSync`.
  - `rewrite --units w3`: 1 `.json` line, equals the emitted abs path.
  - `repair`: `.json` lines all satisfy `existsSync` under spaced root; stdout contains `OPERATOR_DISPOSITION:w9:deferred`.
  - Red on base: stdout lines are `<abs> <count>`, so `.json`-suffixed-line count is 0 and path equality fails.
- Proof command: `akrogon run-check --name batch-scripts-spaced -- bun test ./.claude/hooks/tests/batch-scripts.test.ts -t 'spaced'` — boundary: real `batch-lane.ts` CLI at a spaced consumer root. Size: seconds. Rerun: on any `emitHandoffs` or reader-contract change.
- Red on base (`check batch-scripts-spaced: 1 .../check-batch-scripts-spaced-1792605221124-172434.log`): create prints `/.../batch scripts spaced-oyuxeq/.temp/batch-scripts-spaced/handoffs/spc-r1-b1.json 2` so zero lines satisfy `endsWith('.json')`; create exited 0, assertion `createLines.length === 2` fails with received 0.

### C2 — spaced root: `prepareRenderedReview` returns and `main` prints each emitted handoff path

- Test (new, red on base): `run-fixtures.ts` captureCase `rendered-review prep emits full handoff paths at a spaced repo root`:
  - Per D3, build spaced scratch + bind; `writeReviewNetwork(spacedId, spacedControlRoot, [site-1, site-2])` (unique ids, not the `reviewNet` registry so `cleanupReviewNets` never sees spaced paths).
  - `withCaptureStub(() => prepareRenderedReview(networkId))` → assert `units === 2`, every `handoffs[i]` `startsWith(spacedRoot)`, `existsSync`, under `<networkRoot>/08-review/handoffs/`.
  - Spawn `main`: `Bun.spawnSync([process.execPath, resolve(checkoutRoot, '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts'), networkId2], { cwd: spacedRoot, env: { CLAUDE_PROJECT_DIR: spacedRoot, TAMDOMA_TEST_SPEC_ROOT: spacedSpec, SATELLITE_REVIEW_CAPTURE_STUB: '1' } })` on a second written network; assert first line `units=2 handoffs=<n>` then `existsSync`-able `.json` path lines under the spaced `08-review/handoffs/` and none outside it.
  - `finally`: restore cwd/env, `resetRepoRootCache()`, rm spaced root.
  - Red on base: `line.split(' ')[0]` truncates at the space; returned paths neither exist nor start with spacedRoot.
- Proof command: `akrogon run-check --name run-fixtures-spaced -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'spaced'` — boundary: real `prepareRenderedReview` + `main` over the capture stub. Size: minutes (module file runs all `--only`-matching cases; the filter excludes others). Rerun: on `prepareRenderedReview` or batch-lane stdout change.
- Red on base (`check run-fixtures-spaced: 1 .../check-run-fixtures-spaced-1792605287979-190126.log`): `handoff path truncated at the space: /var/tmp/.../test-audit-satellite-network` — `line.split(' ')[0]` returns the segment before ` spaced-` exactly as in issue #345.

### C3 — no reader of batch-lane handoff stdout selects/cuts by space or trailing count

- Proof: recorded grep in report over all listed sites: `grep -rn "split(' ')\[0\]\|split(\" \")\[0\]\|lastIndexOf(' ')\|\.json \\\\d+\$" .claude/workflow/scripts .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts .claude/hooks/tests/fixtures/*/scripts/` showing no batch-lane-stdout site (the pgrep `split(' ')[0]` at `capture.ts:235` and any non-handoff site is named in the report as excluded, not missed).
- Plus `hooks:typecheck` (covers `.claude/workflow/scripts/` and `batch-scripts.test.ts`), `skills:typecheck` (covers `prepare-rendered-review.ts` + `run-fixtures.ts` via `test-audit-satellite-network` entries), `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` for the D4 fixture refresh.
- Proof command: `akrogon run-check --name c3-readers -- sh -c 'bun run hooks:typecheck && bun run skills:typecheck && bun test ./.claude/hooks/tests/client-voice-spine.test.ts'` — boundary: typecheck over every edited reader plus the live-compare fixture test. Size: minutes. Rerun: on any reader edit.

## Risk notes

- `emitHandoffs` keeps `OPERATOR_DISPOSITION:` ahead of `.json` lines; C1 asserts both so a reader relying on line position is not introduced.
- The spaced `run-fixtures` case binds a second repo root in-process mid-run; every global (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, cwd, repo-root cache) is restored in `finally` so later cases see the original root (lesson 2026-10-10).
- Fixture-refresh scope is limited to stdout strings ending `.json <count>` under batch-lane-labelled steps/artifacts; no re-recording, no transcript edits.

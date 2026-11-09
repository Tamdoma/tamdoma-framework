# Map A: suite-test-isolation

Written before reading map-B.

## Observations (run 2026-11-08, scratch worktree at main cbc1a8d3ba, bun 1.4.4)

- O1 Reported four-dir command without `--isolate`: 1281 pass, 13 fail, 3 errors, 334 s. The 7 blueprint fails in #577 reproduce; 3 "Unhandled error between tests" ENOENT on `/tmp/pool-parity-<id>/.claude/schemas/operator-invariant.schema.yaml` (#578) reproduce. Extra fails: link-plan schema "copy is gone" and two font-gate browser cases (not in the intake). Log: scratchpad/run-shared.log.
- O2 Two-file probe: `process.env` set in file a is visible in file b under plain `bun test`, and `undefined` in b under `bun test --isolate`.
- O3 `bunfig.toml` `[test] isolate = true` is silently ignored in bun 1.4.4 (leak still visible). So isolation cannot be made the default by config.
- O4 `bun test --help`: `--parallel` implies `--isolate`; `--no-isolate` exists only with `--parallel`.
- O5 Every package.json script running these four dirs uses `--isolate` per dir (`test:provider-discovery`, `test:satellite-content`, `test:satellite-network-plan`, `test:satellite-network`). The reported command is a seat's ad hoc command, not a repo check.

## Mechanism (inspected code)

- `pool-parity.test.ts` calls `createTempProjectRoot('pool-parity-')` (sets `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`), and `stage()` re-sets both plus `resetRepoRootCache()` per test. Its `afterAll` only `rmSync(project.root)`: never `project.cleanup()` (which restores both vars) and never resets the repo-root cache.
- `repo-paths/index.ts` `detectRepoRoot` caches the root in module state and prefers `CLAUDE_PROJECT_DIR` over cwd.
- So every later file in a shared process resolves the repo root to the deleted pool-parity root. `operator-invariants.ts` `loadSchema` (module-load, via `resolveRepoPathField`) then reads the schema there: #578. The reporter's "chdir" claim is wrong: it is env plus cached root, not cwd.
- v2 tests (`v2-resume`, `v2-entry-phases`) deliberately keep `CLAUDE_PROJECT_DIR` = real repo and only rebind the spec root; in-process `validatePhaseSequence`/`resolveCanonicalPhaseTarget` then read the blueprint/manifest under the leaked root: plausible cause of #577. Probe running (pool-parity afterAll -> `project.cleanup(); resetRepoRootCache()`) to confirm.
- Same pattern (createTempProjectRoot without cleanup): validate-video-intake, validate-photo-intake, admin-satellite-discard fixture, plus 236 total helper users.

## Forks

- F1 Is a non-isolated shared run a supported way to run this repo's tests?
  - a) No: `--isolate` is the contract (lesson 2026-09-26 already says so). Fix only the leak that is a real bug (pool-parity never restoring env) and close the rest as not-a-defect. Smallest.
  - b) Yes: make every file restore what it changes so any composition passes. Large, unbounded (236 users), regresses silently with each new test.
  - Later risk of a: seats keep composing ad hoc non-isolated commands and filing reports. Removes nothing unless the ad hoc path is blocked or the error names the cause.
- F2 Where the #578 fix lands.
  - a) pool-parity afterAll restores env + cache (test-only, 1 line).
  - b) operator-invariants resolves its framework-owned schema from `import.meta.dir` (code-owned file, not project data). Removes the class for this module. Risk: consumer repos install `.claude` so module dir == repo `.claude`; same file either way.
  - c) both.
- F3 Does #577 share the root cause? Settled by probe, not a question if confirmed.
- F4 Should the font-gate and link-plan extra fails be in scope? Probably order/load effects; out of handed scope unless the probe shows the same leak.

## Pitfalls

- Fixing pool-parity alone leaves the same leak in three other files; a guard (preload afterAll asserting env restored) would catch new ones but is a meta-checker (signpost 5b rejected).
- Test-only changes need checksum regeneration (lesson 2026-10-07) if hook tests are tracked in checksums.
- A done-criterion "full shared run passes" would rest on 13 fails we do not own (font gate, link-plan).

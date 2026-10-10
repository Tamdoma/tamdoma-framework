# Fork notes: binary-boundary, slot C, 2026-10-10

Blind. Read: fork binary-boundary.md, boundary.md (Taken), placement-merged.md, map-rebuttal-B.md R2, INTAKE.md, optimizer and test source. Probes P1-P8 ran in a scratch dir under /tmp with `--no-install` and a fixture-owned node_modules, removed after; no checkout node_modules or worktree was touched. Bun 1.4.2.

## Q1: where may the optimizer resolve ffmpeg/ffprobe from, and what enforces it

### Pick
The source checkout's own node_modules, the one nearest above the optimizer module itself, and nothing else. Two layers enforce it:
1. Structure (already locked): boundary 2a leaves exactly one node_modules on the ancestor walk from the optimizer file. Resolution is anchored at the module, `createRequire(import.meta.url)` (video-intake-optimizer.ts:173); cwd and specRoot play no part (probe P8: same result from a checkout cwd and from the fixture cwd).
2. Sensor in the optimizer (new, ~10 lines inside binaryPath :178-196): after `require_(pkg)`, compute `realpath(candidate)` and `realpath(nearest node_modules above import.meta.dir)`; refuse unless the first lies under the second, naming both paths. One containment check covers all three leak routes at once: a package export that points outside, a symlinked package whose target is outside (Bun's resolver already returns the realpath, probe P3, so the comparison sees the real location), and the `FFMPEG_BIN` environment override (ffmpeg-static index.js:16-17 returns `process.env.FFMPEG_BIN` verbatim; the header comment :6-8 "no PATH lookup ever runs" is false whenever that variable is set). Containment is under node_modules, not under node_modules/<pkg>, so Bun's isolated linker layout (node_modules/<pkg> -> node_modules/.bun/...) stays legal.
Answer to the fork's sub-question: a package export or symlink may not point outside the checkout's node_modules. Refuse it with the path named. Nothing in the repo depends on it (ffprobe-static builds from `__dirname`, ffmpeg-static from `__dirname` unless FFMPEG_BIN is set).
Reason: the sensor measures the true target (the binary that will be spawned) rather than a proxy (which directory holds the walk), so a future leak of any mechanism becomes a named red instead of a silent green. Cost: one realpath per binary per run, one test asserting the refusal with a fixture-planted outside symlink, and an update of the header comment.

### Rejected
- Explicit project root = CLI cwd: hooks (business-write-gate.ts, validate-video-intake.ts) and record-mockup-video.ts import the module from arbitrary cwds; binding lookup to cwd makes the same invocation pass or fail by where the shell sits. B R2 made the same point.
- Explicit project root = specRoot: specRoot is the .spec workspace with no node_modules (C8 and every CLI test pass a mkdtemp specRoot); binding deps there would fail every valid run or require a second install per spec root.
- Resolved-path check alone, no 2a: the check would have turned today's false green into a red naming the root path, but every leaf stays red until the root is cleaned. It is a sensor, not a fix.
- 2a alone, no check: holds for the walk but not for FFMPEG_BIN or a planted symlink; a false green cannot be named later.
- Unsetting FFMPEG_BIN in the optimizer instead of the containment check: covers one route only and mutates process state for the whole run.

### Evidence
- Practitioner, repo inspection 2026-10-10: :173 createRequire(import.meta.url); :178-196 binaryPath (require, string/default or .path, existsSync); :505 root = resolve(specRoot) used for judgments only; :516-517 binaries resolved at run time, not import time (so the missing-dependency message is the optimizer's own, probe P5). Production importers: hooks/validation/business-write-gate.ts, validate-video-intake.ts, _shared/scripts/mockup-bundle.ts, workflow/scripts/record-mockup-video.ts:73, integrations/lens/scripts/prove-mockup-video.ts:44.
- Practitioner, read-only cache copy 2026-10-10: ~/.bun/install/cache/ffmpeg-static@5.3.0 index.js:16-17 env override, :32-34 path.join(__dirname, ...); ffprobe-static@3.1.0 index.js:19-20 path.join(__dirname, ...), :27 exports.path.
- Practitioner, probe P3 2026-10-10: a node_modules/fakepkg symlink to an outside dir: require_.resolve returned the outside realpath directly; `__filename` inside the package was the outside path. So a symlink does escape the root today, and a realpath comparison catches it.
- Practitioner, probe P8 2026-10-10: the bundled optimizer run from the checkout cwd with a fixture-rooted module still failed to find ffmpeg-static; cwd is not on the walk.
- Practitioner, 2026-10-10: root checkout node_modules has no ffmpeg-static or ffprobe-static (lock 3a applied).

### Pitfalls
- Isolated linker or `bun link` packages resolve through symlinks under node_modules/.bun or to a workspace path; containment under the node_modules dir (not the package dir) removes the false red for the former; the latter is outside and should be red.
- `realpath` on a missing binary throws; keep the existing existsSync check first, so the message stays "no usable binary".
- The header comment :6-8 claims more than the code does; update it with the check so the next reader does not trust it.
- Hooks spawn the optimizer as a child; the env the child inherits includes FFMPEG_BIN from the agent's shell. The containment check covers it; nothing in akrogon needs to scrub env.

### Questions the fork does not ask
- Should the same containment rule apply to sharp (photo-intake-optimizer imports it at module load, so a leaked sharp fails earlier and differently)? Same mechanism, same check, one helper.
- Should the optimizer print the resolved binary path on success? One line makes positive proof and reproduction trivial in any seat log.

## Q2: how C8 proves a missing dependency without renaming packages in a live install

### Pick
F3a, made concrete: relocate the module under test, never the install. In a mkdtemp fixture root, create node_modules with read-only symlinks to the checkout's sharp and @img (the sharing pattern 14 tests already use) and no ffmpeg-static; `bun build --no-install --target=bun --external ffmpeg-static --external ffprobe-static --external sharp` the optimizer into fixture/optimizer.js (5 ms, 28 KB, probe P1); write bunfig `[install] auto = "disable"`; spawn `bun --no-install fixture/optimizer.js --spec-root <specRoot>`; expect non-zero and the package name. Probe P5 output, verbatim first line: `video-intake-optimizer failed: video-intake-optimizer requires the 'ffmpeg-static' package: Cannot find module 'ffmpeg-static'`, exit 1. Second case links ffmpeg-static and omits ffprobe-static. Positive case: link both, expect success (the other CLI tests :651-708 already cover the positive path against the live install). Nothing fetches, nothing is renamed, no finally block, no serialization, and the test is green in any checkout regardless of what any ancestor holds.
Reason: absence is created by construction in a place the test owns, which is the only arrangement where "missing" cannot be undone by another process and cannot be made false by an ancestor. Bundling, not source copying, because the optimizer has relative imports (:15 mockup-types, :16 photo-intake-optimizer) that the photo killer's string rewrite (photo-intake-optimizer.test.ts:338-351) would not survive. Cost: ~25 lines of test, bun build in the test's dependency on the bundler (already the runtime), 120 s timeout drops to seconds.

### Rejected
- F3c rename plus serialization: still mutates a shared install. `bun test --isolate` (package.json:8) runs files in separate processes, and the merge gate runs lint and typecheck beside selftest in the same leaf; a rename window breaks any concurrent reader. A SIGKILL or the 120 s timeout skips `finally` and leaves the leaf install broken for every later check. Serialization narrows the window; it does not remove the class.
- F3b resolver seam or stub: the test would not exercise require_, binaryPath or the CLI, which are the things C8 exists to prove; a stub proves the stub.
- Bun preload plugin to intercept the import: B's probe found onResolve did not intercept createRequire on the pinned runtime.
- Copy the source file and rewrite imports (photo pattern): breaks on the two relative imports; every added import needs another rewrite.
- Environment override FFMPEG_BIN=/nonexistent to force failure: proves the "no usable binary" branch, not the missing-package branch, and after Q1 it is refused anyway.
- Something Q1 makes possible: with the containment check, C8 could plant an outside symlink and assert the refusal; that is a new Q1 test, not a replacement for the missing-package proof.

### Evidence
- Practitioner, probes P1, P5, P7, P8 2026-10-10 (scratch under /tmp, removed): bundle time 5 ms; missing-package run fails naming ffmpeg-static with exit 1; `require_.resolve('ffmpeg-static')` from the fixture fails; no node_modules in any ancestor of the scratch dir.
- Practitioner, probe P2 2026-10-10: with sharp absent too, the run died at module load on `Cannot find package 'sharp'`; sharp must be linked in the fixture or the test proves the wrong dependency.
- Practitioner, repo inspection 2026-10-10: C8 :625-641 renames NODE_MODULES/<pkg> (:37, the checkout's own) and restores in finally; other CLI tests spawn OPTIMIZER_SRC at :634, :651, :655, :673, :679, :697, :708.
- Practitioner, 2026-10-10: `hooks:selftest` is `bun test --isolate ./.claude/hooks/tests` (package.json:8).

### Pitfalls
- A stale `optimizer.js` reused between tests masks source changes; build into a fresh mkdtemp each run.
- Externals list drifts when a new package import lands in the optimizer; a missing external gets bundled from the checkout and the test still proves ffmpeg absence, so drift is safe, only slower.
- `--no-install` on the child and the fixture bunfig both exist so that a fixture with no node_modules cannot trigger auto-install; keep both, they cost nothing.
- Windows: ffmpeg-static appends .exe; the message asserts the package name only, so no change.

### Questions the fork does not ask
- Should the fixture-rooted bundle become the one shared helper for every "run the real CLI against a fixture" test in the hooks suite, replacing the per-test node_modules symlinks and the photo killer rewrite? One helper, one place to keep auto-install off.

## The class "a test mutates a shared install"
- Exists once. Grep of every test for rename, rm, chmod, write or mkdir targeting node_modules: C8 is the only site whose target is the checkout's install. deploy-core.test.ts:7188-7194 and run-backup.test.ts:267 write under a mkdtemp fixture's own node_modules (projectRoot :676, repoRoot :314); extract-worker-reads-proof.test.ts:33 writes a fixture .gitignore. The 14 symlink-sharing sites (extract-worker-reads-proof :34, check-shape-inline-trace :241, refine-writer-sync-gate :12, composition-spine :1605, writer-proof :278, client-voice-spine :921/:1086/:1153, website-rewrite :193, media-intake-spine :1121, finished-site-review :278, run-meta.test.mjs :17, operator-dispositions :39) read the install; they belong to install-sharing, not this class.
- What removes it for all cases, not just C8: two parts. (1) The rule: dependency absence is made by construction in a test-owned root (the Q2 pattern); no test may write under a path derived from the checkout. (2) A sensor that does not depend on reading tests: the selftest runner snapshots `lstat` name, mode and inode of every top-level entry of the checkout's node_modules before the run and compares after, failing with the differing entries named. 429 entries, under a millisecond. This catches any future rename, delete or chmod regardless of how the test does it, and it is the same shape as run-with-root-state-guard.ts (:62-83), which already checks a root-state violation regardless of child outcome; the snapshot can live there.
- Not chosen: a read-only bind mount of node_modules around the test runner (works, but is the namespace option placement rejected, and it hides the mutation attempt instead of naming it); a lint rule grepping tests for rename near node_modules (reads words, not behaviour; misses a helper).

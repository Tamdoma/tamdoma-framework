# Binary boundary merged notes, 2026-10-10

Sources: slots/binary-A.md, binary-B.md, binary-C.md.

## Q1. Resolution root and enforcement
- **Pick: the optimizer's own source checkout node_modules, enforced inside binaryPath by a realpath containment check, refusal names the resolved path (A,B,C).** cwd and specRoot play no part (A,B,C, C probe P8, B probe E4).
- Leak routes the check closes, each found by one slot:
  - NODE_PATH: Bun 1.4.2 createRequire resolves a bare name from NODE_PATH even with an empty local node_modules (A probe).
  - FFMPEG_BIN: ffmpeg-static index.js returns `process.env.FFMPEG_BIN` verbatim, so the optimizer header "no PATH lookup ever runs" (:6-8) is false when it is set (B E3, C cache index.js:16-17).
  - Symlinked package escaping the checkout: Bun returns the outside realpath (B E4, C P3).
- Where slots differ on the check's shape:
  - B: require the exact path `<checkout>/node_modules/<pkg>` (no bare-name walk), check the canonical package dir before loading it, then require the binary inside the canonical package.
  - A, C: bare require, then the binary realpath must sit under `<checkout>/node_modules`. C keeps existsSync first so the "no usable binary" message survives.
  - B's form also refuses before executing a planted parent package's code (B O4). A's and C's form is shorter.
- Allowed: symlinks into `<checkout>/node_modules/.bun` (isolated linker), checked by realpath (A,B,C). Refused: `bun link` to an outside workspace (C), FFMPEG_BIN pointing outside (B,C).
- Rejected (A,B,C): guard alone, cwd as root, specRoot as root. Rejected (A): explicit --project-root flag. Rejected (C): unsetting FFMPEG_BIN only.
- Cost: about ten lines, a refusal test, and a header comment fix (C). FFMPEG_BIN stops working as an escape, and no consumer of it was found (B,C).
- Open: apply the same rule to sharp (C). Print the resolved binary path on success (C). Is FFMPEG_BIN an intended feature (B, no evidence found).

## Q2. Proving absence
- **Pick (B,C): run the real CLI against a disposable fixture root where the package is absent by construction.**
  - C's concrete form, probed: `bun build --no-install --target=bun --external ffmpeg-static --external ffprobe-static --external sharp` the optimizer into a mkdtemp fixture (5 ms, 28 KB). The fixture node_modules symlinks only sharp and @img from the checkout, with the fixture bunfig `auto = "disable"`. Then `bun --no-install fixture/optimizer.js --spec-root <s>` exits 1 naming ffmpeg-static (P5). The second case omits only ffprobe-static.
  - B's form copies the real source closure instead of bundling, puts a usable package in the fixture parent to prove it cannot rescue the missing one, and plants PATH executables that record any call to prove no PATH spawn.
- A picked a pure-function seam test with a real createRequire rooted in a temp project. B and C reject it because it does not exercise the CLI wiring. A concedes: C's bundle removes the cost A gave for F3a.
- Rejected (A,B,C): F3c rename plus serialization (SIGKILL or the 120 s deadline skips finally and leaves the leaf install broken, and `bun test --isolate` plus lint/typecheck read concurrently). Rejected (B,C): stub (proves the stub). Rejected (C): source copy with import rewriting (two relative imports), FFMPEG_BIN=/nonexistent (wrong branch).
- Pitfalls: if sharp is absent the run dies on sharp first, so link sharp (C P2, B R5). A stale bundle masks source changes, so build into a fresh mkdtemp each run (C). The wrong failure could satisfy the test, so assert the package name, add a PATH marker and keep a positive case (B R9).

## The class "a test mutates a shared install"
- C8 is the only test that renames or deletes inside the checkout's top-level node_modules (A,B,C).
- B found a wider class: fixed fixture directories inside the checkout that install and later remove their own node_modules. These are shared between concurrent runs in the same leaf:
  - csp-spine.test.ts:52-56,255-265 and live-worker-proof.ts:434-438
  - emdash-kit/e2e.spec.ts:180-183,249-252
  - mpa-navigation, hero-small-h1, action-activation and motion-probe run.js
  - A race was not shown for each row (B).
- The 14 read-only symlink sites read the install and belong to install-sharing (A,C).
- What removes the class:
  - Rule (B,C): a test writes only under a root it created for that run. Absence and installs are made by construction there.
  - B D3: give the fixed-fixture writers above private roots per run.
  - C: a sensor that does not read test text. run-with-root-state-guard.ts (:62-83) snapshots lstat name, mode and inode of the checkout's top-level node_modules entries before selftest and compares after. 429 entries in under 1 ms. It fails naming the changed entries.
  - B Q4: prefer ownership checks at destructive operations, and no text gate (A,B,C agree on no text gate).
- Open (B): which leaf owns the fixed-fixture writers, or a split.

## Where slots differ
1. Q1 check shape: exact-path plus pre-load package check (B) vs bare require plus binary realpath under node_modules (A,C).
2. Q2 fixture build: bundle with externals (C) vs copied source closure (B). Add the parent-package rescue proof and the PATH marker (B)?
3. Class scope: C8 only plus a node_modules snapshot sensor (C) vs C8 plus private roots for the fixed-fixture installers (B).

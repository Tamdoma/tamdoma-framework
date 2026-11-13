# Merged notes: library-wiring (from the blind maps A, B, C, D)

The four opening maps answered the same questions blind, so they serve as this fork's blind notes. Tags name the seats whose map holds the line.

## Evidence

- 11 of 16 top-level `.claude/skills/_shared/libraries/*.test.ts` are reached by no script chain from `framework:verify` (A,B,C,D). The 5 reached: landing-census (`test:landing-census` in `framework:verify:rest-c`), site-design and site-design-constraint (`test:homepage-design`, rest-c), ranked-window and provider-ranking (`test:satellite-content`, rest-d) (B,C,D). Nothing outside package.json names those three scripts (D).
- All 11 pass at HEAD alone; page-measure 136-142 s, page-measure-runtime 34-37 s, satellite-site-capture 15-19 s, the rest under 7 s (A,B,C,D). All 11 in one call: 146 pass, 205 s (C). All 16 via `./.claude/skills/_shared/libraries/*.test.ts`: 227 pass, 206 s, top level only (D).
- `bun run` (Bun 1.4.4) expands a `*.test.ts` glob in a package.json script and does not enter subfolders: scratch package.json `echo ./libs/*.test.ts` printed the two top-level files only, and `bun test --isolate ./libs/*.test.ts` ran 2 files, skipping a red `libs/sub/c.test.ts` (A, 2026-11-13).
- A directory argument recurses into 18 nested files, including `browser-owner/` and `hosting-ledger/live.test.ts` (B,C,D).
- page-measure-runtime failed once in each of A's, B's and C's first runs (4 pass 1 fail) and passed alone on rerun (A,B,C). D's quiet run passed. Cause: `tmpPmEntries` snapshots the whole machine `/tmp` for `page-measure-*` and compares before and after; another page-measure process creating or removing an entry breaks it (A: entries appeared; B: pre-existing `page-measure-WqNARP` and `page-measure-profile-Tubo37` disappeared). The same test's child script already asserts its own link and real dir are gone after `closeBrowser` (B,C).
- `framework:verify:core` runs its entries with `bun run --parallel`; a logged core run took 481 s wall (D). `test:audit-satellite-network` takes 80-83 s today, 0.7 s of it `bun test` (C,D); with the 11 appended about 285 s, still under the longest core entry (C,D).
- `issues/config.yaml`: `checks` = `framework:verify:cheap` per leaf, `merge_checks` = `framework:verify` at merge (A,B,C,D).
- `.claude/guides/testing.md` "Cheaper-proof rule" / "Merge-cost duty": a leaf raising a heavy suite's time pastes sorted `Done in` lines (B,C,D).
- `chrome-copy.test.ts` resolves its schema from `process.cwd()`; fails outside repo root (C). `bun test` paths need the `./` prefix (C; lesson 2026-10-03).
- Five files launch real headless Chromium from the Playwright install via blepsis, local fixtures only, no outside network or secret; XDG_RUNTIME_DIR already in `pass_env` (B,C,D).

## Q1 · Name the 11 files, or a top-level glob?

- Names (A,B,C): explicit, approved boundary exactly, house style; cost: the next new top-level test file is forgotten the same way.
- Top-level glob `./.claude/skills/_shared/libraries/*.test.ts` (D): removes the class for this folder (signpost 1a); cost: every future top-level file blocks merge on arrival; the 5 already-run files run twice unless moved (Q3).
- Directory argument: rejected by all (A,B,C,D): runs 18 unapproved nested files.
- Differ: B and C read a self-admitting glob as a wider change to what blocks (4a). D reads the intake as naming the class. A notes after the maps: `hooks:selftest` (`./.claude/hooks/tests`) and every skill `test/` directory argument already admit new files automatically, so a folder admitting its new tests is the repo's norm, not a new kind of block.

## Q2 · Home script

- Append to `test:audit-satellite-network`'s `bun test --isolate` call (B,C): the approved wording; no new part; serial after `run-fixtures.ts`, so no extra browser concurrency in core. Cost: 80 s entry becomes about 285 s (still under the 481 s core wall); `&&` means a fixture failure hides library results; name does not say "shared libraries".
- New `test:shared-libraries` in core (A,D): owner-named; cost: one more script and one more browser-heavy entry running beside the others. A's map claimed a wall-time gain; after C and D's numbers that gain is void (285 s < 481 s either way).
- `hooks:selftest` or `cheap` (A,B,C): rejected; wrong folder, and per-leaf blocking is a different change than approved (C F6).

## Q3 · The 5 files other scripts already run

- Leave them (B,C): no failure fixed by moving; standalone scripts keep proving what they prove.
- Move them (D, if glob): remove from `test:satellite-content` and `test:homepage-design`, delete `test:landing-census` and its rest-c entry; one owner per file, one script fewer (3a). Cost: `test:homepage-design` alone stops running site-design tests.

## Q4 · page-measure-runtime's machine-wide `/tmp` snapshot

- Repair (A,B,C): compare only paths the test itself created; keep the leak detection for its own link and runtime dir, including failed launch and injected post-mint failure (B). Must still fail on an injected leak of its own paths while a foreign page-measure run starts and stops (B Q1, C Q3).
- Wire unchanged (D): passed on a quiet machine. Differ: three seats saw it fail.
- Omit, retry, or serialize: rejected (A,B,C): loses socket, cleanup and XDG guards; retries hide the race; serializing one script cannot isolate it from other parallel core entries.

## Pitfalls and what removes each

- Wiring a red file blocks every merge: leaf proof runs the edited script at its head (A,B,C,D).
- Green exit without the files running (`./` missing, empty glob): proof shows the run covers all files and one deliberate break in a wired file turns the script red (C P5, D P3).
- Other cross-process assertions (`ps` scans in page-measure-lifecycle and page-measure.test.ts) may flake under core's parallel load: no failing evidence yet; read `akrogon flaky` after merges, fix as hermeticity, never retry (C P2, D P2).
- Merge cost: plan pastes `Done in` lines per testing.md (B,C,D).
- No `--parallel` or shortened timeouts to buy time back (B,C,D).
- Leaf branch carries `package.json` and the test file only, nothing under `issues/` (A,D).

## Wider class (recorded only, A,B,C,D)

About 108 `.claude/**/*.test.ts` unreached by any script chain (A,D; B 125 and C 461 by stricter literal counts, runner-aware census needed). A guard that every top-level library test is wired (C) or a census of the rest (D) is a new change to what blocks, outside this approval.

# Report: release-strays

Slot A implement, serial-solo (one wave, one unit). Base `867f672f9` (origin/main, = AKROGON_BASE); head `d8e87b6e5`. No refresh needed: branch started on origin/main tip and stayed there.

## Changes

- `b489cc9b6` test commit: `.claude/skills/admin-factory-update/test/release-strays.fixtures.ts` (new), the planned criterion fixture. Joins `test:factory-update` via the `*.fixtures.ts` glob.
- `07a55c72e` product commit: `git rm` of `773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` and `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc`; `.gitignore` gains `/*/scratchpad/` and `__pycache__/` inside the `# >>> tamdoma-framework >>>` block, in the generated-output section.
- `d8e87b6e5` fixture fix commit (Test-Change trailer): two wrong assumptions in the fixture corrected against real output — `cat-file -e <sha>:<path>` per stray replaces a whole-tree `ls-tree` that overflowed `execFileSync` maxBuffer on the ~5k-path framework tree; `check-ignore -v` pattern sits at field 2 with a tab before the pathname, not field 3. Same proof command, same criteria; no expectation weakened.

## Commands run

- Red at planning (expected): `bun .claude/skills/admin-factory-update/test/release-strays.fixtures.ts` → `FAIL strays-untracked` (still tracked), `FAIL block-ignores` (not ignored), `PASS export-tool-runs`. check release-strays-fixture: 1 `implementation/check-release-strays-fixture-1793221739394-1968909.log`.
- Intermediate red (fixture bugs, staged deletion not yet committed): check release-strays-fixture: 1 `implementation/check-release-strays-fixture-1793221771349-1970612.log`, `implementation/check-release-strays-fixture-1793221931185-1974662.log`.
- Final green: same command on `d8e87b6e5` → `PASS strays-untracked`, `PASS block-ignores`, `PASS export-tool-runs`, `release-strays-ok`. check release-strays-fixture: 0 `implementation/check-release-strays-fixture-1793221944919-1975208.log`.
- `akrogon verify` on `d8e87b6e5` → "verify leaf d8e87b6e56799d66c21f714588507c7f00f9f3b4: green".

## Done-criteria proof

1. Neither stray tracked; release tree from this head contains neither → fixture section `strays-untracked`, green on `d8e87b6e5` (`ls-files` empty for both paths; `cat-file -e` fails for both in the `buildReleaseCommit` tree).
2. Both path classes ignored; rules inside the shipped framework block → fixture section `block-ignores`, green on `d8e87b6e5` (real probe files ignored by `.gitignore` rules `/*/scratchpad/` and `__pycache__/` at block-range lines; `ls-files --others` empty under probe dirs).
3. `export-tool.py` runs from source → fixture section `export-tool-runs`, green on `d8e87b6e5` (python3 reorder on `export-raw.sql`, exit 0, non-empty output).

## Known limitations

- `buildReleaseCommit` on `HEAD` leaves one dangling commit object per fixture run in the live repo's object store (no ref/index/worktree mutation); accepted per plan D4.
- Docs affected: none.

No unverified criteria. All commands ran in seconds.

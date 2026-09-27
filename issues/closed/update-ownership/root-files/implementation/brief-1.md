# Brief-1: shared-root core, wiring, harness, gitignore fixtures

## 1. Goal

Implement plan decisions D1-D9 plus N1-N8 (leaf `root-files`): the `root-files.ts` pure module, its wiring in `run-factory-update.ts`, `print-framework-block.ts`, the harness migration, and the first derived fixture proving blocks work end to end.

## 2. Numbered acceptance criteria

1. `root-files.ts` exports the §4 interface and implements block, seed-once, package-merge and lock-choice rules; `bun run skills:typecheck` passes.
2. `run-factory-update.ts` wires the shared-root step in D1 order with N3 no-op, N4 `--check` behavior and D8 output vocabulary.
3. `print-framework-block.ts` prints the release `CLAUDE.md` block per D9/N6; `package.json:89` lists both new scripts.
4. `fixture-harness.ts` ships D10 defaults (marker-backed `.gitignore`, `type`+`engines` package.json) and `ownedFiles` excludes the shared paths via import.
5. Red then green: new `root-gitignore.fixtures.ts` covering A1-A2 fails on the unmodified runner and passes after (pasted outputs both ways).
6. No regressions: `lifecycle-edits`, `lifecycle-clean`, `check-mode` fixture files pass unmodified; the §7 changed-test command passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (contract, incl. Implementation notes)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/design.md` (locked scope)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (wiring point)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (setupPair, asserts)
- `.claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts` (pattern to copy for stop/overwrite/asserts)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (write the smallest diff; reuse helpers)

## 4. Change list and needed interfaces

Files (all paths relative to the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`):

- `.claude/skills/admin-factory-update/scripts/root-files.ts` (new): `SHARED_ROOT_PATHS`, `splitBlock`, `planSharedRoot`, `buildStagedLock`. Node builtins only.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (wire only, no behavior change outside the shared step).
- `.claude/skills/admin-factory-update/scripts/print-framework-block.ts` (new).
- `package.json` (extend the `skills:typecheck` file list only).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (D10 defaults + `ownedFiles`).
- `.claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts` (new, written first for red).

Binding facts (copied, not pointed at):

- `SHARED_ROOT_PATHS = ["CLAUDE.md", ".gitignore", ".mcp.json", "README.md", "package.json", "bun.lock"]`.
- `.gitignore` markers literal: begin `# >>> tamdoma-framework >>>`, end `# <<< tamdoma-framework <<<`.
- `CLAUDE.md` end literal `<!-- /TAMDOMA-FRAMEWORK -->`; begin matches `/^<!-- TAMDOMA-FRAMEWORK v\d+\.\d+\.\d+ -->$/` per line (N5).
- `block` = substring from begin-line start through end-of-end-line, excluding the end-line trailing newline (N6).
- `splitBlock(text, markers)` → `{kind:"block";before;block;after}` | `{kind:"none"}` | `{kind:"malformed";reason}`.
- `planSharedRoot({head, installed|null, incoming, shippedTexts, overwrite})` → `{results: SharedResult[]; stops: SharedStop[]}` with `SharedResult = {kind:"unchanged"|"write"|"remove"; path; content?; note}` and `SharedStop = {path; key?; exit: 1|2; reason}`.
- `buildStagedLock({mergedPkg, incomingLock, npmrc|null, bunfig|null})` → `{ok:true; lock} | {ok:false; stderr}`; temp dir via `mkdtempSync`; two `bun install --lockfile-only` runs (second adds `--frozen-lockfile`), all `--ignore-scripts`.
- Text reads via `git cat-file blob <blob>` from `readTree` entries, buffers decoded UTF-8. Markerless: one `readShippedTuples` call with `differing ∪ sharedNeeded`, `shippedTexts` per path via `cat-file`, deduped.
- Main order: file-ownership plan + refusals (early exit kept) → `planSharedRoot` → shared worktree checks (convert results to `Operation`s, reuse `refuseWorktreeClashes` with the same `Worktree`; plus dir/symlink-at-shared-path → 1, dirty-at-written-path → 1; `--overwrite` clears none) → staging build → any shared stop/refusal exits pre-write → checkout → shared write/remove + `git add` → `needsInstall` (`git diff --cached --quiet -- bun.lock` after shared adds, or missing `node_modules`) → install → marker → commit. No-op check adds: zero shared writes/removes and zero shared stops (N3).
- Outputs: `--check` prints `shared: <path> <outcome>` per considered path (outcomes: `block-replaced`, `block-adopted`, `block-removed`, `seed-created`, `seed-skipped`, `unchanged`, `lock-kept`, `lock-incoming`, `lock-rebuilt`; package merges print `shared: package.json keys taken=<csv> kept=<csv> removed=<csv>`); adoption appends `; old framework lines kept below the block, old negations can still override`. Exit-2 key stops print `package.json <key>` + seed line; exit-1 stops print `refusal: <path>[ <key>] <reason>`; exit 1 beats exit 2. Commit body: overwritten keys join `Overwrote local edits:`, rebuilt lock adds `Built bun.lock with bun <version>`.
- Package keys `scripts.<name>` / `dep.<name>`; five-row rule, newly-claimed → exit 1 ignoring `--overwrite`; markerless per D5; other-fields finite policy; refused forms → exit 1 naming each; release dropping `package.json`/`bun.lock` → exit 1; N7 HEAD-absent/incoming-absent package rules; N8 lock equality rules.
- Harness: default `.gitignore` = begin + newline + old base lines (with ignoredPaths inside) + end + newline; default `package.json` gains `"type":"commonjs"`, `"engines":{"bun":">=1.3.4"}`; `ownedFiles` imports `SHARED_ROOT_PATHS` from `../scripts/root-files` and excludes them.
- Fixture A1-A2 cases: adoption from unmarked installed release; adoption markerless (via `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)`); marked block replace; consumer-in-block stop exit 2 then `--overwrite` block-only; single-marker incoming exit 1; malformed HEAD markers exit 1. Assert `git check-ignore .env.secret` success after adoption, byte-identical consumer lines, and tree/index/marker unchanged after every refusal (`snapshotInventory` + `assertTreeUnchanged`).

## 5. Do-not, reasons and exceptions

- Do not touch other `root-*.fixtures.ts` files, existing-fixture migrations, root `.gitignore`, either `SKILL.md`, or `admin-factory-update/SKILL.md`: later briefs own them, and parallel edits to shared files collide. Exception: a revised brief from B.
- Do not change any §4 interface or output line: fixtures in later briefs pin them. Return a mismatch naming the conflict, the code evidence and the smallest correction instead. Exception: a revised brief from B.
- Do not run the full suite (`test:factory-update` over all files): B runs it after the last unit; it is red until migrations land. Run only §7 plus the named fixture files.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch files when done.
- Restated: listed files only (later briefs own the rest); interfaces frozen (mismatch, not drift); targeted checks only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch.

## 6. Ordered steps

1. Write `root-gitignore.fixtures.ts` (criterion 5) and run it with `bun` from the test dir; record the red output.
2. Implement `root-files.ts` (criterion 1).
3. Wire `run-factory-update.ts` (criterion 2).
4. Add `print-framework-block.ts`, extend `package.json:89` (criterion 3).
5. Migrate `fixture-harness.ts` per D10 (criterion 4).
6. Rerun the new fixture to green; run `lifecycle-edits`, `lifecycle-clean`, `check-mode` fixtures; run `skills:typecheck` and §7 (criteria 5-6).

Advisory size: about 7 files, under 50 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): `bun run skills:typecheck` and `bun <file>` for `root-gitignore.fixtures.ts`, `lifecycle-edits.fixtures.ts`, `lifecycle-clean.fixtures.ts`, `check-mode.fixtures.ts` from `.claude/skills/admin-factory-update/test/`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red/green outputs, typecheck output and changed-test output. Name the new fixture path as the end-to-end artifact. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

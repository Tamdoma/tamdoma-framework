# Plan: release-strays

Slot A plan.synthesis, 2026-10-28. Scope is the hygiene Q3 ownership only: remove the two tracked strays and add the two ignore rules inside the `.gitignore` framework block. Q1 (test wiring) and Q2 (receipt pin) are excluded by the chart and plan nothing here.

## Decisions

- **D1**: `git rm` the two tracked strays, deleting files plus index entries. Nothing else removes a tracked path from the release tree: `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts` holds only `issues` and `.github/workflows/release-branch.yml`, and per the standing design no drop entry or updater change is added.
- **D2**: Add exactly two rules inside the marker block of `.gitignore` (`# >>> tamdoma-framework >>>` … `# <<< tamdoma-framework <<<`), placed in the "Generated lifecycle runtime output" section above `issues/run/`:
  - `/*/scratchpad/` — leading `/` plus `*` matches exactly one root directory segment, so only root `<id>/scratchpad/` trees are ignored, not nested skill paths.
  - `__pycache__/` — no leading slash, ignores the directory at any depth.
  The block is what `run-factory-update.ts` ships to consumers (see `root-files.ts` `GITIGNORE_MARKERS`, `SHARED_ROOT_PATHS`), so consumer `.gitignore` files receive both rules on their next update.
- **D3**: One fixture file, `.claude/skills/admin-factory-update/test/release-strays.fixtures.ts`, proves all three done-criteria. It follows the `release-strip.fixtures.ts` style (plain sections, `throw` on failure, PASS lines) and joins `test:factory-update` automatically: `run-fixtures.ts` globs `*.fixtures.ts` at runtime.
- **D4**: The fixture proves "release tree built from this head" by calling the real builder `buildReleaseCommit({ repoDir: WORKTREE_ROOT, ref: "HEAD", previousRef: null })` imported from `../scripts/release-build`, then `git ls-tree -r --name-only <sha>` on the result. `buildReleaseCommit` works on a temp index (`GIT_INDEX_FILE`) and never touches the worktree or `refs/heads/release`; its only side effect is one dangling commit object in the live repo's object store. The worktree-root probe `fixture-harness.ts` already exposes (`WORKTREE_ROOT`) is used the same way `workflowStep` reads live files.
- **D5**: The fixture proves criterion 2 with real files written and deleted inside the test run: `writeFile` a probe under `probe-cls/scratchpad/x/` and under `probe-dir/__pycache__/`, run `git check-ignore -v` on each (must exit 0 naming `.gitignore`), run `git ls-files --others --exclude-standard -- <dir>` on each probe dir (must be empty: a broad `git add -A` stages nothing ignored), then remove the probe dirs. Attribution: the fixture parses `.gitignore` with `splitBlock`/`GITIGNORE_MARKERS` from `../scripts/root-files` and asserts the rule's line number (from `check-ignore -v` field 2) lands inside the block range and the pattern equals `/*/scratchpad/` or `__pycache__/`.
- **D6**: The fixture proves criterion 3 by spawning `python3 .claude/skills/admin-emdash-fleet/scripts/export-tool.py reorder .claude/skills/admin-emdash-fleet/test/fixtures/export-raw.sql <tmpdir>/out.sql`, expecting exit 0 and non-empty output — the tool runs from source with no `.pyc` present. `python3` (3.14.8) exists at `/usr/bin/python3`; `export-tool.test.ts` already relies on it.
- **D7**: Commit order: fixture commit first (red, recorded below), then the product commit (`git rm` both strays + `.gitignore` block edit). Serial-solo: the one wave holds one unit, so A implements the plan itself per implement-issue's rule.
- **D8** (open-for-plan answer): no other tracked file sits under a `__pycache__/` or root `*/scratchpad/` path. Verified live: `git ls-files | grep -E 'scratchpad|__pycache__'` returns exactly the two strays, so `/*/scratchpad/` and `__pycache__/` retire no legitimate fixture.

## Read-first

- `.claude/skills/admin-factory-update/scripts/release-build.ts` — `buildReleaseCommit`, `RELEASE_DROPS`, temp-index mechanics.
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `GITIGNORE_MARKERS`, `splitBlock`, `SHARED_ROOT_PATHS` (the block that ships to consumers).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `git`, `gitTry`, `writeFile`, `WORKTREE_ROOT`, section style.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` — the release-tree and `ls-tree` assertion pattern this fixture mirrors.
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — runtime `*.fixtures.ts` glob; new file needs no wiring.
- `.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` — spawn pattern and `export-raw.sql` fixture path for criterion 3.
- `.gitignore` — marker block the new rules join.
- `docs/reference-index.md` — grounding index; `.claude/skills/AREA.md` not needed beyond the files above.

## Needed interfaces

- `buildReleaseCommit(opts)` from `../scripts/release-build` (exported).
- `splitBlock`, `GITIGNORE_MARKERS` from `../scripts/root-files` (exported).
- `git`, `gitTry`, `writeFile`, `WORKTREE_ROOT` from `./fixture-harness` (exported).
- `mkdtempSync`/`rmSync`/`existsSync`/`readFileSync` from `node:fs`, `tmpdir` from `node:os`, `spawnSync` from `node:child_process` for the python3 probe.

## Checklist

### Wave 1 (serial-solo: single unit, A implements)

**U1 — stray removal + ignore rules + criterion fixture**

Owns: `.gitignore` (framework block only), `773ba851-3d2f-4491-861b-1432f9e5c45a/` (deleted), `.claude/skills/admin-emdash-fleet/scripts/__pycache__/` (deleted), `.claude/skills/admin-factory-update/test/release-strays.fixtures.ts` (new).

Steps:
1. Commit `release-strays.fixtures.ts` on the leaf branch (recorded red below, sections `strays-untracked` and `block-ignores` fail).
2. `git rm 773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt .claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc` — removes the empty parent dirs automatically.
3. Insert `/*/scratchpad/` and `__pycache__/` inside the `.gitignore` framework block, in the generated-output section (after `issues/seeds/`, before `.lock`).
4. Run the fixture; commit the deletions + `.gitignore` edit.

Shared test resources: none (fixture scratch is real files created and deleted inside the run; release build uses a temp index).

Depends on: nothing.

Docs affected: none — the fixture file is self-describing like its siblings; `admin-factory-update/SKILL.md` lists no per-fixture inventory and `admin-emdash-fleet/SKILL.md` names no tracked-cache invariant, so no agent or human doc changes.

## Done-criteria proofs

### Criterion 1 — neither stray tracked; release tree from this head contains neither

- Boundary: the real git index/HEAD plus the real `buildReleaseCommit` tree (temp index, `read-tree HEAD` minus `RELEASE_DROPS`).
- Before: both paths in `git ls-files`, both in the release `ls-tree`. After: absent from both.
- Product failure caught: a stray still tracked or a drop mechanism pretending to remove it; a broad re-add sneaking it back would reappear in `ls-files`.
- Proof command: `bun .claude/skills/admin-factory-update/test/release-strays.fixtures.ts` (section `strays-untracked`). Rerun trigger: any change to tracked tree or `release-build.ts`. Size: seconds. One loose object side effect noted in D4.
- Condition check: D1 is the only decision that can break "untracked" (a missed `git rm` or a typo'd path) — the fixture's `git ls-files` assertion on both literal paths fails on it; shown red at planning because both are still tracked: `FAIL strays-untracked: still tracked in HEAD: 773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` (check release-strays-fixture: 1 implementation/check-release-strays-fixture-1793221739394-1968909.log). D4's builder call cannot fake absence: it lists the built tree, and a missed rm puts the stray in that tree. No other decision reaches this criterion.

### Criterion 2 — both path classes ignored; rules inside the shipped framework block

- Boundary: real `.gitignore` + real git ignore engine on real files created in the worktree during the test, and the real marker block parsed by the shipped `splitBlock`.
- Before: `git check-ignore` exits 1 on both probes (verified live at planning: `git check-ignore -v foo/scratchpad/x.txt a/__pycache__/b.pyc` → exit 1, no output). After: exit 0 for both, source `.gitignore`, rule line inside the marker range, patterns `/*/scratchpad/` and `__pycache__/`, and `ls-files --others` on the probe dirs returns nothing.
- Product failure caught: rule outside the block (consumers never receive it), a pattern that under-matches (e.g. `scratchpad/` ignoring nested paths, or `/*/scratchpad` without trailing slash matching a file, or `**` over-reach), or a rule in `.git/info/exclude` that fixes only this repo.
- Proof command: same fixture, section `block-ignores`. Rerun trigger: any `.gitignore` edit. Size: seconds.
- Condition check: D2 can break "inside the framework block" (rules appended below the `<<<` marker) — the `splitBlock` line-range assertion fails on exactly that. D2 can break "both classes" via a wrong pattern — `check-ignore` exit status fails on it; shown red at planning with the rules absent: `FAIL block-ignores: probe-cls/scratchpad/proj/probe.txt is not ignored:` (check release-strays-fixture: 1 implementation/check-release-strays-fixture-1793221739394-1968909.log). "Cannot be staged by a broad add" is the same condition as ignored: `git add -A` never stages ignored paths, and the `ls-files --others` probe fails if either pattern stops matching.

### Criterion 3 — `export-tool.py` still runs from source after the `.pyc` removal

- Boundary: real `python3` process on the tracked source file, not the removed cache.
- Before/after: unchanged — python regenerates bytecode in memory; the `.pyc` was never imported (it is a stray cache file, source of truth is the `.py`).
- Product failure caught: a caller that somehow consumed the `.pyc` directly (none exists; `export-tool.test.ts` and `d1-export.ts` invoke `export-tool.py` via python3).
- Proof command: same fixture, section `export-tool-runs`. Rerun trigger: changes to `export-tool.py` or its fixture SQL. Size: seconds.
- Condition check: no plan decision can reachably break "runs from source" — D1 removes only the cache file beside the source; the source, the interpreter and the SQL fixture are untouched. Green at planning is expected and is why this section has no red obligation; the real red state would be a deleted `export-tool.py`, which no step performs.

## Notes for review

- Design/brief agreement is exact here; no conflict to flag.
- `buildReleaseCommit` on `HEAD` writes one dangling commit object into the live repo's object database per fixture run (no ref, no index, no worktree mutation). Accepted as the price of proving the real builder rather than a reimplementation.
- The design's standing dissent records (B on Q1 guard, B on Q2 source shipping) belong to sibling forks, not this leaf.

# Brief: file-ownership

## What
(A, B, F) `bun run framework:update` owns individual files, not top-level entries. The owned set is the recursive file list of the installed and incoming release trees. Every consumer file outside that set is never written, removed or reported, including files inside `.claude/`, `.github/`, `integrations/`, `shared/` and `docs/`. Before any write the updater refuses the clashes git does not catch. (B) With no `.claude/installed-release` marker it recognises unchanged framework files from the published release history by itself, so no operator step exists on first adoption.

## Why
`computeOwned` lists trees without `-r` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:186`, `:191`), so the owned set is top-level names (`:200`), and `checkout --no-overlay` over those names (`:393`) deletes every consumer file under them that the release lacks. #45 reported a consumer's `.gitignore` credential rule, `.github/workflows/deploy.yml` and an `integrations/` subdirectory reported for deletion. #66 reported 58 consumer files listed as local edits on every run. (F) Git itself does not refuse file/directory clashes: `checkout --no-overlay` exits 0 while renaming a tracked consumer file into an incoming directory or deleting a tracked consumer directory for an incoming file (measured, git 2.55.0). (B) NUL pathspec transport still expands wildcards: release file `fw[1].txt` deleted consumer `fw1.txt` until `--literal-pathspecs` (measured, git 2.55.0).

## Done-criteria
Every criterion is a fixture in `.claude/skills/admin-factory-update/test/` run by `bun run test:factory-update`, unless it names another check.

1. (F) Consumer files inside owned directories survive: a consumer with `.claude/skills/mine/SKILL.md`, `.claude/workspaces/mine/x.md`, `.github/workflows/deploy.yml`, `integrations/letters/x.md` and `shared/mine.ts` updates across a release that changes framework files in each of those directories. The five files are byte-identical afterwards and absent from the local-edit list and the `--check` output.
2. Retirement: a framework file present in the installed release and absent from the incoming one is removed when HEAD still holds the installed entry, and its consumer sibling in the same directory survives. A retired file the consumer changed stops with exit 2 and is removed by `--overwrite`, which lists it in the commit body. A retired file the consumer already deleted is neither an operation nor a local edit.
3. (F, B) Clashes refuse with exit 1 and leave tree, index and marker unchanged, each direction as tracked, untracked and ignored: a consumer file where the incoming release ships a directory with a file beneath it, and a consumer directory holding files where the incoming release ships a file.
4. (B) With a marker, a release adding a path the consumer already tracks and the installed release did not ship refuses with exit 1 both without and with `--overwrite`, whether the consumer entry differs from or equals the incoming entry. A two-release fixture proves an identical consumer entry is neither adopted by the first update nor removed by a second release that drops the path.
5. (B D1) Literal paths: the incoming release ships `fw[1].txt` and `a*.md`, the consumer tracks `fw1.txt` and `ab.md`. Both consumer files are byte-identical after the update.
6. (B D5) Protected paths: a consumer with committed and dirty files under `.spec/` and `issues/` updates successfully. Those files are unchanged, `--check` output does not name them, and the dirty state there does not block the run.
7. (B D6) Reserved marker: an incoming tree containing `.claude/installed-release` refuses with exit 1 before any write. An installed tree (named by the marker) containing `.claude/installed-release`, a top-level `.spec` or a top-level `issues` refuses with exit 1.
8. (F) Scale: a release of at least 5,000 files whose NUL-separated path list exceeds 450,000 bytes installs, updates and reports local edits without E2BIG.
9. (B) Markerless adoption, one fixture each, all with no marker in the consumer:
   - a consumer that copied the files of an older published release with unrelated history: matched files are replaced, new incoming files installed, exit 0, marker written;
   - the same blob at two paths in a published release: both paths are recognised;
   - a file version introduced only in a release commit on the first-parent chain: recognised;
   - a file version that existed only in main history and never in a published release: refused with exit 1 as a clash;
   - a consumer clone whose release history is shallow: the updater deepens it and completes; with the genesis unreachable after deepening it stops with exit 1 naming the missing history and writes nothing;
   - a file committed with CRLF while every release shipped LF: refused with exit 1 (exact match only). The same LF blob checked out with CRLF in the worktree is recognised;
   - a shipped blob whose executable bit the consumer changed: refused with exit 1;
   - a consumer-authored file at a path the incoming release ships, never shipped in that content: refused with exit 1, also with `--overwrite`;
   - a markerless run failing after the checkout (forced `bun install` failure): no marker is written and the recovery command printed restores the tree;
   - (B) a historically shipped file absent from the adopted incoming snapshot is left untouched by the adoption and by the following marker-backed update;
   - (B) a file present in the adopted snapshot and dropped by the next release is removed by that next, marker-backed update.
10. (B) The marker is written and staged in the same commit as the update, and only after the checkout and install succeed. A failing run leaves the previous marker bytes and index state unchanged, and a failed adoption leaves no marker. Forced failures: `bun install`, marker staging and a rejecting `pre-commit` hook, each checked with and without a prior marker.
11. (B) Production genesis: the production entry reports the fixed `RELEASE_GENESIS` constant, and no environment variable changes it. Fixture chains reach the shared provenance function through a test-only entry.
12. (B) Recovery: the printed recovery command, run after a forced failure on a release shipping `fw[1].txt`, restores that path and leaves an unrelated dirty consumer `fw1.txt` with its worktree bytes unchanged.
13. `--check` prints the planned writes, removals and local edits with their paths and exits 0, writing nothing beyond the fetch. Refusals exit 1 in `--check` as in a real run.
14. Existing fixtures (`check-mode`, `collisions`, `install`, `lifecycle-*`, `refusals`, `transition-*`, `untouched`) pass after migration from `ownedTops`/`unionTops` to the file-level helper named in design.md.
15. Removed from the source, checked by `rg` returning no match in `.claude/skills/admin-factory-update/`: `MARKER_EXCLUDE`, `ownedTops`, `unionTops`, `owned.join(" ")`, `FACTORY_UPDATE_RELEASE_GENESIS`. `run-factory-update.ts` contains no `ls-tree --name-only` call without `-r`.
16. `bun run test:factory-update`, `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
None. The release remote is public (`https://github.com/Tamdoma/tamdoma-framework.git`). Fixtures build local release repositories.

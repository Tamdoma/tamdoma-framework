# Ownership model and root files, A (blind)

HEAD e12399723. File: .claude/skills/admin-factory-update/scripts/run-factory-update.ts.

## Root cause
The unit of ownership is a top-level name. `computeOwned` lists trees without `-r` (:186, :191, :329), so `owned` is `.claude`, `.github`, `integrations`, `package.json`... (:200). Three later steps inherit that unit: the local-edit diff (:264), the collision scan (:204) and `checkout --no-overlay` (:393), which deletes every file under an owned name that the incoming tree lacks. #45 and #66 are the same defect. Fixing the unit fixes both. The 2026-09-21 lock chose this unit and foreclosed a per-file table, so the lock itself is the bad design (Q6 "fix the core bad design").

## Q1 recommendation: per-file ownership from the two release trees
- Owned files = `git ls-tree -r --name-only` of installed ∪ incoming. No table, no consumer list. Everything else is consumer-owned by construction.
- Incoming file: written from incoming. Installed-only file (retired): removed. A file in neither tree is never read, diffed or touched.
- Local edit = an owned file whose HEAD blob differs from the installed blob (existing :264 logic, now on files).
- Collisions refused before any write: incoming adds a path the consumer already tracks with different content, incoming file where the consumer has a directory, or the reverse (the prefix walk at :230-258 already does this for untracked paths and extends to tracked ones).
- First run without marker (:170-171 sets installed = incoming): owned = incoming files only, nothing retired removed, consumer files untouched. Files that differ from the release are listed, as today.
- Cases: `.github/workflows/deploy.yml`, `.claude/skills/<consumer>`, `integrations/<consumer dir>`, `shared/<consumer module>` all survive because the release does not list them. `.gitignore`, `package.json`, `bun.lock`, `CLAUDE.md` are listed, so they fall to Q2.
- Alternative: relocate consumer state out of framework directories. Rejected: `.gitignore`, `.github/workflows/` and `package.json` have one location, and Claude Code loads project skills only from `.claude/skills/`. The #66 reporter says the same.

## Q2 recommendation: three-way merge with the installed release as base
- A consumer change to a framework file is a normal three-way merge: base = installed blob, ours = HEAD, theirs = incoming. Added `.gitignore` lines, added package.json scripts and dependencies, and added CLAUDE.md sections survive. Overlapping edits stop with exit 2 and a conflict list. `--overwrite` keeps its meaning (take incoming).
- This covers Q1 too. `git merge-tree --write-tree --merge-base=<installed> HEAD <incoming>` (git 2.55 local, `--merge-base <tree-ish>` in `git merge-tree -h`) produces one tree: consumer-only files kept, release changes applied, unmodified retired files removed, modify/delete, add/add and file/directory conflicts reported. That one command would replace `computeOwned`, `checkCollisions`, `getLocalEdits` and the `--no-overlay` checkout (:185-269, :393). Unmeasured: a toy-repo probe was not run in this pass. Leaf measures rename detection (disable it), the exit code on conflict, and applying the tree with the marker in one commit.
- bun.lock is derived. Never text-merge it. When package.json merged with consumer changes, regenerate the lock with bun and run the existing frozen install check (:285). A lock that bun refuses stops the update.
- First run without marker has no base. Options: stop and name the release the consumer is on (`git merge-base HEAD <incoming>` finds it when the consumer merged a release, as #45 and #66 both did), or keep today's list-and-stop. Prefer merge-base when it exists, stop otherwise.
- Practitioner precedent: copier `update` regenerates the old template version and applies the diff to the project three-way (copier docs, "Updating a project"). cruft `update` applies the template diff with `git apply -3`. Both use the old template version as base. Neither uses per-file include siblings.
- Alternative: framework file plus consumer-owned sibling it includes (CLAUDE.md `@` import of a project file). Rejected as the main answer: `.gitignore` and `package.json` scripts have no include, and `.gitignore` is the #45 credential case.

## Pitfalls
- A consumer who deleted a framework file keeps it deleted unless the release changed it (then modify/delete conflict). Acceptable, state it.
- CRLF blobs (lock note, AACC CLAUDE.md) produce whole-file conflicts. The existing LF carry applies.
- `.claude/installed-release` must be excluded from the merge (MARKER_EXCLUDE :13) and written after.
- The lock foreclosed "JSON merging of root files". Three-way text merge is not JSON-aware merging, but the operator reopening covers it explicitly.

## Delete from the updater
`computeOwned` top-level listing, `checkCollisions`, the union/owned split, the `--no-overlay` checkout, and the "Owned set is empty" guard (:352), if merge-tree measures as described.

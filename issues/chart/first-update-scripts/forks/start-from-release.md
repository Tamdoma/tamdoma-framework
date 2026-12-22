# Start from release

## Question

Q1. What makes a new consumer's package.json hold no script that the release drops?
Research: better-than-training, root-files.ts `planPackage`, release-build.ts, run-factory-update.ts, getting-started.md and troubleshooting.md, read and run 2026-12-16. The update works on the tree it is given. The install page gives it the dev tree. That turned the question from "what should the update remove" into "why is it there".

- O1. New consumers clone the release branch. Text in two docs, no code. Cost: a person who clones main anyway keeps the leftovers.
- O2. A first update removes scripts whose value equals one some release shipped. Cost: misses 2 of 153 today, the reported `framework:verify:cheap` among them, and more after main changes.
- O3. Each release carries the name and value pairs it removed, and a first update removes exact matches. Cost: a generated shipped file, a reader and tests.
- O4. A first update from a main clone is refused, or takes the release scripts whole. Cost: nothing safely marks a main clone, and the second deletes the consumer's own scripts.

### Carries

- Signposts 3a, 4a, 5a.

## Findings

- Merged notes and rebuttal: slots/merged/map.md. Returns: slots/map-B.md, slots/map-rebuttal-B.md (seat B, t6hd).
- #1065, #1067 and #1074 all came from a clone of main.
- After its first update a main clone also keeps 8663 files under `issues/`, two under `learnings/`, the release workflow and one library test.
- troubleshooting.md tells people to run `git pull` and `git pull origin main`. Both copy main into a project past the updater.
- Standing dissent: none.

## Charting proofs

- 2026-12-16, free, local, no identity. `bash slots/install-run.sh <tree> <repo> <scratch folder>` runs the page's install block as written, then two updates, against a local copy of both branches (main 2701270b71, release 9a3f76d160). Current page: 153 scripts the release does not have. Page with slots/charting-diff.patch: 0, the first update commits one file, the second says "Already at", the branch is main and tamdomasource is the only remote, with its push block.
- 2026-12-16, free, GitHub, no credential. `git clone --depth 1 --single-branch --branch release https://github.com/Tamdoma/tamdoma-framework.git`, then `git remote remove origin` and `git branch -m main`: exit 0, 25 scripts. Limit: depth 1, not the full history.
- 2026-12-16, free, local. On an installed release clone, `hooks:typecheck` and `contracts:verify` pass. Adding an own `origin`, `git push -u origin main` and `git fetch origin` exit 0.
- Cleanup: scratch only, nothing pushed outside the scratch folder.

## Taken

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the operator's "Less code is always better".

1. The install section of getting-started.md clones the release branch, removes the cloned `origin`, names the local branch main and installs.
2. It says that `release` is the published framework and `main` its development tree, which never goes into a project, and that `origin` is free for the project's own repository.
3. The first `/admin-factory-update` stays. It adds the pull-only remote and records the installed release.
4. Both troubleshooting entries that pull main name `/admin-factory-update` instead.
5. No updater code changes. Consumers already made from main keep what they have (signpost 4a), and the updater's present rules still serve them.
6. A clone of main is not a supported install.

Rejected: O2, O3, O4 for the costs above.

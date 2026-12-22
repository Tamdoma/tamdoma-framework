# Merged: map

One consultant return, relabelling skipped. B: address t6hd, session in seats.yaml, 2026-12-16. Tags: A, B.

## Carried points

- C1 (A, B). New consumers clone the release branch. The install section of .claude/docs/getting-started.md changes, no code. Reason: the release already holds no dropped script, so nothing has to be found and removed, now or after main changes. Proof: a release clone has 25 scripts, its first update commits only the marker, a second run says "Already at", and the two documented checks pass. Cost: someone who clones main anyway still gets every leftover.
- C2 (B). The install removes the cloned `origin` and names the local branch main: `git remote remove origin`, `git branch -m main`. Reason: no upstream, no framework push target, no stale refs and no release-only fetch rule when the project adds its own origin. Proof: after the first update the only remote is tamdomasource with its push block, a plain `git push` stops, and adding an own origin, pushing and fetching all exit 0.
- C3 (A, B). .claude/docs/troubleshooting.md "No blueprints available" step 2 (`git pull`) and "How do I update the framework?" (`git pull origin main`, `bun install`) both become `/admin-factory-update`. Reason: they copy main into a consumer past the updater. With C2 there is also no origin to pull.
- C4 (A, B). No updater code goes or comes. Consumers already made from main, and older ones with no marker, still need its present rules.
- C5 (A, B). Proof is the recorded run of the documented commands against a local copy of both branches. No kept test: nothing in code changes.

## Facts that decided

- 151 of the 153 main-only scripts match a value some release shipped. The two that do not are `framework:verify:cheap`, the reported one, and `test:stop-census`.
- A main clone also keeps 8663 files under `issues/`, two under `learnings/`, the release workflow and one library test after its first update.
- #1065, #1067 and #1074 all came from a main clone.

## A's leaning

C1 to C5 as one docs leaf, with this install block:

    git clone --single-branch --branch release https://github.com/Tamdoma/tamdoma-framework.git
    cd tamdoma-framework
    git remote remove origin
    git branch -m main
    bun install

One sentence says why: `release` is the published framework, `main` is its development tree. The first `/admin-factory-update` stays: it adds the pull-only remote and records the installed release.

## Not carried

- N1 (B). First update as `bun run framework:update HEAD`, to pin the cloned revision in case a release lands between clone and update. Ground: a second update form that is wrong on any project commit, for a gap of minutes. The harm needs a release that retires a script in that gap. No release since the strip rule landed on 2026-12-13 retired one. The 177 scripts in B's run came from a release older than that rule, which nobody can clone as the branch tip now.
- N2 (A, B). Removing HEAD-only scripts that match a shipped value. Ground: it misses the reported script.
- N3 (A, B). The release carrying the pairs it removed. Ground: a shipped file, a reader and tests to clean up a start C1 removes.
- N4 (A, B). Refusing a main clone, or taking the release scripts whole. Ground: no safe mark of a main clone, and the second deletes the consumer's own scripts.
- N5 (B). A new release-strip case for dropped scripts. Ground: the strip does not change here.
- N6 (A). Keeping `origin` and changing its URL later. Ground: C2 removes the same traps in one line.

## Open

- Q1 (B). Is an undocumented clone of main still a supported install? A's position: no. The docs name one install, and signpost 3a prefers removing a path over guarding it.

## map-rebuttal, 2026-12-16

One return, relabelling skipped. B: address t6hd, session in seats.yaml. "No disagreement."

- N1. B found no failure from today's release tip. If a release retires a script during setup, a fresh clone with the same command fixes it.
- C2. B found no shipped step between install and the project's first push that needs `origin`.
- Q1 closed by A: no, a clone of main is not a supported install.

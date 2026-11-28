# Updater failure with an empty reason (#940)

## Question

1 · How does a git spawn failure get a reason?
- 1a (recommended) `gitTry` and `gitStdoutToFile` in `run-factory-update.ts` fall back to the thrown error's message when the child wrote no stderr; callers unchanged.
- 1b Add a `code` field and print it at each call site.

2 · Is the one-time recovery for pre-01ddfdd047 installs written down?
- 2a (recommended) One sentence in SKILL.md `## Transition`: an updater older than 2026-09-26 cannot update itself; extract the release's `scripts/` folder with `git show` and run that copy once.
- 2b Nothing in the repo; the workaround stays in the report.

### Carries

Signposts 4a (stuck installs are consumer state), 6a. Lesson rule: proof reads stderr alone (#933).

## Findings

- Maps and rebuttals: slots/map-*.md, map-merged.md, map-rebuttal-B.md R10-R12, map-rebuttal-C.md.
- Buffer fixed (`GIT_MAX_BUFFER`, 01ddfdd047); release-runner handoff exists (`runReleaseRunner`, e8364ffcdd) (B,C). `gitTry` and `gitStdoutToFile` drop the error (A,B,C).


## Charting proofs

- p2 (A, 2026-11-28, free): `PATH=<dir holding only bun> bun -e 'execFileSync("git", ["ls-tree","HEAD"], ...)'` with bun 1.4.5 threw `{code: "ENOENT", status: null, stderr: null, message: "Executable not found in $PATH: \"git\""}`. Cleanup: scratch dir removed. Limits: bun's message text, not Node's; ENOBUFS not reproduced.

## Taken

A's pick under full autopilot, not operator words: 1a for both functions (B,C), 2a (B,C).

Reason: one expression per function at the layer every caller uses fixes all callers. The Transition sentence costs one line and is read by whoever supports a stuck install from the release's copy. Rejected 1b: touches every caller for the same information. Rejected 2b: B and C show a reader for the sentence. A's doubt (a stuck install reads its own old SKILL.md) is recorded; it does not change the pick. No bootstrap launcher: `runReleaseRunner` already runs the incoming updater. The test harness `gitTry` stays out (B R11). Stuck installs are not repaired (4a).

Binding avoidance mechanisms:
- The proof reads stderr alone and checks stdout is empty (#933).
- The proof uses a PATH without git, not a 64 MiB tree.

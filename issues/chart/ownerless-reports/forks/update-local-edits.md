# #956: local edits the release already covers

## Question

How does `framework:update` let a local edit the release already fixed another way through, while edits the release does not cover still stop?

### Carries

Lock forks/decision-956-update-allows-release-fixed-edit.md: "`framework:update` has to allow for a local edit that the release already fixed in a different way. A local edit like that must not stop the update." Report Expected: "Only edits the release does not cover should block or need `--overwrite`." Standing design model-choice line.

## Findings

- On main, any path where HEAD differs from the installed release is a local edit (`run-factory-update.ts` `planUpdate`) and stops the run with exit 2 and the seed line (`:1113-1115`); `--overwrite` takes the release for every stopped path. Stop 1 (`consumer-path`) and the double print are gone (f694f3b19f) (A,B,C).
- B option: three-way by bytes (a local edit on a path the release also changed takes the release, listed as superseded). C rebuttal 2: Stopsol's uncovered fixes L2, L7, L16, L21, L24 sit in files upstream edited for other reasons, so the byte rule overwrites real fixes under a false "superseded" label. B conceded bytes cannot show intent (map-B F-956a).
- C option: the agent running admin-factory-update compares each stopped path's local diff with the release's change and accepts only covered paths; uncovered edits keep stopping.
- Whether a release covers a local edit is intent, so it is the model's choice (standing-design model-choice line); a script checks only that accepted paths are stopped paths and reasons are not blank.

## Taken

A's pick under Full autopilot, 2026-12-01, not operator words. Decided by the lock, the report's Expected line and the standing model-choice line.

- `run-factory-update.ts` takes `--accept <json file>`: a list of `{path, reason}`. Each path must be in this run's local-edit or shared-stop list and each reason non-blank, else exit 1 naming the entry. Accepted paths take the release version; the commit body lists each with its reason. A run with unaccepted local edits left still exits 2 listing only those, writing nothing. `--accept` and `--check` are exclusive; `--overwrite` stays as is.
- `admin-factory-update/SKILL.md`: on exit 2, the agent reads each listed path's local diff (installed..HEAD) and the release's change (installed..incoming), writes the accept file for the paths the release covers with the reason, and reruns with `--accept`. Paths the release does not cover keep today's route (seed the diff, then `--overwrite`). The agent decides coverage; the commit body records the choice and reason.
- A's reading of the lock: the first exit 2 is the updater's report to the agent within one skill run, not a stop for the operator.
- Rejected: three-way by bytes (overwrites uncovered fixes, C 2); release-side provenance list (a registry humans maintain, C); per-path prompts to the operator (removes no human).
- Standing dissent: B (three-way by bytes, simpler, no model step).

Correction 2026-12-01 (A, after final-shape check B G6): the consumer's agent reads the installed (old) SKILL.md on the first update after this leaf, while the updater runs from the incoming release (`runReleaseRunner`). So the route lives in the updater's exit-2 output: the stop text names the `--accept <json file>` route, the installed commit and the incoming commit, and says to accept only paths the release covers, with a reason each, and to seed the rest. `admin-factory-update/SKILL.md` `## Stopped runs` points to that output and repeats nothing it says.

Correction 2026-12-01 (A, after final-shape check C 1, 2):
- `--accept` matches only `plan.localEdits` paths. Shared-root stops (`shared.stops`, merged per key by `planSharedRoot`, some exit 1) are not acceptable; an entry naming one exits 1. Stopsol's 90 paths are all local edits.
- `--accept <file>` combines with `--overwrite`: accepted paths take the release and are listed with their reasons under "Took the release for covered local edits:", the remaining stopped paths under "Overwrote local edits:" as today. Without `--overwrite`, unaccepted edits still exit 2.

Correction 2026-12-01 (A, after leaf review C 1, 2, B U1-U3): the accept file arrives only through the environment variable `FRAMEWORK_UPDATE_ACCEPT=<json file>`, never a flag. An installed pre-leaf updater runs `parseArgs` before `runReleaseRunner` and exits 1 on any unknown option (`run-factory-update.ts` `parseArgs`, `runUpdateWithGenesis`), while `runReleaseRunner` forwards `process.env` to the incoming updater, so only an env var reaches the new code on the first update. Everything said above of `--accept` holds for the variable: local-edit paths only, combinable with `--overwrite`, exclusive with `--check`. The exit-2 stop text names the variable only when local edits are listed; a consumer with no release marker gets "no installed release is recorded" and the variable exits 1. The accept file lives outside the consumer repo.

Correction 2026-12-01 (A, after leaf recheck C 1): with no release marker, `planUpdate` lists no local edits (unmatched paths are exit-1 refusals), so a set `FRAMEWORK_UPDATE_ACCEPT` exits 1 saying no installed release is recorded; there is no markerless exit-2 stop text.

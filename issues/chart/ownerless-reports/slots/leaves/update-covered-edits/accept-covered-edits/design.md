# Design: accept-covered-edits

## Binding decisions, verbatim

From issues/chart/ownerless-reports/forks/decision-956-update-allows-release-fixed-edit.md, Taken (seed decision, copied whole):


## Operator decision (Ivan Juras, 2026-12-01)

- `framework:update` has to allow for a local edit that the release already fixed in a different way. A local edit like that must not stop the update.

seed decision from Tamdoma/tamdoma-framework#956, taken at import on 2026-12-01, not asked, decided by ivanjuras

From issues/chart/ownerless-reports/forks/update-local-edits.md, Taken:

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

/home/ivan/.akrogon/releases/04ea7eda86151339397addffab536d10aa89e63f/skills/chart-issues/assets/standing-design.md

Interpretation: coverage is a model choice (standing-design model-choice line); the script checks only that accepted paths are stop-list paths and reasons are not blank, and records them. Proofs are fixture cases in the existing admin-factory-update fixture runner; no new machinery. The new input shows one deliberate break (dropping the accept filter) turning its case red.

## Held disagreements

- not a decision, the decision stands: against update-local-edits Taken (model triage). Fact: B preferred a three-way byte rule (a local edit on a path the release also changed takes the release). Evidence: slots/map-B.md F-956a. Consequence claimed: no model step. Raised by B; state: A's pick kept, C rebuttal 2 shows uncovered Stopsol fixes in release-touched files.

## Leaf architecture

- Owned surfaces: `run-factory-update.ts` (the variable read beside `parseArgs`, `planUpdate` consumers of `plan.localEdits` and `shared.stops`, the exit-2 stop at the local-edit check, the commit body builder that writes "Overwrote local edits:"), the stop text constant now holding `SEED_LINE`, `admin-factory-update/SKILL.md` (frontmatter description, argument hint, `## Command`, `## Flags`, `## Stopped runs`), `.claude/docs/commands.md` (this command's flags), `.claude/docs/getting-started.md` (stopped-run paragraph), `.claude/skills/admin-factory-update/test/fixture-harness.ts` and the existing fixtures that assert the stop text verbatim (`consumer-path.fixtures.ts` among them, C leaf review 2), plus new fixture cases in the same folder.
- The updater re-runs from the incoming release (`runReleaseRunner`), so the new stop text reaches a consumer on its first update after this leaf; the installed SKILL.md there is the old one, which is why the route lives in the output.
- Shared-root stops (`shared.stops`, merged per key by `planSharedRoot`) are outside `FRAMEWORK_UPDATE_ACCEPT`; they keep today's `--overwrite` route.
- The commit body builder gains the accepted list beside `editList`; with the variable set and `--overwrite` given, `editList` holds only the unaccepted paths.
- Exclusion: Stop 1 (`consumer-path`) is already gone (f694f3b19f); `--overwrite` semantics unchanged.
- No marker: `readMarker` returns `hasMarker: false`, `installedTree` is null, and `planUpdate` puts unmatched owned paths in `plan.refusals` (exit 1), never in `plan.localEdits`; a set variable there exits 1 saying no installed release is recorded (C leaf recheck 1).
- A pre-leaf installed updater refuses unknown flags in `parseArgs` before `runReleaseRunner`, which forwards `process.env`; so the input is the variable, read by the incoming updater (C leaf review 1). A fixture runs an installed pre-leaf updater against an incoming post-leaf release with the variable set.
- The accept file lives outside the consumer repo, so the worktree scan never sees it (B leaf review U3); fixtures write it to the test's temp dir.

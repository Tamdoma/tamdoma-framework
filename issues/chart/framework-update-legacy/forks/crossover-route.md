# Crossover route for markerless consumers

## Question

Q1: Should the release keep telling a pre-release consumer to run its old updater (a git merge), or tell it to run the new updater directly and fix each refused file in its own commit?

Background: 30 client repos on this machine still hold an old `admin-fetchmerge` skill that runs `git merge tamdomasource/main`. The release's own note (`.claude/workflow/orchestrator.md` "Transition:" line, `.claude/skills/admin-factory-update/SKILL.md` "## Transition") says "run your previous updater one last time". In #780 an agent in a client repo did that: the merge brought 12,000 framework commits, the `issues/` folder (23,888 files) and the framework's CI workflow into the client repo, and GitHub refused the push without `workflow` scope. The operator's earlier manual route (2026-10-01, a hand merge of a release commit) skips `issues/` and the workflow file but still brings the same history and 5 workflow commits, so the push is still refused. The new updater never merges: it writes files and makes one plain commit.

- 1a keep Q6 and the 2026-10-01 answer. Nothing changes in the framework; #780 and #781 close as not planned. Each of the 30 crossings repeats #780.
- 1b (A recommends, D proposed, B accepts the facts) replace the Transition text with one route that never merges: fetch, run the release's updater from the fetched tree, review each `unmatched-overlap` path, keep any change the client made (or send it with `/seed-issue`), delete or move only old framework copies in a client commit, commit, rerun. A markerless run that ends in `unmatched-overlap` refusals prints one closing line naming that Transition section. Q37 and the updater's ownership rule stay as they are. Cost: it replaces Q6's "no documented bootstrap" and the 2026-10-01 "manual workaround stays the documented crossover" and "next step notice: not fixed".
- 1c (B's map pick) keep "run your previous updater" and add a warning that a plain merge of main is unsafe, pointing to the 2026-10-01 manual route. Fixes `issues/` and the workflow file, still leaves the refused push (D rebuttal D2).

### Carries

- Lock Q6 (issues/closed/framework-update-snapshot/snapshot-updater/design.md, "Transition, Q6"): "6a", after "don't get bogged down into tamdomasource: I can update tamdoma source on all of them. I just need to make sure this is simple, and not complex." Foreclosed: keeping the old runner alive, documented bootstrap, two-release sequence.
- Lock Q37 (issues/closed/update-ownership/file-ownership/design.md, Markerless rules).
- Operator 2026-10-01 (issues/chart/legacy-update-adoption/forks/next-step-notice.md, shim-arguments.md, first-adoption.md): "Not fixed. Every failure is on the one-time legacy-to-snapshot crossover, and all known legacy consumers belong to the operator. #107 closes as not planned. Its manual workaround stays the documented crossover."
- Signposts 4a and 6a; operator door words 2026-11-20 (INTAKE.md).

## Findings

slots/map-A.md, map-B.md, map-D.md, map-merged.md M1 to M4 and Fork 1, map-rebuttal-B.md R1 to R4, map-rebuttal-D.md D1, D2 and attention point 1.

- Population (A, D D1, shell survey 2026-11-21): 33 markerless consumers hold a legacy `admin-fetchmerge/SKILL.md`; 30 merge `tamdomasource/main`; 6 consumers carry a marker. The 2026-10-01 chart counted six markerless.
- History (A,B,D, `release-build.ts` `buildReleaseCommit`): release commits have main as second parent; `git rev-list origin/release -- .github/workflows` finds 5 commits.
- No trusted record of the January copy (needs row N7, answered: none exists in git objects on this machine): main starts 2026-04-20; 136 of 189 refused tuples exist nowhere in main history (D).
- #781 is the first-adoption M6 symptom; 378 lines are 189 refusals printed twice (D). An adopt flag breaks Q37 (A,B,D).
- 1b limits (B R3): an unmatched path can hold the client's own settings, so the text says review and keep, never "delete every refused path"; a `git ls-files` diff lists ordinary project files and does not identify dead skills, so no leftover listing is promised. A clean index is required by the updater; unrelated dirty files are not refused.
- Where the #780 reporter read the note is not established (B R1); the client's own orchestrator has no note.

## Taken

A's pick under full autopilot, 2026-11-21, not operator words: 1a. Q6 and the operator's 2026-10-01 answer stand; this chart builds nothing for #780 or #781.

- Reason: 1b and 1c both change an operator answer (Q6 "no documented bootstrap"; 2026-10-01 "Its manual workaround stays the documented crossover" and next-step notice "not fixed"). Under autopilot A keeps operator answers and records findings against them; it never replaces them. 1a is buildable as decided, so the finding below is not a blocking one.
- Finding for the operator (A,B,D on the facts): 30 client repos still hold an old skill that merges `tamdomasource/main`, and the release note tells them to run it. Each crossing imports framework history and CI, and with a token lacking `workflow` scope the push is refused (#780); the 2026-10-01 manual route also imports the 5 workflow commits. If the operator wants this fixed, A's recommended change is 1b with B's R3 limits (review each refused path and keep the client's own changes; no leftover listing promised). That would be new intake against Q6.
- Not decided by A: closing #780 and #781 as not planned. They stay open on GitHub for the operator.
- Rejected: 1b and 1c (each changes an operator answer; 1c also leaves the refused push).
- Standing dissent: D's map called 1b the pick and asked A to narrow Q6 or carry it to the operator; B and D both accepted waiting on the operator for 1b (rebuttals). Carried to the operator here.

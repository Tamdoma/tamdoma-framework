# Map D: framework-update-legacy

Slot D, 2026-11-21. Independent view. Read: framework main ea587806d7, `origin/release` 8c990cf301 (the brief names 23bfdb55d0 and aaf6343a92, both moved one release during the session), genesis b8026b2b44, the consumer copy at "/home/ivan/Work/personal/MDConsultingNY/New Beauty Company Aesthetics Academy" (HEAD 50cfe2b). No live run, no consumer write. All measurements are mine, 2026-11-21, tier practitioner, unless a line says otherwise.

The local consumer copy is the pre-crossover state: no `.claude/installed-release`, last legacy fetch `tamdomasource/main` 8705263 dated 2026-01-27. The merge the seeds describe happened in another clone. So this copy replays what the seeds measured.

## The crossover as a system

- Stock. 28 markerless consumers under `/home/ivan/Work/personal/MDConsultingNY` hold a legacy `.claude/skills/admin-fetchmerge/SKILL.md`. In 26 the text merges `tamdomasource/main`. 3 of those have no `-X theirs` (360Wellness, New Beauty, SafiraMD). 4 consumers carry a marker. The 2026-10-01 answers counted six markerless consumers (first-adoption-merged M2).
- Inflow of trouble. Each crossing reads the release's transition note, runs the legacy skill, and files seeds. Three seeds came from one crossing. 27 crossings remain.
- What the consumer reads. Only the fetched release tree. Its own `.claude/workflow/orchestrator.md` has no "Transition" line and its `package.json` has no `framework:update` script.
- What the updater trusts. Exact path, mode and blob tuples on the release first-parent chain from `RELEASE_GENESIS` (`readShippedTuples`), nothing else.
- Where it sticks. The consumer has no route to a tree the updater accepts except a merge that imports history, `issues/` and CI.

## Findings

### F1. The note is the producer of #780's wrong state
- The legacy skill (consumer `admin-fetchmerge/SKILL.md`, "### 2. Fetch and Merge") is three steps: fetch, `git merge tamdomasource/main --allow-unrelated-histories`, report. No `-X theirs`, no forward call, no `argument-kind`. Frontmatter: `user-invocable: true`, `disable-model-invocation: true`.
- The note exists twice on main: `.claude/workflow/orchestrator.md` "Transition:" line and `.claude/skills/admin-factory-update/SKILL.md` "## Transition". Both say "run your previous updater one last time".
- For this consumer the note's instruction is the merge of main. The forward `admin-fetchmerge/scripts/run-root-artifact-merge.ts` is never reached, because this legacy skill calls no script.

### F2. What a merge writes, main versus release
- Tree. main holds 45,161 files, release 21,272. The difference is `issues/` (23,888 files) and `.github/workflows/release-branch.yml` (`RELEASE_DROPS` in `release-build.ts`).
- History. main has 12,336 commits. `origin/release` reaches 13,329, because `buildReleaseCommit` gives each release commit main as second parent. 5 reachable commits touch `.github/workflows/`. So merging `tamdomasource/release` imports the same history and the same workflow commits. Only a single-parent commit avoids the push rejection the seed quotes (GitHub checks every pushed commit, tier model-knowledge plus the seed's quoted error).
- No merge base. main's root is 1b47c6a21b, 2026-04-20, "chore: compact local history". The consumer's 8705263 is not an object in the framework repo. Every path present on both sides is add/add. Plain merge gives the 205 conflicts. With `-X theirs` the framework side wins whole files, including the six `SHARED_ROOT_PATHS` (`package.json`, `CLAUDE.md`, `.gitignore`, `README.md`, `.mcp.json`, `bun.lock`) that `planSharedRoot` would merge by key and block.
- After a main merge the updater cannot clean up. `issues/` is protected (`isProtected`, `RESERVED_PATHS`), so 23,888 files are never owned and never retired. The workflow blob on main since 2026-11-12 (a632af7) was never in a release tree, so the retired loop in `planUpdate` lists it as `unresolved-retired` and keeps it. GitHub then runs it on consumer pushes and `release-build.ts` pushes a `release` branch to the consumer's origin (tier model-knowledge for the Actions behavior).
- Boundary. Archival Aesthetics, formspark-proof and mdcny-website track the workflow with blob 7ac9602. That is a shipped tuple from the genesis snapshot, so their next update removes it. Their `issues/` folders are their own lifecycle data. They are not #780 residue.

### F3. A shipped superseding `admin-fetchmerge/SKILL.md` is refused on both run kinds
- Markerless run: the path is incoming, the consumer blob differs and is not a shipped tuple, so `planUpdate` pushes `unmatched-overlap`.
- Marker run: `h !== undefined && i === undefined && n !== undefined` pushes `consumer-path`. That row is tested before the equality row.
- `--overwrite` clears neither. `printRefusalsAndExit(plan.refusals)` runs before any overwrite branch.
- What removes the legacy file today: nothing. Genesis shipped the path and release 8496da527b (2026-09-18) dropped it, so the path is in `shippedPaths`. The consumer blob is not a shipped tuple, so it lands in `unresolvedRetired`. That list prints only under `--check`.
- A new SKILL.md there would reach a legacy consumer only through the merge it is meant to stop.

### F4. #781 is the M6 symptom, not a new defect
- Replay of `planUpdate` on consumer HEAD against release b47623a and against 8c990cf301: 189 `unmatched-overlap`, 38 equal, 11 shipped-tuple writes, about 21,000 new writes. The seed's 378 is 189 printed on stdout and stderr by `failBoth`, the same doubling as Stopsol's 614 (first-adoption-merged M4).
- The seed ran the release updater on an old tree before any merge. That is the case first-adoption.md already explained. The clean run after the workaround merge is M6 again: a tree equal to a published release adopts with release history only.
- The seed's "pre-release copies can never match" is too strong. 49 January files matched because they never changed.
- The refusal output gives no next step. `printRefusalsAndExit` prints `refusal: <path> <reason>` lines only. `SEED_LINE` exists only for exit 2. The seed's agent concluded "the only way forward was a full git merge".

### F5. N7: tamdomasource history holds no record of the pre-release files
- main's history starts 2026-04-20. The consumer copy is from January and February 2026 and includes 51 framework commits authored inside the consumer repo (flat-skills and prefix renames, 2026-02-03 and 02-04).
- 53 of the 189 refused tuples exist anywhere in main history. 136 do not.
- Of the 21 never-shipped skill folders, 18 have no path anywhere in main history.
- Consequence. Trusting main history (foreclosed 2026-10-01) would not have adopted this consumer. The foreclosure costs nothing here. N7 can close as "no such record exists in git objects on this machine".

### F6. #783: two different groups inside the 23 folders
- 2 folders (admin-fetchmerge, admin-pre-update-check): SKILL.md path shipped in genesis, blob differs, so `unresolved-retired`.
- 21 folders: no path in any release tree. The retired loop skips them at `!shippedPaths.has(p)`. They produce no line at all, even under `--check`.
- The class is wider than skills. The replay finds 324 tracked `.claude` files invisible to the updater: 84 under `.claude/hooks`, 28 under `.claude/routing`, the skill folders, others.
- Across the legacy consumers here, 125 distinct folder names lack `argument-kind`. Many are current skill names in old form.

### F7. The registry warns at scan time about folders no release shipped
- `findSkillFiles` claims every `<prefix>-<name>/SKILL.md`. `skillInfoFromFrontmatter` emits `registry-argument-kind-invalid` for each one without a valid `argument-kind`, then still registers it with `argumentKind: null`. `buildSkillRegistry` runs in every hook process (5 second in-process cache). Callers: `getSkillByName` in `pretool-skill.ts`, `skillLogPath` in `handoff-resolver.ts`, 20 other modules.
- No test references the code `registry-argument-kind-invalid`.
- `argument-kind` arrived in 8284ddabb1 on 2026-09-18, the genesis day. All 84 genesis skills and all 99 skills in the current release declare it. 0 of the consumer's 41 legacy SKILL.md files do. So a framework-named SKILL.md without valid `argument-kind` was never shipped by any release. The WARN can only fire for folders the framework does not own.
- Invocability is a harness fact. Claude Code lists every `.claude/skills/*/SKILL.md` (tier model-knowledge, consistent with this session's skill list showing the two superseded notices). Only deleting the file ends it. No registry rule does.

### F8. Lock check
- Q37, "no new trusted history", "no adopt, no `--overwrite` bypass": hold. F4 and F5 give no evidence against them.
- Q6 cannot hold as written. Evidence: for 26 of 28 legacy consumers "its current updater" is a merge of main, which writes what F2 lists. F3 shows the framework cannot change that skill through the updater. Consequence: any fix to the note replaces "run your previous updater" with another instruction, and Q6 foreclosed "documented bootstrap". A must record this as a dated narrowing of Q6 or carry it to the operator. Q6's stated goal, "simple, and not complex", is what the evidence fails.
- 2026-10-01 next-step-notice, "not fixed": its premise was that the operator drives each crossing by hand. In #780 an agent in the consumer followed the release's own note. The answer has recurred.
- "No per-consumer migration" and signpost 6a hold. Every pick below is framework-only.

### F9. Overlap and shared outputs
- No open leaf's `plan.md`, `brief.md`, `design.md` or `readiness.yaml` under `issues/open/` names `run-factory-update`, `skill-registry.ts`, `admin-fetchmerge` or `admin-factory-update`. Mentions exist only in implementation reports.
- #780 and #781 consume one output: the crossover route. #783's registry noise shares only the consumer, not an output. #783's leftover folders consume the route text (cleanup step).

## Forks

### Fork 1. Which crossover does the release tell a markerless consumer to take
- O1 keep "run your previous updater one last time". Rejected: F2, 27 more crossings.
- O2 updater-only crossover, stated once in `admin-factory-update/SKILL.md` "## Transition", with the orchestrator line reduced to a pointer. **Pick.** Function of the text:
  1. Never merge `tamdomasource/main` or `tamdomasource/release`. Do not run a legacy `/admin-fetchmerge`.
  2. Fetch, then run the release's own updater from the fetched tree: the files under `.claude/skills/admin-factory-update/scripts/` at `tamdomasource/release`, copied to a temp folder. `runReleaseRunner` already runs the updater this way.
  3. Each `unmatched-overlap` path is an old framework file (delete it in a consumer commit) or the consumer's own file at a path the release now ships (move it). Commit, rerun. `planUpdate` then takes the `h === undefined` write row.
  4. After the run, one command lists tracked `.claude` files the installed release does not ship: compare `git ls-files .claude` with `git ls-tree -r --name-only $(cat .claude/installed-release) .claude`. The operator deletes what is not theirs. This covers the whole F6 class and every folder the registry warned about.
  - Reason: one single-parent commit, no history, no `issues/`, no `.github/`, shared root files go through `planSharedRoot`, works the same for every legacy generation, zero new mechanism.
  - Cost: text, one fixture, and the Q6 narrowing in F8. Step 3 is an adopt done by the consumer's owner in the consumer's own history. The updater keeps one ownership rule.
- O3 adopt flag in the updater. Rejected: breaks Q37's "unmatched overlap gets the clash refusal" and the Off route. Inverts `markerless-consumer-authored.fixtures.ts` and `markerless-main-only.fixtures.ts`. A first-time consumer with its own `.claude/settings.json` is also markerless and the flag cannot tell the two apart. It saves only step 3.
- O4 ship a superseding `admin-fetchmerge/SKILL.md`. Rejected: F3. It also blocks any adopted consumer still holding the legacy file with `consumer-path`, and adds a permanent no-op skill to every consumer.
- O5 point the legacy route at `tamdomasource/release`. Rejected: F2, same history and workflow commits, and the consumer skill text is not ours to change.

### Fork 2. Does the refusal output name the next step
- **Pick: yes.** When a markerless run ends with `unmatched-overlap` refusals, print one closing line that names where the route is written (the "## Transition" section, readable with `git show tamdomasource/release:.claude/skills/admin-factory-update/SKILL.md`). No steps in the output, so the route is stated once.
- Reason: the agent reads the failure, not the docs (F4). Cost: a few lines at `printRefusalsAndExit`'s markerless call and one fixture assertion. It adds no acceptance path (signpost 4a).
- Rejected: steps in the output (second copy). Nothing (recurrence, F8). Changing `failBoth`'s double print (other fixtures read stdout, and the count is a reporting detail).

### Fork 3. #783 noise and dead skills
- O1 registry: stop emitting `registry-argument-kind-invalid` at scan. Emit it for the one skill being dispatched, in `pretool-skill.ts` after `getSkillByName` returns a skill with `argumentKind === null`. **Pick.** Reason: F7, the scan-time line can only describe folders the framework does not own, and the line is useful only when that skill is invoked. One line moved. A consumer's own skill with a typo still gets told at the point of use. A dead `/admin-fetchmerge` dispatched through the Skill tool gets the same line.
- O2 stop registering such folders. Rejected for now: a consumer's own `<prefix>-<name>` skill would silently lose all enforcement, and `SkillInfo.argumentKind` has 9 readers. Larger blast radius than the seed needs.
- O3 block dispatch of such skills. Rejected: a new refusal path in two lanes (`pretool-skill.ts`, `userprompt/typed-entry.ts`), against 4a.
- O4 updater preview line for unowned skill folders. Rejected: it removes nothing, it cannot tell a legacy folder from a consumer's own skill, and Fork 1 step 4 gives the list with no code.
- O5 release-shipped list of retired skill names. Rejected: it is a stored table (file-ownership design "Excluded here"), F5 shows 18 of 21 names cannot be derived from git, F6 shows 125 names across consumers, and a name-based delete can hit a consumer's own skill or a later reuse of the name.
- O6 nothing. Rejected: 23 lines per hook run in every crossed consumer.
- Dead-skill invocability: only file deletion ends it (F7). That is Fork 1 step 4, an operator step in the consumer, like needs row N10.

### Fork 4. Split
- Leaf A, crossover route (#780, #781): Transition text in one place, orchestrator pointer, refusal closing line, one fixture. One outcome: a markerless consumer learns a route that never merges.
- Leaf B, registry warning scope (#783): Fork 3 O1. No blocked-by on leaf A.
- #783 completes when both land, because its folder half is leaf A's step 4.

## Pitfalls

- R1 Dirty worktree. The local consumer copy shows 719 modified tracked files. `refuseWorktreeClashes` refuses `dirty` at op paths. Removed by: the route text says commit or restore first. The refusal already names the path.
- R2 Shared root files on first adoption were not replayed here (old npm-era `package.json`, `"type": "commonjs"`). `root-markerless.fixtures.ts` covers the rule. Removed by: leaf A's fixture uses a legacy-shaped `package.json`.
- R3 Step 3 deletes consumer edits inside old framework files. The bytes stay in consumer history. Removed by: the text says so, and names `/seed-issue` for edits worth keeping upstream.
- R4 Leaf B and dev-time coverage. `argument_kind_coverage` lives in the registry's own `--self-test`. I found no caller of it under `hooks:verify:core`. Removed by: leaf B names the check that fails when a framework skill lacks `argument-kind`, before the scan-time WARN goes.
- R5 Release lag (M8) no longer applies to O2. The consumer never merges main.
- R6 Wording checks. A fixture that asserts note wording will break on the next edit. Assert the fixed reference only (the SKILL.md path in the closing line).

## Questions the brief's list misses

- Q1 The stock is 28, not six. Do agents in consumer sessions drive the remaining crossings, as in New Beauty? If yes, text plus the closing line is the minimum. If the operator drives all of them, leaf A's text alone may do.
- Q2 The forward `run-root-artifact-merge.ts` and the two superseded-notice skills were "kept for one release" on 2026-09-22. Under O2 no route calls them. Retire them here or leave them? Not in the seeds. My view: leave, ask the operator.
- Q3 Legacy consumers keep a pushable `tamdomasource` remote. `ensureRemote` sets the `no_push://` URL only when it adds the remote. The local consumer shows the GitHub URL for push. The skill description says "pull-only". Possible separate seed.
- Q4 `unresolved-retired` prints only under `--check`. Should a real run print it too? Small, same file as leaf A.

## Proof

- Leaf A: new synthetic fixture under `.claude/skills/admin-factory-update/test/` on the existing harness (`setupPair`, `runRunnerWithGenesis`). Markerless consumer with never-shipped bytes at incoming paths and a consumer-only file. Run refuses. `git rm` the refused paths, commit, rerun. Assert exit 0, marker written, one single-parent commit, `assertOwnedMatchesRelease`, `assertOutsideOwnedUnchanged`, no `issues/` or `.github/` added. Extend `markerless-consumer-authored.fixtures.ts` to assert the closing line names the SKILL.md path. `release-runner.fixtures.ts` already covers running from a temp copy.
- Leaf B: hooks test with a scratch `.claude/skills` holding one valid skill and one without `argument-kind`. Building the registry prints no `registry-argument-kind-invalid`. Dispatching the invalid one through `pretool-skill.ts` prints it once.
- Both: `bun .claude/skills/admin-factory-update/test/run-fixtures.ts`, `bun run hooks:typecheck`, `bun run hooks:verify`. No live run, no consumer edit.
- Gap in today's fixtures: `transition-single` and `transition-five` model consumers from post-compaction commits that hold forwards. None models a plain-merge consumer with no merge base (LESSONS 2026-10-01, "each shipped caller's exact arguments and repo state").

## Picks, in order of weight

1. Fork 1 O2: the release's Transition text stops sending consumers through a merge and states the updater-only crossover. Needs A's dated narrowing of Q6 (F8).
2. Fork 2: one closing line on markerless `unmatched-overlap` refusals that names where the route is written.
3. Fork 3 O1: move the `registry-argument-kind-invalid` WARN from scan time to the dispatched skill.
4. No adopt flag, no retired-name list, no shipped superseding SKILL.md, no new trusted history. Q37 and the 2026-10-01 trust answers stand. N7 closes as "no record exists".
5. Two leaves: crossover route (#780, #781) and registry warning scope (#783).

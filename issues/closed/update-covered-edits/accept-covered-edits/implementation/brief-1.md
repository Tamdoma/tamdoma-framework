# Sub-brief 1: updater accept input (unit U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/accept-covered-edits-u1
Created at commit: 0ba213d1f358bfa09136e53e28fc6631745f6544 (leaf HEAD, no prerequisites).

## 1. Goal

Implement plan decisions D1-D7 in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: the `FRAMEWORK_UPDATE_ACCEPT` environment variable lets an agent accept local edits the release already covers, so accepted paths take the release version with their reasons recorded in the commit body while only uncovered edits still stop the run. You own exactly one file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. No other file may change in your commit.

## 2. Acceptance criteria

1. `FRAMEWORK_UPDATE_ACCEPT=<json file>` reads a JSON list of `{path, reason}` entries. Accepted paths (must be in `plan.localEdits`, non-blank reason) are excluded from the exit-2 stop list; a run whose remaining edits are empty completes, and the commit body carries a `Took the release for covered local edits:` section listing `<path>: <reason>` sorted by path, ahead of any `Overwrote local edits:` section.
2. An entry whose path is not in `plan.localEdits` or whose reason is blank exits 1 naming the entry and writes nothing; the variable with `--check` exits 1; a set variable in a consumer with no release marker exits 1 saying no installed release is recorded.
3. With `--overwrite` and some accepted paths, the run completes: accepted paths under the took-release section, the remaining edits under `Overwrote local edits:` exactly as today.
4. The exit-2 stop output, when `plan.localEdits` is non-empty, ends in this exact guidance (replacing today's bare seed line, with `<installed>` and `<incoming>` the real SHAs):

   `The release may already cover some of these edits: for each path the release covers, compare the local diff against the release's change (installed <installed>, incoming <incoming>), write entries of the form {"path": "<path>", "reason": "<why the release covers it>"} as a JSON list in a file outside this repository, and rerun with FRAMEWORK_UPDATE_ACCEPT=<file>. Run /seed-issue with the diff, then rerun with --overwrite`

   When only shared-root stops are listed (`plan.localEdits` empty), the output is the unchanged `SEED_LINE` alone, exactly as today.

The planned tests already exist in the leaf diff and are red; your implementation turns them green. The tests and their run commands are in section 7. A worker writes and edits no test: a planned test that is wrong or stays red once your code is correct is a mismatch you return, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the whole file; the insertion points are `parseArgs` (~line 108), `runUpdateWithGenesis` (the exit-2 gate at `!args.overwrite && (plan.localEdits.length > 0 || shared.stops.length > 0)`, ~line 1109, and the commit body builder at `editList`, ~line 1175).
- `.claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts` — the fixture shape the new fixtures extend.
- `.claude/skills/admin-factory-update/test/accept-*.fixtures.ts` — the four planned fixture files; read them to know exactly what is asserted.
- `ponytail.md` in the implement-issue skill folder (~/.pi/agent/skills/implement-issue/ponytail.md).

## 4. Change list and needed interfaces

All inside `runUpdateWithGenesis` unless stated:

- Read once after `parseArgs` returns (top of `runUpdateWithGenesis`, before `ensureRemote`): `const acceptEnv: string | undefined = process.env["FRAMEWORK_UPDATE_ACCEPT"];` — treat `undefined` and empty string as unset. If set and `args.check`, `failBoth("FRAMEWORK_UPDATE_ACCEPT and --check are exclusive", 1)` immediately.
- After `readMarker` returns: if set and `!hasMarker`, `failBoth("FRAMEWORK_UPDATE_ACCEPT is set but no installed release is recorded", 1)`.
- After `planUpdate` computes `plan`, before `printRefusalsAndExit(plan.refusals)`: parse and validate. Failure texts, each `failBoth(..., 1)`:
  - unreadable: `FRAMEWORK_UPDATE_ACCEPT file <path> unreadable: <error message>`
  - invalid JSON: `FRAMEWORK_UPDATE_ACCEPT file <path> is not valid JSON`
  - top level not an array: `FRAMEWORK_UPDATE_ACCEPT file <path> is not a JSON list of {path, reason} entries`
  - bad entry shape (not an object, `path`/`reason` not strings): `FRAMEWORK_UPDATE_ACCEPT entry <i> is not a {path, reason} object` (i = zero-based index)
  - blank reason after trim: `FRAMEWORK_UPDATE_ACCEPT entry <path> has a blank reason`
  - not in `plan.localEdits`: `FRAMEWORK_UPDATE_ACCEPT entry <path> is not a local edit in this run`
  Check order per entry: shape, blank reason, membership. Duplicates dedupe silently into a `Map<string, string>`.
- `remainingEdits = plan.localEdits.filter((p) => !accepted.has(p))`. Never remove accepted paths from `plan.operations` — a write op already carries release bytes and a removal op removes regardless.
- The exit-2 gate: `!args.overwrite && (remainingEdits.length > 0 || shared.stops.length > 0)` and the listed lines become `remainingEdits.concat(stopLines)` (concat order unchanged). Guidance: if `plan.localEdits.length > 0` the exact text of criterion 4 above (note: keyed on `plan.localEdits`, not `remainingEdits`), else bare `SEED_LINE`.
- Commit body: after the first line and blank line, `Took the release for covered local edits:` + NL + `<path>: <reason>` lines sorted by path + NL, then `Overwrote local edits:` + NL + editList lines + NL where `editList = remainingEdits.concat(overwrittenShared)`, then the existing lock line. The body-file branch runs when `editList.length > 0 || accepted.size > 0 || lockWritten`.
- Nothing else changes: `--overwrite` semantics, shared-root planning, provenance walks, the `--check` preview (it keeps listing every `plan.localEdits` entry since validation exits 1 on any entry that would matter — do not alter preview lines).
- Follow the file's existing style exactly: typed consts, no optional chaining for impossible states, `NL` constant, `failBoth`, strict TypeScript (the file is typechecked by `skills:typecheck`).

Chunks that must land first: none. Shared test resource: none beyond your own temp space (the fixtures allocate per-pair temp dirs; do not run the full `test:factory-update` suite in parallel with yourself — run the commands in section 7 one at a time).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test, fixture or harness file: tests are locked after planning. A planned test red or wrong with correct code is a mismatch returned to A, because only A may correct an expectation with a cited source; no exception.
- Do not change `SEED_LINE`'s value or drop it from the local-edit guidance: fixtures assert it verbatim as the guidance's final sentence; the exception is a revised brief.
- Do not alter `runReleaseRunner`, provenance reads, shared-root planning or refusal output: they are outside the leaf's decisions and other fixtures pin them; no exception.
- Do not add npm dependencies or touch `root-files.ts`: the runner is dependency-free by design; no exception.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 0ba213d1f358bfa09136e53e28fc6631745f6544` and make the unit's one returned commit.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. The reason is no human answers a seat's command; there is no exception.
- Restated: tests are locked because only A corrects expectations (exception: revised brief); the seed line is verbatim because fixtures pin it (exception: revised brief); scope stays in the one file because other surfaces are pinned by other fixtures (no exception); unattended commands because no human is present (no exception); no stash because the stash is shared (replacement: WIP commit + soft reset).

## 6. Ordered steps

1. Read `run-factory-update.ts` whole and the four `accept-*.fixtures.ts` files; run one fixture command red to see the current failure (criterion evidence baseline).
2. Implement the variable read and both early exits (check exclusivity, no-marker). Criterion 2's `check-exclusive` and the no-marker case.
3. Implement parse + validation after `planUpdate`. Criterion 2 cases.
4. Implement the stop gate, guidance split and commit body. Criteria 1, 3, 4.
5. Run the four targeted commands green (section 7), then `bun run skills:typecheck`.
6. Also run `bun .claude/skills/admin-factory-update/test/lifecycle-edits.fixtures.ts`, `retirement.fixtures.ts`, `root-gitignore.fixtures.ts`, `root-package-conflict.fixtures.ts`, `root-package-keep.fixtures.ts` and `release-runner.fixtures.ts` one at a time: they must stay green unchanged (the guidance ends in verbatim SEED_LINE; if any fails, your text or gate is wrong).
7. Commit once with message `feat(accept-covered-edits): FRAMEWORK_UPDATE_ACCEPT takes the release for covered local edits` (or equivalent accurate wording) on top of the creation commit.

Advisory size: one file, under 30 turns.

## 7. Commands

Run each once green, in this order, from your worktree root, through `akrogon run-check`:

- `akrogon run-check --name u1-accept-runs -- bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts`
- `akrogon run-check --name u1-accept-validation -- bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts`
- `akrogon run-check --name u1-accept-stop-text -- bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts`
- `akrogon run-check --name u1-accept-release-runner -- bun .claude/skills/admin-factory-update/test/accept-release-runner.fixtures.ts`
- `akrogon run-check --name u1-regression-fixtures -- sh -c 'for f in lifecycle-edits retirement root-gitignore root-package-conflict root-package-keep release-runner consumer-path; do bun .claude/skills/admin-factory-update/test/$f.fixtures.ts || exit 1; done'`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

The release-runner fixture spawns delegated runner processes including bun installs; give it a 600-second timeout. These are your only test commands; never `akrogon verify`, never the npm `test:factory-update` script.

## 8. Done-when, evidence and report

All four accept fixtures green, the regression fixtures and typecheck green, one commit on top of `0ba213d1f358bfa09136e53e28fc6631745f6544` touching only `run-factory-update.ts`. Keep command output only through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines in your report. Return the commit id and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

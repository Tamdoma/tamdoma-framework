# Plan: local-recording-tie-rerecord

Slot A, plan.synthesis, 2026-11-20. Worktree `/home/ivan/.akrogon/worktrees/framework/local-recording-tie-rerecord`, base `AKROGON_BASE` 23039a69584787a52d925862e2ceed65d43e845b (holds area-facts-tied-to-topic 9197799f2: `git merge-base --is-ancestor 9197799f2 HEAD` exit 0, `check c1-ancestry-head: 0`).

## Read first

1. `docs/reference-index.md` (Hooks, Skills lines).
2. `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` (sessions S1 to S7, Recapture, Restart boundaries).
3. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` (`capture`, `writeRecording` at about :618, `main`).
4. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (refuses a dirty tree, archives HEAD, `revision`).
5. Model-facing inputs this run records: `.claude/skills/write-content/libraries/writer-brief.md:31` (lock #724 paragraph) and `.claude/skills/write-review-copy/subroutines/lanes/website.md` steps 8 and 12.
6. Replays of `local/recording/`: `.claude/hooks/tests/client-voice-spine.test.ts` (stage 2 local tests, `LOCAL_REC`), `.claude/hooks/tests/local-area-facts.test.ts`, `.claude/hooks/tests/area-facts-allocation.test.ts`.
7. `learnings/LESSONS.md` lines 176 (recorded consumer seed contract), 192 (model prose as layout contract), 235 (provenance tests and git history), 266 (transcript blob replay lines). Read as history, not rules.

Gaps: none found. No `Open for the plan:` questions in the design.

## Decisions

- D1. One fresh capture: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`, from S1, at a clean committed leaf head that is the test commit of this plan on top of `AKROGON_BASE`. No `--from`, no `--case sab`, no retry. The script itself wipes and rewrites `local/recording/` only on success (`capture-local.ts` `if (from === 1) fs.rmSync(state.recording ...)`), so the recording is replaced whole.
- D2. The launch runs through `akrogon run-check --name capture-local -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`, in the background (last wall time 28.3 min), drawing on readiness.yaml `grants[0]`. A count line is written into `implementation/report.md` before the launch and completed after it (outcome, session ids, per-session cost, total).
- D3. The recording is committed as one commit, with no edit between capture and commit and no later commit touching `local/recording/`. Its message carries one `Test-Change:` trailer per changed or deleted old file under `local/recording/` (path rule `src/test-files.ts`, `fixtures` segment), each citing "re-recorded by capture-local.ts --case local at <source_revision> per brief criterion 1". New files need no trailer. Generate the list with `git diff --cached --name-status`.
- D4. Criterion 1's provenance is proven by one new case in `client-voice-spine.test.ts` (meta fields, no post-capture edit) plus two git commands run on the leaf branch (ancestry of the source revision, one recording commit whose parent is the source revision). Git ancestry stays out of the test: the source revision names a pre-merge commit that a rebase drops from history (the 2026-10-09 revision 27e62d70 is already absent here: `git cat-file -t` fails), and lesson 235 records the same trap.
- D5. Criterion 2 refresh: run the replay command below on the new recording. For each red expectation, decide whether the new recording makes it false (a model's choice or live-web value that changed) or whether it is a real product failure. A false expectation is deleted, or changed only where a literal contract stays true, in its own commit with a `Test-Change:` trailer citing the recorded file and line that contradicts it. A real failure, or an expectation that is a function check (schema, valid keys, references, blank records, spend, process bounds) going red, stops the leaf under the grant stop line and is reported to the operator. Expected movers: S1 to S3 facts entries and ids (live web), S4 `area_facts` assignments, S6 plant targets and review edits. `area-facts-allocation.test.ts` reads only the S1/S3 facts as input to the real allocator, so its literal cases may move with the facts.
- D6. Criterion 3 is a model choice, read by the reviewing seat, never tested (standing-design model-choice line). No test, case or check asserts which rows were used, tied or left out.
- D7. Docs: `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` S5 row is reworded to state that writers use assigned area rows tied to the page topic and name left-out rows under Open, and the S6 row to state that review ties or removes an untied area passage. One edit, after the recording lands, matching what the recording shows. No other agent or human doc is affected.
- D8. Drop rule check: place-pages' area-facts-follow-the-place recapture has not landed (last commit touching `local/recording/` on main is 042d4644d, before the tie rule). Implement re-checks `git log origin/main -- .claude/hooks/tests/fixtures/client-voice-spine/local/recording` right before the launch, and stops with no launch if a recapture after 9197799f2 is there.
- D9. Serial-solo. The capture owns one consumer root, one Claude login and one recording dir. Every later unit depends on the recording. Every wave holds one unit, so A implements with no workers.

## Credentials and grant

The design names no environment variable. `akrogon status local-recording-tie-rerecord` prints no `Missing:` line. The paid launch uses the operator's Claude CLI login (readiness.yaml `grants[0]`, approved 2026-11-20, expires 2026-11-30).

Count lines for `grants[0]` (bound: at most 1 `capture-local.ts` invocation reaching a paid session, at most 7 sessions inside it): prior use 0. No earlier leaf artifact holds a launch. Planning launched nothing paid.

Restart boundaries: none usable. `--from S<n>` exists in the script, but the grant counts any resume as a second invocation. A failed or interrupted run stops the leaf and goes to the operator with the failure evidence dir the script prints (`<evidence-root>/failure-local-<stamp>`). After the run, check `blepsis list_tabs` for tabs the research child left open.

## Waves

All serial. Shared resource for U1 to U3: the `local/recording/` dir and the capture's consumer root.

| Wave | Unit | Owns | Needs first |
|---|---|---|---|
| 1 | U1 capture and commit (D1 to D3, D8) | `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/**` | test commit of this plan |
| 2 | U2 expectation refresh (D5) | `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/local-area-facts.test.ts`, `.claude/hooks/tests/area-facts-allocation.test.ts` (only expectations the recording makes false) | U1 |
| 3 | U3 README rows (D7) | `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` | U1 |

U3 could share a wave with U2 by paths, but A runs serial-solo anyway (D9).

## Criteria, observations and proofs

### Criterion 1: one capture after the tie rule, meta fields, grant named, no hand patch

Boundary: the committed `local/recording/meta.json` and the leaf branch history. Before: meta from 2026-10-09 at 27e62d70. After: meta from the new run at a revision containing 9197799f2. Failure it catches: a stale, resumed, partial or hand-edited recording passed off as the re-record. Size: seconds. Rerun trigger: any change under `local/recording/`.

Proofs:

1. Test `stage 2: research > local capture metadata names the capture command, a 40-hex source revision, a date on or after the tie rule and the seven sessions, with no post-capture edit` in `.claude/hooks/tests/client-voice-spine.test.ts`. Command: `akrogon run-check --name c1-meta -- bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "local capture metadata names"`. Per-session cost is the existing test `local research logs calls and times, and capture metadata records session costs and tokens` in the same file (`total_cost_usd > 0` for each of 7 sessions).
2. Ancestry, on the leaf branch before merge: `akrogon run-check --name c1-ancestry -- sh -c 'git merge-base --is-ancestor 9197799f2 "$(jq -r .source_revision .claude/hooks/tests/fixtures/client-voice-spine/local/recording/meta.json)"'`.
3. One untouched recording commit, on the leaf branch before merge: `akrogon run-check --name c1-one-commit -- sh -c 'n=$(git rev-list --count 23039a69584787a52d925862e2ceed65d43e845b..HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/local/recording); echo commits=$n; c=$(git rev-list 23039a69584787a52d925862e2ceed65d43e845b..HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/local/recording); test "$n" = 1 && test "$(git rev-parse "$c^")" = "$(git show "$c:.claude/hooks/tests/fixtures/client-voice-spine/local/recording/meta.json" | jq -r .source_revision)"'`.
4. Grant named: the reviewing seat reads the count line and grant reference in `implementation/report.md`.

Conditions checked against the decisions:

| Condition | Decision | Case | Red at planning |
|---|---|---|---|
| The capture is new, after the tie rule | D1 | proof 1, `recorded_at >= 2026-11-19` | natural red on the 2026-10-09 recording: `check c1-meta-red: 1 .../implementation/check-c1-meta-red-1795174214022-3838808.log` (Expected >= 1795046400000, Received 1791570289628) |
| One whole run, not a `--from` resume | D1, D2 | proof 1, literal `capture_command` (the script appends its own args, `capture-local.ts` `main`) | temp edit `--from S5`: `check c1-break-from: 1 .../check-c1-break-from-1795174226455-3841640.log` |
| All seven sessions present | D1 | proof 1, session labels | temp edit dropping S7: `check c1-break-sessions: 1 .../check-c1-break-sessions-1795174227166-3841782.log` |
| No post-capture edit marker | D3 | proof 1, no `post_capture` key | temp edit adding it: `check c1-break-post-capture: 1 .../check-c1-break-post-capture-1795174225000-3841372.log` |
| No `original/` pre-edit copies | D3 | proof 1 | temp `mkdir original`: `check c1-break-original: 1 .../check-c1-break-original-1795174225742-3841490.log` |
| Source revision contains the tie rule | D1, D4 | proof 2 | on 9197799f2's parent 6031fe1b6: `check c1-ancestry-break: 1 .../check-c1-ancestry-break-1795174257643-3857777.log`; on today's recording: `check c1-ancestry-red: 128 .../check-c1-ancestry-red-1795174245601-3853014.log` (27e62d70 not in history) |
| No file hand-patched after capture | D3 | proof 3 | today: `commits=0`, `check c1-one-commit-red: 1 .../check-c1-one-commit-red-1795174245684-3853072.log` |

Control: with only `recorded_at` moved to 2026-11-20 the case passes (`check c1-control-green: 0 .../check-c1-control-green-1795174224286-3841262.log`), so each break above is the only cause of its red. All temp edits were reverted with `git checkout -- meta.json`; `git status` showed only the test file.

Limit: after merge-issue rebases the branch, `source_revision` names a commit no longer on main, so proofs 2 and 3 are valid only on the leaf branch at check.review. This is the same state the 2026-10-09 recording is in today.

### Criterion 2: every replay of `local/recording/` passes in the destination's verify

Boundary: the real replay tests reading the committed recording, run by bun. Before: 209 pass on the old recording plus the new criterion 1 case red (`check c2-replays-base: 1 .../implementation/check-c2-replays-base-1795174274521-3863518.log`, only that case failing). After: all pass on the new recording, with each deleted or changed expectation carrying a `Test-Change:` trailer and its reason. Failure it catches: a recording the replays refuse, or an expectation silently kept false. Size: minutes. Rerun trigger: any change under `local/recording/` or in the three test files.

Proofs:

1. `akrogon run-check --name c2-replays -- bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/local-area-facts.test.ts ./.claude/hooks/tests/area-facts-allocation.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts` (the readiness charting proof command).
2. The destination's verify, named by the brief: `akrogon verify --attempt <id>` at merge (covers `hooks:selftest`, which runs `./.claude/hooks/tests`).
3. The reviewing seat reads every `Test-Change:` trailer in `<target>..HEAD` against the recorded file it cites.

Conditions: "with any expectation the new recording makes false deleted with its reason". D5 keeps function checks and stops on a real failure. The reason lives in the trailer (case: proof 3, read by the reviewing seat). No planning-time red is possible for a deletion that has not happened yet. The traced reason: the phase move refuses a changed old test file with no trailer (`implement-issue` test lock), so a deletion without a reason cannot reach review.

Model-facing inputs and recording (standing-design recorded-output rule): inputs are the S1 to S7 handoffs and skill text at the leaf head, including `writer-brief.md:31` and `website.md` steps 8 and 12. The recording is `local/recording/`. The consumers that replay it are the three test files above.

### Criterion 3: model choice, the tie verdict

Model-choice reading: whether a row bears on the page topic and whether a left-out row is named is the writer's and reviewer's choice. No test, case or check holds an expected value for it.

The run is the U1 capture. The reviewing seat reads, under `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`:

- `snapshots/s4/unit-specs/*` (`inputs.area_facts` per unit)
- `snapshots/s5/pages/**` (writer output, Handoff Notes Open)
- `review/before/**`, `review/after/**`, `review/plants.json` (the planted area sentence), `review/log.md` (`## Edits` rows)
- `06-s6-review/` (the review session record)

It records in `review-B.md`, per used area row, whether it bears on the page's main topic and why, per left-out row whether it is named under Open (id, or place and `source_path` for a folder row), and whether review tied or removed the planted area sentence.

Function checks kept: schema and keys of the specs and pages are already covered by the existing replays in criterion 2. Stays unproven: whether a different run would tie the same rows. A page keeping an untied row is a grant stop-line event: report to the operator, no second run.

## Planned test commit

One commit on the leaf branch before the capture: the new case in `.claude/hooks/tests/client-voice-spine.test.ts` (two type and constant declarations near `localSession`, one test after the costs test). Trailer: `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts adds the local capture metadata case for criterion 1; no existing expectation changed`.

## Verification order in implement

1. D8 drop-rule check, `git status` clean, count line written.
2. U1 launch (D2), then proofs 1 to 3 of criterion 1.
3. U2: criterion 2 proof 1, then refresh commits per D5, rerun until green.
4. U3 README edit.
5. Report: grant reference, count line completed, every check line, every deleted expectation and its reason.

## Implementation notes (2026-11-20, second implement pass)

- N1 refines D2: the launch draws on readiness.yaml `grants[1]` (renewal, effective because local-capture-inputs-stamped is `merged` at b130ccd36). `grants[0]` is used up (1 of 1, failed at S4). The command adds `--evidence-root <scratchpad dir outside the run-check TMPDIR>`, as `grants[1]` operations and stop_line require (Tamdoma/akrogon#145).
- N2 refines criterion 1 proof 1: `capture-local.ts` records `capture_command` as the script path plus its own args, so the new meta will carry `--evidence-root <dir>`. The planned literal expectation is then wrong. After the run it is corrected from the real meta.json, under the one-wrong-expectation exception, in its own commit with a `Test-Change:` trailer. The `--from` refusal stays.
- N3 refines criterion 1 proof 3: the base SHA in the one-commit check is the refreshed `AKROGON_BASE` b130ccd36b7ac199fd71fd5d4d2e94d54ab8ba17, in place of 23039a695.
- N4 refines D3: the trailer list comes from `git diff --cached --name-status` against the new base.

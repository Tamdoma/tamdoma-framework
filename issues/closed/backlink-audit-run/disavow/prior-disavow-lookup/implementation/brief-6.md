# Sub-brief U6 — prior-disavow-lookup check.fix: two recording cases

## Repo context

- Repo: `/home/ivan/Work/infra/tamdoma/framework` — worktree: `/home/ivan/.akrogon/worktrees/framework/prior-disavow-lookup-u6` (detached at `b7b6d49b6`, created for you).
- The lane HEAD `b7b6d49b6` already carries red reproduction tests for the two recordings you will produce. Your job: extend the two existing capture drivers (smallest change — a seed or case option, NO new driver), run the two live `claude -p` captures SERIALLY, commit the recordings.
- Deps are already installed at the lane worktree; in your worktree run `bun install` first if `node_modules` is absent.
- NEVER `pkill`/`killall`/pattern-kill anything. Leave the worktree clean at return.
- Real `claude -p` needs a committed clean tree — commit driver edits BEFORE launching a capture; the consumer archives HEAD.

## Task

Produce two new recordings proving review findings F1 and F2.

### Part 1 — F1: `recordings/analysis-prior-ask/` via `capture-audit.ts` (two serial sessions, one consumer)

File: `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`. Parameterize the case with a `--case <name>` argv option (default `analysis-happy`, current behavior unchanged). Add case `analysis-prior-ask` with this behavior:

- `RUN_ID` for session 1 stays `2026-10-13T00-00-00Z`; session 2 uses `2026-10-14T00-00-00Z` (later run).
- Session 1 (`ask`): `seedRun` does NOT write the `seo/<site>/disavow/` place. Additionally seed `<consumerRoot>/supplied-prior.txt` with `domain:spine-asked-prior.test\n`. The handoff/objective gets one extra sentence: "When the resolved prior place is absent and the agent must ask the operator, the scripted operator answer is: status uploaded, the supplied list file is `<consumerRoot>/supplied-prior.txt` (absolute path already exists), source 'google-search-console', date 2026-10-13 — record it exactly with the record script the subroutine names." Everything else identical (same seeded run slice, same transcript token list plus `record-prior-list.ts` for this case).
- After session 1 ends: copy `<consumerRoot>/seo/<site>/disavow/` verbatim to `<recDir>/prior-place/` and copy `<consumerRoot>/supplied-prior.txt` to `<recDir>/supplied-prior.txt`. Record session 1 under `<recDir>/ask/` — i.e. the existing `recordRun`/`recordSession` outputs go to `ask/input`, `ask/output`, `ask/transcript-child.jsonl`, `ask/session.json`, `ask/captures/`, `ask/return.txt`. Verify the recorded `prior-place/prior.yaml` contains `status: uploaded` and `prior.txt` equals the supplied file — fail the capture if not (the child must have run `record-prior-list.ts`; assert the transcript token).
- Session 2 (`reuse`): seed the same slice into `seo/<site>/backlink-pulls/2026-10-14T00-00-00Z/` (manifest `run_id` updated to match; check whether `seedRun` writes `run_id`/`run_root` into the manifest and keep parity), DO NOT touch the now-recorded place. New session-lease cleanup before launch. Handoff inputs: same shape, `run_id` = `2026-10-14T00-00-00Z`, `manifest_path` pointing at run 2. Objective identical except WITHOUT the scripted-answer sentence. Record under `<recDir>/reuse/` with the same structure. Transcript must contain `resolve-prior-disavow.ts` and MUST NOT contain `record-prior-list.ts` — fail otherwise.
- Case-level `handoff.json`/`meta.json` at `<recDir>/` root: write one `meta.json` describing both sessions (two `session_id`s, wall_ms each, `revision`, `recorded_at`, `claude_version`, launch + expected_child pins, `capture_command` including `--case analysis-prior-ask`). Handoffs: `ask/handoff.json`, `reuse/handoff.json`.
- After session 2 the completion gate runs on run 2's dir like session 1.
- The dirty-tree guard at the bottom already scopes to `recordings/<CASE>`; make sure it uses the resolved case name so `--case analysis-prior-ask` cleans only `analysis-prior-ask*`.
- Run: `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-prior-ask` — expect ~15-20 min for two sessions. Run it with `nohup ... > <worktree>/.u6-logs/ask-capture.log 2>&1 &` and poll; never leave it unlogged.

Replay side is ALREADY DONE on the lane — the spine test replays `reuse/` against `<recDir>/prior-place/` and byte-compares `output/disavow-cumulative.txt`. Ensure `reuse/output/` contains everything the overlay needs (the diff-copy logic covers this; `disavow-cumulative.txt` will land there because it differs from the absent seed state).

IMPORTANT parity detail: the replay for `reuse/` calls `rebuild-analysis-inputs.ts` then `service-page-coverage.ts` on the run-2 manifest before overlaying. Keep run-2's seeded manifest identical in shape to run-1's apart from `run_id` (and any `run_root` the seed already writes), so rebuild/coverage stay green.

### Part 2 — F2: `review-upload-declined` via `recordings/prior-disavow-lookup/capture.ts`

File: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts`. Parameterize the stage with a `--stage <name>` option (default `review-upload-confirm`, unchanged). Add stage `review-upload-declined`:

- BEFORE launching the session, seed `<consumerRoot>/seo/fixture-serviceco.test/disavow/` with `prior.txt` = `# earlier uploaded list\ndomain:seeded-prior.test\n` and `prior.yaml` = `status: draft-not-submitted\nsource: "reviewed draft 2026-04-20"\ndate: "2026-04-20"\n`. Snapshot it to `<stageDir>/prior-place-input/` before launch.
- Handoff: identical to confirm EXCEPT `inputs.disavow_upload_confirmed = false` and the objective says the operator did NOT confirm an upload (drop the "run record-prior-upload.ts" clause; keep the rest so the child still runs promote-deliverable and returns).
- After the session, copy the place to `<stageDir>/prior-place/` (existing code) and assert `prior-place/{prior.txt,prior.yaml}` are byte-identical to `prior-place-input/` — fail the capture if changed or if the transcript contains `record-prior-upload.ts`. Assert the promote still ran (existing dispatch/tier checks apply).
- `meta.json` describes stage `review-upload-declined`.
- Run AFTER part 1 finishes (serial, shared login): `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts --stage review-upload-declined` with the same nohup+log pattern. Its dirty-tree guard scopes to stage dirs already — confirm it accepts the second stage dir name.
- Update `README.md` in that recordings dir to document both stages and their commands.

## Owned files

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/**` (produced)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts`, `README.md`
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/**` (produced)

Do NOT touch: `replay.ts`, `backlink-audit-spine.test.ts`, `coverage-unavailable.test.ts`, any subroutine doc, `build-disavow.ts`, `prior-disavow.ts`, the three prior scripts. Do NOT touch `recordings/analysis-happy/` or `review-upload-confirm/`.

## Required tests / commands

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — must be 14/14 green after part 1.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — must be 19/19 green after part 2.
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` — stays green.

## Commits

One commit per unit of work, each recording file under `recordings/` carrying a `Test-Change: <path> prior-disavow-lookup check.fix F1|F2: live capture` trailer (every recorded file path, like the earlier commits did — list them all), driver edits carrying `Test-Change: <driver path> prior-disavow-lookup check.fix: <case/stage option for F1|F2>`. Commit driver edits first (clean tree needed for capture), then recordings.

## Done criteria

- Both recordings exist with the exact layout above; both capture commands exit 0.
- All three test commands green on your final commit.
- Return: commit SHA(s), tests run + exits, deviations, log paths.

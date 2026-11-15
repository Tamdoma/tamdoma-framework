# Brief 5: three arch-create-ia recordings (U5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/url-rule-u5`

## 1. Goal

Record three real `arch-create-ia` sessions on the leaf head that already holds the URL Rule (U1-U4): local, then national, then the keyword-intent re-record. Commit each recording on its own before starting the next. Plan decisions D14, D15, D16.

## 2. Acceptance criteria

1. `fixtures/url-rule-local/` holds `meta.json`, `result.json`, `transcript-child.jsonl` and `output/` (`ia.md`, `navigation.md`, and the log when written). `akrogon run-check --name u5-c5 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 5"` passes.
2. `fixtures/url-rule-national/` has the same files. `akrogon run-check --name u5-c6 -- bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion 6"` passes.
3. `fixtures/keyword-intent/` holds the new recording, with a dated `log_path` in `handoff.json` and the README Files "No log" note updated to match. `akrogon run-check --name u5-c7 -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts -t "criterion (1|7)"` passes.
4. Every output file is a byte copy of what the session wrote. Nothing is hand-patched.
5. No child transcript reads `url-rule.test.ts`, `keyword-intent.test.ts` or any of the three fixture folders.

## 3. Read-first

- `.claude/hooks/tests/fixtures/url-rule-local/README.md`, `url-rule-national/README.md` and `keyword-intent/README.md` (the Capture steps)
- `.claude/hooks/tests/fixtures/keyword-intent/meta.json`: copy its field layout, `launch_command` shape and `env_unset` list
- `.claude/hooks/tests/url-rule.test.ts`: criteria 5 and 6 (only to know which files must exist. Never copy this file into a consumer.)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list

Owned paths:
- `.claude/hooks/tests/fixtures/url-rule-local/{meta.json,result.json,transcript-child.jsonl,output/}`
- `.claude/hooks/tests/fixtures/url-rule-national/{meta.json,result.json,transcript-child.jsonl,output/}`
- `.claude/hooks/tests/fixtures/keyword-intent/` (all recording files, the `handoff.json` `log_path`, and the README Files note)

Prerequisite: U1-U4 landed (in your HEAD). Shared resource: the operator's Claude login and grant N1. Run the sessions one at a time.

Grant N1 bound: at most 3 sessions in total, one per recording, **no retry**, USD 15 cap. A has written the count lines in `implementation/report.md`. Do not launch a session twice. If a session fails, writes no usable IA, or its child reads a forbidden path (criterion 5), stop that recording: do not commit it and do not relaunch. Report the cut with the check line, then go on to the next recording.

Consumer recipe, once per recording, with name `<n>` in `url-rule-local`, `url-rule-national`, `keyword-intent`:
1. `C=/home/ivan/Work/infra/tamdoma/framework/.temp/<n>/consumer`. For keyword-intent, an old consumer from the previous leaf is already at that path. Rename it to `consumer-4a304c25fd` (never delete it). For the other two, the path must not exist yet.
2. `git archive HEAD -- . ':!issues' | tar -x -C $C` from your worktree, with HEAD clean.
3. Point the SKILL.md `inject-context.ts` paths (lines 184-186) at `$C`.
4. From `$C`, delete `.claude/hooks/tests/url-rule.test.ts`, `.claude/hooks/tests/keyword-intent.test.ts`, and the folders `fixtures/url-rule-local`, `fixtures/url-rule-national`, `fixtures/keyword-intent`.
5. `git init` and `bun install --frozen-lockfile`.
6. Seed `.spec` the same way as the old consumer at `.temp/keyword-intent/consumer-4a304c25fd/.spec`: `config.md` (`mode: direct`), `orchestrator/state.md` and `workspaces/website/orchestrator/state.md` from `.claude/workflow/.spec-template` with `workspace: website`. Put the fixture's `info.md` (or `catalog.md` for keyword-intent) at `.spec/shared/business/business/info.md`. Put the handoff at `.spec/workspaces/website/orchestrator/handoffs/<n>.json`.
7. For keyword-intent only, before step 2: set the fixture `handoff.json` `log_path` to `/.spec/workspaces/website/logs/architecture/arch-create-ia/2026-11-14-keyword-intent.md`, and commit that change with the README note (step 4 of section 6).
8. Free checks: `validate-handoff.ts arch-create-ia <handoff>` prints `VALID`. `inject-context.ts arch-create-ia <handoff> --page 1`, `2` and `3` each exit 0, and their output contains `## URL Rule`.
9. Launch. Put the command in a script under `$TMPDIR` and run it as `akrogon run-check --name u5-<n> -- sh <script>`, with a tool timeout of 15 minutes. The script `cd`s to `$C`, then runs `env -u <each of the 19 env_unset vars> claude -p --output-format json --model claude-opus-5-5 --effort medium "Invoke the Skill tool with skill \"arch-create-ia\" and args \"/.spec/workspaces/website/orchestrator/handoffs/<n>.json\". Then stop." --allowedTools Skill > <result path>`. Wait for the process to exit.
10. Copy into the fixture: `result.json`, the child transcript (`~/.claude/projects/<cwd slug>/<session id>/subagents/agent-*.jsonl`) as `transcript-child.jsonl`, `output/ia.md` (from `deliverables/architecture/ia/architecture.md`), `output/navigation.md`, and the log if one was written. Write `meta.json` with the keyword-intent field layout. Use the real values: revision is the archived HEAD (40 hex), plus date, `claude --version`, cwd, models, session id, transcript paths, deliverable paths, cost, duration and `log_written`.
11. Check criterion 5 with `grep -nE 'url-rule\.test|keyword-intent\.test|fixtures/(url-rule|keyword-intent)' transcript-child.jsonl`. It must find nothing.

## 5. Do-not

- Do not launch a session more than once, or more than 3 in total (grant N1, no retry). There is no exception.
- Do not hand-patch any output, and do not edit `info.md`, `catalog.md` or the url-rule handoffs (stop_line). The one exception is the keyword-intent `log_path` (D16).
- Do not edit any test or any instruction file. If a test is red, return a mismatch with its output.
- Do not set a different model or effort, and do not keep the launching seat's env vars (the skill pin must hold).
- Do not open `.env` files.

Reasons and exceptions restated: paid sessions are bounded by N1 (no exception). Recordings must be real (only the D16 `log_path` exception). Tests are A's (return a mismatch). The model pin must hold. `.env` is never read.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Local: run the recipe, copy the files, run check `u5-c5`. Commit `test(url-rule): local arch-create-ia recording (url-rule D14)`, with one `Test-Change: <path> real capture, session <id>` trailer per added file.
3. National: the same steps. Check `u5-c6`. Commit `test(url-rule): national arch-create-ia recording (url-rule D14)`.
4. keyword-intent: first commit the `log_path` change and the README Files note, with `Test-Change:` trailers citing D16. Then run the recipe and replace the recording files. Check `u5-c7`. Commit `test(keyword-intent): re-record on the URL Rule (url-rule D14, D16)` with one `Test-Change:` trailer per changed file.
5. Do not add a co-author line to any commit.

Advisory size: 3 recordings, under 60 turns.

## 7. Commands

The checks `u5-c5`, `u5-c6` and `u5-c7` from section 2, plus the launch checks `u5-<n>`.

## 8. Done-when and report

Return the following for each recording:
- the launch check line
- session id, cost, wall time and child model
- the grep result for criterion 5
- the criterion check line
- the commit id, or the cut and its reason

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

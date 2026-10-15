# Brief U6: re-capture spine recordings + target-resolution stage

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u6
Leaf: coverage-page-inventory. Plan U6 (wave 3), D9.

## 1. Goal

Run the four real `claude -p` captures in order and commit the recordings they write. Each capture needs a clean committed tree (`createReplayConsumer` refuses dirty), so this is strictly serial: capture → commit → next.

## 2. Acceptance criteria

- `recordings/analysis-happy/` re-recorded: input manifest carries `technical_pack` + `cluster_taxonomy_source: "analyst"`, `tech-pack/findings.json` exists, `output/analysis/coverage-unclear-marks.json` exists, coverage findings carry `crawl_date` and `technical-seo-audit`.
- `recordings/analysis-second/` re-recorded (materializes the NEW happy tree, promotes it; `prior-pack/` carries dated coverage_findings).
- `recordings/review-promote/` re-recorded against the new run-1.
- `recordings/coverage-page-inventory/target-resolution/` recorded: output manifest carries `cluster_taxonomy_source: "analyst"`.
- After each commit the tree is clean before the next capture starts.
- Spine test green on the lane afterwards is A's proof — you only need each capture to exit 0 and commit its output.

## 3. Read-first

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (usage `--case`, recording layout)
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` (`--stage target-resolution`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns: every file under
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/`
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/`
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/`
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/target-resolution/`

No code edits. If a capture fails, read its error + `.temp`/`hook-capture` leftovers and retry once; a second failure is a return-with-evidence, not a fix.

## 5. Do-not

- Do not edit any script, test, doc or fixture; captures are the only change.
- Do not run `akrogon verify` or `bun test` beyond the smoke below.
- Do not `pkill`/`killall` anything; a hung capture is reported, not pattern-killed.
- Commit messages: `test(backlink): re-capture <case> <reason>` and — critically — every commit touching files under `fixtures/` or `recordings/` needs one `Test-Change: <path> <source and reason>` trailer line PER CHANGED FILE in the final trailer block (one line each, unwrapped). Generate mechanically: `git status --porcelain` after the capture, one line per added/modified/deleted path under those dirs: `Test-Change: <path> re-captured by <driver> for the coverage counting rule`. Keep trailers single-line.

## 6. Ordered steps

Wall-time note: each `claude -p` session takes minutes (prior captures logged ~2-10 min). Run each capture in the foreground with a 600s timeout; if it exceeds, launch it backgrounded via `nohup ... > log 2>&1 &` writing an `exit` file, poll the log.

1. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (case analysis-happy). Commit result.
2. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-second`. Commit.
3. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`. Commit.
4. `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` (stage target-resolution). Commit.
5. Sanity: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — report the summary line (expected green or a named red A will judge).

## 7. Commands

- The four capture commands above (foreground with timeout 600; background+nohup only if a session runs longer).
- `git status --porcelain` before every commit (must be clean except recording output) and before every capture (fully clean).

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

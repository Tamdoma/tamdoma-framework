# Worker brief U3 — re-record the pilot-trials snapshot and fill REVIEWED constants

## 1. Goal

Re-record the pilot-trials snapshot through one real research session (`run-satellite-live-replay.ts trial --record-snapshot`), fill the REVIEWED constants in `topic-facts-snapshot.test.ts` from the recorded judgment, and commit. Plan decisions D10, D11 and the slow-run restart boundaries in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md` are the contract.

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-u3` (your cwd, detached HEAD at lane `b5f22fcd2` = all of U1+U2 landed).

## 2. Acceptance criteria

1. `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` completes one real recorded research session and updates `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` on disk. At most 3 recording attempts at this commit (grant bound).
2. The recorded `snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network/topic-facts.json` exists and `topic-facts.ts --check` passes against the restored snapshot (the test proves this).
3. `REVIEWED_PAGE`, `REVIEWED_ANSWERING`, `REVIEWED_OFFTOPIC` in `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` are filled from the recording: pick one topic page whose facts carry an excerpt you verified answers its `display_title`; `REVIEWED_ANSWERING` is that excerpt verbatim; `REVIEWED_OFFTOPIC` is a verbatim span from the SAME capture (same `source_url`) that clearly does not answer that page's title. Verify both by reading the capture's `text` (`captures/<sha256(source_url)>.json`) before writing the constants.
4. `akrogon run-check --name u3-snapshot -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` exits 0.
5. One commit containing the snapshot changes and the constants fill. The test file is a recorded-path change: end the commit message with trailer `Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts plan D10: REVIEWED constants filled from the re-recorded session as planned`. If the recorder changed other files under test-matched dirs (e.g. snapshot `files/` contents), add one `Test-Change: <path> re-recorded pilot-trials snapshot per plan D10` trailer per changed test-matched path that lacks one.

## 3. Read-first

- `issues/open/satellite-topic-facts/topic-facts-research/plan.md` — D10, D11, slow-run restart boundaries, criterion 7 row
- `issues/open/satellite-topic-facts/topic-facts-research/readiness.yaml` — the grant: one research session via the operator's local Claude Code login, max 3 attempts per commit; the recorder's scratch consumer is disposable
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — header docs (lines ~1–160) and `recordTrialSnapshot`
- `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` — what the test asserts
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md` — the subroutine the recorded session follows (the session halts `TOPIC_FACTS_UNCOVERED` if a topic page gets no fact; then the session must do the targeted search + capture + freeze itself — the recorder drives the real skill)
- skills/implement-issue `ponytail.md`

## 4. Interfaces

- Recorder: `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot [--evidence-dir <dir>]` — runs the replay prefix at HEAD, launches ONE real `network-research` session (claude-opus-5-5 medium), then copies every `00-network` file into the snapshot. `--evidence-dir` may point under `$TMPDIR`.
- Recorded facts: `<snapshot>/files/seo/satellite-network/fixture-network-2026-q1/00-network/topic-facts.json` (shape in `scripts/topic-facts.ts` `TopicFactsFile`), captures in the sibling `captures/` dir.
- `captureFileName(url)` = sha256(url) + '.json'; `normalizeCaptureText` exported by `scripts/topic-facts.ts`.
- `Test-Change:` trailer rules: your commit must carry the trailer for the test file; for any other added test-matched path the record demands, add it.

## 5. Do-not

- Do not hand-patch `topic-facts.json` or any capture/judgment — the snapshot must be recorder output only (never hand-patched).
- Do not edit any other test file or product code. If the recording exposes a product bug, STOP and return it as a mismatch with the failing output — do not fix it yourself.
- Do not run `akrogon verify` or the full checks suite; your targeted command is only the snapshot test.
- Do not stop a process by command-line pattern; a stuck run is reported as stuck.
- A second provider-side failure (overloaded/5xx/network drop) ends your work: return what happened.
- Reasons and exceptions: the snapshot must stay honest recorder output (hand-edits falsify criterion 7); the no-fix rule keeps repair ownership with A.

## 6. Ordered steps

1. Read the plan rows and the recorder header; confirm `claude` is on PATH (`command -v claude`) — if absent, return a blocker immediately.
2. Run the recorder in the foreground with a timeout well above its expected runtime (tens of minutes). Keep its full stdout/stderr.
3. Inspect the recorded `topic-facts.json`: confirm every drawn topic page has at least one fact; pick the reviewed page and read its capture text; choose `REVIEWED_ANSWERING`/`REVIEWED_OFFTOPIC` verbatim spans.
4. Fill the three constants; run the snapshot test via run-check.
5. Commit snapshot + constants with the required trailers.

Advisory: ~3 files, ~15 turns plus the slow run.

## 7. Commands

- `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` (long; do not background-and-poll on a timer — wait on its exit; keep the output for your report)
- `akrogon run-check --name u3-snapshot -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts`

Cite the `check <label>: <exit> <path>` line in the report.

## 8. Done-when, evidence, report

Recorder exits 0, snapshot test green, one commit on detached HEAD with snapshot + constants only. Report must name: the reviewed page (site_id/slug + display title), the answering and off-topic excerpts used, the commit id, the recorder's exit and evidence dir, and what stays unproven. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

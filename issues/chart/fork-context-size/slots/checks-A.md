# Slot A: checks and acceptance

2026-10-04, HEAD 89714d0ae.

## Evidence
- E1 The child's first user message in the subagent transcript holds the whole expanded skill text, `!` output included (C probe p9 transcript, first line, `type: user`, `message.content` string). So the delivered prompt can be read after the fact.
- E2 SubagentStop already receives `agent_transcript_path` and passes it to `completeDispatch` (`hooks/posttool/subagentstop-skill.ts:56,85-92`). `completeDispatch` has one ordered failure evaluator (`skill-completion.ts:108-143`: residue, HALT/status failed, failed gate). A new failure class fits there, in the L3 single completion path.
- E3 Live trace pattern exists: `run-<x>-trace.ts` launches `claude -p` on a fresh consumer and writes a receipt, `check-<x>-trace.ts` verifies it and prints `{"pass","failure"}` (`workflow/scripts/run-batch-lane-trace.ts:1-14`, `check-batch-lane-trace.ts:1-15`, `lib/session-trace.ts`).
- E4 Every existing live launcher passes `--dangerously-skip-permissions` (`lib/session-trace.ts:114`, `run-effort-guard-live.ts:165`). A trace built on them cannot prove the permission behaviour of the 10 page commands (proof owed 2).
- E5 hooks:verify runs `hooks:selftest` = `bun test ./.claude/hooks/tests` (`package.json:8,164`), so a new test file there is inside hooks:verify with no wiring.
- E6 4a rebuilds pages from live files. A post-run rebuild compares against files that may have changed during the run (handoff edits, briefs, batch assignments), and costs one more build per dispatch.

## Questions and options

### Q1 What does the live check compare?
- 1a (recommended) Each page line prints a short header: page N of 10, the length of its body, and the sha256 of the whole build it was cut from. At SubagentStop the check reads the child's first prompt and requires: no `<persisted-output>`, ten headers in order, one build hash shared by all, and sha256 of the joined bodies equal to it. Catches truncation, persisting, reorder, gaps, and a file changing between page 3 and page 4. No rebuild, no snapshot file. ~80 chars per page out of the ~2,000 margin. Changes 4a's wording ("compares to one fresh build") so it needs the operator.
- 1b Rebuild at stop and compare (4a as written). False failures when an injected file changed during the run. Cost: a second build per dispatch.
- 1c Only look for `<persisted-output>`. Misses any other host change (cut, reorder, a new wrapper).

### Q2 What happens when the live check fails?
- 2a (recommended) A new failure class `context-not-delivered` in `completeDispatch`, same path as HALT and failed gates. The dispatch is recorded failed, the phase does not advance, the orchestrator reports and does not retry (same as 12a). The reason names the cause when it can tell: `disableSkillShellExecution` (no page output at all), `bashOutputMaxChars` below 28,000 (pages persisted), else `host-delivery-changed`.
- 2b Warn only. The run's output is trusted although its worker never saw its instructions.
Cost of 2a: the worker already did its work. That is acceptable because the pre-launch checks (floor, size) stop the known causes before launch, so this fires only on a host change.

### Q3 Static gate: what is missing?
Carries already require: every route and batch case under the limit with a near-limit warning, pages 1..10 joined equal one build, no source line over a page, every blueprint phase names a route. Missing:
- One test drives every skill's every route, plus every batch case from fixtures, through the real pager (not a size estimate), in `hooks/tests/` so it is in hooks:verify (E5).
- Per-fork done-criteria: 20a/21a refusal text, 22a key rejected, 23a negative fixture, 24a route exists and maps libraries, 25a injector test, 27a guard sentence and four guarded entries, 29c phase order in all four blueprints and the `:1433`/`:1164` removals, 9a owner table matches routes.
No option here, these are done-criteria.

### Q4 Acceptance runs
- 4a (recommended) One pair in the E3 pattern: `run-context-delivery-trace.ts` and `check-context-delivery-trace.ts`, on a fresh consumer, Sonnet. Cases:
  1. Heaviest real route (dev-build-astro `default`, ~207K) delivered whole, live check passes.
  2. Near the limit: a real route plus a large handoff to ~275K, delivered whole (proof owed 3).
  3. Over the limit: refused at handoff validation. A second case bypasses validation and is refused by page 1, and slot occupancy returns to zero (proof owed 1).
  4. Heavy batch slot: one slot worker with the largest fixture batch.
  5. Late-section behaviour: the last page carries an instruction the worker must act on (write a named file with a value only that section holds). Pass needs the file, not only a marker.
  6. Fresh-project run of `development-data-extraction-prep` on the new 9a route (setup, Tailwind, fonts, collections) and a build that passes.
  About 7 sessions. Runs by the leaf at the end.
- 4b Hand runs, no script. Nothing reruns it after the next Claude Code release.

### Q5 Proofs owed: before handoff or in acceptance?
- 5a (recommended) The door proves two now, because the design depends on them: the ~275K arrival (scratch probe like C p9, ten 28K pages) and page-command permissions under the framework's real settings and hooks without `--dangerously-skip-permissions` (E4). If either fails, the design changes before any leaf exists. Slot release stays a leaf done-criterion (hook test plus acceptance case 3), as 12a says.
- 5b All three in acceptance. A failure is found after the leaves are built.

## Pitfalls
- R1 The permission proof cannot use the existing launchers (E4). It needs a run without the flag, and in `-p` mode an unanswered prompt shows as a denial. The operator starts any session with the skip flag; the door does not.
- R2 Acceptance uses real model spend. Case 6 is the costly one.
- R3 A page header must not count toward the 28,000 body. Page size includes it.

## Missing forks
None.

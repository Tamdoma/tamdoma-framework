# Sub-brief 4 (unit U5): live epilogue recorder + blocking replay check

## 1. Goal

Criterion 5 needs one real test-verify epilogue run recorded once, then replayed in `hooks:selftest` through the real `batch-lane.ts repair` and `advance-phase.ts` CLIs (plan D7). You write the recorder script, the checker script, and the test file. You do NOT run the live session — A records after your code lands and commits the evidence before your test file runs in selftest.

## 2. Numbered acceptance criteria

1. `.claude/workflow/scripts/run-gate-receipts-live.ts` — new script:
   - Builds a trusted consumer at `.temp/gate-run-receipts-live/<HEAD>/consumer` via `git archive HEAD | tar -x` + `bun install` (the proof-34b pattern: a real framework checkout as consumer; reuse `DirtyWorktreeError`-style guard so a dirty worktree aborts before the expensive session).
   - Seeds in the consumer: a minimal `.spec/` fixture — one gate handoff JSON `{mode: "blueprint", skill: "test-verify", phase: "content-verify"}` (a `ROUTE_KINDS` key), `inputs.phase_handoff_path` pointing at a fabricated verified-phase handoff whose declared `deliverable_dir` exists with one trivially failing artifact state (one seeded missing piece the `verify/content-writing-coverage` or simplest subroutine flags — choose the subroutine needing the fewest upstream artifacts; a hand-rolled simplest-verifiable route is preferred over a faithful pipeline), `outputs.log_path` under `.spec/testing/logs/`, plus a fabricated prior gate's receipt pair `findings.json`+`repairs.json` in that same logs folder under a different `<id>` subdir.
   - Launches exactly one `launchSkillSession` (from `./lib/session-trace`) with `skipPermissions: false`, `model: 'claude-sonnet-4-5'` and a pinned effort, prompt that names the handoff path and instructs running the `test-verify` skill on it.
   - Asserts post-run: the run dir `<log_dir>/<handoff.id>/` exists with `findings.json` + `repairs.json`; the envelope carries `gate_handoff_id`, `phase`, `scope`, `artifact_revision` all filled; the prior receipt pair is byte-identical; the transcript shows the epilogue `run-dir`/`emit` calls.
   - Saves the recording to `.claude/workflow/scripts/fixtures/gate-run-receipts/`: `receipt.json` (`{label:'live', source_revision, date, model, effort, argv, session_id, handoff, run_dir_rel, files: {findings, repairs, prior_findings, prior_repairs, log}, transcript_path, epilogue_sha256}` — store file contents so the check needs only this fixture dir), plus `session.jsonl` transcript. `epilogue_sha256` = sha256 of the SKILL.md epilogue section text (#### Repairs epilogue through the next `### ` heading) — the re-record trigger.
   - Usage line + `--evidence-dir <dir>` override like `run-satellite-live-replay.ts`.
2. `.claude/workflow/scripts/check-gate-run-receipts.ts` — new script `--receipt <path>` (default the committed fixture): exit 0 prints `{"pass":true}`; first failure prints `{"pass":false,"failure":"<kebab-name>"}` exit 1. Checks: `source_revision === HEAD`; `epilogue_sha256` equals the current SKILL.md epilogue hash; every saved receipt field non-empty; prior receipt bytes differ from this run's and are intact; THEN replays through the real CLIs in a `fs.mkdtempSync` fixture root (with `TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` set like `phase-advance-replays.test.ts`): write a fixture `.hook-state.json` + `state.md` + admitted dispatch record naming a handoff that is the recorded handoff JSON with `mode:"blueprint"`, `blueprint`, `phase` patched and `outputs.log_path` rewritten to the replayed `log_path`; run `advance-phase.ts --from <phase> --gate-handoff <patched>` → exit 0 only when the recorded `repairs.json` sits at the bound `<log_dir>/<id>` path; run `batch-lane.ts repair <recorded repairs.json> … <recorded gate handoff>` → for a `repairs:[]` envelope exit 0 with zero handoffs; negative: same recorded envelope moved to the bare `<log_dir>` → refused `GATE_RECEIPT_UNBOUND`. Copy the helpers you need into the script or extract from the test file — smallest duplication wins, do NOT import the test file.
3. `.claude/hooks/tests/gate-receipts-live-replay.test.ts` — one test: if `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json` is absent, fail loudly with `missing live receipt — run run-gate-receipts-live.ts`; else run the checker and assert `pass:true`. No network, no claude binary needed in the test.
4. All three files typecheck and the script paths work from repo root. The test file will be red until A commits the recording — that is expected; your job is code + self-verifying dry pieces (e.g. checker on a synthetic `--receipt` fixture dir you build in a temp dir, if cheap — do not fake the claude session).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SkillLaunch`, `SessionRecord`, `TraceReceipt`, `GateRecord` — reuse the shape)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` lines 1-60, 680-760, 820-870, 1410-1430 (consumer build, gate-handoff fabrication, receipt write)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `DirtyWorktreeError` — reuse if it fits, else copy the 20-line git-archive pattern)
- `.claude/workflow/scripts/check-satellite-live-replay.ts` lines 1-60 (checker shape) and `.claude/hooks/tests/check-satellite-live-replay.test.ts` (fixture test shape)
- `.claude/hooks/tests/phase-advance-replays.test.ts` lines 1-130, 405-460, 530-590 (TEMP_ROOT/TAMDOMA_TEST_SPEC_ROOT env wiring, blueprint state + dispatch record seeding helpers you mirror in the checker)
- `.claude/skills/test-verify/SKILL.md` (handoff shape; subroutine list at ~264-278 — pick the cheapest to fail deterministically)
- `.claude/skills/_shared/scripts/gate-repairs.ts` and `batch-lane.ts` (the CLIs the checker replays)
- `package.json` — `hooks:selftest` runs `bun test --isolate ./.claude/hooks/tests` so the test file is picked up automatically

## 4. Change list and needed interfaces

Three new files, no edits to existing files. `GateHandoffLike`/`gateReceiptDirs`/`gateRunDir`/`run-dir` are landed imports; `advance-phase.ts` `--gate-handoff` replay needs a blueprint state + admitted record as the phase-advance tests build them (seed `.hook-state.json` skill_dispatches with `handoff_path` pointing at your patched copy, plus `.spec/orchestrator/state.md` frontmatter `phase`/`phase_entered_at`/`current_phase_index` and a blueprint yaml with the phase declared `repairs_with` — copy the minimal shape from the test helpers; the blueprint file lives under `<TEMP>/.claude/workspaces/global/blueprints/`).

Owns: the three new paths. Shared test resource: the committed fixture dir (written by A's recording run, not by you). Depends on wave 2 landing.

## 5. Do-not

- Do not run `claude`/`launchSkillSession` yourself — recording is A's step; your script just must be correct when run.
- Do not weaken the checker into a skip-on-missing — absent fixture must fail.
- Do not write outside `.claude/workflow/scripts/`, `.claude/workflow/scripts/fixtures/gate-run-receipts/` (README or .gitkeep only if useful — the receipt lands later), `.claude/hooks/tests/`.
- Do not import from test files into scripts; copy helpers instead.
- Do not make the replay depend on `claude`, network, or secrets — the check is self-contained CLIs on recorded bytes.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from A.

## 6. Ordered steps

1. Read the session-trace + satellite replay sources; sketch receipt shape to match `TraceReceipt` conventions.
2. Write `run-gate-receipts-live.ts` fully (it will not run now — keep it small and explicit).
3. Write `check-gate-run-receipts.ts`; self-verify the parts that do not need the recording (arg parse, hash compare on current SKILL.md, seeded advance-phase/batch-lane replay against a hand-built synthetic receipt dir — build one in `$TMPDIR` shaped exactly like the real fixture and confirm the CLI replays work).
4. Write the test file.
5. Run Commands; `hooks:typecheck`-level compile of your files via `bun --no-cache` invocation or `bun test` import of the test file (it will fail on missing fixture — confirm it fails with YOUR message, not a crash).

Advisory size: 3 new files (~600-900 lines total), under ~60 turns.

## 7. Commands

```bash
cd <your worktree> && bun install --silent
cd <your worktree> && bun test .claude/hooks/tests/gate-receipts-live-replay.test.ts   # expect the 'missing live receipt' failure message
cd <your worktree> && bun .claude/workflow/scripts/check-gate-run-receipts.ts --receipt /nonexistent  # expect clean failure, not a crash
cd <your worktree> && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557`

## 8. Done-when, evidence and report

Scripts complete and self-consistent, synthetic-checker replay verified, test file fails with the named missing-receipt message. Commit all three files; the test file matches the test-file rule so the commit message ends with `Test-Change: .claude/hooks/tests/gate-receipts-live-replay.test.ts new live-receipt replay gate; new file, no existing expectation changed` in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none — recording + real replay explicitly unverified until A runs the recorder>

# Brief 3: U3 — `verify` capture case, fresh recording, spine replay assertions

## 1. Goal

Add a `verify` case to `capture-landing.ts` that runs one real `test-verify` (copy-verify) session through `captureStage` against the deliverables recorded under `landing/happy` (plan D6, brief criterion 5), record it under `landing/verify/`, and keep the spine test's `landing verify (replayed)` assertions green. The recording's `meta.json` names the copy recording it consumed.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case verify` exits 0 and writes a committed `landing/verify/` recording: `01-copy-verify/{draft-report.json,operator-values.json,session.json,handoff.json,return.txt,captures/,transcript-child.jsonl,claude-result.json}`, `artifacts/`, `meta.json`.
2. `landing/verify/meta.json` carries `consumed_copy_recording: 'landing/happy'` and one `sessions` entry labelled `copy-verify` (skill `test-verify`, expected_child `claude-opus-5-5`/`medium`).
3. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing verify'` → both planned assertions green (they are committed red on HEAD — write and edit no test).
4. The recorded `return.txt` starts with `PASS` and `draft-report.json` is `RESOLVED`. If the session instead HALTs or FAILs, return a mismatch with the recorded return text — do not doctor the recording.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` — `CASES`/`CASE_PIN` ~`:92-105`, `stageSpecs` ~`:221-235`, `resetCase` ~`:250-260`, `runCase` ~`:350-390`, `writeMeta` ~`:430-470`, `main` ~`:556-583`.
- `.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage` `:295-340` (stageArtifacts applied before the resolver draft), `copyReplacing` `:70-83` (staged files get `<consumer>` → real path rewrite).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/happy/copy-verify.json` — the overlay to clone (log_path keeps `{date}`/`{case}` placeholders; the resolver expands them).
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/` — source artifacts: `artifacts/workspaces/landing-pages/{deliverables,orchestrator/handoffs}/`, `01-research/research-after.md`.
- `.claude/hooks/tests/client-voice-spine.test.ts` ~`:1930-1960` — the locked `landing verify (replayed)` block.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `capture-landing.ts`, `scripts/operator-values/verify/copy-verify.json` (new), `landing/verify/` (new recording). Shared resource consumed read-only: `landing/happy` recording. Prerequisite already landed: the landing checker branch + subroutine docs (commits `47d6e3a6b`, `3c2904623` on HEAD).

- `CASES`: add `'verify'`. `CASE_PIN`: `verify: 'opus-5-5-medium'` (test-verify's declared pin — evidence-folder pin naming rule: pin of the case's first dispatched skill).
- `stageSpecs`: `case 'verify':` returns `[verifySpec]` where `verifySpec = stageSpec(caseName, 'copy-verify', 'test-verify', 'copy-verify')` (same helper the existing `verify()` uses — reuse it) plus `stageArtifacts`:
  - `{from: RECORDING_ROOT + '/happy/artifacts/workspaces/landing-pages/deliverables', to: WS_REL + '/deliverables'}`
  - `{from: RECORDING_ROOT + '/happy/artifacts/workspaces/landing-pages/orchestrator/handoffs', to: HANDOFF_DIR_REL}`
  - `{from: RESEARCH_SOURCE, to: RESEARCH_REL}` (same constants `execution-missing` uses)
- `resetCase`: no changes needed — it already reseeds business (which supplies `/.spec/shared/business/business/info.md`, the overlay's `proper_noun_evidence_path`) and creates the copy dir; `stageArtifacts` then lay the recorded deliverables on top.
- `operatorValues`: new file `scripts/operator-values/verify/copy-verify.json` — a copy of `happy/copy-verify.json` verbatim (`loadOperatorValues` expands `{case}`/`{date}` for the new case).
- `writeMeta`: `meta.json` gains `consumed_copy_recording` only for cases that consume a prior recording — implement as a small map `CONSUMED_RECORDING: Partial<Record<CaseName, string>> = { verify: 'landing/happy' }` spread into the written JSON (same pattern as the `stopped` block).
- Run the capture: `akrogon run-check --name capture-verify -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case verify`. It spawns a real `claude -p` session inside a scratch consumer (roughly 1-3 minutes). Commit `capture-landing.ts` + `operator-values/verify/` BEFORE the run, then commit `landing/verify/` after it records (two commits is fine; or one commit with code+recording after a successful run — either keeps the red-then-green evidence).

## 5. Do-not, reasons and exceptions

- Do not edit `client-voice-spine.test.ts`, `check-writing-pages.*`, or `landing/happy`: tests and prior recordings are locked; a red assertion is a mismatch.
- Do not run `--case happy` or re-run research/prep/execution: criterion 5 is a fresh verify session on the recorded copy, not a rewrite (plan D6). Exception: none.
- Do not hand-build `landing/verify/` or edit `return.txt`/`meta.json`: the recording must come from the real session (system rule: capture machinery, never hand-editing).
- Do not stop processes by pattern; if the capture hangs, `akrogon stop-run <run-id>` on the id from the `run` line, and return it as stuck.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons restated: locked tests, verify-only fresh run, real capture only, no pattern kills.

## 6. Ordered steps

Advisory size: ~3 files + one recording, under 25 turns.

1. Edit `capture-landing.ts` (CASES, CASE_PIN, stageSpecs arm, CONSUMED_RECORDING in writeMeta) and write `operator-values/verify/copy-verify.json`.
2. `bun run hooks:typecheck` on the worktree → clean for the edited file.
3. Run the capture command from section 4; verify exit 0 and `landing/verify/` contents against criteria 1-2.
4. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing verify'` → 2 pass.
5. Commit code+overlay and recording (order per section 4).

## 7. Commands

- `akrogon run-check --name capture-verify -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case verify` (the live run; ~1-3 min)
- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing verify'`
- `bun run hooks:typecheck`

Install deps first if `node_modules` absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

`landing/verify/` is committed from a real session, the replay assertions pass, and typecheck is clean. Report pastes `check <label>: <exit> <path>` lines (`capture-verify`, the replay test, typecheck), commit IDs, files changed and why, and notes the session wall time from `meta.json`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

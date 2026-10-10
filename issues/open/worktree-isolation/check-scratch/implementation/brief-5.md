# Brief: W2-B hook capture route + effort-guard/batch-trace drivers

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u5

## 1. Goal

Plan decisions D5+D6: `dispatch-costs.ts` capture roots honor `TAMDOMA_CAPTURE_DIR` (unset → legacy `<repo>/.temp/…`); readers/spawners that hard-code `<consumer>/.temp/hook-capture` get the same env with a `.temp` default so consumer behavior is preserved. `run-effort-guard-live`/`check-effort-guard-live`/`run-batch-lane-trace` defaults move off `.temp` to `mkdtemp` roots under `os.tmpdir()`, kept artifacts caller-named.

## 2. Numbered acceptance criteria

1. With `TAMDOMA_CAPTURE_DIR=<dir>` set and `TAMDOMA_CAPTURE_HOOK_STDIN=1`, `captureHookStdin` writes under `<dir>/hook-capture/`; with `TAMDOMA_CAPTURE_SKILL_RESPONSE=1`, `captureSkillResponse` writes under `<dir>/skill-response-capture/`; unset env → identical old `<repo>/.temp/…` paths.
2. `session-trace.ts` passes `TAMDOMA_CAPTURE_DIR=<consumer>` to sessions it spawns (so captures keep landing at `<consumer>/.temp/hook-capture` which it reads). `run-effort-guard-live.ts` sets it to `<scratch>` for its `runClaude` spawns. `stop-excluded-worker.ts` reads `TAMDOMA_CAPTURE_DIR` with the old `.temp` fallback.
3. `run-effort-guard-live.ts`: `--scratch-root` default → `mkdtemp` under `os.tmpdir()` (printed to stdout); receipts default → `<scratchRoot>/runs.json` unless `--receipts <path>` given. `check-effort-guard-live.ts`: `--artifact <path>` flag; default artifact → `mkdtemp` under `os.tmpdir()`. Header usage lines updated.
4. `run-batch-lane-trace.ts` `DEFAULT_RUN_ROOT` → `mkdtemp` under `os.tmpdir()`.
5. No file writes under `<checkout>/.temp` by default. New unit tests prove the env routing and the `--artifact`/`--receipts`/`--scratch-root` flags where test seams exist (extend the nearest existing test file; `stop-excluded-worker` may need a small new `.test.ts` — keep it minimal).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/posttool/dispatch-costs.ts` (whole file)
- `.claude/workflow/scripts/lib/session-trace.ts:70-90` (spawn env) and `:150-180` (captureDir read)
- `.claude/workflow/scripts/run-effort-guard-live.ts` (`DEFAULT_SCRATCH`, `RECEIPTS_REL`, `TAMDOMA_CAPTURE_HOOK_STDIN` at :171, `argValue`)
- `.claude/workflow/scripts/check-effort-guard-live.ts` (`DEFAULT_*`, `ARTIFACT_REL`, `argValue`/`fail`)
- `.claude/workflow/scripts/run-batch-lane-trace.ts:39`
- `.claude/workflow/scripts/stop-excluded-worker.ts:140-175` (`captureAttestation`)
- `.claude/hooks/tests/harness/temp-project-root.ts` (cleanup precedent)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/posttool/dispatch-costs.ts` — compute `captureRoot = process.env.TAMDOMA_CAPTURE_DIR ?? resolveInRepo('.temp')` once; `hook-capture`/`skill-response-capture` paths join under it; header comment names the env.
- `.claude/workflow/scripts/lib/session-trace.ts` — the `runSession` spawn env gains `TAMDOMA_CAPTURE_DIR: launch.consumer` (the session's consumer root); `captureDir` read stays `consumer/.temp/hook-capture`.
- `.claude/workflow/scripts/run-effort-guard-live.ts` — `TAMDOMA_CAPTURE_DIR: scratch` in `runClaude` env; `DEFAULT_SCRATCH`/`RECEIPTS_REL` per AC3; header.
- `.claude/workflow/scripts/check-effort-guard-live.ts` — `--artifact` flag + mkdtemp default; header.
- `.claude/workflow/scripts/stop-excluded-worker.ts` — capture dir resolves `process.env.TAMDOMA_CAPTURE_DIR ? join(dir,'hook-capture') : resolveInRepo('.temp','hook-capture')`.
- `.claude/workflow/scripts/run-batch-lane-trace.ts` — `DEFAULT_RUN_ROOT` → `fs.mkdtempSync(path.join(os.tmpdir(), 'batch-lane-trace-'))`.
- Tests: extend the nearest existing test or add `.claude/workflow/scripts/dispatch-costs-route.test.ts` (pick the smallest seam): spawn/env-level proof of AC1-3.

Prerequisites: none. Shared resource: none. Owned paths: the 7 paths above (+ any new test file).

## 5. Do-not, reasons, exceptions

- Do not touch `run-context-acceptance.ts`, `record-*`, `run-*-proof.ts`, `fixtures/` drivers — `recording-consumers` owns them; the env default preserves their behavior until it lands.
- Do not change what gets captured, the JSON shape, or the env flag names `TAMDOMA_CAPTURE_HOOK_STDIN`/`TAMDOMA_CAPTURE_SKILL_RESPONSE`.
- Do not remove `<consumer>/.temp/hook-capture` reads in drivers you don't own.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

Restating: additive env routing only, keep consumer contract, no sibling-owned edits.

## 6. Ordered steps

Advisory size: 6 files + test, ≤30 turns.

1. `dispatch-costs.ts` env root. AC1.
2. `session-trace.ts` + `run-effort-guard-live.ts` spawn env; `stop-excluded-worker.ts` read. AC2.
3. `run-effort-guard-live`/`check-effort-guard-live` flag+defaults; headers. AC3.
4. `run-batch-lane-trace.ts` default. AC4.
5. Test for env routing + flag routing (AC5); run it green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests
bun test ./.claude/workflow/scripts/
```

(The hooks tests cover `dispatch-costs` callers; run the workflow script tests if your new test file lives there.)

## 8. Done-when, evidence and report

All owned paths updated; env/flag routing proven with pasted output; `Test-Change:` trailers as applicable. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>

# Sub-brief 1 (unit U1): gate-repairs run-dir derivation + emit receipt fields + test-verify epilogue

## 1. Goal

Give every test-verify gate run its own receipt directory so two gate runs sharing one logs folder keep both `findings.json` and `repairs.json` (brief done-criteria 1 and 3; plan decisions D1, D2, D3). You own the producer side and the shared derivation both readers will import in wave 2.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/scripts/gate-repairs.ts run-dir <gate-handoff.json>` prints one repo-absolute path per its rules and exits 0: `outputs.run_dir` when non-empty, else `outputs.report_dir`, else `<resolved outputs.deliverable_dir>/_variant-review` when `deliverable_dir` is non-empty, else `dirname(resolved outputs.log_path)/<handoff.id>`. Exits 1 with `gate-repairs: invalid gate handoff id` when `id` is missing or fails `/^[A-Za-z0-9._-]+$/`; exits 1 when no declared dir exists and `outputs.log_path` is absent; exit 2 on wrong args (usage line).
2. New exported functions in `gate-repairs.ts`:
   - `gateRunDir(handoff: GateHandoffLike): string` — returns the absolute dir the run-dir rule produces (same chain, no filesystem I/O beyond resolution).
   - `gateReceiptDirs(handoff: GateHandoffLike, phaseOutputs?: Record<string, unknown> | null): string[]` — returns the ordered absolute candidate list with exactly the entries `advance-phase.ts:286-336` `repairsFileCandidates` produces today, in the same order, except the last candidate is `dirname(resolved log_path)/<id>` instead of bare `dirname(log_path)`. `phaseOutputs` is the already-parsed handoff named by `handoff.inputs.phase_handoff_path` outputs, or `null`; when `phaseOutputs` is undefined the function parses `handoff.inputs.phase_handoff_path` itself via `JSON.parse(readFileSync(resolveRepoPathField(path), 'utf8'))` (ignore failure → null).
   - `interface GateHandoffLike { id: string; phase?: string; outputs?: Record<string, unknown>; inputs?: Record<string, unknown> }`.
3. `emit` passes `phase`, `scope`, `artifact_revision` from the findings doc through to the envelope verbatim when present: `phase` must be a non-empty string equal to `doc.route` (fail `gate-repairs: phase mismatch` otherwise — compare only when the key is present); `scope` must be a string or null; `artifact_revision` must be a string or null. Absent keys are allowed (composition audit stays unchanged). All other envelope fields unchanged; `repairs-envelope.ts` already passes extra top-level keys through `raw`, so do not touch it.
4. test-verify epilogue (`SKILL.md` `#### Repairs epilogue`) rewritten: it runs `bun .claude/skills/_shared/scripts/gate-repairs.ts run-dir <path-to-this-gate-handoff.json>` to get the run directory (the handoff JSON is the `$ARGUMENTS` path), then writes `<run_dir>/findings.json` and emits `<run_dir>/repairs.json`. The findings JSON block gains `"phase"`, `"scope"`, `"artifact_revision"` with fills: `phase` = `handoff.phase`, `scope` = `handoff.scope` or `null`, `artifact_revision` = `handoff.delta.revision_id` or `null`. The verdict bullets and the emit exit-code paragraph keep their meaning with paths updated. Halt still writes neither file.
5. New tests in `gate-repairs-adapter.test.ts` (append only — no existing test changes in this commit): `run-dir` CLI on fixture gate handoffs covering each branch (log_path-only → `<dir>/<id>`; `report_dir` → itself; bad id → exit 1 naming `invalid gate handoff id`); emit passthrough of all three new fields on pass and fail; emit refusing a `phase` that differs from `route`; emit accepting absent fields unchanged. One new test writes two findings docs for two different `gate_handoff_id`s into the same logs folder via `run-dir` + emit and asserts both `findings.json`/`repairs.json` pairs coexist.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/skills/implement-issue/ponytail.md` does not exist — read the ponytail rules from the installed skill: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/skills/_shared/scripts/gate-repairs.ts` (whole file — the adapter you extend)
- `.claude/workflow/scripts/advance-phase.ts` lines 282-340 (`repairsFileCandidates` — the exact candidate list you move into `gateReceiptDirs`; note it reads `resolveRepoPathField` and `parseHandoffFile` from `../../hooks/...` — your module must NOT import from `.claude/hooks/`; use `resolveRepoPathField` from `../libraries/repo-paths/index` and plain `JSON.parse(readFileSync(...))` for the phase handoff)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`, `repoRoot`)
- `.claude/skills/test-verify/SKILL.md` lines 205-245 (epilogue being rewritten)
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (test conventions: `writeFixture`, `run`, `writeJson`, `rootRef`, `fixtureRoot`)
- `.claude/workflow/orchestrator/parallel.md` lines 90-100 and 178-190 (context only — do NOT edit)

## 4. Change list and needed interfaces

- `.claude/skills/_shared/scripts/gate-repairs.ts`: add imports `resolveRepoPathField` (and keep using `path`/`fs` as already imported); add `GateHandoffLike`, `gateRunDir`, `gateReceiptDirs`, the `run-dir` CLI branch, usage line update, emit passthrough fields. `gateReceiptDirs` must reproduce this exact order: `outputs.report_dir` → `outputs.run_dir` → `<phase outputs variants_dir|deliverable_dir>/_variant-review` → `<deliverable_dir>/_variant-review` → minted scan `<deliverable_dir>/<phase>-*` dirs newest-first → `deliverable_dir` → `dirname(log_path)/<id>`. Dedupe with the same pushDir pattern. The minted scan reads `fs.readdirSync` filtered to dirs starting `${handoff.phase}-` sorted reverse; `handoff.phase` may be undefined for a GateHandoffLike — treat as no candidates.
- `.claude/skills/test-verify/SKILL.md`: epilogue rewrite as criterion 4.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`: appended tests only.

Owns: those three files. Shared test resource: none (own `.temp/` fixture root already used). Must land before: nothing. Wave-2 units (`batch-lane.ts`, `advance-phase.ts`) import `gateReceiptDirs`/`gateRunDir` from you — export names are binding.

## 5. Do-not

- Do not change `ROUTE_KINDS`, `mapFindings` behavior on existing fields, `repairs-envelope.ts`, `batch-lane.ts`, `advance-phase.ts`, `parallel.md`, or any other gate's docs — wave 2 owns them.
- Do not make the new receipt fields required in emit — composition audit's findings lack them and must keep working (brief criterion 4).
- Do not remove the bare `dirname(log_path)` candidate semantics by scanning it in `gateReceiptDirs` — the rule replaces it with `<log_dir>/<id>` exactly; adding both would let a foreign bare receipt still satisfy closes.
- Do not edit existing tests in this commit; append yours. Exception: none — a need to change an existing assertion is a mismatch.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from A.

## 6. Ordered steps

1. Write the new tests first in `gate-repairs-adapter.test.ts` (criteria 1, 3, 5). Fixture gate handoffs need `{id, outputs:{log_path}}` shape via existing `writeJson`; run-dir takes the handoff file path.
2. Implement `gate-repairs.ts` changes (criteria 1-3). Run `bun test .claude/hooks/tests/gate-repairs-adapter.test.ts` — expect reds on the new tests before code, all green after.
3. Rewrite the SKILL.md epilogue (criterion 4).
4. Run your Commands below.

Advisory size: 3 files, under ~50 turns.

## 7. Commands

```bash
cd <your worktree> && bun install --silent
cd <your worktree> && bun test .claude/hooks/tests/gate-repairs-adapter.test.ts
cd <your worktree> && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557`

## 8. Done-when, evidence and report

All acceptance criteria green with pasted results. Commit your chunk with a message covering all three files; `gate-repairs-adapter.test.ts` matches the test-file rule so the commit message ends with `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts appended run-dir/emit passthrough/two-run cases; no existing expectation changed, no source cited` in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

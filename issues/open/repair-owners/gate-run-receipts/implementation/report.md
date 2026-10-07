# Implementation report: gate-run-receipts

Base `3e9545c2c`, head `a091433ce`. Debate off; plan.md was the contract. Four workers in three waves plus one checks-repair worker; lane fixes by A on the recorder seed and the checker revision rule.

## Changed files and reasons

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `run-dir` subcommand; exported `GateHandoffLike`, `gateRunDir`, `gateReceiptDirs` (the shared candidate list, `<log_dir>/<id>` instead of bare `<log_dir>`); emit passthrough + validation of `phase`/`scope`/`artifact_revision`. (4c015bf72; +1-line cast fix in 327673185)
- `.claude/skills/test-verify/SKILL.md` — epilogue resolves `<run_dir>` via `run-dir "$ARGUMENTS"`, fills the three new receipt fields. (4c015bf72)
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` refuses `dirname(<repairs>)` outside `gateReceiptDirs` with `GATE_RECEIPT_UNBOUND:<receipt-dir>:<bound-dir>` after the unchanged `GATE_HANDOFF_ID_MISMATCH` check. (3224c38dc)
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` iterates shared `gateReceiptDirs`; private `repairsFileCandidates` deleted; refusal strings and record checks unchanged. (327673185)
- `.claude/workflow/orchestrator/parallel.md` — repair bullet + Repair Lane parenthetical name the bound dir. (327673185)
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — run-dir branches, emit passthrough/refusals, two-runs-one-logs-dir coexistence (4c015bf72); receipts moved into bound dirs + UNBOUND refusal test (3224c38dc).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — r5/r6: log-only gate binds `<log_dir>/<id>`; bare-dir and foreign-id receipts refused. (327673185)
- `.claude/workflow/scripts/run-gate-receipts-live.ts`, `check-gate-run-receipts.ts`, `.claude/hooks/tests/gate-receipts-live-replay.test.ts`, `.claude/workflow/scripts/fixtures/gate-run-receipts/{receipt.json,session.jsonl}` — live recorder + blocking replay per plan D7. (475b49f1e, seed fixes 0bacb8874 + 185855127, evidence aa45f0b2c, checker ancestor rule ab6e7eaec)
- `.claude/hooks/tests/{batch-scripts,batch-lane-fixtures,batch-size-fit}.test.ts` — repair receipts moved into bound dirs, `output_dir` made repo-absolute, location-derived assertions updated. (a091433ce)

## Done-criteria evidence

1. Two runs, one logs folder: adapter test `two gate runs sharing one logs dir keep both findings.json and repairs.json` + live run wrote `/.spec/testing/gate-runs/gate-live-1/` beside the seeded `prior-run-1/` pair, prior bytes intact (recorder assertion).
2. Readers bind: `GATE_RECEIPT_UNBOUND` + `GATE_HANDOFF_ID_MISMATCH` cases in adapter tests; r5/r6 in phase-advance-replays.
3. `repairs: []` accept and halt-noop: unchanged adapter cases still green; checker replays the acceptance copy through `advance-phase` → exit 0.
4. Other gates unchanged: declared-dir candidates preserved verbatim (report_dir, run_dir, `_variant-review`, minted scan, deliverable_dir); existing `report_dir` close tests green.
5. Live proof: one real `claude` session (`claude-sonnet-4-5`, medium, `skipPermissions:false`, git-archive consumer) ran the test-verify epilogue on a seeded fail handoff → fail verdict, 1 repair unit, all receipt fields filled, prior receipt intact. Replayed by `check-gate-run-receipts.ts` (`{"pass":true}`) inside `hooks:selftest`; `epilogue_sha256` pins the prompt section.

## Commands run (lane, final)

- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` → 21 pass
- `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` → 50 pass
- `bun run hooks:selftest` → 2231 pass / 0 fail, 116s (log `/tmp/gate-run-receipts/selftest-lane.log`)
- `bun run hooks:parity` → 17 pass
- `bun run contracts:verify` → `contracts: ok` (pre-existing warns)
- `bun run hooks:typecheck` → clean
- `bun .claude/workflow/scripts/run-gate-receipts-live.ts` → receipt at `.claude/workflow/scripts/fixtures/gate-run-receipts/` (wall ~2min after seed fixes; two earlier runs failed on handoff-schema grounds, fixed in 0bacb8874/185855127)
- `bun .claude/workflow/scripts/check-gate-run-receipts.ts` → `{"pass":true}`

## In-branch fixes during the slow run

Seed `scope`/`delta`/`verified_inputs` corrections (0bacb8874, 185855127) — consumer-side `pretool-skill` validation refused the fabricated gate handoff; fixed to match the schema. Checker `source_revision === HEAD` weakened to ancestor-or-equal (ab6e7eaec) — the committing receipt necessarily postdates the recorded revision, so equality could never pass on a committed fixture.

## Known limitations

- `artifact_revision` = `handoff.delta.revision_id ?? null` (plan note; recorded run carried `r1`).
- The recorded log_path sits under `.spec/testing/gate-runs/` rather than `.spec/**/logs/` because fork Bash writes into logs lanes are hook-blocked; the `dirname(log_path)/<id>` semantics are identical.
- `.spec/**/logs/` subdirs are Bash-write-guarded for agents generally — pre-existing constraint, unchanged by this leaf; production test-verify `outputs.log_path` values under `.spec/.../logs/` would hit it for the findings write either way (old path had the same exposure).

## Unverified criteria

None.

## check.fix (2026-10-07)

B repaired F1's producer code (`write-findings` subcommand + epilogue stdin heredoc, e54eb597a + bd0cef0a9). A completed the handed item — live proof on a canonical guarded log lane:

- `9d6b73686` — recorder seeds `outputs.log_path` at `/.spec/testing/logs/test-verify/...` (guarded root log lane), asserts `gate-repairs.ts write-findings` in the transcript, requires the agent-written FAIL log (transcript-excerpt fallback removed).
- `49a255d91` — re-recorded receipt at `9d6b73686`: real session ran `write-findings` heredoc + `emit` on the guarded lane, prior-run receipt intact, real FAIL log captured. Checker `{"pass":true}`; replay test green.
- `bun run hooks:selftest` → 2232 pass / 0 fail (log `/tmp/gate-run-receipts/selftest-fix2.log`). One transient cross-test race observed on the first rerun (`skill-effort-pins` scanning a temp skill another test had created under `.claude/skills/`); the single-file run and the full rerun both pass — not leaf-caused.

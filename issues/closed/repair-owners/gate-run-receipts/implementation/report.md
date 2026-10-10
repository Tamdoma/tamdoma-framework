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

## check.fix — merge integration repairs (2026-10-08)

B rebased the lane onto `a1805af10` and found two integration defects (merge attempt recorded in review-B.md):

- **F2** `revision-mismatch` after rebase: `check-gate-run-receipts.ts` required the recorded `source_revision` to be an ancestor of HEAD; rebasing rewrites lane SHAs. Replaced with `git cat-file -e <rev>^{commit}` (recorded revision must still exist as an object); `epilogue_sha256` remains the drift gate. Fix commit `e254e9256`; checker prints `{"pass":true}` on the rebased head.
- **F3** `gate-findings-write.test.ts` imported `classify-spec-bash-mutation`, deleted upstream (pretool-bash is now lease-only; `decideSkillOutputPath` in `validate-orchestrator-work.ts` is the live Write-lane boundary). Test retargeted: asserts the canonical workspace + root `test-verify` logs lanes accept the receipt write and an unregistered-skill lane stays denied; adapter CLI fail/pass/halt coverage unchanged. Fix commit `89040edcc`.

## check.fix — merge attempt 417e31c9 repairs (2026-10-08)

Second rebase onto `23a062d5a` surfaced one more integration defect: upstream `batch-lane repair` now parses the gate log with `parseLogFacts`, so the previously recorded log (verdict-only frontmatter) replayed as `log-facts-unresolved` → `repair-emit-failed`.

- `efe5dad5e` — SKILL.md Step 4 now states the log-facts frontmatter contract (`skill`, `result`, `coverage` per `_shared/log-facts-contract.md`) and pins `result: DONE` for a completed run independent of the PASS/FAIL verdict.
- `4b0848ca5` — re-recorded the live epilogue on the rebased lane: the run now writes facts-compliant frontmatter (`result: DONE`, `coverage: complete`, `local_plans`), `write-findings` + `emit` on the guarded lane, prior receipt intact. Checker `{"pass":true}`; `bun run hooks:selftest` → 2336 pass / 0 fail (log `/tmp/gate-run-receipts/selftest-merge2.log`); parity 23/0; contracts ok.

## check.fix — merge attempt d1bef288 repairs (2026-10-08)

Merge checks surfaced three integration defects:

- **F5** lint: `.temp/gate-run-receipts-live/*/consumer/biome.json` clones flagged as nested root configs. Recorder now hosts consumers under `$TMPDIR` (`fe0431cdc`); stale clones deleted.
- **F6** `test:audit-satellite-network` P2 repair flow: `verify-rendered-review` wrote the envelope to a hardcoded `08-review/repairs.json` while the fixture handoff declared no `report_dir` → bound dir was `<logdir>/<id>`. Producer now resolves via `gateRunDir` (`09aba6f80`); fixture `reviewGateHandoff` declares `report_dir` per its subroutine contract.
- **F7** `test:satellite-content` R2.2: `verify-network` `resolveOutDir` fell back to bare `dirname(log_path)` — now delegates to `gateRunDir` (`39ba17cbf`); fixture receipt helpers point at `verify/gate-1/`.

Proof so far: `verify-network.test.ts` 39/0, `run-fixtures.ts` all PASS (logs `/tmp/gate-run-receipts/f6.log`, `f7.log`), `hooks:selftest` 2358/0 (log `selftest-merge3.log`).

### Merge-check fixes completed

`framework:verify` rerun on the repaired head: every `verify:core` step passes including `test:audit-satellite-network`, `test:satellite-content` and `test:render-satellite` (site-nav-e2e 371s pass). Two additional latent producer/reader divergences surfaced and were fixed:

- `5f103a715` — `site-nav-e2e-run.ts` now declares `outputs.report_dir` (`seo/satellite-network/<id>/08-review`) matching the subroutine contract.
- `5d4a6c599` — `readable-outbound-links-e2e.test.ts` reads `verify/gate-rol-e2e/repairs.json` per the bound-dir derivation.

`hooks:selftest` on `5d4a6c599`: 2358 pass / 0 fail (log `selftest-final.log`). `hooks:parity` 23/0, `contracts:verify` ok, `validators:verify-secret-env-index` ok standalone. Earlier mid-run `verify:fast` failures (handoff-schema copy ENOENT on a transient `.wrangler` dir, `ROUTE_FIXTURE_DIR` cleanup) reproduce only under three concurrent `framework:verify` runs on this host and pass standalone — host-interference flakes, not lane defects.

Merge-check conclusion: all three findings resolved, head `5d4a6c599`.

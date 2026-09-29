# Review A: live-replay (check.review)

- Base: `b88dbad71ecea9f5b21dfd529c323e55f705cb30` (AKROGON_BASE)
- Reviewed head: `b5d232e1cb53d1fff84e6a1e424fbd7817ecf8178`
- Worktree: clean; `.temp` ignored evidence retained.
- Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run hooks:typecheck` — exit 0.
- `AKROGON_BASE=… bun run hooks:parity` — 17 pass / 0 fail.
- `AKROGON_BASE=… bun run contracts:verify` — ok (pre-existing backlink warnings only).
- `bun test satellite-replay-consumer.test.ts check-satellite-live-replay.test.ts satellite-live-replay-batch-phase.test.ts` — 41 pass / 0 fail, matching report.
- `bun run hooks:verify` — exit 0, all stages green (worktree `.temp/review-verify.log`).
- Checker: 12-phase EXECUTED_PREFIX matches plan N16; 22 negative fixtures map onto all 13 C6 bullets; stdout contract `{pass,failure}` and exit codes verified in code.
- Consumer lib: dirty-tree refusal, HEAD archive, `--frozen-lockfile`, env stripping, trap as preload-only-on-scripts (N6), trust pre-accept — all present and tested.
- E2E: spec uses `serveStatic(root, null)`, headless via package script, `--trace=on`, no video; `SATELLITE_REPLAY_EVIDENCE_DIR`-pinned output; per-site + STATUS cases match C7.
- Docs: runbook v2-route lines + README e2e lane paragraph + quickref spread line all consistent with code; no stale `anchor_covered`/`test lanes` claims remain outside changed docs; reference-index untouched (no index entry needed for scripts).
- No AREA.md files in the diff; AREA check is a no-op.

## Findings

### Fix

- **F1 — Proof criteria unmet: no labelled run reached the pending human gate, no live receipt exists.** Criteria: C2 (stop at pending gate / prefix events), C4 (receipt binding), C5 live leg, C7 formal, C8 (same-HEAD component receipts), C9 (single labelled run, fixture outputs untouched). Evidence: report.md's own acceptance table marks C2/C4/C8 "NOT MET" and C9 "PARTIAL"; `.temp/satellite-live-replay/*/receipt.json` — no receipt exists under any run dir (runs 1–18 all stopped before the gate; rehearsals R7–R11 used stand-ins, not real gates). The leaf's deliverable is the proven run; the checker's live positive leg has never executed. A fix pass is required to (a) land or unblock the one remaining upstream blocker (#21 chrome-instruction uniqueness — repeat check still fails identical 4+ word `not_found.body`/`return_link` strings across sites, recorded in report) and (b) rerun `run-satellite-live-replay.ts` to the pending gate and `check-satellite-live-replay.ts` to exit 0 on the live receipt at the merge HEAD.

### Nit

- **N1 — `scriptEnv` duplicated by `spawnBun`.** The consumer lib exports `scriptEnv()` for trap-scoped env, but the run script re-implements the same BUN_OPTIONS merge inline (`spawnBun`). Only the test uses `scriptEnv`. Minor duplication of trap-scope logic; harmless today.
- **N2 — P2 rubric test is prose-pinning.** `run-fixtures.ts` asserts substring presence in `rendered-satellite-review.md`. No executable check consumes the rubric, so this is the closest executable surface; brittle but defensible.
- **N3 — `checkTrap` silent pass on missing log.** Absent `trap.log` returns pass rather than fail; a trap that was never armed looks identical to a clean trap. Receipt shape and `api-key-in-env` partially cover the gap; noted as report limitation already.

## Merge pass (2026-09-29, slot A)

- Nit N3 recorded as a reusable learning: `learnings/LESSONS.md` line + `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` in the registered checkout, left for operator commit.
- Rebase: unnecessary. `git merge-base --is-ancestor origin/main b5d232e1c` — origin/main `b88dbad71` was already the merge base; AKROGON_BASE unchanged after `akrogon config` refresh.
- Checks at pushed head `b5d232e1c`: `hooks:parity` 17/17 pass, `contracts:verify` ok (pre-existing backlink warnings), `hooks:selftest` 1947 pass / 0 fail / 126 files. Typecheck and full `hooks:verify` already green at this head during the review pass (unchanged head, reused).
- Push: `git push origin HEAD:main` fast-forward `b88dbad71..b5d232e1c` — accepted.

## Verdict: fix

The code and tests are in good shape and every blocking check passes, but the leaf is not proven: C2/C4/C5-live/C7-formal/C8/C9 all stand or fall on a completed labelled run, which per report.md was ordered stopped and is additionally gated by open upstream blocker #21. Merging now would close a leaf whose acceptance evidence does not exist.

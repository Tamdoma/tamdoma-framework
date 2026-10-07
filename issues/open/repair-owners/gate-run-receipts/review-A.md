# Review A — gate-run-receipts (check.review)

Base `3e9545c2c`, reviewed head `d1353b2b4`. Slot A (planning-side review; B's is independent).

## Verification evidence

- Diff inspected in full: 15 files, +1657/−138, including every test diff and both new scripts.
- Checks run on lane head earlier this pass: `bun run hooks:selftest` → 2231 pass / 0 fail (log `/tmp/gate-run-receipts/selftest-lane.log`); `hooks:parity` 17/0; `contracts:verify` ok; `hooks:typecheck` clean; checker replay printed `{"pass":true}` during implementation.
- AREA.md: none touched by the diff; the three AREA files contain no references to the changed surfaces. `docs/reference-index.md` names none of these scripts — nothing to update.
- Doc sweep: only `admin-satellite-discard/SKILL.md:38` references a `repairs.json` path (`08-review/repairs.json`); that gate declares `report_dir`, still bound, so the doc stays true.

## Criterion checks

1. Two runs one logs dir — adapter test writes two receipts to `<log_dir>/<id>` each, both survive; live run verified prior-run bytes intact and the transcript shows real `run-dir`/`emit` calls.
2. Bound readers — `GATE_RECEIPT_UNBOUND` + `GATE_HANDOFF_ID_MISMATCH` covered at both readers (adapter test, replay r5/r6, checker bare-dir replay).
3. Acceptance + halt-noop — unchanged adapter cases green; checker replays the `repairs:[]` copy through real `advance-phase` to exit 0.
4. Sibling gates — `gateReceiptDirs` preserves declared-dir candidates verbatim (order matches deleted `repairsFileCandidates`: report_dir, run_dir, phase-output `_variant-review`, deliverable `_variant-review`, minted `<phase>-*` newest-first, deliverable_dir, `<log_dir>/<id>`). Existing report_dir close tests green.
5. Live proof — real `claude` session on a git-archive consumer; fail verdict, one repair unit, receipt fields all filled; `epilogue_sha256` pins the prompt; blocking test inside selftest.

## Findings

### N1 (nit): `replayBatchLane` treats `write-batch` as fixed

`check-gate-run-receipts.ts:replayBatchLane` hardcodes `worker='write-batch'` for the repair CLI arg while `buildReplayRoot` honors `receipt.repair_worker`. A future recording whose gate names another repair worker replays blueprint `repairs_with` under a worker name that doesn't match the seeded worker SKILL. Concern only: the committed receipt is `write-batch` and a mismatch replays identically anyway (the CLI arg selects the worker skill, not `repairs_with`). Promote to Fix if a non-write-batch recording lands or the replay starts asserting `repairs_with` binding.

### N2 (nit): write-channel gap for log-bound receipts predates this leaf

The Write lane (`decideSkillOutputPath`) allows `.spec/<cat>/logs/<skill>/...` under the skill-name contract, but `context: fork` skills get `allowed-tools: [Read, Glob, Grep, Bash]` and Bash writes under `.spec/*/logs/` are hook-blocked regardless of agent identity (`classify-spec-bash-mutation`, no `matchDeclaredOutputWindow` exemption on that lane). The old `<log_dir>/findings.json` location had the identical exposure; the leaf moves receipts one level deeper inside the same guarded prefix. The live proof used `/.spec/testing/gate-runs/` which inherits the same derivation semantics but not the guarded prefix. What would promote it: a production log-only gate run that cannot write its `findings.json`/`repairs.json` under `logs/`. Deferred because the exposure is unchanged by this diff and the recorder documented the constraint.

### N3 (nit): `emit` writes `repairs.json` but not `findings.json`

`emit` `mkdirSync`s and writes the envelope, so `<run_dir>` is created on emit; `findings.json` must exist first (it's the input). On `verdict: pass` the fork still needs a write for `findings.json` before emit. Same pre-existing surface as N2; ordering is correct (findings then emit), just noting the asymmetry.

## Verdict

`ready` — all done-criteria have live or test proof, refusals preserved, no test deleted, plan decisions D1–D9 all landed.

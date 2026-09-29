# Review A: sonnet-slot-group

Base: `6a6903505f92c0dfa7490b336d9ceeae70b6a018`
Reviewed head: `d6106b859` (5 commits: U1, U2, U3, coverage regen, probe-worker repair)
Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence (rerun at head)

- `bash .claude/skills/_shared/scripts/make-batch-slots.sh` → `git status` clean for all 10 slot dirs (AC1: byte-identical regen confirmed).
- `bun run contracts:verify` → `contracts: ok` (4 pre-existing backlink-portfolio warnings, unchanged from base).
- `AKROGON_BASE=6a6903505… bun run hooks:parity` → 17/17 pass.
- `bun test ./.claude/hooks/tests/slot-dispatch.test.ts` → 13/13. `bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts` → 19/19.
- `sha256sum` of the two touched hook files matches `checksums.json` entries exactly (surgical update honored).
- Report logs re-checked: typecheck clean, verify exit 0 at head.
- Live trace receipt `/tmp/slot-live/batch-lane2/d6106b8-20260929T150627Z/trace-receipt.json`: `source_revision` = head `d6106b859`, write-batch initial dispatches on slots 6-10, repair on slot 6, declared pins Sonnet/high, checker `{"pass":true}`.
- Effort-guard live artifact `.temp/effort-dispatch-guard/live-run.json`: 4/4 runs pass with per-run isolated consumers (verified slot-1 Opus/medium + 3 rejection cases), matching AC9's isolated-consumer requirement.

## Criterion walk

- AC1/AC2: pool file is D1 shape; generator renders per-group pins; `workerPoolCapacity` reads the worker's SKILL.md pin and fails `unknown-batch-worker:` / `worker-pin-matches-no-group:` explicitly; `parallel_max: 5` on create and repair asserted in batch-scripts tests.
- AC3: 3 workers flipped Sonnet/high; oracle + `OPERATOR_2026_09_29` gain the 8 entries; `S1-A/E1` and `X2-A/E1` decisions present; slots 1-5 and other workers unchanged.
- AC4: `collectEffortOracleFindings` groups slots by pool membership, emits `slot-group-pin-divergent:<group>`, `worker-pin-matches-no-group:<skill>`, keeps `slot-worker-pin-mismatch` for own-group divergence; `effort-guard.ts:99` equality untouched. Missing pool file falls back to one-group semantics (per implementation note).
- AC5: `parallel.md` :65/:88/:103 rewritten to group-capacity and lowest-free-in-group dispatch with wait conditions; `handoff-schema.md:304`, `write-content/SKILL.md:183`, `kit/contracts.md:365` updated consistently.
- AC6: cap counted inside the same `mutateHookStateStrict` mutation after prune and occupied check; refusal throws before record write; cap read from pool with 5 fallback.
- AC7: real pretool path under one session ID (mixed 5 admit, 6th refused no record), release via `releaseSlotDispatch` after completion and failure, occupied refusal, wrong-group guard block — all present and passing.
- AC8: see evidence above.
- AC9: live receipts verified at head; the B-repair commit adds a `live-smoke` unit so the probe worker satisfies the `batch-missing-work-items` render precondition; reported pre-existing breakage is plausible (runner predates the halt) and guard semantics unchanged.

## Findings

None blocking.

N1 (nit): `run-batch-lane-trace.ts` repair dispatch always uses `batchSlots[0]` (slot 6) rather than picking the lowest free in-group slot. Sequential trace means slots are free, so routing through the worker's group is still proven; lowest-free selection is an orchestrator doc rule, not runner behavior. No defect.

N2 (nit): the plan's verification recipe says `bun make-batch-slots.sh`, which fails (bun expects a command). The script itself runs fine under bash and is what the regen test exercises; plan wording only.

No documented-behavior pages were wrong: `parallel.md`, `handoff-schema.md`, `write-content` docs all match the implemented group-capacity semantics. AREA.md path check: all named paths exist.

## Verdict: ready

## Re-check after check.fix r1 (head `89c58cbaa`)

Inspected only the repair diff `d6106b859..89c58cbaa`: one clause added to `parallel.md` step 4 — "a hook block naming the session claim cap means wait for a running batch to finish". This resolves B's F1: brief criterion 5's "5 active claims means wait" now has an orchestrator instruction keyed to the `claimSlotDispatch` cap refusal, placed beside the existing occupied-slot and full-group clauses.

Earlier verdict stands; no new defects introduced.

### Verdict: ready

## Merge evidence

- Rebased `89c58cbaa` onto `origin/main` `262e954b8` (no conflicts); resolved head `b88dbad71`.
- Refreshed `AKROGON_BASE=262e954b81cec644a6f897d44b32c805580b37ad`.
- `bun run hooks:parity`: 17/17 pass.
- `bun run contracts:verify`: `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run hooks:selftest` (covers parity + full suite): 1906 pass, 0 fail.
- Push `HEAD:main` fast-forward: `262e954b8..b88dbad71` landed.

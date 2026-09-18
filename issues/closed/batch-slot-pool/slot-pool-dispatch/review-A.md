# Review A: slot-pool-dispatch

Base: `8284ddabb129923a551c79e477beb897c2d8ad6d` — reviewed head: `94d64ab59` (1 commit, 50 files). Debate off (`debate: no`); no positions/rebuttal files, expected.

## Verification evidence

- `bun run hooks:typecheck` — clean.
- `bun test --isolate ./.claude/hooks/tests/slot-render.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts` — 25 pass / 0 fail.
- `AKROGON_BASE=8284ddabb… bun run hooks:parity` — 17 pass / 0 fail (includes the three new slot fixture cases).
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run hooks:selftest` — 1488 pass / 0 fail, 100 files.
- `bash make-batch-slots.sh` regeneration — byte-identical, `git status` clean after run (D2 criterion).
- `bun .claude/hooks/scripts/generate-checksums.ts` — diff is timestamp-only; committed checksums current (D11). Reverted my regeneration.
- AREA.md check: `.claude/skills/AREA.md` is the only AREA file in the diff; all 13 paths it names exist from repo root (one shell pass). Probe mention correctly removed at :18.
- `grep -rn "parallel_max: 2" .claude/` — empty; `grep -rn "probe-fork-concurrency\|test-fork-probe" .claude/` — empty.
- Live run (D10/criterion 7): `.temp/slot-pool-dispatch-live/` retains `snapshots/hook-state-claimed.json` (five `slot_dispatches`, `worker: write-batch`, claimed 1789735197.4–200.5), `hook-state-final.json` (`slot_dispatches` absent, five `skill_dispatches` completed), five `subagentstop-*` captures (stops 1789735239.99–246.62 → ~40 s five-way overlap), five logs `Written: 1, Failed: 0`. `claude -p` sequentialization documented as host print-mode behavior, not a hook defect — interactive run is the valid evidence.

## Mechanism trace

- Claim (`pretool-skill.ts`): after resume-dispatch and log-collision gates, after `invocation.handoff` parse, before `runEnforcement`; only when `isSlotSkillName` + non-empty `sessionId`. `claimedSlot` flag prevents an occupied-claim throw from freeing the first record; release on `!result.allowed` and in the catch. Matches D4 + plan notes.
- Resolution (`rules/handoff-schema.ts`, `rules/phase-sequence.ts`): `resolveDispatchIdentity(ctx.sessionId, invocation.skillName)` at the rule boundary; validators stay pure. `phase-sequence` builds `resolvedInvocation` only when the name changed. Matches D5.
- Completion (`skill-completion.ts`): `skillName` resolved at top of `completeDispatch` from `dispatch?.skill || ctx.skillName`; release inside `finalizeDispatchRecord` covers both terminal exits (killed-run early return and normal path). Matches D5 + plan notes.
- `resolveDispatchIdentity` uses `readHookState(true)` (bypass) — required for correctness since `mutateHookStateStrict` persists without updating the cache.
- `claimSlotDispatch` runs under `mutateHookStateStrict`'s lock — concurrent same-session claims serialize; occupied throw names the slot (fixture `blocked_occupied_slot` asserts `stderr_contains: meta-batch-slot-1`).
- Render (`inject-context.ts --render`): worker = `handoff.skill`; fails on missing skill, missing `batch:` frontmatter (covers slot-name worker), zero or >1 inject lines; `!` line replaced exactly once by `buildContext` output; remaining `$ARGUMENTS` → handoff arg. `buildContext` refactor preserves direct-mode output (slot-render test diffs rendered vs direct for all ten batch skills — empty).
- `work.parallel_max` bound: `validateBatchOutputs` errors when `parallel_max` > pool size; unreadable constant disables the bound (plan note). `parallel_max: 6` errors; 5 and absent pass (validator tests). `contracts.ts` gains `parallel_max?: number`; both handoff scripts emit `parallel_max: $pool` via `jq -r '.size'`.
- `preserveStrictOwnedState` preserves `slot_dispatches` on legacy write (unit test proves).
- `parallel.md`: probe protocol replaced by pool contract; `batches[].slot` optional field; `max_concurrent: 5`; occupied-slot block → next slot; `parallel_max` above pool = prep error. `handoff-schema.md:303` bound sentence present.
- Unmapped slot resolves to itself → `Handoff skill mismatch` (fixture `blocked_unmapped_slot`) — the designed reject case.
- Slot→slot handoff (`handoff.skill` = another slot name) passes pretool schema (worker is registered) but fails at render on missing `batch:` frontmatter — designed guard, worker exits before work.

## Findings

### Nits

- **N1 — `slot-render.test.ts` temp skills are not gitignored.** `writeTempSkill` creates `.claude/skills/_test-slot-{zero,two}/` inside the real skills tree; `finally` removes them, but a crashed run leaves stray skill dirs that are not ignored (`.temp/` is; `.claude/skills/_test-*` is not) and would fail `skills:scan`. Minor hygiene gap.
- **N2 — `AREA.md` helper line omits `make-batch-slots.sh`.** The "batch-dispatch helpers" sentence names `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh` but not the new pool generator committed by this leaf. Doc completeness only; area authorship belongs to B.

### Notes (not findings)

- `renderSlot`'s `_slotName` parameter is unused — the slot→worker binding comes from the claim record, not the render arg. Harmless; the CLI signature is the contract.
- `claimSlotDispatch` records `worker: ''` when `handoff.skill` is absent; the schema's required-skill error blocks and releases the record in the same pass. No leak.
- `context-loading-coverage.md` regeneration picked up a pre-existing stale row (`dev-build-astro` `finalize/forms-declaration`) alongside the probe removal — correct regeneration output, not drift.
- Plan's `work.parallel_max: 6` parity-fixture case landed as validator unit tests instead; criterion (the case is tested and blocks) is met.

## Verdict

`nits` — all eight done-criteria verified including the five-slot live run; blocking checks green; no defects.

## Merge evidence

- Rebase: target `origin/main` `f0864e662` (old base `8284ddabb`, prior reviewed head `94d64ab59`, resolved head `969d8c8de`). One conflict: `.claude/hooks/checksums.json` (generated) — resolved by regenerating over the merged tree (218 checksums). `dev-build-astro/SKILL.md` auto-merged; `parallel_max: 5` retained.
- `git range-diff 8284ddabb..94d64ab59 f0864e662..969d8c8de`: differences confined to `checksums.json` (regenerated, upstream hook changes now covered) and `context-loading-coverage.md` (regenerated against merged tree); no semantic drift.
- Post-rebase checks (`AKROGON_BASE=f0864e662`): `bun run hooks:parity` 17/0, `bun run contracts:verify` ok (pre-existing warnings), `bun run hooks:selftest` 1498/0 across 101 files.
- Pushed `HEAD:main` fast-forward: `f0864e662..969d8c8de`.

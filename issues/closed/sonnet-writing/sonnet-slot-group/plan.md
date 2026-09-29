# Plan: sonnet-slot-group

Direct synthesis (debate: no). Brief and design agree; no conflict. sonnet-writer-pins is merged and present in this checkout (`OPERATOR_2026_09_29`, 6 direct skills live), so no ordering wait remains.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/skills/_shared/constants/batch-slot-pool.json`, `.claude/skills/_shared/scripts/make-batch-slots.sh`
- `.claude/skills/_shared/scripts/batch-lane.ts` (emitHandoffs, poolSize, create, repair)
- `.claude/hooks/validation/validate-handoff-schema.ts` (validateBatchOutputs ~1272)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (claim/release ~150-220), `.claude/hooks/infrastructure/effort-guard.ts` (:99)
- `.claude/hooks/pretool/pretool-skill.ts` (guard-before-claim order ~215-320)
- `.claude/workflow/scripts/contracts-verify.ts` (oracle ~340-490), `.claude/workflow/orchestrator/parallel.md` (:65, :88, :103)
- `.claude/workflow/scripts/run-batch-lane-trace.ts`, `check-batch-lane-trace.ts`, `run-effort-guard-live.ts`, `check-effort-guard-live.ts`
- `learnings/LESSONS.md` (2026-09-26 doc-gate second claim, 2026-09-13 leaf-artifacts authoritative checkout, 2026-09-26 surgical checksum)

## Decisions

- D1: pool file is the single source. Shape: `{session_max_claims: 5, groups: [{name, model, effort, members, capacity: 5}]}` with group opus (slots 1-5, Opus/medium) and group sonnet (slots 6-10, Sonnet/high). Numeric names 6-10 keep `^meta-batch-slot-\d+$`.
- D2: `make-batch-slots.sh` reads groups via jq and renders each member with its group's pin. Slots 1-5 Opus/medium, 6-10 Sonnet/high. Rerun is byte-identical.
- D3: batch-lane `create` and `repair` emit `work.parallel_max` = the handoff worker's group capacity (5), never the slot count (10). Worker pin comes from its live `SKILL.md` frontmatter. Unknown worker or pin matching no group fails with an explicit error.
- D4: `validateBatchOutputs` checks a supplied `parallel_max` against the handoff worker's own group capacity. Unknown worker or pin with no group is an explicit error. Unreadable pool file keeps the current disable-the-bound behavior.
- D5: oracle gains 8 entries under basis `operator-2026-09-29`: 3 workers (`S1-A/E1`) + slots 6-10 (`X2-A/E1`), all Sonnet/high. `AssignmentBasis` decision union gains `X2-A/E1`. `OPERATOR_2026_09_29` frozen map gains the same 8. Slots 1-5 and the 9 unchanged workers stay default Opus/medium with no oracle entry.
- D6: contracts-verify groups slots by pool membership, checks each worker against every slot of its own group, requires one shared pin per group, and reports a worker whose pin matches no group. Per-slot live pins come from `SKILL.md` frontmatter.
- D7: dispatch rule: lowest-numbered slot in the worker's group not recorded running; full compatible group or 5 active session claims means wait; never borrow the other group or lower effort. Applies to create and repair. Repair follows the repair worker's pin.
- D8: `claimSlotDispatch` counts live `slot_dispatches` for the session inside the same `mutateHookStateStrict` mutation (after prune and occupied check) and refuses at `session_max_claims`, leaving no record. Cap value comes from the pool file, falling back to 5 when unreadable.
- D9: live runners resolve expected slots from the worker/group mapping, not hardcoded 1-5/slot 1. Batch-lane trace: initial and repair write-batch dispatches use slots 6-10 at Sonnet/high. Effort-guard probe keeps slot 1 Opus/medium with one isolated scratch consumer per case.
- D10: criterion 7 tests run through the real claim/admission path under one session ID: mixed-group claims to 5 admitted, 6th refused with no record, release after completion and after failure restores capacity, occupied slot refused, wrong-group dispatch blocked at the guard.
- D11: keep `effort-guard.ts:99` pin equality, `effort-evidence.ts` checks, existing Opus fixtures, and no global effort env change. Each pool reader parses the JSON inline following the existing `poolSize`/`validateBatchOutputs` precedent; no new cross-tree shared loader.
- D12: overlap, not dependency: open leaves inline-effort-unpin and effort-failure-heal also edit `contracts-verify.ts` and the effort guard. Rebase onto them and keep their boundaries.

## Needed interfaces

- Pool JSON: `session_max_claims: number`, `groups[].{name, model, effort, members: string[], capacity: number}`.
- `claimSlotDispatch` signature unchanged; cap enforced inside with a `session claim cap reached` error.
- `validateBatchOutputs`: `unknown-batch-worker:<skill>` and `worker-pin-matches-no-group:<model>/<effort>` errors; `work.parallel_max <n> exceeds group <name> capacity <c>` bound error.
- contracts-verify: `slot-group-pin-divergent:<group>`, `worker-pin-matches-no-group:<skill>` findings; existing `slot-worker-pin-mismatch` kept for worker-vs-own-group mismatch.
- Trace `declared_pins` map reused; expected slot set derived from worker pin, not constants.

## Acceptance criteria

- AC1 (brief 1): generator rerun produces zero diff; slots 1-5 Opus/medium, 6-10 Sonnet/high.
- AC2 (brief 2): pool states pins, members, per-group capacity 5, session limit 5; create/repair handoffs carry `parallel_max: 5`; over-cap, unknown worker, and no-group pins error explicitly.
- AC3 (brief 3): 3 workers Sonnet/high (`S1-A/E1`), slots 6-10 Sonnet/high (`X2-A/E1`); all other skills unchanged; `contracts:verify` clean.
- AC4 (brief 4): group-aware static check plus unchanged runtime pin equality.
- AC5 (brief 5): parallel.md dispatch rule as D7.
- AC6 (brief 6): 5-claim session cap inside the claim mutation, no record on refusal.
- AC7 (brief 7): moved workers route 6-10; 9 unchanged workers (arch-template-build, design-compose, design-shape-extraction, design-variant, dev-assemble, dev-extract, test-check, test-rendered-satellite, test-schema) route 1-5; wrong-group blocked; initial+repair pick worker group; mixed 5 admitted; 6th refused; release after completion and failure; occupied refused.
- AC8 (brief 8): `hooks:typecheck`, `hooks:verify`, `contracts:verify` pass.
- AC9 (brief 9): live batch-lane trace shows write-batch initial+repair on slots 6-10, every child message Sonnet/high, framework completion evidence verified; live guard probe through slot 1 Opus/medium keeps the verified case plus 3 rejection cases with per-case scratch consumers; commands, receipts, checker outputs recorded.

Concrete scenario: a write-batch handoff claims slot 7 and passes the guard; the same handoff against slot 2 blocks `slot-worker-pin-mismatch` with no claim record; a session holding slots 1, 2, 6, 7, 8 refuses slot 3 with no record, then admits it after one release.

## Checklist

1. `batch-slot-pool.json` to D1 shape; `make-batch-slots.sh` to D2; run it to create slots 6-10. (AC1, AC2)
2. Pin `write-batch`, `write-satellite-batch`, `test-meta-tag-batch` to Sonnet/high. (AC3)
3. `contracts-verify.ts`: D5 oracle entries + `X2-A/E1` decision, D6 group check. (AC3, AC4)
4. `skill-effort-pins.test.ts`: SONNET set +3 workers, 91 skills, high 19 / low 4 / medium 60, slots 6-10 Sonnet/high assertions, regen test over 10 slots with per-group pins. (AC3)
5. `batch-lane.ts`: D3 group-capacity `parallel_max` for create and repair. (AC2)
6. `validate-handoff-schema.ts`: D4 group-capacity validation + explicit errors. (AC2)
7. `hook-state-tracking.ts`: D8 session cap in claim mutation. (AC6)
8. Docs: `parallel.md` (:65, :88 pool wording to group capacity; :103 dispatch to D7), `handoff-schema.md:304` (worker's group capacity), `write-content/SKILL.md:183` (group capacity wording), `write-content/kit/contracts.md:365` (bounded by worker's group). (AC5)
9. Tests: extend `slot-dispatch.test.ts` (D10, one session ID, real claim path), `validate-handoff-schema.test.ts` (group bound, unknown worker, no-group pin), `batch-scripts.test.ts` (create+repair `parallel_max: 5` per worker group), contracts-verify fixture tests (divergent group pin, no-group worker, moved-worker medium/Opus negatives). (AC7)
10. Update `{size: 5}` pool fixtures to D1 shape: `step-commit.test.ts`, `content-batch-negative.test.ts`, `finalize-network.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts`. (AC7, AC8)
11. Live scripts per D9: batch-lane runner/checker (slots 6-10, Sonnet/high initial+repair) and effort-guard runner/checker (slot 1 Opus/medium, isolated consumers) + focused tests. (AC9)
12. Run `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify`. (AC8)
13. Live runs from a clean committed checkout of the tested commit with scratch artifacts; checker against the same revision; record commands, receipts, outputs in the implementation report. Never touch another agent's issue changes to satisfy clean-tree. (AC9)

## Verification

- `bash .claude/skills/_shared/scripts/make-batch-slots.sh && git diff --exit-code -- .claude/skills/meta-batch-slot-*`
- `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify`
- `./` prefixed targeted runs: `bun test ./.claude/hooks/tests/slot-dispatch.test.ts` (same for validate-handoff-schema, batch-scripts, skill-effort-pins) with `--isolate` as the authoritative signal per the 2026-09-26 shared-process lesson.
- `bun .claude/workflow/scripts/run-batch-lane-trace.ts --out-dir <scratch>` then `check-batch-lane-trace.ts --receipt <receipt>` from the same clean revision.
- `bun .claude/workflow/scripts/run-effort-guard-live.ts --scratch-root <scratch>` then `check-effort-guard-live.ts --scratch-root <scratch> --receipts <runs.json>`.
- Surgical checksum update for touched hook files only (`generateChecksum`), after the last hook-tree write.

## Docs affected

- `.claude/workflow/orchestrator/parallel.md`: dispatch rule becomes lowest free slot in the worker's group with wait conditions. (AC5)
- `.claude/workflow/orchestrator/handoff-schema.md`: `parallel_max` bound becomes the worker's own group capacity. (AC2)
- `.claude/skills/write-content/SKILL.md`: `parallel_max` comment becomes worker's group capacity, not pool size. (AC2)
- `.claude/skills/write-content/kit/contracts.md`: batch bound wording becomes the worker's group. (AC2)
- Generated `.claude/skills/meta-batch-slot-6..10/SKILL.md`: new Sonnet/high slot definitions. (AC1)
- No human docs under `docs/` or `README.md` mention the slot pool, so none change.

## Open limitation

The 5-claim cap is per session ID by design (X2-A): five sessions can each hold 5 claims. Cross-session global overlap stays unproven and unclaimed; the live trace uses sequential host execution and proves routing, pins, and completion evidence only.

## Implementation notes (2026-09-29)

- `contracts:verify` fails on stale `skill-dependencies.yaml` (regen from the skill registry, `contracts-verify.ts:819-861`). After adding slots 6-10, run `bun run generate:deps` and commit the regen. Refines D2.
- `effortFixture` in `contracts-verify.test.ts` writes no pool file, so the D6 group check needs defined missing-pool behavior; recommended: treat all slots as one group (current single-group semantics) when the pool file is absent, and write a D1 pool file in new group-specific fixture tests. The `operatorEntry` helper needs extension for `operator-2026-09-29` decisions. Refines D6/D10 test scope.
- Only `check-batch-lane-trace.test.ts` exists as a focused live-script test; the two runners and `check-effort-guard-live.ts` have none. Update the existing one and add focused tests only for changed pure helpers. Refines checklist 11.

## Credentials

No `.env` variable is named by the brief or design. Live traces use the operator's existing `claude` CLI session (Sonnet 5.5 + Opus 5.5 access, present 2026-09-29), so no `bun --env-file` presence check applies.

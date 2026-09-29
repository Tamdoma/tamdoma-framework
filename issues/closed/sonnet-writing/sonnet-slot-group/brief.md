# Brief: sonnet-slot-group

## What
Slots `meta-batch-slot-6..10` exist at `claude-sonnet-5-5` / `high`, generated with slots 1-5 (`claude-opus-5-5` / `medium`) from one generator and one pool definition. The orchestrator dispatches each handoff to the lowest free slot whose pin equals its worker's pin, for create and repair. At most 5 slot claims are active per session across both groups. write-batch, write-satellite-batch and test-meta-tag-batch pin `claude-sonnet-5-5` / `high` and run in slots 6-10. The other 9 batch workers keep running in slots 1-5.

## Why
Batch workers run with the slot's model, because the slot renders the worker body and its frontmatter is dropped (`.claude/skills/_shared/scripts/inject-context.ts:269,280`). All 5 slots are Opus/medium (`make-batch-slots.sh:19`), so the 3 writing batch workers cannot run on Sonnet without a Sonnet slot group (chart sonnet-writing, decision X2-A).

## Done-criteria
1. `make-batch-slots.sh` regenerates 10 slots from one pool definition: 1-5 `claude-opus-5-5`/`medium`, 6-10 `claude-sonnet-5-5`/`high`. Rerunning it produces no diff.
2. The pool definition states each group's pin, members and capacity 5, and the 5-claim session limit. Ten slot names do not raise capacity: create and repair handoffs emitted by `batch-lane.ts` set `work.parallel_max` to 5. `validate-handoff-schema.ts` validates a supplied `parallel_max` against the worker's own group capacity. An unknown worker or a pin with no group is an explicit error. (A,B)
3. write-batch, write-satellite-batch and test-meta-tag-batch pin Sonnet/high with basis `operator-2026-09-29`, decision `S1-A/E1`. Slots 6–10 pin Sonnet/high with basis `operator-2026-09-29`, decision `X2-A/E1`. Both decisions are supported by the per-skill contract. Existing Opus slots and unrelated skills retain their assignments. (A,B)
4. `contracts-verify` checks each worker against every slot of its own group and requires every slot in a group to share one pin. A worker whose pin matches no group is a finding. Runtime admission (`effort-guard.ts:99`) still requires slot pin = worker pin.
5. `orchestrator/parallel.md` dispatch picks the lowest free slot whose pin equals the worker's pin. A full compatible group or 5 active claims means wait. Never use the other group or lower effort.
6. `claimSlotDispatch` (`hook-state-tracking.ts:181-199`) refuses a claim when the session already holds 5 live slot claims, inside the same state mutation, and leaves no record for the refused claim.
7. Tests: each moved worker goes to slots 6-10; all 9 unchanged workers go to slots 1-5; wrong-group dispatch is blocked; initial and repair handoffs pick the worker's group; mixed claims up to 5 are admitted; a 6th claim is refused; capacity comes back after completion and after failure; an occupied slot is refused.
8. `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify` pass.
9. Live: run the lease-safe batch-lane trace and checker from a clean committed checkout. Initial and repair write-batch dispatches use eligible slots 6–10 and every child assistant message is `claude-sonnet-5-5` / `high`, with verified framework completion evidence. Run the effort-guard probe and checker through slot 1 at Opus/medium, giving each independent probe case an isolated scratch consumer and correlating its evidence to that consumer and session. Preserve the verified case and the three intended guard-rejection cases. Live overlap is not mandatory and is claimed only from timestamps. Five separate sessions do not prove the session-wide cap: criterion 7 must test mixed claims, refusal and release under one session ID through the real claim/admission path. Record commands, receipts and checker outputs in the implementation report. (A,B)

## Credentials
- Claude Code login (operator's existing `claude` CLI session, not an `.env` value): runs `claude -p` in both live traces. Needs access to `claude-sonnet-5-5` and `claude-opus-5-5`. Present: the chart probe ran with it on 2026-09-29.

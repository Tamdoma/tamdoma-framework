# Brief: slot-worker-identity

## What

Every place that resolves the worker behind a `meta-batch-slot-N` dispatch (completion, `recheck-completion.ts`, the phase-sequence and handoff-schema rules, effort-evidence reconcile) takes it from the dispatch's handoff `skill`, the same source the log-route edit hook and the slot claim already use. `slot_dispatches` no longer answers identity and keeps only the live-slot count.

## Why

#314: three resumed slot workers were recorded `LOG_FACTS_UNRESOLVED` (skill is "write-satellite-batch" but the dispatched skill is "meta-batch-slot-6") because the slot record was released or expired before their completion, while the log-route hook refused the opposite edit. The phase could not close.

## Done-criteria

1. A slot dispatch whose slot record was released or expired before its completion is recorded against its handoff's worker skill: a log carrying `skill: <worker>` passes log-facts, and the same completion fails on the base commit.
2. `recheck-completion.ts` on such a dispatch resolves the worker skill, not the slot name.
3. The log-route edit hook and the completion check name the same skill for the same slot log, so the identity error's suggested fix is accepted by the edit hook.
4. The per-session live-slot limit in `claimSlotDispatch` still refuses a claim beyond the limit.

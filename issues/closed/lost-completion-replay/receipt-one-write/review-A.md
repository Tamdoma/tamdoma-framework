# Review A: receipt-one-write

Base: `a151e5e005bb731ae7f14b6076ff0f65aa5c606e` · Reviewed head: `e6ce226ac777292d7afe410490db9573d43e1e61`

## Evidence

- `bun run hooks:typecheck` — clean.
- `bun test --isolate ./.claude/hooks/tests/receipt-one-write.test.ts` — 10/10 on head (red 9/10 at base: counts 4/3/4/2/3/2/3/3/4 vs 1, D6 4 vs 2).
- `subagent-stop-completion.test.ts` 11/11, `fork-terminal-stop.test.ts` 25/25, `slot-dispatch.test.ts` 40/40, `stop-excluded-worker.test.ts` 16/16, `posttool-skill.test.ts` 20/20 — all on head (run-check logs under `implementation/`).
- `akrogon verify` — green receipt `79e06931` on `e6ce226ac` (`verify cheap: 0`, `verify leaf e6ce226ac7…: green`).

## Judgment

Plan D1–D7 implemented faithfully. `persistForkedSkillReceipt` performs release → bind-or-unbound → fork stamp → bound-only drain in one `mutateHookStateStrict`; `bindDispatchAgentInState` is a verbatim extraction (prune, blueprint checks, claimed-record replacement, in-place bind, creation); all four public functions keep their contracts as thin wrappers. Lease ordering preserved: `withLeaseOwner` wraps the write, and the admission-proof bind happens outside it only after refusal, unchanged from today. The `!(forkedReceipt && skill)` release guard preserves release coverage on every other path including unknown-skill exit.

Trace of parity per outcome: bound slot/non-slot, refused bind, lease-refused with/without proof, session-less, positional non-lease — each keeps the same end-state as the old sequence, confirmed by the new cases plus the four preserved suites.

## Findings

Nit N1 — `session-lease-refused` INFO no longer emitted in the double-refusal corner (lease refused *and* the admission-proof bind itself rejected). Today the INFO fires whenever the lease-scoped bind does not end bound; the new code emits it only when binding was not permitted. Log-line divergence on a rare path; no criterion or consumer reads it. Deferred: the INFO text asserts "session does not hold the lease", which is true in both cases, and the rejected bind still emits its own WARN. Would promote to Fix only if a downstream alert keys on that INFO.

Nit N2 — `drainSession !== null` uses a null check where today's code used truthiness; an empty-string record `session_id` now enters `drainPendingStopInState` (resolves to a no-op miss on a nonexistent key). Same end state; no realistic source where it matters.

## Docs

No agent or human doc affected (verified: `bindDispatchAgent` contract unchanged — `run-excluded-worker-proof.ts` caller intact; `parallel.md` documents operator behavior, not write counts).

## Verdict

nits — implementation is correct, all criteria proven, two deferred log-line nits.

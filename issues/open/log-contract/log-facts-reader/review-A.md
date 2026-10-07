# review-A — log-facts-reader

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062` · Reviewed head: `44adb6f66` (10 commits).

## Verification evidence

- `bun run hooks:selftest` — 2238 pass / 0 fail (worktree, final HEAD).
- `bun run hooks:typecheck` — clean.
- `AKROGON_BASE=09f8b8047… bun run hooks:parity` — 17/0.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun test log-facts.test.ts` 30/0, `validate-log-route.test.ts` 19/0, `log-facts-contract.test.ts` 4/4, `check-log-facts-proof.test.ts` 4/4 fixture and 4/4 against `proof-evidence/` via `LOG_FACTS_PROOF_DIR`.
- Live run: `run-log-facts-proof.ts` PASS — real `claude -p` 2.1.292, `skipPermissions: false`, `meta-batch-slot-1` → `test-context-probe-batch`, child `claude-opus-5-5`/`medium`, worker log parses with unit-1 done; evidence copied to `<leaf>/proof-evidence/`.
- Spot-verified runtime concern: `resolveDispatchIdentity` maps slot invocations to the worker via `slot_dispatches`, so `contextFromHandoff(handoff, skillName)` in `skill-completion` compares worker-vs-worker — matches `checkContext` and `handoff.skill`. No slot/worker mismatch.
- `git grep Coverage:` under `.claude/skills` + `.claude/workflow` — only the contract file, fixtures, and recorded transcripts remain.
- Diff review of all four consumer call sites, the gate rewrite, and the doc/template edits: consistent with plan D1–D12 and notes N1–N5.

## Findings

### N1 (Nit)

**Reproduction/concern**: The 12 batch SKILL.md `Reply with exactly:` blocks still emit a `Coverage: <state>` line while `_template/SKILL.md` and the contract dropped it; nothing reads that reply line today, so it is dead instruction text, not a defect.
**Why deferred**: brief criterion required `Reply with exactly:` blocks untouched; no consumer parses the reply `Coverage:` field (orchestrator reads `Log:` path + DONE/PARTIAL token). Harmless prose.
**Promote to Fix if**: a consumer starts parsing the reply `Coverage:` token, or a review of reply-shape conformance cites the divergence as misleading workers.

### Operator actions

None.

## Verdict

`nits` — no Fixes. All seven acceptance criteria verified with direct evidence; the one live run's evidence survives at `<leaf>/proof-evidence/` (the consumer-side copy is wiped by any later `createAcceptanceConsumer` rebuild — environmental, not a leaf defect; observed a foreign session's rebuild erase it twice).

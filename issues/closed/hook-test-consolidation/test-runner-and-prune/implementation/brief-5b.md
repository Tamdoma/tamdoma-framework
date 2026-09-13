# Brief 5b: remainder — 3 satellite-token orphans + disposition lines

## 1. Goal

Finish brief-5's remainder: audit and dispose of the 3 `test-satellite-token-*.ts` orphans, then write the full 15-line disposition list into this brief's report.

Already done by the previous worker (do not redo): `test-clause-splitting.ts`, `test-checkpoint-gate-integration.ts`, `test-hooks-selftest-sandbox-wiring.ts`, `test-paragraph-rhythm.ts`, `test-handoff-schema-blueprint-variant.ts` are deleted; paragraph-rhythm folded into `validate-paragraph-rhythm.test.ts`, blueprint-variant folded into a handoff-schema owner.

## 2. Acceptance criteria

1. Each of `test-satellite-token-edge-registration.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-output-contract.ts` is audited against its owner (`satellite-network-*.test.ts`, `satellite-approve-trust-boundary.test.ts`, or `verification-gates.test.ts` which already covers the satellite token gate runner): unique cases folded in as bun:test tests, duplicates dropped, orphan `git rm`'d.
2. Every touched owner file passes under `bun test --isolate ./.claude/hooks/tests/<owner>.test.ts` from repo root.
3. The 15 disposition lines are written into this brief's report, one per file: `<file>: deleted | folded into <owner> | fixed and kept as <name>.test.ts` — covering test-clause-splitting, test-checkpoint-gate-integration, test-hooks-selftest-sandbox-wiring, test-paragraph-rhythm, test-handoff-schema-blueprint-variant, the 3 satellite-token files, test-lock-ownership, test-parallel-tracker, test-gates-integration, test-checkpoint-gate, test-git-ops, test-git-messages (note the 2 dead buildAgentCommitMessage cases removed in brief-4), test-git-signal-queue, test-git-executor.
4. `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify` exits 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D6
- The 3 orphan files and candidate owners listed above
- Skill `ponytail.md`

## 4. Do-not, reasons and exceptions

- Do not fold per-module beyond these 3 — sibling leaves own module consolidation.
- Do not delete a file whose unique cases have no owner — fold first, delete second.
- Do not touch `package.json` scripts — brief-6 owns.
- Do not weaken folded assertions.

## 5. Ordered steps

1. Read each orphan's cases; check owner coverage; fold unique cases converted to bun:test (`test()` + `expect()`), `git rm` the orphan.
2. Run each touched owner file isolated.
3. Write the 15 disposition lines into the report below.
4. Run the section-6 command.

Advisory size: 3 files + report, under 25 turns.

## 6. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 7. Done-when, evidence and report

Criteria 1–4 with pasted outputs and the full disposition list. Fill in below and return the report.

Changed files and reasons: 3 satellite-token orphans audited and folded (worker sa-11, exhausted turns before report): edge-registration + location-gate + output-contract unique cases folded into `satellite-network-orchestrator-wrapper.test.ts`, `satellite-network-paths.test.ts`, `satellite-approve-trust-boundary.test.ts`, `verification-gates.test.ts` (+51 test() calls across the four owners); all 3 orphans `git rm`'d. No `test-*.ts` files remain.
Tests run: `bun test --isolate` over the 4 touched owners: 54 pass, 0 fail; `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 pass; `bun run contracts:verify` → contracts: ok.
Disposition list (15 files):
- test-clause-splitting.ts: deleted (targets gone from skill-registry.ts)
- test-checkpoint-gate-integration.ts: deleted (destructive worktree spawn, design-locked)
- test-hooks-selftest-sandbox-wiring.ts: deleted (asserts the opposite of the landed bunfig-preload design)
- test-paragraph-rhythm.ts: folded into validate-paragraph-rhythm.test.ts
- test-handoff-schema-blueprint-variant.ts: folded into handoff-schema owner
- test-satellite-token-edge-registration.ts: folded into satellite-network-orchestrator-wrapper.test.ts
- test-satellite-token-location-gate.ts: folded into satellite-network-paths.test.ts
- test-satellite-token-output-contract.ts: folded into satellite-approve-trust-boundary.test.ts / verification-gates.test.ts
- test-lock-ownership.ts: fixed and kept as lock-ownership.test.ts
- test-parallel-tracker.ts: fixed and kept as parallel-tracker.test.ts
- test-gates-integration.ts: fixed and kept as gates.test.ts
- test-checkpoint-gate.ts: fixed and kept as checkpoint-gate.test.ts
- test-git-ops.ts: fixed and kept as git-ops.test.ts
- test-git-messages.ts: fixed and kept as git-messages.test.ts (2 dead buildAgentCommitMessage cases removed)
- test-git-signal-queue.ts: fixed and kept as git-signal-queue.test.ts
- test-git-executor.ts: fixed and kept as git-executor.test.ts
Known limitations: none.
Unverified criteria: none.

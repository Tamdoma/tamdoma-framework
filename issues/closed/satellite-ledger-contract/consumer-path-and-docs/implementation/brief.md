# Implementation brief: consumer-path-and-docs

## 1. Goal

Every producer and consumer derives site paths from `network-paths.ts`, the audit reads the folder the build writes, and the docs say so. Plan decisions D1-D8 in `plan.md`.

## 2. Acceptance criteria

1. `orchestrator-wrapper.ts` usage reads `image-bootstrap-handoff-inputs <network-id> <site-id>`; `main()` derives `siteArtifactRoot(networkId, siteId)`; no `<site-root>` argv remains; `runbook.md` row 8 drops `<site-root>`.
2. `gather-network-state.ts` and `run-drip-cadence.ts` resolve site artifacts through `siteArtifactRoot`; no `site.artifact_root` join remains in either file; `hooks/tests/test-satellite-network-paths.ts` asserts both consumers read where the wrapper writes and passes.
3. `audit-core.ts` reads `07-build/dist` exclusively; `test/run-fixtures.ts` writes fixtures there; `bun run test:audit-satellite-network` exits 0.
4. `framework-overview.md` and `llm-context.md` state the repo-root artifact root `seo/satellite-network/<network_id>/`; `cast-satellite-status-report/SKILL.md` names `admin-bootstrap-operator-ds` as `operator_ds_root` owner.
5. `bun run hooks:selftest` exits 0; `bun run hooks:parity && bun run contracts:verify` exit 0; `bun .claude/hooks/tests/test-satellite-network-paths.ts` exits 0; `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` exits 0.

## 3. Read-first list

- `plan.md` (decisions D1-D8, interfaces, ordered checklist)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (pattern to copy for spawned CLI tests)
- `ponytail.md` in this skill folder

## 4. Units

- brief-1: wrapper CLI + runbook + wrapper test spawn (D1); gather-network-state derivation (D2); run-drip-cadence derivation + drip fixture migration + quickref (D3, D4); new paths test + package.json script + checksums (D7, D8).
- brief-2: audit-core `siteDist` + fixtures + subroutine doc lines (D5); framework-overview.md, llm-context.md, cast SKILL.md doc lines (D6).

## 5. Do-not

- Do not change exported signatures in `orchestrator-wrapper.ts` beyond `main()` argv handling.
- Do not remove `artifact_root` from ledger files or the ledger schema; it stays stored, just unread by consumers.
- Do not touch `state-authority`/`republish-route` scope (state transitions, hash logic).
- Do not write any file under `issues/` in the worktree; issue artifacts live only in the registered checkout.
- Mismatch path: return evidence to B instead of changing scope.

## 6. Commands

Changed-test command for workers: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6`, plus the unit's own targeted runs named in each sub-brief.

## 7. Done-when

All five acceptance criteria verified with pasted command output; code committed on the leaf branch; no `issues/` files on the branch.

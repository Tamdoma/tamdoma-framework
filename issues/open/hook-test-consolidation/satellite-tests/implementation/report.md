# Implementation report: satellite-tests

## What changed

- `git mv` renames under `.claude/hooks/tests/`: `satellite-network-paths.test.ts` → `network-paths.test.ts`, `satellite-resume-force-reset.test.ts` → `force-reset.test.ts`, `satellite-approve-trust-boundary.test.ts` → `resolve-gate.test.ts`, `satellite-network-orchestrator-wrapper.test.ts` → `orchestrator-wrapper.test.ts`; temp-dir prefixes updated to match.
- `orchestrator-wrapper.test.ts` split: the 2 `resolveEffectiveOwnership` cases plus their satellite workspace-package fixture moved to new `shared-promotion.test.ts`; now-unused imports/constants pruned from the wrapper file.
- `.claude/hooks/checksums.json` regenerated (234 entries).

## Test evidence

- Isolated: `network-paths` 1 pass, `force-reset` 4 pass, `resolve-gate` 4 pass, `orchestrator-wrapper` 11 pass, `shared-promotion` 2 pass — all exit 0.
- `AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity` → 35 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun run hooks:selftest` → 1469 pass, 0 fail across 113 files.
- `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, library scans, image-prop-wiring all pass; required `bun install` first — the worktree had no `node_modules`).
- Greps: no `satellite-*` input names remain; no `harness/test-harness`/`harness/asserts` imports, `process.exit`, or `process.chdir` in edited files.

## Known limitations

- `resolve-gate.test.ts` covers two same-named modules and `rules/checkpoint-gate.ts` has no dedicated `<module>.test.ts` — deliberate per plan D3/D5, recorded in leaf-log.md.
- `satellite-ledger.ts` has no dedicated owner file; its behavior is asserted through `force-reset`/`orchestrator-wrapper` cases — plan D6.

## Unverified criteria

None.

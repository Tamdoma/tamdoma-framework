# Implementation brief: hash-and-baseline

## 1. Goal

One shared `treeHash` (the anonymizer's), a fail-closed freshness gate whose baseline is the ledger `phase_log` `output_hash`, the satellite `_headers` noindex gate removed, a blueprint contract row, and deploy fixtures rebuilt from a real anonymizer run. Plan decisions D1–D9 in `../plan.md`.

## 2. Acceptance criteria

1. `dist-tree-hash.ts` deleted; preflight imports `treeHash` from `dev-anonymize-dom/libraries/tree-hash.ts`.
2. Preflight halts `MISSING_RECORDED_HASH` when no completed `per-site-dom-anonymize` `phase_log` entry with a non-empty `output_hash` exists for the site, and `STALE_BUILD_DETECTED` on mismatch.
3. `assertHeadersNoindex` removed from satellite mode; `MISSING_HEADERS_NOINDEX_RULE` removed from `HALT_CODES`, `deploy-error.schema.json`, `kit/quickref.md`; pitch `verifyPitchArtifact` unchanged.
4. `satellite-network.md` Blocking table gains the `satellite-anonymize-deploy-hash-baseline` row (`PCC-SAT-027`); `bun run contracts:verify` passes.
5. `site-fixture.ts` runs `runPipelineFromParts` on a real dist and stamps the ledger from the emitted report; it never calls `treeHash`.
6. New `test/anonymize-deploy-contract.test.ts` proves accept + absent + tampered cases; rewritten stale-build test proves `STALE_BUILD_DETECTED`; `bun test ./.claude/skills/dev-cf-pages-deploy/test/` green.

## 3. Read-first

`../plan.md` (decisions and read-first list), this skill folder's `ponytail.md`.

## 4. Units

- `brief-1.md` — production code, halt-code registry, blueprint row, doc sync (plan steps 1–5, 9, 10).
- `brief-2.md` — fixture rebuild, test rewrite, contract test (plan steps 6–8).

## 5. Do-not

- Do not touch `dev-cf-workers-deploy`, pitch lane code, or the anonymizer's own tests.
- Do not add a production writer for the anonymizer `phase_log` entry — recorded open limitation, out of scope.
- Do not weaken criteria; a conflict returns as a mismatch with evidence.

## 6. Order

brief-1 then brief-2, sequential in this worktree.

## 7. Commands

`AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity && bun run contracts:verify` (configured `test_changed`); brief-2 also runs `bun test ./.claude/skills/dev-cf-pages-deploy/test/`.

## 8. Done-when

All six criteria verified with pasted command output; full suite and blocking checks run by B after the last worker.

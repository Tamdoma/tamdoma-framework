# Review A: hash-and-baseline

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `52b48b375` (`feat(hash-and-baseline): share anonymizer treeHash, fail-closed ledger baseline, drop satellite noindex gate`)

Debate off (`debate: "no"`); no positions/rebuttal files expected or present.

## Verification evidence

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 50 pass, 1 skip (real-Cloudflare smoke), 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing malformed-outputs warnings in test-audit-backlink-portfolio only).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `tsc --noEmit --strict ... --types bun` on all touched deploy files + `run-pipeline.ts` — errors only in untouched `dev-anonymize-dom` files (dom-utils.ts, hash-css-classes.ts, re-salt-inner-content-hashes.ts, run-pipeline.ts:98); pre-existing, not introduced by this diff. Touched files clean.
- `grep -rn "dist-tree-hash\|MISSING_HEADERS_NOINDEX_RULE\|assertHeadersNoindex" .claude/` — no matches.
- Blueprint row artifacts all exist on disk; `PCC-SAT-027` unique (one occurrence).
- No `AREA.md` files in the diff.

## Criteria check

1. `dist-tree-hash.ts` deleted; preflight imports `treeHash` from `dev-anonymize-dom/libraries/tree-hash.ts`. PASS.
2. `assertBuildFresh(siteRoot, recordedHash)` halts `MISSING_RECORDED_HASH` when `readRecordedOutputHash` returns null/empty (latest completed `per-site-dom-anonymize` entry for the site, `.at(-1)`), `STALE_BUILD_DETECTED` on mismatch; `recordedHash &&` guard removed — fail-closed. PASS.
3. `assertHeadersNoindex` and its `runPreflight` call deleted; `MISSING_HEADERS_NOINDEX_RULE` swapped for `MISSING_RECORDED_HASH` in `HALT_CODES`, schema enum, quickref. Pitch lane untouched. PASS.
4. Blueprint row added; `contracts:verify` green. PASS.
5. `site-fixture.ts` runs `runPipelineFromParts` on a real dist (`index.html` + `_astro/` css/js), stamps `phase_log` from the emitted report's `output_dist_hash`; no `treeHash` call under `dev-cf-pages-deploy/`. PASS.
6. `anonymize-deploy-contract.test.ts` covers accept + absent + tampered; rewritten stale-build test covers `STALE_BUILD_DETECTED`, `MISSING_RECORDED_HASH`, mismatched baseline. PASS.

## Findings

### Nits

- **N1 — Unplanned `env` change in `assertWranglerVersion`** (`wrangler-runner.ts:96`): `env: { PATH: process.env.PATH }` added to the `wrangler --version` spawn. Not in plan D1–D9. Harmless and consistent with `runOnce`'s already-minimal env (same file); `--version` needs only PATH. Recorded for traceability, not a defect.
- **N2 — `chmod 0o755` on the wrangler shim** (`site-fixture.ts`): unplanned but a real fix — the shim was written non-executable; required for PATH-based spawn on POSIX. Legitimate test repair.

### Notes

- Plan's open limitation stands: no production writer records a `per-site-dom-anonymize` `phase_log` entry, so the gate halts `MISSING_RECORDED_HASH` on real deploys until orchestration lands. Intended fail-closed; flagged in plan, not worked around.
- `PhaseLogEntry` in `contracts.ts` duplicates the shape already in `satellite-ledger.ts`; plan D2 explicitly placed it in `contracts.ts`, and `appendPhaseLog` output conforms.

## Verdict

`nits` — all acceptance criteria verified with command output; two unplanned-but-harmless changes recorded as nits.

## Merge re-check (slot A, merge phase)

Rebased onto `origin/main` `edf036df4` (new `AKROGON_BASE`). Two conflicts, both the same fixes already landed on main: `wrangler-runner.ts` `env: { PATH }` (kept incoming, arg-order only) and `site-fixture.ts` shim `chmod` (kept incoming, plus our `readFile` import). `LESSONS.md` same-line index conflict resolved keeping both entries. Post-rebase head `d5df8dfe1`.

- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` — 1328 pass, 0 fail.
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 54 pass, 1 skip, 0 fail.

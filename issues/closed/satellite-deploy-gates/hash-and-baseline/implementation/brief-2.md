# Brief 2: fixture rebuild, test rewrite, contract test

## 1. Goal

Implement plan decisions D6–D7: deploy fixtures produced by a real anonymizer run, the ledger `phase_log` baseline stamp, rewritten stale/missing-baseline tests, and the producer-side contract test. Depends on brief-1 (already landed: `MISSING_RECORDED_HASH` exists, `dist-tree-hash.ts` deleted, preflight reads the ledger baseline for phase `per-site-dom-anonymize`).

## 2. Acceptance criteria

1. `test/_helpers/site-fixture.ts` builds a dist shaped like the anonymizer's own fixture (`index.html` plus `_astro/` css+js — required by `hashAssetFilenames`' `rename` and `verifyPostAnonymization`), runs `runPipelineFromParts` from `../../dev-anonymize-dom/scripts/run-pipeline` with an inline anonymizer `NetworkConfig` (filename ledger under the fixture root), then appends a `phase_log` entry `{ phase: "per-site-dom-anonymize", site_id, status: "completed", output_hash: <report.output_dist_hash>, input_hash: "", started_at/completed_at: ISO, deliverables: [], error: null }` to the fixture ledger. It no longer writes `anonymizer-summary.json`, `anonymizer-report.json`, or `dist/_headers`, and never imports `treeHash`.
2. `test/deploy-core.test.ts`: `dist-tree-hash` import removed; the "stale build and missing headers" test becomes a stale-build test (edit `dist/index.html` after fixture creation → `STALE_BUILD_DETECTED`) plus a missing-baseline case (fresh fixture with `phase_log` emptied → `MISSING_RECORDED_HASH`) and a mismatched-baseline case (`output_hash` overwritten with a different 64-hex string → `STALE_BUILD_DETECTED`).
3. New `test/anonymize-deploy-contract.test.ts`: proves a real anonymizer run's recorded hash is accepted by `runPerSiteDeploy` (dry-run is fine — the gate runs in dry-run), and that deleting the ledger entry or tampering `output_hash` halts `MISSING_RECORDED_HASH` / `STALE_BUILD_DETECTED`.
4. `bun test ./.claude/skills/dev-cf-pages-deploy/test/` fully green; `bun run contracts:verify` clean (the blueprint row's evidence file now exists).

## 3. Read-first

- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — current fixture
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` — dist shape + `defaultConfig` keys to copy
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — `runPipelineFromParts(distPath, siteSeed, config, siteId, logPath?)`
- `.claude/skills/dev-anonymize-dom/libraries/contracts.ts` — anonymizer `NetworkConfig` shape
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — landed gate (read what brief-1 wrote)
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — existing tests, especially the stale/headers block ~line 545
- `ponytail.md` in this skill folder

## 4. Change list and interfaces

- `site-fixture.ts`: replace dist contents with the `_astro`-shaped tree; call `runPipelineFromParts`; read `07-build/anonymizer-report.json` for `output_dist_hash`; push the `phase_log` entry into the ledger object before writing it. Keep every other fixture field (config, purchase log, handoff, binDir) unchanged.
- `deploy-core.test.ts`: import swap and the three rewritten cases.
- `anonymize-deploy-contract.test.ts`: new file; reuse `createFixture` (which now runs the anonymizer) — the contract is that the fixture's ledger stamp equals the anonymizer's real `output_dist_hash` and preflight accepts it.

## 5. Do-not, reasons and exceptions

- Do not re-add a `treeHash` call anywhere under `dev-cf-pages-deploy/` — the fixture must not compute the hash itself (done-criterion 4).
- Do not write `dist/_headers` in the fixture — the gate is deleted; keeping it masks the removal.
- Do not edit production code — brief-1 owns it; a defect there returns as a mismatch.
- Do not mock the anonymizer — the contract test exists to run the real pipeline.
- Return a mismatch with evidence instead of changing scope or an interface; exception: a revised brief from B.

## 6. Ordered steps

1. Rewrite `site-fixture.ts` (criterion 1).
2. Rewrite the stale/headers test block and remove the dead import (criterion 2).
3. Write `anonymize-deploy-contract.test.ts` (criterion 3).
4. Run the deploy suite; repair within this brief's scope until green (criterion 4).
5. Run `bun run contracts:verify` (criterion 4).

Advisory size: ~3 files, under 40 turns.

## 7. Commands

`bun test ./.claude/skills/dev-cf-pages-deploy/test/`
`AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All four criteria green with pasted output. If the anonymizer halts on the fixture dist, fix the fixture shape (not the anonymizer) and note it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

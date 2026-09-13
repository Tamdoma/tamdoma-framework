# Plan: hash-and-baseline

Debate off (`debate: "no"`); synthesized directly from brief, locked design, and live surfaces.

## Decisions

- **D1 — One tree hash.** `treeHash` is imported from `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts`. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts` is deleted. Its three consumers (`subroutines/validation/preflight/index.ts`, `test/_helpers/site-fixture.ts`, `test/deploy-core.test.ts`) switch to the anonymizer module or lose the need entirely.
- **D2 — Baseline lives in the ledger.** `assertBuildFresh` compares a fresh `treeHash(siteRoot/07-build/dist, exclusions)` against the `output_hash` of the latest `phase_log` entry where `site_id` matches, `phase === "per-site-dom-anonymize"`, and `status === "completed"`. Phase name uses the blueprint name, matching how `orchestrator-wrapper.ts` records entries. A new `readRecordedOutputHash(ledger, siteId)` helper in `scripts/libraries/ledger.ts` returns `string | null`; `Ledger.phase_log` gains a `PhaseLogEntry` type in `contracts.ts` so the lookup is typed.
- **D3 — Fail closed, two codes.** Missing entry or empty `output_hash` halts `MISSING_RECORDED_HASH` (new code added to `HALT_CODES`, `deploy-error.schema.json` enum, `kit/quickref.md`; the schema-enum test keeps them in sync). Mismatch keeps `STALE_BUILD_DETECTED`. The `recordedHash &&` guard is deleted.
- **D4 — Exclusions still come from the report.** `exclusions_applied` is read from `anonymizer-report.json` as today (`?? []`). It is a hash parameter, not the baseline; `idempotency_exclusion_extra` exists only in the anonymizer's own config schema, which deploy does not parse. `output_dist_hash`/`dist_tree_hash` are no longer read from the report. The `anonymizer-summary.json` status check is unchanged.
- **D5 — Headers gate deleted.** `assertHeadersNoindex` and its call in `runPreflight` are removed; `MISSING_HEADERS_NOINDEX_RULE` is dropped from `HALT_CODES`, the schema enum, and quickref. Pitch lane `verifyPitchArtifact` in `deploy-core.ts` is untouched.
- **D6 — Fixtures run the real anonymizer.** `site-fixture.ts` builds a dist shaped like the anonymizer's own fixture (`index.html` + `_astro/` css/js, required by `hashAssetFilenames` rename and `verifyPostAnonymization`), calls `runPipelineFromParts` with an inline anonymizer `NetworkConfig` (filename ledger under the fixture root), then appends the `per-site-dom-anonymize` `phase_log` entry carrying the report's `output_dist_hash`. It stops writing `anonymizer-summary.json`/`anonymizer-report.json` (the anonymizer emits them), stops writing `dist/_headers` (the gate is gone), and stops importing `treeHash`.
- **D7 — Contract test.** New `.claude/skills/dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts`: runs the real anonymizer on a fixture tree, records its `output_dist_hash` in the ledger `phase_log`, and proves `runPerSiteDeploy` (dry-run) accepts it; plus negative cases for absent entry and tampered hash.
- **D8 — Blueprint row.** `satellite-network.md` Phase Contracts Blocking table gains `satellite-anonymize-deploy-hash-baseline` | `per-site-dom-anonymize` | `per-site-deploy` | ledger schema path | preflight path | `skill-gate-script` | `skill-gate-script` | `anonymize-deploy-hash-contract` | `PCC-SAT-027` | contract test path. Satisfies the coverage validator: both artifacts resolve on disk, evidence matches the `skills/.../test/` predicate, code is unique.
- **D9 — Doc sync.** `subroutines/validation/preflight.md` drops the `_headers` clause and names the ledger baseline; `SKILL.md:120` drops "headers" and `SKILL.md:176` drops the `_headers` noindex checklist item.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — `assertBuildFresh`, `assertHeadersNoindex`, `runPreflight`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts` — file to delete
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts` — surviving implementation (`treeHash`, `listFiles`)
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — `runPipelineFromParts`, report emission
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` — dist shape and config keys the pipeline needs
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` + `contracts.ts` — `phase_log` types, `findLedgerSite`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `kit/quickref.md` — halt-code registry triple
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `test/deploy-core.test.ts` — fixture and existing tests
- `.claude/workspaces/seo/blueprints/satellite-network.md` — Phase Contracts table (~line 143)
- `.claude/workflow/scripts/contracts-verify.ts` — row validation rules (`CROSS_CHECK_MATRIX`, artifact predicates)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — blueprint-name phase_log convention

## Ordered checklist

1. `contracts.ts`: add `PhaseLogEntry` type; type `Ledger.phase_log` as `PhaseLogEntry[]`.
2. `ledger.ts`: add `readRecordedOutputHash(ledger, siteId): string | null`.
3. `halt-codes.ts`, `deploy-error.schema.json`, `kit/quickref.md`: add `MISSING_RECORDED_HASH`, remove `MISSING_HEADERS_NOINDEX_RULE`.
4. `preflight/index.ts`: import anonymizer `treeHash`; `assertBuildFresh(siteRoot, recordedHash)` fails closed; delete `assertHeadersNoindex`; `runPreflight` reads baseline via `readRecordedOutputHash` and drops the headers call.
5. Delete `scripts/libraries/dist-tree-hash.ts`.
6. `test/_helpers/site-fixture.ts`: real anonymizer run + `phase_log` stamp; drop `_headers`, report/summary writes, `treeHash` import.
7. `test/deploy-core.test.ts`: drop `dist-tree-hash` import; rewrite "stale build and missing headers" into stale-build (edit dist after fixture → `STALE_BUILD_DETECTED`) plus missing-baseline (empty `phase_log` → `MISSING_RECORDED_HASH`) and mismatched-baseline cases.
8. `test/anonymize-deploy-contract.test.ts`: producer-side contract test per D7.
9. `satellite-network.md`: add the D8 row.
10. `preflight.md`, `SKILL.md`: doc sync per D9.

## Verification

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — all deploy tests pass, including new contract and negative cases.
- `bun run contracts:verify` — new blueprint row validates, no coverage findings.
- `bun run hooks:parity` — unchanged surface stays green.
- `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun` on the touched deploy files plus `dev-anonymize-dom/scripts/run-pipeline.ts` — no new errors (repo-wide `tsconfig.skills.json` is red at baseline; do not cite it).
- `grep -rn "dist-tree-hash\|MISSING_HEADERS_NOINDEX_RULE\|assertHeadersNoindex" .claude/` returns nothing.

## Open limitation

No production code writes a `per-site-dom-anonymize` `phase_log` entry today: the anonymizer never touches the network ledger and the wrapper records only `skipped` entries. Until the orchestration layer records that entry, the gate halts `MISSING_RECORDED_HASH` on every real deploy — the intended fail-closed behavior, but it means the gate cannot pass in production yet. Flagged for review; not silently worked around.

## Acceptance criteria

1. `dist-tree-hash.ts` deleted; preflight imports `treeHash` from `dev-anonymize-dom/libraries/tree-hash.ts`.
2. Preflight halts `MISSING_RECORDED_HASH` with no recorded baseline and `STALE_BUILD_DETECTED` on mismatch; baseline read from ledger `phase_log` `output_hash`, not a file beside the artifact.
3. `assertHeadersNoindex` gone from satellite mode; pitch lane check unchanged.
4. Blueprint gains the `per-site-dom-anonymize -> per-site-deploy` row; contract test proves preflight accepts a real anonymizer run's recorded hash; `site-fixture.ts` no longer computes the hash itself.
5. Absent/mismatched/anonymizer-produced fixtures behave per criteria; all deploy tests pass.

# Report 3: fixtures, tests, and docs on the slim contract

## Changed files and reasons

- Reverted `c76d72ad0` — that commit had reverted both the brief-3 worker batch (`ceea6c3bd`) and all brief-1/2 source. Restored via `git revert --no-commit` + commit `74992c5f9`.
- Reverted `.claude/workspaces/website/blueprints/local-business-website.md` route conversion — blueprint schema silently ignores `subroutines:`; tests stage fixture blueprints instead.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — reworked to route resolution and slim envelope; added removed-rule absence check and pretool-skill output-dir creation coverage.
- `.claude/hooks/tests/test-extension-verify-gates.ts` — `phaseSubroutineFindings` validates `phase.route` against the skill routes map; fixture uses `route: missing-phase-route`.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` — phase without `route:` resolves default route; mandate fires on the route id.
- `.claude/hooks/tests/test-manifest-enforcement-batch.ts` — fixture blueprint `batch-fixture` in temp `.claude/workspaces/global/blueprints/`; `makeBatchInvocation` seeds root state + handoff mode/blueprint/phase.
- `.claude/hooks/tests/test-rule-pipeline-order.ts` — temp skill gets `routes: {default: [units/service-page]}`.
- `.claude/hooks/tests/test-satellite-token-output-contract.ts` — temp workspace `__satellite-token-test__` + fixture `satellite-network` blueprint; client-brand expects source `subroutine`.
- `.claude/hooks/tests/test-shared-promotion-automation.ts` — fixture `local-business-website` blueprint; skill routes extended with `conflict`; `invalidateCache()`; assertions updated for removed ownership writeback.
- `.claude/hooks/tests/test-workspace-pathing-migration.ts` — `deliverable_dir`; batch test uses `batch-pathing` fixture blueprint + temp skill routes map.
- `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` — provenance test stages `__verified-inputs-test__` package + `provenance-fixture` blueprint in real repo, cleans up in finally.
- `.claude/hooks/scripts/scan-skill-shape.ts` — replaced local frontmatter regex with `extractFrontmatter`/`isFrontmatterError`; checks `frontmatter.routes !== undefined`.
- `.claude/workflow/orchestrator/handoff-schema.md` — rewritten to slim envelope: Removed Fields section, `objective` required in blueprint mode, `deliverable_dir` required unless `output-type: log`, ownership from route `outputs_written`, Route Dispatch section.
- `.claude/docs/validation.md` — Route contract validator row; window paragraph without `deliverable_path`/`run_path`.
- `.claude/hooks/checksums.json` — regenerated (231 files).

## Tests run

- `bun run hooks:selftest` — all green (exit 0).
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run hooks:parity` — 34 passed, 0 failed.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings only).
- `bun run hooks:typecheck` — one pre-existing unrelated error in `issues/.scripts/lifecycle/run-status-boundaries.ts` (js-yaml `maxAliases`); verified identical on clean committed tree.
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — 83 passed, 0 failed.

## Known limitations

- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` still imports the deleted `getCanonicalSubroutines` and its fixture handoffs carry `subroutines`; it crashes at import. Skill fixtures/scripts are outside this brief's file list.
- `extension.schema.yaml` still documents `subroutines:` for phases (stale doc).
- Reference-pack handoff is historical data (left as-is).
- `path-security.ts` still accepts `outputs.deliverable_path` as a policy key; harmless because the envelope rejects the field first.

## Unverified criteria

- None. All criteria verified by the commands above.

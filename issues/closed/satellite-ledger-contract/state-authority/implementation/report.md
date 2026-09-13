# Implementation report: state-authority

Commit `9490db0f` on branch `state-authority` (base `7e08439ca`), rebased to `3f9dc807d` on `origin/main` `693fc1329` during check.fix round 1.

## Repair (check.fix round 1)

A's merge rebase conflicted in two files; resolved keeping both sides:
- `orchestrator-wrapper.ts` — unioned imports (upstream `siteArtifactRoot` + our `writeSiteState`/`SiteState`); `recordPhaseCompletion` kept.
- `site-fixture.ts` — unioned imports (upstream `runPipelineFromParts`/`NetworkConfig`/`readFile` + our `networkLedgerPath`/`writeSiteState`/`SiteState`; dropped `treeHash`, unused upstream); kept upstream `shimWrapperPath` tail. Middle auto-merge already combined the real-anonymizer pipeline with our `TAMDOMA_TEST_SPEC_ROOT` + `writeSiteState` advancement.
- `wrangler-runner.ts` auto-resolved via recorded resolution.

Post-rebase evidence: `bun test ./.claude/skills/dev-cf-pages-deploy/test/` 55 pass/1 skip/0 fail; `test:satellite-network-blueprint` 24 PASS/0 FAIL (`site-1=domain_ready`); `hooks:selftest` 1338 pass; `hooks:typecheck` + `test:migrate-deploy-workers:typecheck` clean; `hooks:parity` 13 pass; `contracts:verify` ok.

Before/after: `9490db0f` → `3f9dc807d`.

Changed files and reasons:
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (new) — `SiteState`, `SITE_STATE_TRANSITIONS` (plan D1 edges), `canTransitionSiteState`, `canForceResetSiteState`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `writeSiteState` (table-validated, self-write no-op, stamps `last_updated_at`/`updated_at`); `writeHaltReasons`/`writeHandoffState` validate through the table.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `PHASE_COMPLETION_SITE_STATE` + `recordPhaseCompletion` advancing `built`/`audited`/`domain_ready`.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` — refusal via `canForceResetSiteState` (also refuses `building`/`tearing_down`/`archived`/`aborted`; previously only `live`/`handed_off`).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` — private allow-set deleted; `assertTransition` delegates to the table; `transitionSite` takes `SiteState`.
- `subroutines/validation/preflight/index.ts` — requires `domain_ready`, halts `LEDGER_STATE_CONTRACT_VIOLATION` with expected/actual context.
- `subroutines/validation/post-deploy/index.ts` — failure rollback lands on `domain_ready`.
- `halt-codes.ts`, regenerated `data/deploy-error.schema.json`, `kit/quickref.md`, `SKILL.md` — `LEDGER_STATE_NOT_BUILT` → `LEDGER_STATE_CONTRACT_VIOLATION`; doc lines updated to `domain_ready`.
- `test/_helpers/site-fixture.ts` — per-fixture `TAMDOMA_TEST_SPEC_ROOT`, ledger at `networkLedgerPath`, advanced via real `writeSiteState` `planned → built → audited → domain_ready`.
- `test/deploy-core.test.ts` — contract-code expectations, `domain_ready` states, `planned` halt case.
- `scripts/libraries/wrangler-runner.ts` + fixture `chmod`/absolute `binDir` — spawn-environment fixes required for the suite to run on Linux (17 pre-existing failures at base; `Bun.spawn` resolves `cmd` against startup PATH unless `env` is passed).
- `.claude/hooks/tests/site-state.test.ts` (new), `orchestrator-wrapper.test.ts`, `force-reset.test.ts` — enum↔table parity, writer, wrapper, refusal coverage.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — `validatePhaseWalk` records per-site completions via `recordPhaseCompletion`, asserts `site-1=domain_ready`.
- `runbook.md` — site machine cites `lib/site-state.ts`.

Tests run:
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 48 pass, 1 skip (credential-gated smoke), 0 fail.
- `bun run test:satellite-network-blueprint` — all PASS, `eighteen-phase-walk: walked=18 site-1=domain_ready`.
- `bun run hooks:selftest` — 1333 pass, 0 fail.
- `bun run hooks:typecheck`, `hooks:typecheck:state-fixtures`, `test:migrate-deploy-workers:typecheck` — clean (tsc 5.9.3 via node_modules).
- `bun run hooks:parity` — 13 pass. `bun run contracts:verify` — ok. `hooks:verify-mojibake`, `test:image-prop-wiring` — pass.
- `bun run skills:generate-schemas` — regenerated; diff is exactly the code swap.
- `grep -rn LEDGER_STATE_NOT_BUILT .claude/` — zero hits.

Known limitations:
- `bun run hooks:verify` fails at `hooks:verify-libraries` (`library-target-uncovered` on `write-content/SKILL.md → finalize/sync-manifest`) — reproduced identically on clean base `7e08439ca`; pre-existing, unrelated.
- `building`, `awaiting_approval`, `approved` have no current writer (declared states; site-mode approval not implemented in gate scripts). Legacy `planned` sites with all phases already complete get no automatic backfill — catch-up edges fire only when a phase reruns.

Unverified criteria: none.

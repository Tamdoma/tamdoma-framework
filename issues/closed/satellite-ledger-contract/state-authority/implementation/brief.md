# Implementation brief: state-authority

## 1. Goal

Implement plan.md decisions D1–D9: one site-state transition table at `.claude/workspaces/seo/satellite-network/lib/site-state.ts`, producers write per-site state through `writeSiteState`, deploy preflight accepts `domain_ready` under a new state-contract halt code, and deploy fixtures are rebuilt producer-side.

## 2. Acceptance criteria

1. `site-state.ts` exports `SiteState`, `SITE_STATE_TRANSITIONS`, `canTransitionSiteState`, `canForceResetSiteState`; `ledger.ts`, `force-reset.ts`, `satellite-ledger.ts` import it and hold no private copy; a schema test asserts every `site_state` enum value is a table key and vice versa.
2. `writeSiteState(networkId, siteId, state)` validates against the table; `SatelliteNetworkOrchestratorWrapper.recordPhaseCompletion` advances `built`/`audited`/`domain_ready` after `per-site-build`/`per-site-audit`/`per-site-domain-purchase`.
3. Deploy preflight accepts exactly `domain_ready`, else halts `LEDGER_STATE_CONTRACT_VIOLATION` with `expected_state`/`actual_state` context; `LEDGER_STATE_NOT_BUILT` appears nowhere; `recordDeployFailure` rolls back to `domain_ready`; runbook cites the table.
4. Deploy fixtures advance a site through build/audit/domain via the real `writeSiteState`; a `planned` site halts with the contract code.
5. `bun run hooks:verify`, `bun run test:satellite-network-blueprint`, `bun test .claude/skills/dev-cf-pages-deploy/test/` pass.

## 3. Read-first

- `issues/open/satellite-ledger-contract/state-authority/plan.md` (registered checkout) — authoritative decisions, edges, interfaces.
- `.claude/workspaces/seo/satellite-network/{schemas/ledger.schema.json, lib/network-paths.ts, scripts/satellite-ledger.ts, scripts/orchestrator-wrapper.ts, README.md, runbook.md}`
- `.claude/skills/dev-cf-pages-deploy/{scripts/libraries/ledger.ts, scripts/libraries/halt-codes.ts, subroutines/validation/preflight/index.ts, subroutines/validation/post-deploy/index.ts, test/_helpers/site-fixture.ts, test/deploy-core.test.ts, kit/quickref.md, data/deploy-error.schema.json}`
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`
- `.claude/hooks/tests/{orchestrator-wrapper.test.ts, force-reset.test.ts, harness/temp-project-root.ts}`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`validatePhaseWalk` :481-510)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`specBaseDir`, `TEST_SPEC_ROOT_ENV`)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Units

- `brief-1.md` — producer side: site-state.ts, satellite-ledger.ts, orchestrator-wrapper.ts, force-reset.ts, hooks tests, blueprint runner, runbook.
- `brief-2.md` — deploy consumer: ledger.ts, preflight, post-deploy, halt codes, schema regen, quickref, fixture + deploy tests. Depends on brief-1's `writeSiteState`/`site-state.ts`.

## 5. Do-not

- No `live → built` edge, no republish `event_type`, no force-reset phase-allowlist reconciliation (sibling leaf republish-route).
- No `siteArtifactRoot` derivation in the wrapper CLI, no `artifact_root` consumer fixes, no audit dist-path change (sibling leaf consumer-path-and-docs).
- No treeHash, `_headers`, or liveness changes (sibling leaf satellite-deploy-gates).
- Do not edit `post-purchase.md`; the wrapper's post-phase write is what it confirms.
- Do not write any file under `issues/` in the worktree; artifacts live in the registered checkout only.
- Mismatch → return evidence to B, do not re-scope.

## 6. Verification (B runs after both units)

- `bun test .claude/skills/dev-cf-pages-deploy/test/`
- `bun run test:satellite-network-blueprint`
- `bun run hooks:verify`
- `bun run test:migrate-deploy-workers:typecheck`
- `bun run skills:generate-schemas` diff check on `deploy-error.schema.json`
- `grep -rn LEDGER_STATE_NOT_BUILT .` → zero hits
- `bun run hooks:parity && bun run contracts:verify` (configured blocking checks)

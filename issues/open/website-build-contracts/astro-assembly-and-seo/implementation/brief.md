# Implementation brief: astro-assembly-and-seo

## 1. Goal

Land plan.md decisions D1–D5: batch join fails on unmatched keys, typed nav is mandated and mechanically checked, JSON-LD/robots.txt/404-noindex become declared finalize outputs, BaseLayout `noIndex` suppresses canonical/og:url, CSP is decided once in analytics-config.yaml and copied by emit-deploy-config, `spa_mode` is derived not input, and a `deployment-intake` phase seeds deploy-accounts.yaml + deploy.yaml before build phases.

## 2. Acceptance criteria (from leaf brief)

1. `dev-assemble-batch` joins on page slug and lists every unrendered key in its log; a fixture with one unmatched key fails.
2. `component-build` mandates the typed header/mobile-nav kit templates; `verify/component-coverage` greps the typed-nav markers.
3. `local-business-website.md` declares JSON-LD, `public/robots.txt` with Sitemap line, and the 404 noindex rule as outputs of `finalize/page-assembly-finalize.md`; prose at LBW:936-941 removed.
4. Kit `BaseLayout` suppresses canonical and `og:url` under `noIndex`; robots meta lives only in the layout.
5. `arch-create-analytics-config` decides CSP posture once and writes the header set to `analytics-config.yaml`; `emit-deploy-config` copies it. `spa_mode` derived from `astro.config.mjs`, removed as input.
6. A `deployment-intake` step writes `deploy-accounts.yaml` and `infrastructure/deploy.yaml` from operator answers before build phases.
7. `bun run hooks:verify` and dev-build-astro fixture tests pass.

## 3. Units (sequential)

| Brief | Scope | Criteria |
|-------|-------|----------|
| brief-1 | make-batch-handoffs join failure + dev-assemble-batch log contract | 1 |
| brief-2 | component-build typed-nav mandate + component-coverage marker grep | 2 |
| brief-3 | finalize outputs_written + robots.txt + noIndex layout + LBW prose | 3, 4 |
| brief-4 | spa_mode derivation + CSP header set in analytics-config.yaml | 5 (analytics half) |
| brief-5 | emit-deploy-config copies CSP header set to public/_headers | 5 (deploy half) |
| brief-6 | deployment-intake blueprint phase + deploy.yaml seed contract | 6 |

brief-5 depends on brief-4's `security.headers` shape. brief-3 and brief-6 both touch `local-business-website.md` in disjoint regions.

## 4. Commands

Changed-tests (every unit): `AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify` plus the unit's targeted command named in its brief.

Full suite (B, after last unit): `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` plus `bun run test:cf-workers-deploy`, `bun run test:sitemap-finalizer`, `bun run test:sitemap-shape`, `bun run test:nonindexable-archetypes`, `bun run test:analytics-apply-gate`, `bun run test:analytics-id-gate`, `node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test`, `node .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js --self-test`.

## 5. Known design conflicts (flagged in plan.md §4)

- F1: `analyze-requirements` runs before the Astro project exists; `spa_mode` derivation lands in `analytics/apply-config` (reads `astro.config.mjs` + layouts), not in analyze-requirements. analyze-requirements drops the operator input and emits the framework default.
- F2: layout emits bare `noindex` (not `noindex, nofollow`) so `noIndex` becomes the indexability contract path; finalize stops stamping page-level `slot="head"` robots meta.
- F3: intake seeds a partial `deploy.yaml` (`repo.id` unknowable pre-push); `emit-deploy-config` already tolerates it because only `builds`/`go_live.config_sync_smoke`/`review` are owned regions and `builds: {}` is schema-valid.
- F4: CSP copy point is `emit-deploy-config` writing `public/_headers`; deploy-core's review-csp code is a different concern, untouched.

## 6. Report

Changed files and reasons: 26 files across six worker units — make-batch-handoffs.sh join failure + batch-scripts.test.ts fixtures + dev-assemble-batch log contract (C1); component-build typed-nav mandate + component-coverage marker grep (C2); page-assembly-finalize outputs_written/robots.txt/JSON-LD steps + pattern-layout-template noIndex suppression + seo-structured-data coupling + LBW prose deletion (C3, C4); analyze-requirements input removal + security-hints header render + yaml.j2/write-deliverables + apply-config spa_mode derivation + gtm/ga4-direct listener gating (C5a); deploy-handoff schema + SKILL.md + contracts.ts + deploy-core mergePublicHeaders/writePublicHeaders + emit-deploy-config doc + 4 new deploy-core tests (C5b); deployment-intake blueprint phase + quickref seed contract (C6). Test fixtures updated for the new phase: blueprint-checkpoint-cadence, phase-actor, phase-advancement.
Tests run: `bun run hooks:verify` exit 0 (typecheck, selftest 1457 tests, parity, libraries, mojibake, image-prop-wiring); `bun run contracts:verify` exit 0 (pre-existing test-audit-backlink-portfolio warnings only); `bun run test:cf-workers-deploy` 140 pass; `bun run test:sitemap-finalizer`, `test:sitemap-shape`, `test:nonindexable-archetypes`, `test:analytics-apply-gate`, `test:analytics-id-gate`, `verify-404.js --self-test`, `verify-archetype-intent.js --self-test` all PASS. New fixture evidence: make-batch-handoffs fails on unmatched `ghost` unit_id naming the key; deploy-core writes/merges `public/_headers` from `security.headers`.
Known limitations: `tsc` was not installed in the worktree until `bun install` ran (environment, not a code defect); `kit/contracts.md` still lists `spa_mode` under analytics_requirements input docs (ignored now); sibling blueprints ecommerce/national-brand carry the same stale prose and lack deployment-intake — out of leaf scope.
Unverified criteria: none.

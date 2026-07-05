# Stratified Spot-Check Sample Draw — Phase 3d

Drawn 2026-07-05 at tree `1f49871e` BEFORE any file review, by deterministic rule: candidates = git-tracked files per leaf scope (fixture corpora and `.spec-template/` excluded), classified into strata (prose / scripts / libs+subroutines / test / kit+config); within each stratum paths sorted lexicographically (ordinal) and fixed positions taken at indices floor(i*(n-1)/(k-1)); quotas 3/3/2/1/1 with empty-stratum quota redistributed to the largest bucket. Generator: leaf-local throwaway script (sample-draw.ts, session scratchpad); output verbatim below. 166 files total (scopes 04 and 17 exhaust at 8).

## 01 hooks-infrastructure
- [scripts] .claude/hooks/infrastructure/blueprint-resolution.ts
- [scripts] .claude/hooks/infrastructure/enforcement/engine.ts
- [scripts] .claude/hooks/infrastructure/enforcement/rules/library-injection.ts
- [scripts] .claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts
- [scripts] .claude/hooks/infrastructure/frontmatter-utils.ts
- [scripts] .claude/hooks/infrastructure/handoff-resolver.ts
- [scripts] .claude/hooks/infrastructure/hook-state-tracking.ts
- [scripts] .claude/hooks/infrastructure/pack-registry.ts
- [scripts] .claude/hooks/infrastructure/run-manifest-validator.ts
- [scripts] .claude/hooks/infrastructure/verify-deliverables.ts
## 02 hooks-pipeline
- [scripts] .claude/hooks/posttool/posttool-core.ts
- [scripts] .claude/hooks/posttool/posttool-task.ts
- [scripts] .claude/hooks/pretool/pretool-skill.ts
- [scripts] .claude/hooks/scripts/scan-skill-shape.ts
- [scripts] .claude/hooks/types/index.ts
- [scripts] .claude/hooks/validation/validate-batch.ts
- [scripts] .claude/hooks/validation/validate-mode-source.ts
- [scripts] .claude/hooks/validation/validate-phase-sequence.ts
- [scripts] .claude/hooks/validation/validate-skill-deps.ts
- [scripts] .claude/hooks/validation/validate-yaml-frontmatter.ts
## 03 hooks-tests
- [test] .claude/hooks/tests/_concurrent-writer-helper.ts
- [test] .claude/hooks/tests/scan-mojibake.ts
- [test] .claude/hooks/tests/test-browser-recipe-schema.ts
- [test] .claude/hooks/tests/test-engine-v2-smoke.ts
- [test] .claude/hooks/tests/test-handoff-schema-blueprint-variant.ts
- [test] .claude/hooks/tests/test-library-injection.ts
- [test] .claude/hooks/tests/test-parallel-execution-mandate.ts
- [test] .claude/hooks/tests/test-producer-consumer-bindings.ts
- [test] .claude/hooks/tests/test-shared-promotion-automation.ts
- [test] .claude/hooks/tests/test-workspace-state-scoping.ts
## 04 workflow-scripts
- [scripts] .claude/workflow/scripts/check-merge-recipe-coverage.ts
- [scripts] .claude/workflow/scripts/classify-merge-for-docs-review.ts
- [scripts] .claude/workflow/scripts/contracts-verify.ts
- [scripts] .claude/workflow/scripts/generate-skill-deps.ts
- [scripts] .claude/workflow/scripts/git-executor.ts
- [scripts] .claude/workflow/scripts/pull-init-issues-payload.ts
- [scripts] .claude/workflow/scripts/shared-utils.ts
- [test] .claude/workflow/scripts/test-satellite-network-blueprint.ts
## 05 shared-skills
- [prose] .claude/skills/_principles/principles-arch.md
- [prose] .claude/skills/_principles/principles-write.md
- [prose] .claude/skills/_template/SKILL.md
- [scripts] .claude/skills/_shared/patterns/a11y-utilities.ts
- [scripts] .claude/skills/_shared/patterns/css-base-reset.ts
- [scripts] .claude/skills/_shared/schemas/section-shape-contract.ts
- [libs] .claude/skills/_shared/libraries/atomic-write/index.ts
- [libs] .claude/skills/_template/subroutines/_example.md
- [test] .claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts
- [kit] .claude/skills/_shared/libraries/humanizer-validator/kit/rules/em-dash.yaml
## 06 admin-meta
- [prose] .claude/skills/admin-activate-workspace/SKILL.md
- [prose] .claude/skills/admin-pbn-resume/SKILL.md
- [prose] .claude/skills/meta-update-skill-subroutines/SKILL.md
- [scripts] .claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts
- [scripts] .claude/skills/admin-pbn-network-teardown/scripts/run-delete-worker.ts
- [scripts] .claude/skills/admin-pbn-resume/scripts/force-reset.ts
- [libs] .claude/skills/admin-bootstrap-operator-ds/libraries/admin-bootstrap-operator-ds-core.ts
- [libs] .claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md
- [test] .claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts
- [kit] .claude/skills/admin-pbn-network-teardown/kit/tear-down-report.schema.json
## 07 arch-cast
- [prose] .claude/skills/arch-create-analytics-config/SKILL.md
- [prose] .claude/skills/arch-discover-page-schema/fabrication.md
- [prose] .claude/skills/cast-pbn-status-report/SKILL.md
- [scripts] .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js
- [scripts] .claude/skills/cast-draft-changelog/scripts/run-dry-run.ts
- [scripts] .claude/skills/cast-pbn-status-report/scripts/run-per-network.ts
- [libs] .claude/skills/arch-create-analytics-config/libraries/consent-patterns.md
- [libs] .claude/skills/cast-pbn-status-report/subroutines/validation/preflight.md
- [test] .claude/skills/arch-create-wireframe/test/section-traceability/fixture-template-type-file-stem-bridge/_section-research.yaml
- [kit] .claude/skills/arch-randomize-pbn-anatomy/data/slug-pools/hvac/article/technical.json
## 08 design-skills
- [prose] .claude/skills/design-bootstrap-image-slots/SKILL.md
- [prose] .claude/skills/design-create-compositions/SKILL.md
- [prose] .claude/skills/design-pick-from-pool/SKILL.md
- [scripts] .claude/skills/design-bootstrap-image-slots/scripts/emit-helper-prompt.mjs
- [scripts] .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js
- [scripts] .claude/skills/design-pick-from-pool/scripts/stable-sort.mjs
- [libs] .claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs
- [libs] .claude/skills/design-pick-from-pool/subroutines/targeted/regenerate-layout-only/SKILL.md
- [test] .claude/skills/design-pick-from-pool/test/layout-variance-runtime-enforce.test.mjs
- [kit] .claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml
## 09 astro-builder
- [prose] .claude/skills/dev-build-astro/SKILL.md
- [scripts] .claude/skills/dev-build-astro/scripts/analytics-id-rules.js
- [scripts] .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js
- [scripts] .claude/skills/dev-build-astro/scripts/verify-sitemap.js
- [libs] .claude/skills/dev-build-astro/libraries/astro-syntax-quickref.md
- [libs] .claude/skills/dev-build-astro/scripts/lib/architecture/project-setup-checks.js
- [libs] .claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md
- [libs] .claude/skills/dev-build-astro/subroutines/targeted/apply-change.md
- [test] .claude/skills/dev-build-astro/test/image-prop-wiring/unverifiable-ts-data/fixture.json
- [kit] .claude/skills/dev-build-astro/kit/pattern-layout-template.astro
## 10 dev-rest
- [prose] .claude/skills/dev-anonymize-dom/SKILL.md
- [prose] .claude/skills/dev-cf-workers-deploy/SKILL.md
- [prose] .claude/skills/dev-index-urls/docs/monkey-indexer-api-v1.md
- [scripts] .claude/skills/dev-anonymize-dom/scripts/emit-failure.ts
- [scripts] .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts
- [scripts] .claude/skills/dev-index-urls/scripts/run-index-urls.ts
- [libs] .claude/skills/dev-anonymize-dom/libraries/atomic-ledger.ts
- [libs] .claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md
- [test] .claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts
- [kit] .claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json
## 11 test-skills
- [prose] .claude/skills/test-audit-backlink-portfolio/SKILL.md
- [prose] .claude/skills/test-audit-pbn-network/SKILL.md
- [prose] .claude/skills/test-verify/SKILL.md
- [scripts] .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- [scripts] .claude/skills/test-audit-pbn-network/scripts/network-dom-structural-pairwise.ts
- [scripts] .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts
- [libs] .claude/skills/test-audit-backlink-portfolio/libraries/.gitkeep
- [libs] .claude/skills/test-verify/subroutines/verify/render-coverage.md
- [test] .claude/skills/test-audit-pbn-network/test/asserters/byte-identical.ts
- [kit] .claude/skills/test-audit-backlink-portfolio/kit/spam-signals/spam-vendor-tokens.md
## 12 write-skills
- [prose] .claude/skills/write-content/SKILL.md
- [prose] .claude/skills/write-network-link-plan/anchor-distribution.md
- [prose] .claude/skills/write-pbn-drip-cadence/data/cadence-defaults.sources.md
- [scripts] .claude/skills/write-content/scripts/competitor-content-metrics.js
- [scripts] .claude/skills/write-pbn-content/scripts/per-site-dispatch.ts
- [scripts] .claude/skills/write-pbn-drip-cadence/scripts/verify-shape.ts
- [libs] .claude/skills/write-content/libraries/humanizer-seo-reconciliation.md
- [libs] .claude/skills/write-pbn-drip-cadence/subroutines/validation/preflight.md
- [test] .claude/skills/write-network-link-plan/test/live.ts
- [kit] .claude/skills/write-network-link-plan/kit/quickref.md
## 13 workflow-prose
- [prose] .claude/workflow/guides/skill-partitioning-migration.md
- [prose] .claude/workflow/orchestrator/blueprint-call.md
- [prose] .claude/workflow/orchestrator/domain-routing.md
- [prose] .claude/workflow/orchestrator/handoff-schema.md
- [prose] .claude/workflow/orchestrator/invoke-contract.md
- [prose] .claude/workflow/orchestrator/startup.md
- [prose] .claude/workflow/patterns.md
- [prose] .claude/workflow/spec.md
- [prose] .claude/workflow/templates/workspace-state-template.md
- [kit] .claude/workflow/orchestrator/kit/input-verification-prompts.md
## 14 framework-docs
- [prose] .claude/docs/analytics-tracking.md
- [prose] .claude/docs/browser-default.md
- [prose] .claude/docs/browser-pack-interception.md
- [prose] .claude/docs/browser-project-overlays.md
- [prose] .claude/docs/concepts.md
- [prose] .claude/docs/framework-overview.md
- [prose] .claude/docs/llm-context.md
- [prose] .claude/docs/quality-standards.md
- [prose] .claude/docs/semantic-routing.md
- [prose] .claude/docs/workspace-impeccable-exceptions.md
## 15 workspaces-config
- [prose] .claude/shared/section-catalogs/README.md
- [prose] .claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md
- [prose] README.md
- [scripts] .claude/shared/background-patterns/_lib/pattern-svg.mjs
- [scripts] .claude/shared/logo-templates/_lib/text-rendering.mjs
- [scripts] .claude/workspaces/seo/satellite-network/scripts/pbn-ledger.ts
- [libs] .claude/workspaces/seo/satellite-network/lib/origin.ts
- [test] .claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs
- [kit] .claude/schemas/agent.schema.yaml
- [kit] .claude/workspaces/website/manifest.yaml
## 16 browser-bridges
- [prose] .claude/browser-core/README.md
- [prose] integrations/hyperframes/SETUP.md
- [prose] integrations/seo-spider/docs/vps-setup.md
- [scripts] .claude/browser-core/scripts/browser-core.mjs
- [scripts] integrations/lens/commands/doctor.ts
- [scripts] integrations/verify.ts
- [test] .claude/browser-core/tests/README.md
- [test] .claude/browser-core/tests/unit/prefix.test.mjs
- [test] integrations/tests/seo-spider.test.ts
- [kit] .claude/browser-core/package.json
## 17 issue-lifecycle
- [scripts] issues/.scripts/audit-reference-index-drift.ts
- [scripts] issues/.scripts/auto-commit-if-dirty.ts
- [scripts] issues/.scripts/classify-merged-issue-roots.ts
- [scripts] issues/.scripts/create-worktree.ts
- [scripts] issues/.scripts/lifecycle.ts
- [scripts] issues/.scripts/merge-branch.ts
- [scripts] issues/.scripts/prune-worktree.ts
- [scripts] issues/.scripts/resolve-worktree.ts

## Per-file dispositions

Review executed 2026-07-05 by four parallel reviewer agents against `.claude/docs/quality-standards.md`, after the draw above was persisted. Verdicts: CONFORMING / MINOR (one-line cosmetic) / SUBSTANTIVE (needs its own change). **Fix policy applied: log-only.** Every candidate one-liner sits on or adjacent to a frozen surface (leaf 03's byte-frozen test files, leaf 05's template placeholder freeze, scanner-parsed subroutine tables) or is stylistic churn in code owned by another leaf's freeze map; under this leaf's lowest-net-complexity posture all findings are ledgered, none silently fixed.

### Scopes 01–04, 17 (46 files)

- blueprint-resolution.ts MINOR (redundant `String(name || '')` guards); engine.ts CONFORMING; rules/library-injection.ts SUBSTANTIVE (dead `skillName || ''` fallbacks after narrowing; empty catch mislabels read errors as "missing"); rules/phase-sequence.ts CONFORMING; frontmatter-utils.ts MINOR (redundant `String(text)`); handoff-resolver.ts SUBSTANTIVE (`--state` parsed/advertised but never read; `--prior-log` collected into nothing); hook-state-tracking.ts MINOR (copied JSDoc); pack-registry.ts, run-manifest-validator.ts CONFORMING; verify-deliverables.ts SUBSTANTIVE (hand-rolled parseSimpleYaml duplicates js-yaml boundary with divergent semantics; dead truthiness guards).
- posttool-core.ts MINOR (`||` where `??` meant; near-duplicated catch blocks); posttool-task.ts MINOR (uncommented `as number`; one-line wrapper); pretool-skill.ts SUBSTANTIVE (lazy `require(...)` returns `any`, unchecked calls); scan-skill-shape.ts MINOR (uncommented concat trick and `'size' as FindingKind`); types/index.ts SUBSTANTIVE (camelCase state types contradict persisted snake_case shape); validate-batch.ts SUBSTANTIVE (dead exported calculateContextBudget with wrong doc); validate-mode-source.ts CONFORMING; validate-phase-sequence.ts SUBSTANTIVE*; validate-skill-deps.ts SUBSTANTIVE*; validate-yaml-frontmatter.ts SUBSTANTIVE* — (*) these three are the js-yaml silent-fallback family ALREADY LEDGERED by leaf 02 (`artifacts/deferred-findings.md` item 4); counted ledger-known, not net-new.
- _concurrent-writer-helper.ts SUBSTANTIVE (untyped mutation, `|| 'unknown'` argv fallback); scan-mojibake.ts SUBSTANTIVE (11 of 16 SUSPICIOUS_PATTERNS provably dead/subsumed); test-browser-recipe-schema.ts SUBSTANTIVE (tautological byte-equivalence test compares helper to its own copy); test-engine-v2-smoke.ts CONFORMING; test-handoff-schema-blueprint-variant.ts MINOR (mojibake bytes in doc comment/test names — evades scan-mojibake, cross-evidence for the dead-pattern finding); test-library-injection.ts SUBSTANTIVE (`any` helpers; body-identical duplicate tests at 239/251); test-parallel-execution-mandate.ts CONFORMING; test-producer-consumer-bindings.ts SUBSTANTIVE (tests 1 and 3 identical); test-shared-promotion-automation.ts SUBSTANTIVE (`any`-typed handoff params); test-workspace-state-scoping.ts MINOR (indentation).
- check-merge-recipe-coverage.ts CONFORMING; classify-merge-for-docs-review.ts MINOR (`||` vs `??` ×2); contracts-verify.ts SUBSTANTIVE (local normalizeReportPath silently diverges from shared-utils normalizeRepoPath in a module already importing shared-utils); generate-skill-deps.ts MINOR (provenance parenthetical in comment; `||` defaults); git-executor.ts SUBSTANTIVE (silent fallback: deliverable-path scoping quietly commits all eligible files when no scoped file matches; unjustified mode assertions); pull-init-issues-payload.ts, shared-utils.ts CONFORMING; test-satellite-network-blueprint.ts SUBSTANTIVE (parseRegistryRows re-inlines the REGISTRY_HEADER_LINE literal; assertResult asserts nothing at ~25 sites).
- audit-reference-index-drift.ts CONFORMING; auto-commit-if-dirty.ts SUBSTANTIVE (parsePorcelainPaths near-verbatim duplicate of prune-worktree's porcelainPaths, unledgered); classify-merged-issue-roots.ts SUBSTANTIVE (worktreeSlugs re-implements exported parseWorktreePorcelain/parseWorktreeList); create-worktree.ts SUBSTANTIVE (local parseWorktrees duplicates lifecycle.ts export it already imports from); lifecycle.ts CONFORMING; merge-branch.ts MINOR (split child_process imports); prune-worktree.ts SUBSTANTIVE (mirror of the auto-commit duplicate); resolve-worktree.ts MINOR (arg validation after side-effecting calls).

### Scopes 05–08 (40 files)

- _principles-arch CONFORMING; _principles-write MINOR (heading case mix); _template/SKILL.md SUBSTANTIVE (frontmatter workspace enum contradicts Output section's list; neither covers live values admin/seo); a11y-utilities.ts SUBSTANTIVE (announce() priority applied only at region creation — later 'assertive' calls silently reuse 'polite' region, contradicting JSDoc); css-base-reset.ts MINOR (flag-switch wrapper); section-shape-contract.ts CONFORMING; atomic-write/index.ts MINOR (blind `as T` read asymmetric with schema-validated writes); _template/subroutines/_example.md MINOR (doubled backslash in return format); cf-transport.test.ts, em-dash.yaml CONFORMING.
- admin-activate-workspace, admin-pbn-resume SKILL.md CONFORMING; meta-update-skill-subroutines/SKILL.md SUBSTANTIVE (corrupted subroutine-table cells: empty use-when, mid-word truncation, example values as inputs — in the very skill that enforces the table contract); run-reconcile.ts MINOR; run-delete-worker.ts MINOR (unread `CfResponse.success`); force-reset.ts SUBSTANTIVE (floating `.then(...)` CLI promise, `includes(phase as never)`); admin-bootstrap-operator-ds-core.ts MINOR (duplicate version-regex extraction); writer/subroutine-file.md MINOR ("7 required sections" vs six enumerated); pre-gate-core.test.ts MINOR; tear-down-report.schema.json CONFORMING.
- arch-create-analytics-config/SKILL.md MINOR (truncated table cells, stray fragments); fabrication.md MINOR (step-order inversion); cast-pbn-status-report/SKILL.md CONFORMING; verify-analytics-apply.js MINOR (missing --deliverable-dir falls back to '.'); run-dry-run.ts CONFORMING; run-per-network.ts SUBSTANTIVE (`log_path` declared required output but guard silently skips writing); consent-patterns.md MINOR (US-only example contradicts `none` mode's own use-when); preflight.md and fixtures CONFORMING.
- design-bootstrap-image-slots/SKILL.md CONFORMING; design-create-compositions/SKILL.md SUBSTANTIVE (routing-surface subroutine table truncated mid-word, garbled key-outputs); design-pick-from-pool/SKILL.md CONFORMING; emit-helper-prompt.mjs, verify-canonical-section-coherence-fixtures.js CONFORMING; stable-sort.mjs MINOR (name/content mismatch — comparator only); build-image-model.mjs, regenerate-layout-only, layout-variance test, pattern-tokens-template.yaml CONFORMING.
- Reviewer cross-cutting note: the three corrupted/truncated subroutine tables (meta-update-skill-subroutines, design-create-compositions, arch-create-analytics-config) share one root cause — the subroutine-table generator truncates cell text mid-word; one generator fix likely clears all three. Leaf 07 had already ledgered the truncation class as "scanner-parsed table, frozen".

### Scopes 09–12 (40 files)

- dev-build-astro/SKILL.md MINOR (expired migration wording — leaf-09-ledgered class; truncated table cells); analytics-id-rules.js, verify-consent-lifecycle.js, verify-sitemap.js CONFORMING; astro-syntax-quickref.md SUBSTANTIVE (invalid syntax in a syntax reference: HTML comment inside `<Image/>`, React `key={index}`, "(Astro 5.x)" label on legacy `post.render()`) — same stale-Astro-5 class leaf 09 ledgered; project-setup-checks.js SUBSTANTIVE (silent catches success-shape unreadable component map) — LEDGERED by leaf 09 (`deferred-ledger.md` names project-setup-checks.js:19,46,79,94); batch/targeted subroutines, fixture, kit template CONFORMING.
- dev-anonymize-dom/SKILL.md CONFORMING; dev-cf-workers-deploy/SKILL.md MINOR (dense contract paragraph); monkey-indexer docs, emit-failure.ts CONFORMING; deploy-core.ts SUBSTANTIVE (liveness halt by message-prefix, swallowed retries, dead unreachable throw) — LEDGERED by leaf 10 (ledger item 3); run-index-urls.ts MINOR; atomic-ledger.ts SUBSTANTIVE (bare `Error("LEDGER_LOCK_TIMEOUT")` bypasses the AnonymizerHaltError failure-artifact path) — net-new; whole-skill-default.md, test, schema CONFORMING.
- test-audit-backlink-portfolio/SKILL.md CONFORMING; test-audit-pbn-network/SKILL.md MINOR (dispatch rule stated twice); test-verify/SKILL.md SUBSTANTIVE (7 of 12 subroutine-table rows have empty purpose/use-when/output cells — dispatch contract without its selection surface); run-ahrefs.ts SUBSTANTIVE (`string | undefined` interpolated unguarded → literal "undefined" in SERP queries; uncommented `!`); network-dom-structural-pairwise.ts CONFORMING; verify-proper-noun-consistency-fixtures.ts MINOR (truthiness test on string); libraries/.gitkeep MINOR (obsolete placeholder); render-coverage.md SUBSTANTIVE (declared "body + meta-presence-only" slice checks no meta presence); byte-identical.ts, spam-vendor-tokens.md CONFORMING.
- write-content/SKILL.md SUBSTANTIVE (subroutine table cites "Step 7"/"Step 8"/"Steps 5-6"/"Step Na" while Process ends at Step 5); anchor-distribution.md CONFORMING; cadence-defaults.sources.md SUBSTANTIVE (sidecar's claimed calibration sources diverge from cadence-defaults.json's actual source_urls); competitor-content-metrics.js SUBSTANTIVE (per-URL success-shaped broad catch) — LEDGERED by leaf 12 (deferred item 6); per-site-dispatch.ts SUBSTANTIVE (floating `void runPerSiteDispatch(...)` promise); verify-shape.ts CONFORMING; humanizer-seo-reconciliation.md SUBSTANTIVE (carve-outs cite numbered humanizer rules incl. 26/28; contract@2.5.1 has 11 slug-identified rules, no numbering) — extends leaf 12's ledgered version-pin desync; preflight.md, quickref.md CONFORMING; live.ts MINOR (Windows-only USERPROFILE path).

### Scopes 13–16 (40 files)

- skill-partitioning-migration.md, blueprint-call.md, domain-routing.md CONFORMING; handoff-schema.md SUBSTANTIVE (examples cite `design/design-system/tokens.md` vs canonical `design/systems/[project]/tokens.yaml` per skill-dependencies.yaml; stranded line-282 sentence — the latter LEDGERED by leaf 13); invoke-contract.md, startup.md CONFORMING; patterns.md MINOR (spawn-output examples omit `skills/` path segment ×2); spec.md, workspace-state-template.md, input-verification-prompts.md CONFORMING.
- analytics-tracking.md MINOR (dated footer stamp); browser-default.md CONFORMING; browser-pack-interception.md MINOR (issue-relative framing); browser-project-overlays.md MINOR (issue-relative framing); concepts.md, framework-overview.md, quality-standards.md, semantic-routing.md, workspace-impeccable-exceptions.md CONFORMING; llm-context.md SUBSTANTIVE (Skill Inventory lists ~30 of 67 on-disk skills) — LEDGERED by leaf 14 ("Skill Inventory trim — operator option only") and leaf 13 (routing-coverage gap); file additionally frozen no-growth/no-shrink by leaf 14.
- section-catalogs/README.md, filled-prompt.md, README.md, pattern-svg.mjs, text-rendering.mjs CONFORMING; pbn-ledger.ts MINOR (uncommented `as never`); origin.ts, press-release test, agent.schema.yaml, website/manifest.yaml CONFORMING.
- browser-core/README.md, hyperframes/SETUP.md CONFORMING; vps-setup.md MINOR ("All four should return True" inaccuracy); browser-core.mjs CONFORMING; lens/commands/doctor.ts MINOR (uncommented `!` assertions ×3); integrations/verify.ts CONFORMING; tests/README.md MINOR (stale "no test files yet"); prefix.test.mjs, seo-spider.test.ts, browser-core/package.json CONFORMING.

## Per-leaf flag verdict (>3 substantive ⇒ "sample suggests residual debt")

| Scope | Raw substantive | Already-ledgered among them | Net-new | Flag |
|-------|----------------|------------------------------|---------|------|
| 01 | 3 | 0 | 3 | no |
| 02 | 6 | 3 (js-yaml fallback family) | 3 | no |
| 03 | 6 | 0 (assertion-level debt was outside leaf 03's byte-freeze mandate by design) | 6 | **YES** |
| 04 | 3 | 0 | 3 | no |
| 05 | 2 | 0 | 2 | no |
| 06 | 2 | 0 | 2 | no |
| 07 | 1 | 1 (truncation class ledgered as frozen) | 0 | no |
| 08 | 1 | 0 (same truncation root cause, unledgered for design scope) | 1 | no |
| 09 | 2 | 2 (stale-Astro prose class + silent-catch list) | 0 | no |
| 10 | 2 | 1 (liveness-swallow) | 1 | no |
| 11 | 3 | 0 | 3 | no |
| 12 | 5 | 1 (competitor-metrics catch) | 4 | **YES** |
| 13 | 1 | ~1 (line-282 ledgered; tokens-path drift net-new) | 1 | no |
| 14 | 1 | 1 (inventory gap ledgered as operator option) | 0 | no |
| 15 | 0 | 0 | 0 | no |
| 16 | 0 | 0 | 0 | no |
| 17 | 4 | 0 (porcelain/worktree-parse duplication unledgered) | 4 | **YES** |

Flagged: scopes 03 (hooks-tests), 12 (write-skills), 17 (issue-lifecycle) — sample suggests residual debt; all flagged findings folded into `evidence/deferred-findings-ledger.md` (Groups B, D, G) as future-issue candidates.

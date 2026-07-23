# Implementation Plan

Status: Implemented — ready for independent checking; repository-wide verification retains two unrelated baseline failures recorded below.

## Inherited Intent Snapshot

- Requested change: Built-site Lens review as a first-class capability — the staging Worker injects the widget at serve time while review mode is on, a sibling command registers the `workers.dev` staging host, one review link is minted at the host root, and the full annotate→fix→redeploy→resolve loop runs as blueprint node `site-client-review` between `analytics-apply-execute` and `deployment-go-live`.
- Execution outcome sought: The operator never leaves the framework skills to run the client's real sign-off round on the built site; go-live provably ships the untouched verified `dist/` with no wrapper present.
- Why this implementation matters now: A real consumer project (`local-business-website`) hit the gap at staging; planning is approved and all design forks are closed.
- Constraints and exclusions: Mockup publish path and `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` gate unchanged; design-phase `lens-client-review` node unchanged; widget injected at serve time, never in source or `dist/`; `connectors/publish` stays mockup-only; review state never lives in a tree Workers Builds deploys from; operator-locked decisions in `planning/plan.md` bind verbatim.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approves this synthesis (`I-synth -> I-ready`), then `implement-issue` runs the stages in order.

## Implementation Scope

Five ordered stages; Stages A and B are parallel-safe foundations with no dependents between them. Every stage lands its fixtures/tests in the same change as its code (Lens fixture drift and hook fixture drift are blocking gates, not warnings).

## Non-Goals

Inherited unchanged from `planning/plan.md` Non-Goals: no mockup-path loosening, no `lens-client-review` changes, no source injection, no second Lens-owned Worker, no generalized multi-subject abstraction beyond the two-variant union, no multi-mode `publish`, no consumer-app remediation. Additional implementation-level non-goals settled in consult:

- No `set_review_mode off` (or any public disable) deploy action — the off transition is owned exclusively by confirmed `go_live`.
- No `staging_profile: lens_review` fallback — rejected even as contingency (widget exposure across the whole analytics window for no benefit).
- No serialized `subject` field in review-state files — `$schema` is the only discriminator on disk.
- No "rejected after go-live" phase-sequence fixture — `validateSlotPosition` deliberately allows explicit returns to any earlier slot; off-before-cutover is enforced by the go-live-owned Phase Contract, not by a new global sequence exception (`.claude/hooks/validation/validate-phase-sequence.ts` — `validateSlotPosition`).
- No `git status`/`git add -A` discovery of files to deploy — the review deploy stages only declared files.

## Deliverables

1. **Stage A — Integration surface (`integrations/lens/`).** `createOrFindDomain` extracted from `ensure-domain.ts` into `integrations/lens/shared.ts` (the module both commands already import; name kept — it is already accurate); `ensure-domain` re-pointed with zero-argument behavior and output contract regression-verified; new `ensure-site-domain --host <host>` command (`mode: exact`, idempotent on typed `DOMAIN_EXISTS`, guarded-write acknowledgement flags) registered in `integrations/lens/config.yaml`, `integrations/lens/index.ts`, `integrations/lens/write-commands.ts`, integration docs, and command tests. Host-root review link needs no `ensure-review-link` change: `normalizeStartUrl` already collapses a bare origin to `origin + "/"` and reuse matches on the normalized start URL (`integrations/lens/commands/ensure-review-link.ts` — `normalizeStartUrl`); add the duplicate-match fixture/typed-halt item from planning Workstream 1.
2. **Stage B — Shared state and fingerprint foundations (parallel-safe with A).**
   - Review-state union: new `$schema: "lens-site-review-state-v1"` variant carrying `project_id`, `site_host`, root `start_url`, review link, deployment proof reference, active round, round rows — and no `client_slug`/`mockup_host`. `parseReviewSession` becomes a single two-branch parse keyed off `$schema` alone; the parsed TypeScript union discriminates on the `$schema` literal — no second serialized discriminator that could disagree with it. The v1 mockup branch, `parseRound`, `parseReviewLink`, round-directory and atomic artifact helpers are untouched/shared (`.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `parseReviewSession`; `.claude/skills/dev-lens-connector/data/review-state.schema.json`). Site review state homed at `/.spec/workspaces/website/deliverables/development/<project>/site-review/`.
   - Fingerprint promotion: the canonical-JSON SHA-256 recipe over `{comment, targetType, target}` moves from `design-create-mockup/scripts/verify-refine-fixtures.ts` into `.claude/skills/_shared/libraries/annotation-fingerprint/` (established shared-code-library home, precedent `.claude/skills/_shared/libraries/meta-slice/index.js`); the mockup fixture verifier switches to the shared helper before the site producer consumes it.
3. **Stage C — Deploy review lifecycle (`dev-cf-workers-deploy`).**
   - Kit-owned injector wrapper `lens-review-worker`: HTMLRewriter, HTML responses only; non-HTML requests return `env.ASSETS.fetch(request)` directly; `widget-runtime.js` in `<head>` and `widget.js` before `</body>`, each exactly once; copied byte-equal into the consumer build root during `prep` with blocking byte-equality + wiring verification per the sitemap-finalizer/Check-26 precedent (`.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js`).
   - One new action `review_deploy` appended to the `DeployAction` union — enable/refresh only, no disable variant; repeated fix rounds are idempotent re-runs of the same action (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DeployAction`).
   - Third rendered config shape: review-on = existing static render **plus** `main` (wrapper module) and a named `assets.binding`; review-off is exactly the existing renderers' output — no passthrough wrapper variant exists.
   - Source persistence (explicit new contract, tested): `review_deploy` stages **only** the rendered `wrangler.jsonc` plus the exact `affected_files` declared by the Astro apply subroutine (reject paths outside the project root; never `git add -A`), creates a narrow commit via a new deploy-local exact-file commit primitive, pushes through the existing `pushProductionBranch` posture (halt on missing GitHub token; halt `GITHUB_PUSH_FAILED` on divergence), verifies the remote production-branch HEAD carries the expected commit **before** `triggerBuild`/`pollBuild`, then probes the deployment (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `pushProductionBranch`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runBringUp`). The commit primitive is a deliberate capability expansion beyond the current push-only boundary and lands with its own contract prose, halt codes, and tests — never as an inferred helper.
   - `deploy.yaml`: additive optional `review` block (mode, wrapper path, build/probe evidence pointers); `ProjectDeployConfig._schema_version` stays `"2.0.0"`. Compatibility law stated in the schema docs: old config remains valid with `review` absent (meaning off); the `review_deploy` action requires a complete typed review block at the boundary. The schema is `additionalProperties: false`, so the TypeScript type, `project-deploy.schema.json`, parser fixtures, and action-specific validation land in one change (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`).
   - Go-live off transition: unconfirmed/dry-run behavior preserved. After `confirm_cutover: true`, and **before** the pre-cutover snapshot write and the first `deleteDnsRecord` call, `go_live` renders the static-only config from `wranglerGoLiveConfigFromProject`, persists and pushes it, awaits that source build, structurally asserts the active config has no `main` and no assets binding, probes the staging page for widget absence, and persists `review.mode: off` evidence — only then does DNS/custom-domain mutation begin (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runGoLive`, `wranglerGoLiveConfigFromProject`). Halt if review mode is on and the off transition cannot be proven; failure evidence states whether review mode is still active.
   - `deploy-handoff.schema.json`, evidence types, run scripts, halt-code inventory, and SKILL.md dispatch extended together with `deploy-core.test.ts`.
4. **Stage D — Connector site surface + Astro proof producer (needs A + B).**
   - `connectors/register-site-host` (dispatches `ensure-site-domain --host`) and `connectors/open-site-round` (root review link + widget-aware identity round-trip: deterministic title/description/H1 slice of a known local built page compared with the served page via the shared `extractMetaSlice`, plus exactly-once presence of both injector markers — no new regex parser) (`.claude/skills/_shared/libraries/meta-slice/index.js` — `extractMetaSlice`).
   - `connectors/pull`, `connectors/resolve`, `connectors/verify-closures` made subject-neutral at the parsed-session/proof boundary; producer prose names both producers; `connectors/publish` untouched.
   - New site-side halt codes (`SITE_HOST_UNREACHABLE`, `SITE_CONTENT_NOT_SERVED`, `WIDGET_NOT_INJECTED`) appended to `connector-halt-codes.ts` in lockstep with SKILL.md prose; the review-mode-at-go-live halt lives in the deploy skill's inventory (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`).
   - Handoff schema variants extended; SKILL.md subroutine table rows added; invariant text rewritten to managed per-review-subject link cardinality.
   - `dev-build-astro` site-annotation apply/proof subroutine (dedicated leaf; `targeted/apply-change` not overloaded): normalize the pulled snapshot once, map every annotation to a route/source owner, classify into the existing five dispositions, apply bounded source edits, run the Astro build and regression gates, and **only after those gates succeed** atomically append the `applied-annotations-v1` round (Astro project as `base_file`/`page_scope` authority; source files in `touched_files`); outputs are `applied_annotations_path` and `affected_files` — the exact inputs to Lens resolve and to `review_deploy` source persistence respectively (`integrations/lens/closure-proof.ts` — `authorizeClosure`; `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`).
5. **Stage E — Blueprint node, fixture matrix, docs.**
   - `site-client-review` node (primary skill `dev-lens-connector`, `checkpoint: true`) after `analytics-apply-execute`, immediately before `deployment-go-live`; loop notation per the `4b-r ⇄ 4b-f` precedent; first pass dispatches earlier `deployment-bringup` with `review_deploy`, registers the host, opens the root round; fix rounds pull → earlier `development-page-assembly` (site-annotation leaf) → `review_deploy` with declared `affected_files` → verify refreshed site → resolve with proof → repeat until operator relays done. Phase index/table, workflow diagram, and narratives updated once, here, after all node semantics are final.
   - `## Phase Contracts` rows replace analytics→go-live with analytics→site-review and site-review→go-live, plus blocking rows with named enforcement owners: staging review mode on (deploy), site annotation proof produced (Astro producer), redeploy completed (deploy evidence), closure confirmed (Lens resolve), review-off-before-cutover (go-live).
   - Merged fixture matrix:
     - Resolver: accept fixtures for both explicit earlier-phase dispatches from the pending `site-client-review` checkpoint (`development-page-assembly` with site-annotation scope; `deployment-bringup` with `review_deploy` action) and reject fixtures for missing/contradictory phase-scope-action discriminators (`.claude/hooks/tests/test-handoff-resolver.ts`).
     - Phase sequence: node accepted in its slot; no after-go-live rejection fixture (see Non-Goals).
     - Connector: site-session parse round-trip; v1 mockup regression corpus against unmodified fixture bytes; new halt codes exercised (`verify-connector-fixtures.ts`).
     - Deploy: three config shapes rendered and compared; wrapper byte-equality pass/fail pair; HTML/non-HTML routing; exactly-once injection; negative tests — missing token, divergent remote, build failure, failed widget-absence probe, and proof that no DNS mutation occurs before the off transition completes (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).
   - Docs: artifact-shape-boundary rule in `.claude/docs/concepts.md` under Phase-Boundary Contract Coverage; `dev-lens-connector` SKILL.md purpose/invariants; `domain-routing.md` routing row; Lens integration guide; `reference-index.md` rows for every touched indexed file.

## Risks

1. **Critical — local success with stale remote source.** A locally written config or Astro edit is invisible to Workers Builds until committed and pushed. Mitigation is structural: `review_deploy` verifies the expected remote production-branch commit before triggering the build, and halts on missing token or divergence rather than reporting an unpushed edit as deployed.
2. **Critical — cutover while the widget is active.** `runGoLive` currently deletes DNS records before its config-declared deployment; the off transition must land before the deletion loop and be covered by the no-DNS-mutation-before-off-proof test.
3. **High — proof written before verification.** Manifest append is the producer's final atomic step after build/regression success; otherwise Lens can authorize closure for a broken site.
4. **High — commit-primitive scope creep.** The exact-file commit capability is new; its contract must forbid staging anything outside the declared set and the project root, with tests, or the deploy skill silently becomes a general source author.
5. **High — parser widening regression.** Any touch to the v1 branch of `parseReviewSession` risks invalidating durable client state; the v1 corpus runs against unmodified fixture bytes.
6. **Medium — schema-literal ripple.** The closed (`additionalProperties: false`) deploy schema means type, JSON Schema, fixtures, and validation must land together in Stage C, not as cleanup.
7. **Medium — blueprint churn.** Phase index/table renumbering touches many rows; done once in Stage E.
8. **Medium — toggle latency expectations.** Each review toggle is a Workers Builds build+deploy cycle (minutes); stated in the subroutine prose so nobody expects an instant switch.

## Ordered Execution Structure

1. Baseline: run the existing Lens, connector, deployer, resolver, and full framework suites before any edit.
2. Stage A and Stage B (parallel-safe; no ordering between them).
3. Stage C (deploy lifecycle; source-persistence contract written first, then wrapper, then `review_deploy`, then go-live off transition).
4. Stage D (connector surface + Astro producer; needs A's command and B's union + fingerprint helper).
5. Stage E (blueprint node, contracts, fixture matrix, docs, index reconciliation).
6. Verification ladder (see Regression Checklist).

## Review Addendum

The environment exposed no agent-spawn tool, so the mandatory QA reviewer pass was completed as a degraded self-QA against the implementation plan, all 50 changed files, the regression checklist, and the live worktree diff. That pass found and fixed four implementation-owned fixture gaps before sign-off: final local-business phase indices, Lens handoff branch-count expectations, manifest vocabulary inventory, and explicit remote/widget/review-off-before-DNS deploy tests. No unresolved implementation-owned contract defect remains. Independent checking should still scrutinize the live Cloudflare/Lens boundary because this pass used deterministic fixtures rather than external production credentials.

### Quality Self-Check

Assessed inventory: 50 files from `git status --short`, grouped as six docs/index/blueprint surfaces, six hook regression files, two shared-fingerprint/mockup files, two Astro skill surfaces, fifteen deploy skill/schema/runtime/test surfaces, eleven connector skill/schema/runtime/subroutine surfaces, and eight Lens integration/runtime/test surfaces. Tier-2 bands were TypeScript/JavaScript for executable and test files, Agent Markdown for skill/subroutine/docs/blueprint files, and structured schema/config for JSON/YAML; HTML/accessibility, CSS, Python, and Web Performance are not applicable to this diff because no corresponding consumer page, stylesheet, or Python runtime changed.

Measurement method: a temporary TypeScript-compiler AST scan mapped `git diff --unified=0` changed lines (and every line of untracked new files) to changed functions, then counted McCabe decision points, physical function lines, declared parameters, and lexical control nesting. `wc -l` measured Agent Markdown sizes; `git grep` plus the reference-index inventory checked new symbols/files; focused suites supplied execution timings. The temporary scanner and captured logs were deleted after measurement.

- AQ-COMPLEXITY-01 — high — Complexity — `parseReviewSession` measured cyclomatic complexity 16 versus the above-15 hard advisory band (manual-rule-compatible TypeScript AST count; McCabe/NIST); the smallest optional remedy is separate schema-specific parsers while retaining `$schema` as the sole discriminator.
- AQ-COMPLEXITY-02 — medium — Complexity — `parseRound` measured 15 versus the at-most-10 target and 11–15 justification band (same AST count); the additions are closed optional proof-path fields, and the smallest optional remedy is a typed field-descriptor parser if the round schema grows again.
- AQ-COMPLEXITY-03 — medium — Complexity — `ensureReviewLink` measured 11 versus the at-most-10 target after adding duplicate-match rejection (same AST count); the smallest optional remedy is a pure active-link selector if matching rules expand.
- AQ-SIGNATURE-01 — medium — Signature width — `turnReviewModeOff` has 6 parameters, while `expectedReviewCommit` and `writeSiteRoundArtifact` have 4, versus the at-most-3 advisory threshold (AST declaration count; Clean Code/ESLint convention); the smallest optional remedy is one typed context object per orchestration boundary.
- AQ-FUNCTION-01 — medium — Function size — `turnReviewModeOff` measured 83 physical lines versus 50 (AST source span; ESLint/Clean Code/Sandi Metz); the smallest optional remedy is extracting build-and-probe evidence without splitting ownership of the off-before-DNS gate.
- AQ-FUNCTION-02 — low — Function size — `runReviewDeploy`, `parseReviewSession`, and `ensureReviewLink` measured 63, 54, and 75 physical lines versus 50; the smallest optional remedies are evidence construction, variant parsing, and active-link selection helpers respectively.
- AQ-FUNCTION-03 — medium — Function size — changed test-registration callbacks measured 57–167 physical lines versus 50; these are declarative fixture matrices rather than production hot paths, and the smallest optional remedy is splitting fixture groups when their shared setup no longer improves readability.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because the repository has no configured Sonar-compatible analyzer and cyclomatic counts were not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — low — Duplication — duplicate-line density was not measured because no clone analyzer is configured; manual changed-surface review found no re-inlined single-source constant and confirmed that the fingerprint and domain helpers remove prior duplication. The smallest optional analyzer is `jscpd`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed, so no proxy MI was invented; the smallest optional analyzer is a TypeScript Halstead/MI reporter using the Visual Studio rebased formula.
- AQ-PERFORMANCE-01 — low — Execution speed — no repository timing budget exists for these paths; the 83-test deploy suite completed in 1.48 seconds, connector fixtures completed 41/41, and the changed-loop scan found no unbounded nested recomputation. The smallest optional follow-up is a declared review-deploy fixture budget.

No changed function exceeded nesting depth 4. New executable exports and files have runtime, runner, fixture, schema, subroutine, or index consumers; `writeSiteRoundArtifact` is exercised by the connector fixture. The three changed skill bodies measure 344, 249, and 192 lines (below 500), and each new subroutine measures 60 lines or fewer (below the 100-line reference/TOC trigger). `skills:scan` reports 67 compliant skills with zero failures or orphans. The advisory exceedances above were not promoted by the operator and therefore did not trigger scope-expanding refactors.

## Regression Checklist

- [x] Mockup publish path fixtures (subpath serving + `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`) unchanged and passing.
- [x] `lens-client-review` node and phase index 14 semantics unchanged; durable `lens-review-state-v1` mockup sessions parse unchanged against unmodified fixture bytes.
- [x] `ensure-domain` zero-argument behavior and output contract unchanged after helper extraction.
- [x] Widget absent from site source and `dist/`; injection only at the serving layer; review-off static config removes both `main` and the assets binding so serving returns verified asset bytes directly.
- [x] Existing `prep`/`bring_up`/`go_live` behavior for non-review projects unchanged; satellite/pitch deploy modes unaffected; unconfirmed go-live still returns planned evidence only.
- [x] `bun test integrations/tests/lens.test.ts integrations/tests/lens-closure-proof.test.ts integrations/tests/lens-verify-closures.test.ts`.
- [x] `bun run integrations:verify` and `bun run test:lens-connector`.
- [x] `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (the `./` prefix is required by Bun path resolution in this checkout).
- [ ] Focused handoff resolver/fixture tests and `bun run hooks:typecheck` pass; `bun run hooks:verify` reaches the unrelated pre-existing SubagentStart prompt-parity failure.
- [ ] `bun run framework:verify` as the final gate.

## Rollout Notes

- The commit-creation primitive and the `review_deploy` action are the two deliberate capability expansions; both carry explicit contract prose, halt codes, and tests in the same change.
- The off transition strengthens the existing go-live path for all projects (config deployment now provably precedes DNS deletion when review was ever on); confirmation and rollback contracts are not weakened.
- Doc/index reconciliation happens only after filenames and action names are stable (Stage E) to avoid double churn.

## Done Means

`implement-issue` can execute Stages A–E in order and finish with every planning acceptance criterion checkable: the built site serves at its staging host root with serve-time injection under typed `review_deploy` state, fix rounds ride declared-file commits through the existing build pipeline, closures require real applied-annotation proof, go-live proves review-off before the first DNS mutation, and the mockup loop is untouched — with the full verification ladder green.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DeployAction` three-value union and `_schema_version: "2.0.0"` literal extended in Stage C.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `wranglerConfigFromProject`/`wranglerGoLiveConfigFromProject` as off-state authority; `runGoLive` deletion-loop ordering; `runBringUp` trigger/poll pipeline.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `pushProductionBranch` autonomous non-divergent push posture and `GITHUB_PUSH_FAILED` halt.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — closed schema forcing the single-change Stage C landing.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `parseReviewSession` single-schema rejection forcing the discriminated variant.
- `.claude/skills/dev-lens-connector/data/review-state.schema.json` — hard-required mockup identity fields.
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` — halt inventory extended in lockstep with SKILL.md.
- `integrations/lens/commands/ensure-domain.ts` — private `createOrFindDomain` to extract.
- `integrations/lens/commands/ensure-review-link.ts` — `normalizeStartUrl` host-root behavior needing no change.
- `integrations/lens/closure-proof.ts` — `authorizeClosure` manifest gate pinning proof-append-last ordering.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — affected-files-only shape of the generic leaf; why a dedicated producer is required.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js` — byte-equality/wiring precedent for the kit wrapper.
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` — `annotationFingerprint` recipe promoted in Stage B.
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `extractMetaSlice` reused for the identity round-trip; placement precedent for the fingerprint helper.
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateSlotPosition` allows earlier returns globally; grounds the fixture-scope decision.
- `.claude/hooks/tests/test-handoff-resolver.ts` — existing earlier-phase dispatch fixture precedent extended in Stage E.
- `.claude/workspaces/website/blueprints/local-business-website.md` — node slot, loop notation precedent, `## Phase Contracts` table.
- `.claude/docs/concepts.md` — Phase-Boundary Contract Coverage home for the meta-pattern rule.
- `integrations/lens/config.yaml`, `integrations/lens/write-commands.ts`, `integrations/lens/index.ts` — command registration inventories for `ensure-site-domain`.

## Doc/Code Tensions

1. **Deploy SKILL.md operator-push prose vs autonomous push primitive (implementation planning pass):** the skill prose pauses after `prep` for an operator repository push while `pushProductionBranch` pushes a non-divergent HEAD autonomously during bring-up. Resolved for this issue: pushing is already deploy-owned; commit *creation* is genuinely new and lands as an explicit contracted primitive, and the SKILL.md source-persistence prose must state both.
2. **`runGoLive` deletes DNS before its config-declared deployment (implementation planning pass, confirmed live):** the review-off transition is inserted before the deletion loop; this is the mechanism behind planning's off-before-first-mutation acceptance row.
3. **Planning's deferred fixture matrix wording implied an after-go-live rejection fixture; `validateSlotPosition` permits explicit earlier returns globally (confirmed live this pass).** Resolved: enforcement moves to the go-live-owned Phase Contract row; no new global sequence exception.
4. Inherited planning tensions 1–11 in `planning/plan.md` remain resolved as recorded there; none re-opened during implementation grounding.
5. **Bun hidden-path test resolution (implementation pass):** the plan's deploy test path without a leading `./` is not discovered in this Windows checkout; `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` is the equivalent command and passes 83/83.
6. **Repository verification baseline (implementation pass):** `hooks:verify` and therefore `framework:verify` stop at the pre-existing `SubagentStart Library Discovery Tests` prompt-instruction parity failure, which reproduced before this issue and is outside every changed surface. `contracts:verify` independently reaches only the pre-existing `.claude/workspaces/seo/blueprints/satellite-network.md` unknown `per-site-audit` phase; all new local-business Phase Contract rows pass validation.

## Addendum Log

- 2026-07-23: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-24: Claude independent implementation position (five-stage ordering, typed surfaces, fixture matrix).
- 2026-07-24: Codex independent implementation position (contract-first order, `review_deploy` lifecycle, source-persistence boundary, go-live off-before-mutation).
- 2026-07-24: Both rebuttal addendums completed (one round).
- 2026-07-24: Implementation synthesis — plan rewritten as the execution contract: Codex's `review_deploy` + go-live-owned off transition + proof-append-last + `$schema`-only discriminator + fixture-scope correction adopted; Claude's five-stage A/B-parallel skeleton, no-bump `"2.0.0"` schema position, and fixture specificity adopted; source persistence resolved as an explicit deploy-owned exact-file commit primitive with remote-commit verification before build trigger. Awaiting operator approval.
- 2026-07-24: Implementation completed with degraded self-QA (no agent-spawn tool available); implementation-owned fixture drift was repaired, focused suites pass, and unrelated repository baseline failures remain recorded for independent checking.

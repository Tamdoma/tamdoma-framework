# Position

Codex's implementation position is to land this issue as a dependency-first sequence with the smallest possible contract surface at each step. The implementation should not start by building the pitch blueprint; it should first make the framework capable of representing Hyperframes as a `cli-shellout` integration while preserving the existing HTTP-runner integrations, because `loadRegistry()` and `verify.ts` currently assume every integration has an `index.ts` and runner commands under a flat `integrations/<slug>/` root (`.claude/docs/architecture.md`).

I recommend one implementation branch and multiple reviewable commits, not several independent feature branches. The work is too cross-cutting for fully independent PRs: integration docs, `.claude/docs/reference-index.md`, `framework:verify`, the pitch workspace, shared-library promotion, and deploy-skill widening all need to agree before review can prove the issue is whole. The commits should still be sliced so a reviewer can inspect each contract boundary separately.

The implementation should keep the planning decision's flat integration roots and explicit `kind` discriminator. There should be no checked-in temporary default for missing `kind`; migrate `lens` and `seo-spider` configs in the same atomic integration-runtime commit and make missing `kind` fail immediately. The user's no-fallback constraint and the planning synthesis both point toward an explicit final contract, and the current repo can reach that state without needing a compatibility bridge.

The blueprint should sequence independent skills at the phase level, not through nested skill calls from `dev-create-pitch`, because blueprint phases own ordered skill execution and non-empty `subroutines:` arrays are the controller's exact target list (`.claude/workflow/skill-shape-contract.md`). `dev-create-pitch` should build the deploy handoff and artifacts; the blueprint's deploy phase should invoke `dev-cf-pages-deploy`.

I did not read `implementation/claude.md` for this pass.

# Recommended Direction

Use this implementation order:

1. **Package identity preflight.** Before editing runtime code, verify the upstream Hyperframes npm package name, binary name, required Node version, and install command. Use an automated package probe (`npm view` or equivalent) plus one manual check against the upstream `heygen-com/hyperframes` source. Record only the verified package/binary/version in `integrations/hyperframes/config.yaml`, `SETUP.md`, and `package.json`; do not guess.

2. **Integration runtime commit.** Update `integrations/_internal/types.ts`, `config.ts`, `registry.ts`, `verify.ts`, and tests as one atomic contract change. Add `kind: http-runner` to `integrations/lens/config.yaml` and `integrations/seo-spider/config.yaml` in the same commit. Add `kind: cli-shellout` support for `integrations/hyperframes/` without giving CLI integrations fake runner modules. The architecture doc currently describes direct-child auto-discovery and module validation, so this commit is the load-bearing contract migration (`.claude/docs/architecture.md`).

3. **Move only true HTTP-runner internals.** Move `profile.ts` and `session.ts` to `integrations/_internal/http-runner/` and rewrite imports. Keep `errors.ts` at `_internal/` because `_runner.ts` and app-specific HTTP helpers both use it. Keep `ssh.ts` at `_internal/` for now because it is not the HTTP session/profile layer; moving it into `http-runner/` would mislabel it. Create `_internal/cli-shellout/` only if the implementation produces a real CLI helper; an empty folder is not useful.

4. **Integration docs and Hyperframes bridge.** Split `integrations/docs/README.md` into an overview plus `http-runner.md` and `cli-shellout.md`. Add `integrations/hyperframes/README.md`, `SETUP.md`, `secret-env.md`, and `config.yaml`. Keep the CLI-shellout contract narrow: pinned package, binary, setup requirements, secret-env contract, and no `index.ts` or `commands/`.

5. **Shared-library promotion.** Move the Wiebe methodology and humanizer contract after the integration foundation but before pitch skills consume them. Update the legacy-full library references and the backlink portfolio validation fixtures in the same commit, because framework skills rely on library injection through their skill contracts and `context_loading` surfaces (`.claude/docs/llm-context.md`).

6. **Generalize `dev-cf-pages-deploy`.** Add required `deploy_mode` as an enum input with variants. The input-manifest contract supports conditional requirements through `variants`, so `deploy_mode: satellite | pitch` should be a manifest-level discriminator, not a hidden default (`.claude/workflow/orchestrator/input-manifest.md`). Migrate `.claude/workspaces/seo/blueprints/satellite-network.md` and any handoff fixture/test helpers in the same commit. The live `phase-input-map.json` is evidence that satellite phases already have a parallel phase-input surface, but the implementation should verify whether the orchestrator actually consumes that map before relying on it.

7. **Pitch workspace and skills.** Add `.claude/workspaces/pitch/manifest.yaml`, `blueprints/client-pitch-presentation.md`, `dev-create-pitch`, and `write-draft-pitch-copy`. Keep `dev-create-pitch/SKILL.md` as an overview and dispatch surface; put phase-specific procedures in `subroutines/<partition>/<name>.md`, because per-target procedure belongs in subroutines (`.claude/workflow/skill-shape-contract.md`). The new skill names fit the verb-first skill naming rule (`.claude/docs/naming-convention.md`).

8. **Browser policy and framework docs.** Add the Hyperframes browser exception in `.claude/docs/browser-default.md` without writing forbidden browser-driver literals into skill code. Only add a scanner allowlist if `framework:verify` proves one is needed; if it ships, ship a narrow test with it. Update `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, and `.claude/docs/reference-index.md` in the same pass as the files they describe.

9. **Dogfood and final verification.** Run the full verification ladder after all workstreams, then run the Tamdoma audit-pitch dogfood in subdomain mode with genre `audit`. The first run proves the happy path; a repeated run and one simulated render failure prove atomic overwrite and staging quarantine.

# Risks

**Integration registry overreach.** The easiest bad patch is to make `cli-shellout` pass by registering fake `commands` or fake `index.ts` modules. That would preserve tests while lying about the shape. The registry should branch on config `kind` before module import and only validate module shape for `http-runner`.

**Mid-migration permissiveness.** A temporary missing-`kind` default would make implementation easier but weakens the final invariant and conflicts with the user's no-fallback instruction. Since `lens` and `seo-spider` can be migrated in the same edit, the implementation should keep missing `kind` as an error.

**Deploy-skill variant drift.** `dev-cf-pages-deploy` has a mature script/test surface around satellite-network handoffs. Adding pitch mode should not fork the whole deployer. The common Cloudflare project, deploy, domain, liveness, redaction, and atomic-write machinery should stay shared; mode-specific code should live at the input-contract and preflight/path-selection layers.

**Blueprint vs. skill recursion.** If `dev-create-pitch` calls `write-draft-pitch-copy` or `dev-cf-pages-deploy` internally, it bypasses phase governance and audit visibility. The blueprint must own those skill-to-skill transitions (`.claude/workflow/skill-shape-contract.md`).

**Shared-library move fallout.** The humanizer verifier currently hardcodes `kit/humanizer-contract/rules`; moving the kit without updating `scripts/verify-validation-fixtures.py` will break the fixture suite. The landing-copy skill also has legacy-full library references that must be updated together.

**Scanner surprise.** The default-browser-policy scanner skips docs but scans skills, hooks, workflow files, skill scripts, browser-pack manifests, and MCP config (`.claude/docs/browser-default.md`). Hyperframes prose in skill files should avoid raw browser-driver terms; otherwise this issue grows a hook allowlist requirement.

**Reference-index drift.** This issue adds and moves many framework files. `.claude/docs/reference-index.md` is mandatory grounding for later Tamdoma framework issue work, so every added or moved framework surface must be indexed before implementation is considered complete.

# Simpler Alternative

The simpler safe alternative is a two-stage implementation branch:

1. Land only the prerequisite framework contract changes: integration discriminator, integration docs, Hyperframes bridge, shared-library promotion, deploy-mode generalization, browser exception, docs/index updates, and regression tests.
2. Then land the pitch workspace, pitch blueprint, pitch skills, and dogfood.

This keeps the review mental model clean while still avoiding long-lived branches. I prefer this over splitting into many PRs because the second stage depends tightly on the first, and because the framework docs/reference index need to stay coherent with the final filesystem.

# Checklist

## Preflight

- [ ] Verify Hyperframes package name, binary name, Node requirement, install command, and current pinned version from upstream/package registry before editing `package.json`.
- [ ] Record the verified package identity in `integrations/hyperframes/config.yaml` and `SETUP.md`; no placeholder package names remain.
- [ ] Confirm the active issue root is `I-draft-hyperframes-pitch-integration/` in both worktree and main checkout before further phase transitions.

## Integration Runtime

- [ ] Add `kind: 'http-runner' | 'cli-shellout'` as a discriminated union in `integrations/_internal/types.ts`.
- [ ] Rewrite `validateIntegrationConfig` to require explicit `kind` and branch per shape.
- [ ] Rewrite `loadRegistry` to load `config.yaml` first, import `index.ts` only for `http-runner`, and register CLI-shellout integrations without fake commands.
- [ ] Rewrite `integrations/verify.ts` to check HTTP-runner and CLI-shellout required files separately.
- [ ] Migrate `integrations/lens/config.yaml` and `integrations/seo-spider/config.yaml` to `kind: http-runner`.
- [ ] Add `integrations/hyperframes/config.yaml` with `kind: cli-shellout`.
- [ ] Move `profile.ts` and `session.ts` under `_internal/http-runner/`; rewrite every import.
- [ ] Leave `errors.ts` and `ssh.ts` at `_internal/` unless implementation evidence proves a narrower owner.
- [ ] Add/update `integrations/tests` coverage for both shapes and missing-`kind` rejection.
- [ ] Run `bun run integrations:verify` and `bun test integrations/tests`.

## Integration Docs

- [ ] Rewrite `integrations/docs/README.md` as a shape overview.
- [ ] Add `integrations/docs/http-runner.md`.
- [ ] Add `integrations/docs/cli-shellout.md`.
- [ ] Update `integrations/docs/add-integration.md` with separate add-checklists.
- [ ] Add `integrations/hyperframes/README.md`, `SETUP.md`, and `secret-env.md`.

## Shared Libraries

- [ ] Move `write-draft-landing-copy/libraries/joanna-wiebe-methodology.md` to `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`.
- [ ] Move `test-audit-backlink-portfolio/kit/humanizer-contract/` to `.claude/skills/_shared/libraries/humanizer-contract/`.
- [ ] Update all landing-copy and backlink-portfolio references, including fixture verification scripts.
- [ ] Run the backlink portfolio validation fixture suite and confirm landing-copy legacy-full loading still resolves the shared Wiebe library.

## Deploy Skill

- [ ] Add required `deploy_mode` enum input to `dev-cf-pages-deploy`.
- [ ] Add manifest `variants` for satellite and pitch required inputs.
- [ ] Extend deploy contracts and tests without forking shared Cloudflare mutation/redaction/liveness primitives.
- [ ] Migrate satellite-network deploy call sites and fixtures to pass `deploy_mode: satellite` explicitly.
- [ ] Add pitch-mode preflight/path-selection and handoff tests.
- [ ] Run `bun test .claude/skills/dev-cf-pages-deploy/test`, `bun run test:cast-pbn-status-report`, `bun run test:audit-pbn-network`, and `bun run test:satellite-network-blueprint`.

## Pitch Workspace And Skills

- [ ] Add `.claude/workspaces/pitch/manifest.yaml`.
- [ ] Add `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` with phase-level sequencing for outline, pitch copy, narration, render/assembly, and deploy.
- [ ] Add pitch schemas/config under `.claude/workspaces/pitch/`.
- [ ] Add `.claude/skills/write-draft-pitch-copy/` using the shared Wiebe methodology.
- [ ] Add `.claude/skills/dev-create-pitch/` with subroutine catalog, local-planning block, and leaf subroutines.
- [ ] Ensure `dev-create-pitch` does not spawn `write-draft-pitch-copy` or `dev-cf-pages-deploy`.
- [ ] Verify both new skills with `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>`.

## Docs, Browser Policy, And Final Verification

- [ ] Add the Hyperframes documented exception block to `.claude/docs/browser-default.md`.
- [ ] Run `bun run framework:verify`.
- [ ] Add a scanner allowlist and hook test only if the verifier proves one is required.
- [ ] Update `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/reference-index.md`.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run integrations:verify`, `bun test integrations/tests`, and `bun run framework:verify`.
- [ ] Dogfood the audit genre in subdomain mode, then re-run it and simulate a render failure to prove overwrite and quarantine behavior.

## Rebuttal Addendum

Claude's independent position is strong on three implementation details Codex should adopt: the `integrations/docs/app-api-contract.md` verifier hardcode must be handled explicitly, `integrations/_internal/ssh.ts` should remain top-level unless an implementation audit proves it is HTTP-runner-only, and the deploy-mode migration should first verify whether blueprint phase `inputs:` are honored by the orchestrator before assuming the YAML edit is sufficient. Those are grounded in live repo surfaces: `integrations/verify.ts` currently requires `app-api-contract.md`; `ssh.ts` is a generic SSH helper rather than the HTTP session/profile exchange layer; and the current satellite-network blueprint does not yet show an `inputs:` phase field, even though input manifests are the correct contract surface for required handoff inputs (`.claude/workflow/orchestrator/input-manifest.md`).

I disagree with Claude's two-step parser-bridge commit inside PR 1. A temporary default from missing `kind` to `http-runner` is still fallback behavior, even if it exists only inside one PR. The final planning decision says every checked-in config should declare `kind` explicitly and that missing `kind` should fail validation. The live repo has only two existing integration configs, `lens` and `seo-spider`, so the implementation can edit both configs in the same atomic runtime commit that changes `validateIntegrationConfig`, `loadRegistry`, and `verify.ts`. There is no real migration pressure that requires accepting an illegal intermediate contract. The safer commit shape is: update the union type, migrate both existing configs, branch the validator/registry/verifier on explicit `kind`, add the CLI-shellout fixture/config, and make missing `kind` fail in the same commit.

Claude's bisectability argument is directionally good, but it optimizes for commit-history neatness over invariant clarity. If we want a cleaner diff, the split should be along no-behavior-change boundaries: first move `profile.ts` and `session.ts` with import rewrites and passing tests, then land the explicit-kind runtime migration. That keeps every checked commit honest. A commit that accepts omitted `kind` teaches the codebase a rule we already know we do not want.

I also disagree with making PR 1, PR 2, and PR 3 independently mergeable product states. The issue workflow is already running in one active issue worktree, and the implementation plan's job is to produce one execution contract for the issue, not to design a release train. Claude is right that reviewers need separate risk surfaces, but that can be achieved with commits or stacked review slices inside one branch. Three independently mergeable PRs increase reference-index drift and create awkward half-landed framework states: the framework could support Hyperframes as an integration but have no pitch consumer, or the deploy skill could expose pitch mode before the pitch workspace exists. The framework's own model is phase sequencing through one blueprint and deterministic verification at the end of the workflow, so the implementation should preserve that shape unless the user explicitly asks for separate release PRs (`.claude/docs/llm-context.md`).

I accept Claude's point about `app-api-contract.md` but would narrow the action. Retiring it may be correct if `http-runner.md` fully absorbs the agent API contract, but the implementation should first read the existing doc. If it contains app-side API obligations that remain useful outside the runner machinery, keep it and link it from `http-runner.md` instead of deleting it. The only hard requirement is that `integrations/verify.ts` match the final docs model and that the docs do not duplicate conflicting contracts.

Claude's fallback section should not enter the synthesized execution plan as written. It names broad escape hatches that weaken already-approved planning decisions: deferring the `_internal/` split, shelling out directly to Wrangler instead of using `dev-cf-pages-deploy`, or absorbing `write-draft-pitch-copy` back into `dev-create-pitch`. Those are not implementation simplifications; they reopen planning forks. If implementation hits a concrete blocker, the plan can record a blocked reason or ask for a targeted scope reduction. It should not pre-authorize alternate architectures that bypass the merged planning contract.

Net: adopt Claude's concrete repo findings, especially the verifier doc check and the phase-input uncertainty, but keep the execution plan stricter than Claude's migration strategy. The merged plan should specify one issue branch with reviewable commits, no parser bridge, explicit `kind` from the first committed runtime migration, no broad fallback architecture, and a full verification ladder before the issue advances.

### Rebuttal of Claude's Rebuttal-of-Rebuttal

Claude's second-order addendum now converges on the material Codex positions: one implementation branch, no parser bridge, a two-commit Workstream E shape split at a no-behavior-change file move boundary, read-first handling for `app-api-contract.md`, top-level `ssh.ts`, no architecture-reopening fallback section, and inline implementation-level deferrals only. Codex accepts that merged shape. The two-commit Workstream E sequence is the best version of the migration because it gives reviewers a mechanical import-rewrite commit before the actual discriminated-union contract change, while keeping missing `kind` illegal from the first commit that knows about `kind`. That matches the repo's current integration auto-discovery contract and the planned branch-by-kind registry rewrite (`.claude/docs/architecture.md`).

The only wording I would tighten is Claude's phrase "falls back to a blueprint-phase `inputs:` block." In the synthesized plan, this should not read like fallback behavior. It should read as ordered fact-finding: first inspect whether the existing satellite `phase-input-map.json` is an orchestrator-consumed phase-input surface; if it is, use it. If it is not, add the smallest durable orchestrator-supported phase input surface, including the manifest/schema/runtime/test updates needed for `deploy_mode: satellite` to be explicit. The input-manifest contract defines skill handoff inputs and variants, but it does not by itself prove where blueprint phases inject those inputs (`.claude/workflow/orchestrator/input-manifest.md`). So Workstream F must name both halves: the data surface and the code path that carries it into `handoff.inputs`.

I also agree with Claude's correction on implementation-level deferrals. "Do not create `_internal/cli-shellout/` if no real helper exists" is not a planning escape hatch; it is YAGNI applied inside the accepted hybrid. The locked architecture is the explicit `kind` split and per-shape ownership when ownership is real, not an empty folder for its own sake. Likewise, blueprint-level sequencing remains locked: `dev-create-pitch` should not call sibling skills or deploy internally, because exact selected targets belong in blueprint `subroutines:` or in the skill's bounded local planning surface, not in hidden nested dispatch (`.claude/workflow/skill-shape-contract.md`).

Net after the deeper round: there is no remaining fork that needs user arbitration. The implementation synthesis should write `implementation/plan.md` with Claude's second-order concessions plus the tightened Workstream F wording above: one branch, Workstream E split into a pure file-move commit and an explicit-kind runtime commit, `app-api-contract.md` read-before-decision, no parser bridge, no broad fallback architecture, and verification tied to each workstream before final dogfood.

## Addendum Log

- 2026-05-12: File scaffolded during issue creation; awaits implementation drafting.
- 2026-05-12: Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live integration/deploy/blueprint surfaces. Recommendation: one branch with reviewable prerequisite-first commits, no checked-in missing-`kind` default, registry branching by explicit integration kind, and blueprint-level sequencing for peer skills.
- 2026-05-12: Codex implementation rebuttal written against Claude's independent implementation position. Accepted Claude's repo-specific findings on `app-api-contract.md`, `_internal/ssh.ts`, and phase-level deploy inputs; rejected the temporary parser bridge, broad fallback architecture, and independently mergeable three-PR shape.
- 2026-05-12: Codex implementation rebuttal-of-rebuttal written against Claude's second-order addendum. Accepted the converged plan shape: one branch, no parser bridge, Workstream E split into pure file move then explicit-kind runtime migration, read-first `app-api-contract.md`, no architecture-reopening fallback section, and inline implementation-level deferrals only. Tightened Workstream F wording so phase-input handling is ordered fact-finding plus a durable explicit-input surface, not fallback behavior.

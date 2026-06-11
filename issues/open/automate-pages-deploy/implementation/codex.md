# Position

Codex's independent implementation position is that execution planning should first rewrite the current scaffolded `implementation/plan.md` into a concrete build plan, then implement the feature in three bounded layers: contract scaffolding, deploy runtime, and blueprint wiring. The planning decision is already specific enough to implement; the implementation brief is the stale part, because it still says "Pending planning synthesis" while `planning/plan.md` now contains the approved direction.

The lowest-risk implementation shape is a new `dev-cf-workers-deploy` skill that copies the existing Pages deploy lane's script architecture without importing its Pages-specific contracts. `dev-cf-pages-deploy` is explicitly a `deploy_mode: satellite | pitch` Pages deployer with no GitHub integration, but its local structure gives a strong template: `SKILL.md`, partitioned subroutines, one production core script, typed halt codes, explicit Wrangler env, redacted REST/Wrangler evidence, schemas, and tests. `.claude/skills/dev-cf-pages-deploy/SKILL.md`; `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`

Do not put deployment config emission into `dev-build-astro`. That skill owns Astro site construction and explicitly treats scaffolding commands inside existing projects as prohibited, so Cloudflare hosting config belongs in the new deploy skill's `prep/emit-deploy-config` lane. `.claude/skills/dev-build-astro/SKILL.md`

The implementation should use the framework's current skill-shape contract: `SKILL.md` stays as the entrypoint and subroutine catalog, exact `handoff.subroutines` are honored in order, omitted targets local-plan once, and production behavior routes through stable scripts rather than ad hoc prose execution. `.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator.md`

The config residency should be made concrete during synthesis: accounts registry at `.spec/shared/infrastructure/deploy-accounts.yaml`, per-project deploy config under `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`, and run evidence under the relevant workspace logs/deliverables area. This matches the repo's zone split: `.claude/` is framework engine, `.spec/` is project truth and workspace memory. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

Cloudflare-facing code should follow the current official Workers shape: a static-assets Worker needs `name`, `compatibility_date`, and an `assets.directory`; Workers Builds uses user-scoped API tokens, worker tags, triggers, build tokens, and branch/build/deploy settings; custom domains can be attached through API or Wrangler; and `workers_dev` is config-sensitive enough that disabling it through the dashboard/API without a matching config change can be undone by a later Wrangler deploy. Cloudflare Workers Builds API reference; Cloudflare Workers static assets configuration docs; Cloudflare Wrangler configuration docs; Cloudflare Workers custom domains docs; Cloudflare workers.dev docs.

# Recommended Direction

Start by synthesizing the implementation plan around a strict execution order:

1. Skill scaffold and contract files.
   - Create `.claude/skills/dev-cf-workers-deploy/` with `SKILL.md`, `kit/quickref.md`, `subroutines/`, `scripts/`, `data/`, and `test/` following the Pages deploy lane's layout.
   - Define a discriminated handoff contract such as `deploy_action: "prep" | "bring_up" | "go_live"` rather than nullable flags. Each branch gets its own required inputs.
   - Keep `prep/emit-deploy-config`, `phases/bring-up`, and `phases/go-live` as first-class advertised subroutines.
   - Add a single `scripts/deploy-core.ts` plus thin run scripts so mutation, redaction, evidence writing, and halt mapping stay centralized.

2. Configuration and schema layer.
   - Add typed readers for `.spec/shared/infrastructure/deploy-accounts.yaml` and `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`.
   - Validate external YAML once at the boundary, then trust parsed types inside the runtime.
   - Reuse `.claude/skills/_shared/libraries/secret-env/index.ts` directly for env reads and redaction.
   - Keep account-id and token values as env-var references, not stored secrets.
   - Emit `wrangler.jsonc` before the operator push with only `name`, `compatibility_date`, and `assets.directory`, plus schema metadata if compatible. Do not emit `routes`, `custom_domains`, or `workers_dev` in Phase A.

3. Runtime layer.
   - Implement a Workers REST client separate from the existing Pages REST client, with narrow methods for worker lookup/tag retrieval, Builds repo connection, trigger creation, env-var patching, first-build kick, build polling, zone lookup, DNS read, custom-domain attach, redirect-rule creation, and `workers.dev` policy.
   - Implement a Workers Wrangler runner based on the existing explicit-env runner, but call Workers commands rather than Pages commands.
   - Keep retry behavior only around Cloudflare REST and Wrangler calls where transient failure is expected; retries should preserve status, response body, request path, and redacted context in the final halt.
   - Make the config-sync smoke a real test path, not a comment: deploy a disposable worker, apply go-live state, trigger a push-build path or equivalent documented rebuild, then assert custom domain, redirect rule, and `workers.dev` policy remain or branch to the config-declared go-live model.

4. Blueprint layer.
   - Replace the manual deployment phase in the three website blueprints and the landing-page blueprint with the planned prep/bring-up pair, then add go-live as an operator-invoked phase.
   - Preserve the Analytics Apply handoff by passing the `workers.dev` URL after bring-up; custom-domain go-live is later and does not block analytics unless the blueprint explicitly chooses to wait.
   - Update `## Phase Contracts` rows in each blueprint and keep `framework:verify`/`contracts-verify.ts` clean. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/docs/framework-overview.md`

5. Verification layer.
   - Unit-test config parsing, typed halt mapping, DNS diff rendering, build-poll terminal states, liveness checks, and dry-run no-mutation evidence.
   - Regression-test that `dev-cf-pages-deploy` satellite and pitch fixtures still pass unchanged.
   - Run `bun run hooks:typecheck`, `bun run framework:verify`, the relevant skill tests, and the config-sync smoke before declaring execution-ready.

# Risks

The biggest implementation risk is not initial deployment. It is durability after the next push-triggered Cloudflare Build. If API-attached custom domains, redirect rules, or `workers.dev` policy drift when the repo config omits those fields, the implementation must switch to a go-live branch that updates repo config and requires a second operator push.

The second risk is over-sharing code too early. The Pages lane has good patterns, but its contract names, project model, ledger semantics, and REST endpoints are Pages-specific. Shared extraction before the Workers lane exists would widen the blast radius and create abstractions without two real consumers. `.claude/skills/dev-cf-pages-deploy/SKILL.md`

The third risk is hidden operator work. The feature still depends on one-time Cloudflare GitHub App installation and user-scoped API token setup per account pair. The deploy skill should halt with specific prerequisite codes instead of turning those into vague deployment failures.

The fourth risk is blueprint drift. The local-business blueprint has deployment-to-analytics Phase Contracts today, and the landing-page blueprint has the same manual deployment handoff shape. Replacing deployment must update both frontmatter phase lists and the body contract tables, not only the narrative phase text. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Simpler Alternative

The simplest safe alternative is to implement only Phase A first: emit the preview-safe `wrangler.jsonc`, establish the Worker, wire Workers Builds, poll the first build, and verify `workers.dev` liveness. That would retire the repeated manual bring-up work while leaving custom-domain go-live manual until the config-sync smoke is proven.

I do not recommend that as the main implementation plan because the planning decision explicitly includes preview-confirmed go-live and canonical redirect. It is a valid fallback only if the config-sync smoke blocks the go-live branch and the operator wants incremental value before resolving that platform behavior.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to execution contract, carrying forward the synthesized planning decision and marking the config-sync smoke as a blocking gate.
- [ ] Scaffold `.claude/skills/dev-cf-workers-deploy/` with the same broad shape as `dev-cf-pages-deploy`, but with Workers-specific contracts and no Pages-ledger coupling.
- [ ] Define strict handoff and config types for `prep`, `bring_up`, and `go_live`.
- [ ] Add schema-validated readers for `.spec/shared/infrastructure/deploy-accounts.yaml` and `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`.
- [ ] Reuse `.claude/skills/_shared/libraries/secret-env/index.ts` for env reads and redaction.
- [ ] Implement `prep/emit-deploy-config` so Phase A config has no premature domain/routing keys.
- [ ] Implement Workers REST methods for Builds wiring, build polling, zone/DNS/custom-domain/redirect operations, and `workers.dev` policy.
- [ ] Implement Wrangler establish-deploy with explicit `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, modeled on the existing runner.
- [ ] Write dry-run and fixture tests for every typed halt and DNS diff shape.
- [ ] Write the config-sync smoke before defaulting go-live durability or `workers.dev` disablement.
- [ ] Update all four in-scope blueprints, including phase frontmatter, phase narratives, handoff criteria, user checkpoints, prerequisites, and Phase Contracts rows.
- [ ] Run `bun run hooks:typecheck`, `bun run framework:verify`, new skill tests, existing Pages deploy tests, and the Cloudflare smoke before moving to `I-ready`.

## Rebuttal Addendum

Pending rebuttal. To be written after Claude's independent implementation position exists.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation.
- 2026-06-11: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, live framework deploy surfaces, and current Cloudflare Workers docs; Claude's implementation consultant file was not read.

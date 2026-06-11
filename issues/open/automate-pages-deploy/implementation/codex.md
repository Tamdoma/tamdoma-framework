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

Claude's implementation position is directionally right and materially improves the execution plan: its file-level reuse map is sharper than my first pass and should be folded into synthesis. The strongest contribution is naming which Pages-lane surfaces are pattern-reusable, which are contract-specific, and where Workers adds a truly new surface. The live Pages deployer does have the deploy-spine shape Claude describes: `SKILL.md` advertises phase and connector/validation subroutines, production execution routes through `scripts/deploy-core.ts`, Wrangler invocations use explicit `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`, REST calls centralize retries/redaction/dry-run behavior, and halt codes are a closed per-skill contract. `.claude/skills/dev-cf-pages-deploy/SKILL.md`; `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`

I would keep three corrections in the synthesis.

First, "reuse essentially verbatim" is too strong for the implementation contract. The existing `wrangler-runner.ts` mechanics are a good template, but its default halt code, phase naming, quota-detection wording, and evidence type imports are still Pages-skill-local. The safer instruction is: preserve the runner's explicit-env/redaction/dry-run semantics, then copy or extract only after proving the imported surface has no Pages-specific type or halt-code dependency. That fits the planning decision's "no early broad extraction" rule and protects the live satellite/pitch lane. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`

Second, I agree with building the runtime before the final four-blueprint text edit, but I would not make this pure "core first." The implementation plan should lock the public contracts before deep runtime work: handoff discriminants, evidence schemas, emitted `wrangler.jsonc` shape, subroutine IDs, and blueprint phase names. Otherwise the runtime can compile against names the blueprint verifier later rejects. After those contracts are pinned, Claude's order is right: core libraries and fixture tests first, blueprint prose last. `.claude/workflow/skill-shape-contract.md`; `.claude/docs/framework-overview.md`

Third, the REST-surface section should avoid hardening endpoint placement beyond what the implementation can prove from Cloudflare's API reference. It is correct that Builds wiring is account-scoped and that DNS/redirect work is zone-owned, and Cloudflare's current Workers docs confirm API-supported Builds wiring, static-asset config, custom-domain attachment, and `workers_dev` config sensitivity. But the synthesis should phrase the go-live client as "narrow Workers/zone REST methods for DNS read, custom-domain attach, redirect rule creation, and workers.dev policy" rather than freezing a specific account-base-versus-zone-base split before coding against the exact API docs. Cloudflare Workers Builds API reference; Cloudflare Workers static assets docs; Cloudflare Wrangler configuration docs; Cloudflare Workers custom domains docs; Cloudflare workers.dev docs.

I also agree with Claude that the config-sync smoke must exercise a real fallback path, not merely record a risk. My only framing tweak is that the smoke is an implementation-phase gate that decides the durability model; it should not block Phase A bring-up work. The plan should make Phase A shippable on `workers.dev` while treating Phase B go-live durability as blocked until the custom-domain, redirect-rule, and `workers.dev` policy persistence check passes or the config-declared fallback is implemented.

On blueprint duplication, Claude's "byte-identical" instruction is useful for the shared deployment/go-live prose, but the acceptance criterion should be semantic and contract parity across all four blueprints, not literal identity of every surrounding row. The local-business, national-brand, ecommerce, and advertising-landing blueprints have different existing phase names and contract identifiers; forcing full byte identity could fight the existing blueprint vocabulary. The durable requirement is: same phase shape, same handoff semantics, same verification coverage, and `contracts-verify.ts` clean. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

Net: I would synthesize toward Claude's staged execution plan with these bounds. Use Claude's reuse map as the implementation backbone, keep my earlier "minimal new skill, no premature shared extraction, deploy skill owns config emission" constraints, and write the final `implementation/plan.md` as a contract-first plan followed by libraries, runtime, fixtures, blueprints, and smoke-gated go-live durability.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation.
- 2026-06-11: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, live framework deploy surfaces, and current Cloudflare Workers docs; Claude's implementation consultant file was not read.
- 2026-06-11: Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum, if any, was not read.

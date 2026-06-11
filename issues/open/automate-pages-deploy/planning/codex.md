# Position

Codex recommends building a new `dev-cf-workers-deploy` skill for the website and landing-page deployment lane, while extracting reusable Cloudflare deploy primitives from `dev-cf-pages-deploy` instead of stretching the existing Pages skill into a multi-platform deployer. The existing deployer is explicitly scoped to Cloudflare Pages, satellite-network sites, pitch artifacts, direct Wrangler upload, and no GitHub integration, so making it own Workers Builds would contradict its advertised purpose and its current handoff shape. `.claude/skills/dev-cf-pages-deploy/SKILL.md`

The new lane should preserve the framework's existing skill shape: blueprint phases select a skill, the orchestrator writes a handoff JSON, and the spawned skill validates inputs before mutation. `.claude/workflow/orchestrator.md` The skill should expose partitioned subroutines for bring-up, builds wiring, build polling, workers.dev liveness, DNS preview, custom-domain attach, and post-deploy evidence, using the existing plural `subroutines` dispatch contract rather than adding a bespoke runner convention. `.claude/workflow/skill-shape-contract.md`

The main shared code should become a small deployment-core library, not a second complete deploy stack. The current Pages skill already has useful account resolution, env-var redaction, typed halt, REST retry, liveness, dry-run, and atomic evidence patterns that are worth reusing, but its concrete connectors are Pages endpoints and Wrangler Pages commands. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`

For Worker bring-up, Codex recommends creating the Worker first with a minimal non-interactive Wrangler deploy against the already-built static assets, verifying the workers.dev host, then wiring Workers Builds so later pushes are Cloudflare-side builds. This sequence gives Phase A a concrete observable success state before the Git trigger is treated as ready, and it matches Cloudflare's Workers Builds model where the connected Worker must match the Wrangler `name` in the repository configuration. https://developers.cloudflare.com/workers/ci-cd/builds/ https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

For `wrangler.jsonc`, Codex recommends making it an output of the build/repo-prep side before the operator's initial push, with the deploy skill treating its presence and `name` match as a preflight requirement. The deploy lane should not generate or mutate repository files after the operator has already pushed, because the selected contract says repo creation and push are operator-owned. The build skill is already the Astro production build owner for these blueprint phases, so the least surprising contract is that the built repo is deployment-ready before handoff to deployment. `.claude/skills/dev-build-astro/SKILL.md`

# Recommended Direction

1. Create a new `dev-cf-workers-deploy` skill.
   - Purpose: deploy in-scope website and landing-page builds to Cloudflare Workers static assets with Workers Builds.
   - Inputs: deploy config path, account registry path or resolved registry object, built site root, repo owner/name, branch, Worker name, build command, deploy command, output directory, workers.dev host expectation, custom-domain config, canonical-host policy, dry-run flag, and outputs log path.
   - Subroutines: `validation/preflight`, `connectors/worker-establish`, `connectors/workers-builds`, `validation/build-status`, `validation/liveness`, `prep/dns-cutover-preview`, `connectors/workers-custom-domain`, `validation/post-deploy`, and separate phase wrappers for bring-up and go-live.

2. Extract shared deploy primitives deliberately.
   - Keep Pages-specific behavior in `dev-cf-pages-deploy`.
   - Move or duplicate only small primitives when implementation proves reuse is real: secret env read/redaction, account resolution shape, REST request retry/halt wrapper, liveness helper shape, atomic JSON evidence, and typed halt conventions. `.claude/skills/_shared/libraries/secret-env/index.ts` `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
   - Do not make `dev-cf-pages-deploy` a flag-driven "Pages or Workers" skill. That would add multi-mode behavior exactly where the framework currently uses distinct skills and handoff contracts.

3. Use the two-phase runtime split from the planning brief.
   - Bring-up replaces manual Phase 6: preflight, establish Worker, connect repo through Workers Builds API, create trigger, kick or observe first build, poll to terminal success, verify workers.dev, write deployment evidence, checkpoint preview URL.
   - Go-live is operator-invoked: resolve zone, read current DNS, render a cutover diff, require hard confirmation, attach canonical and non-canonical custom domains, configure redirect behavior, verify custom-domain liveness, update evidence.

4. Put Workers config before deploy.
   - `dev-build-astro` or a narrowly scoped repo-prep step should emit `wrangler.jsonc` with `name`, `compatibility_date`, and static assets configuration before the operator pushes the repository.
   - `dev-cf-workers-deploy` should fail preflight if the pushed repository is missing the config or if the Worker name and `wrangler.jsonc` `name` cannot match.
   - Avoid relying on Cloudflare autoconfig PRs as the normal path. Cloudflare documents autoconfig, but it creates an extra PR and double-build behavior, which conflicts with this issue's goal of a clean agent-run deployment lane. https://developers.cloudflare.com/workers/ci-cd/builds/automatic-prs/

5. Update the four blueprints as first-class phase-contract changes.
   - Replace the manual deployment phase in local business, national brand, ecommerce, and advertising landing-page blueprints with the new skill-backed bring-up phase. Those blueprints currently list deployment as `manual` and pass a live URL into analytics apply. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/workspaces/website/blueprints/national-brand-website.md` `.claude/workspaces/website/blueprints/ecommerce-website.md` `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
   - Add go-live as a separate operator-invoked phase rather than forcing custom-domain cutover into the first preview deployment.
   - Preserve analytics apply by passing the workers.dev URL after bring-up and allowing the custom-domain URL to supersede it after go-live.
   - Add or update Phase Contracts rows and handoff schemas so `contracts:verify` and `framework:verify` can see the new boundaries. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` `package.json`

# Risks

- Cloudflare's Workers Builds API is newer and more likely to move than the existing Pages deployment path. The implementation should isolate endpoint shapes in a connector and fixture the request/response contracts so API drift is caught in tests.
- User-scoped API tokens are a real operational footgun. The setup docs must state that the token belongs to the Cloudflare user profile and must be re-minted when the shared user changes. `.claude/docs/secret-env-operator-setup.md`
- DNS cutover is the riskiest mutation. Treat existing records as expected cutover material after preview and confirmation, not as an automatic halt, but preserve a typed halt when the zone or canonical-host config is missing.
- If Workers config is bolted into deploy instead of build/repo-prep, the agent would need to mutate the repo after the operator push or rely on Cloudflare-generated PRs. That creates hidden sequencing and makes "push triggers rebuild" less deterministic.
- Extracting shared deploy primitives too early could create a broad abstraction. Keep extraction limited to code that both Pages and Workers actually call during implementation.
- Blueprint edits touch four large files with handoff contracts. Verification must include contract scanning and the existing Pages/satellite fixtures so this new lane does not regress the old lane.

# Simpler Alternative

The simplest viable version is still a new `dev-cf-workers-deploy` skill, but with a smaller first cut:

- Phase A only: establish Worker, connect repo, create production trigger, run/poll first build, verify workers.dev, write evidence.
- Phase B only as dry-run plus confirmed custom-domain attach for one canonical host.
- Single account registry shape and one per-project deploy config schema.
- No shared-library extraction until the second implementation step, except direct reuse of the existing `secret-env` library.

This is simpler than extending `dev-cf-pages-deploy` because it avoids renaming or weakening the Pages skill's current invariants while still giving the seeded satellite migration a clean Workers target to adopt later.

# Checklist

- [ ] Choose new skill placement: `dev-cf-workers-deploy`.
- [ ] Define skill frontmatter, handoff inputs, and subroutine catalog using the existing skill shape contract. `.claude/workflow/skill-shape-contract.md`
- [ ] Define account registry and per-project deploy config schemas with env-var-name storage, no secret values.
- [ ] Add preflight checks for env vars, account label, GitHub owner/repo/branch, Cloudflare Git integration, Worker name availability, pushed repo visibility, `wrangler.jsonc` presence, and Worker-name/config-name match.
- [ ] Add Worker establishment through non-interactive Wrangler or equivalent Workers API path before trigger wiring.
- [ ] Add Workers Builds connector for repo connection, build token lookup, trigger creation, environment variables, first build trigger, status polling, and build-log references.
- [ ] Add workers.dev liveness verification using the existing liveness shape as the model. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`
- [ ] Add go-live DNS preview that reads current records, displays creates/updates/replacements, and blocks mutation until explicit confirmation.
- [ ] Add custom-domain attach and canonical-host redirect handling for Workers, separate from the existing Pages custom-domain connector. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- [ ] Add deployment evidence schemas for bring-up and go-live, with redacted env references and terminal halt evidence.
- [ ] Add dry-run fixtures for both phases.
- [ ] Add failure fixtures for missing env, Git integration absent, repo missing, Worker/config name mismatch, build failure, liveness failure, zone missing, and DNS confirmation declined.
- [ ] Update `dev-build-astro` or the selected repo-prep surface to emit the Workers config before the operator push. `.claude/skills/dev-build-astro/SKILL.md`
- [ ] Update the three website blueprints and the advertising landing-page blueprint from manual deployment to skill-backed bring-up plus separate go-live. `.claude/workspaces/website/blueprints/local-business-website.md` `.claude/workspaces/website/blueprints/national-brand-website.md` `.claude/workspaces/website/blueprints/ecommerce-website.md` `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- [ ] Update Phase Contracts and handoff schemas for deployment bring-up, analytics URL handoff, and go-live.
- [ ] Preserve existing satellite and pitch Pages behavior and fixtures unchanged. `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- [ ] Run targeted deploy-skill tests, `bun run contracts:verify`, and `bun run framework:verify`.

## Rebuttal Addendum

Pending rebuttal. To be written after Claude's independent position exists.

## Addendum Log

- 2026-06-11: Codex independent planning position written from `planning/plan.md`, configured grounding docs, targeted blueprint deployment phases, and existing Cloudflare deploy skill surfaces without reading `planning/claude.md`.

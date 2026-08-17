# Seeded Issue

## User Intent Snapshot

The operator finished a full national-brand-website blueprint run with the site living at `root/website` of the consumer monorepo — exactly where the framework's project-init placed it — and expects the deployment phases to publish that site to Cloudflare Workers from that location, the same way earlier framework deploys shipped sites that lived in a `website/` subfolder. The operator explicitly does not want the site moved into a dedicated repo.

## Observed Symptom

At deployment-prep (Phase 27 of ~31), the git-connected deploy skill cannot express "build the `website/` subfolder of the connected repo":

- The handoff validator's `workspace-artifact-root` path class pins `project_root` to the workspace artifact folder (`website/` or below) and rejects the consumer repo root outright.
- Prep's build-root resolution computes the local build root as `project_root + root_directory`, so any non-`/` value (e.g. `root_directory: website`) resolves to a nonexistent doubled path (`website/website/`) and halts with `INVALID_CONFIG`. The only surviving value, `/`, writes a config that tells Cloudflare Workers Builds to build the **connected repo's root** — the framework monorepo, not the site.
- The `build_command` parser accepts only bare `bun run <script>` / `npm run <script>`, so a `cd website && …` workaround is also rejected.

The blueprint therefore hard-blocks at its deployment phase group with what looks like an operator input error.

## Expected Behavior

The git-connected Workers deploy lane emits a valid config for the framework's own canonical consumer layout: connected repo = the consumer monorepo, Cloudflare build root = the `website/` subfolder, assets served from that subfolder's `dist/`. Cloudflare Workers Builds natively supports a subfolder root-directory setting, so the platform imposes no such restriction — only the skill's config emitter does. Alternatively, if the lane's design intentionally requires a dedicated site-at-repo-root deploy repo, that contract must be surfaced at project init (Phase 0), when the layout and repo decisions are made — not 27 phases later.

## Violated Intent

The framework's overview doc canonizes the consumer layout with `website/` as a root subfolder described as the final deliverable, "ready to deploy." An operator who follows that layout to the letter is then refused by the framework's own deploy skill. Two framework-owned surfaces contradict each other, and the contradiction is discovered at the most expensive possible moment — after design, build, content, and validation phases have all completed against the canonical layout.

## Why This Is Systemic

- Both colliding surfaces are framework-owned: the layout contract (docs + project-init) and the deploy enforcement (handoff validator path class + deploy-core build-root math). No operator input can reconcile them.
- It recurs for every consumer monorepo that reaches the git-connected deployment phases with the canonical layout — not just the current project.
- The operator expectation is framework-taught: the direct-upload deploy lane (`dev-cf-pages-deploy`, Wrangler upload, no git integration) happily ships sites from any on-disk folder, so past subfolder deploys succeeded and set the precedent the git-connected lane silently breaks.
- The failure is masked as a handoff validation error, hiding that it is a design-shape gap, and it surfaces ~27 phases after the decision that triggered it.

## Broken Systemic Contract

The deployment lane must be able to deploy the layout the framework itself mandates — or must reject that layout at the moment the layout is chosen. Concretely, the broken contract is the conflation of three distinct concepts into one input pair:

1. the local project root used for validation and wrangler config emission (`project_root`, pinned to the workspace artifact root),
2. the local build-closure root where `package.json` and the sitemap-finalizer pair are proven (currently `project_root + root_directory`),
3. the Cloudflare Workers Builds root-directory descriptor for the connected repo (currently the same `root_directory` string, forced to `/`).

Because (2) and (3) share one field anchored to (1), "repo = monorepo, build root = subfolder" is inexpressible.

## Scope Of The Problem

- Git-connected Workers deploy skill: prep input contract, build-root resolution, wrangler config emission location, assets-directory resolution, build-command parsing, and bring-up builds wiring that consumes the emitted config.
- Handoff validation: the `workspace-artifact-root` path class as applied to the deploy skill's `project_root`.
- Project deploy config schema (`deploy.yaml`) that carries the repo/build-root fields to later phases.
- Framework docs / project-init: the layout promise ("ready to deploy") and the absence of any early surfaced repo-shape requirement.
- Not in scope: the direct-upload lane (`dev-cf-pages-deploy`), which already handles arbitrary folder locations correctly.

## Recommended Direction

Primary (recommended — matches the layout the framework mandates and the operator expectation it taught): teach the git-connected lane subfolder builds.

- Introduce a distinct repo-subdirectory concept (e.g. `repo_subdirectory`) separating the Cloudflare root-directory descriptor from local build-root math, so the connected repo may be the consumer monorepo while validation, build-closure proof, wrangler emission, and assets resolution all anchor to the subfolder.
- Keep `project_root` anchored to the workspace artifact root (validator unchanged in spirit); derive the Cloudflare descriptor from the repo-relative position of that root instead of a `project_root` suffix.
- Emit `wrangler.jsonc` and resolve `assets.directory` relative to the subfolder Cloudflare will build in; carry the subdirectory through `deploy.yaml` so bring-up wires the Workers Builds trigger with the correct root-directory setting.
- Keep the bare-`<pkg> run <script>` build-command contract; the subdirectory field, not a `cd`-prefixed command, is the supported mechanism.

Secondary (fallback if the dedicated-repo shape is deliberately retained): surface the site-must-be-its-own-repo-root contract at Phase 0/project-init and in the layout docs, failing fast with an explicit repo-shape decision instead of a Phase-27 validation error. Even under the primary direction, the docs tension below should be repaired so the layout promise and the deploy contract state the same thing.

## Acceptance Criteria

- A prep handoff can declare: connected repo = consumer monorepo, site subfolder = the workspace artifact root, and produce a valid `deploy.yaml` + `wrangler.jsonc` pair whose Cloudflare Workers Builds root-directory points at the subfolder and whose assets directory resolves to that subfolder's build output.
- The build-closure proof (package script invoking the site build, sitemap-finalizer pair) runs against the subfolder and passes for the canonical layout.
- Bring-up consumes the emitted config and creates build triggers that build the subfolder on push, without manual Cloudflare dashboard correction.
- The site-at-repo-root case (dedicated deploy repo) continues to work unchanged.
- Whichever direction is taken, the layout docs and the deploy skill state one consistent repo-shape contract, and any remaining restriction is surfaced no later than project init.

## Constraints And Exclusions

- Do not weaken handoff path-security or the workspace-artifact-root validation for other skills; any change is scoped to expressing the repo-subdirectory concept.
- Do not modify the direct-upload lane.
- The provisioning primitive's greenfield dedicated-repo path must remain supported; subfolder deploys extend, not replace, the existing shape.
- Excluded local scope: the currently blocked consumer project's specific unblock (its repo, org, tokens, zone, and this one site's deployment) — that is operator work on top of the systemic fix, not part of it.
- Secrets handling contracts (env-var-name indirection, token redaction) are untouched.

## Sanitized Evidence Summary

A consumer project completed all design/build/validation phases with the site at the framework-canonical `root/website` location. At deployment-prep, the git-connected deploy lane rejected every expressible input combination: the repo root as `project_root` (validator path-class rejection), a subfolder `root_directory` (doubled-path build-root halt), and a `cd`-prefixed build command (parser rejection) — leaving only a config that would instruct Cloudflare to build the monorepo root, where no site exists. The same site would deploy without issue through the framework's direct-upload lane, and Cloudflare's own build system supports subfolder roots natively, isolating the defect to the git-connected lane's config emitter and its input contract.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/workflow/orchestrator/input-manifest.md`

## Doc/Code Tensions

- `framework-overview.md` (consumer layout: `website/` at consumer root, "The actual built website, ready to deploy") diverges from `dev-cf-workers-deploy` enforcement (`validate-handoff-schema.ts` workspace-artifact-root path class; `deploy-core.ts` build-root resolution), which requires the connected repo's root to be the site. The docs promise a deployable layout the deploy lane refuses.
- Term collision: Cloudflare's "root directory" (a native subfolder-build setting on the connected repo) vs. the skill input `root_directory` (a suffix of the already-pinned `project_root`, effectively only `/`). Same words, opposite direction of resolution; the seed adopts "repo subdirectory" for the missing concept to avoid the collision.

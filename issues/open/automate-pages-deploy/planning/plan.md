# Planning Brief

Issue: `issues/open/automate-pages-deploy/`

## User Intent Snapshot

- **Requested change:** Automate the manual Cloudflare Pages deployment phases inside the website workspace blueprints (and the advertising landing page blueprint) so the agent creates and configures the git-connected Pages project — and later the custom domain — instead of the operator doing browser dashboard setup per project.
- **Outcome sought:** Push-to-GitHub stays the rebuild trigger (Cloudflare builds on push to origin). The agent automates everything around it: Pages project creation linked to the existing GitHub repo, first liveness on the `*.pages.dev` subdomain, and a later go-live step that attaches the custom domain. Target Cloudflare account (Tamdoma or a partner's account) is configurable per project.
- **Why this matters now:** Every website blueprint deployment currently ends in a fully manual Phase 6 ("Deployment is entirely user-managed. The orchestrator does not deploy."), repeated browser work for each project.
- **Constraints and exclusions:** GitHub repo creation and the initial push remain operator-owned; the agent connects an already-pushed repo. The GitHub org mirrors the CF account (Tamdoma CF ↔ Tamdoma GitHub; partner CF ↔ partner GitHub), honoring Cloudflare's one-GitHub-account-to-one-CF-account guidance. Custom domains always live as zones in the deploying CF account. Stay on Cloudflare Pages (no Workers migration in this issue).
- **Decision trigger:** Planning is approved when the consultants converge on skill placement (extend `dev-cf-pages-deploy` vs new skill), blueprint phase wiring, and the account-config surface, and the operator signs off the synthesis.

## Scope

- An automated, agent-executable Cloudflare Pages deployment lane for four blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page`.
- Two non-concurrent runtime deployment phases:
  - **Phase A — project bring-up:** create the git-connected Pages project via the Cloudflare REST API (`source: {type: github}` + build config), pointed at the operator-pushed repo, and verify the site is live on its `*.pages.dev` subdomain.
  - **Phase B — go-live:** attach the custom domain to the Pages project, create/confirm DNS in the same-account zone, and verify custom-domain liveness.
- Configurable deployment target: CF account id/token env-var pair plus matching GitHub owner, selectable per project (Tamdoma or partner).
- Skill construction through framework mechanics: either extend `dev-cf-pages-deploy` with a new deploy mode and subroutines (via `meta-update-skill-subroutines`) or build a new skill (via `meta-create-skill`) — consultants to decide.
- Blueprint edits replacing/augmenting the manual deployment phases, including verifier-compatible Phase Contracts coverage.

## Non-Goals

- No automation of GitHub repo creation, git init, or the initial push (operator-owned).
- No mockup client-preview deploy automation (design-phase preview deploys stay as they are).
- No migration to Cloudflare Workers static assets / Workers Builds.
- No Netlify/Vercel/other-host automation.
- No domain registration (owned by `dev-cf-domain-purchase` in the satellite lane; website-lane domains are assumed to already exist as zones in the deploying account).
- No Google Search Console automation.

## Deliverables

- Skill surface (new `deploy_mode` lane in `dev-cf-pages-deploy` or a new skill) with partitioned subroutines covering: account/config resolution, preflight (repo reachable, GitHub App installed, env vars present), Pages project creation with GitHub source, build-status polling, pages.dev liveness, custom-domain attach + DNS, custom-domain liveness, deploy evidence artifacts, typed halts.
- Blueprint updates for the four in-scope blueprints: automated deployment phase(s) with checkpoints, handoff schemas, and Phase Contracts rows.
- Configuration contract for deployment targets (account label → `CF_ACCOUNT_ID_*` / `CF_API_TOKEN_*` env names + GitHub owner), consistent with `secret-env` conventions.
- Operator setup documentation: one-time per-account prerequisites (GitHub App install, API token scopes).

## Inputs Reviewed

- Operator intent from the consult invocation (2026-06-11).
- Grill round 1 operator answers: issue name `automate-pages-deploy`; in-scope lanes = 3 website blueprints + advertising landing page (mockup previews excluded); repo provisioning stays operator-owned, agent connects; GitHub org mirrors the CF account.
- Cloudflare docs (fetched 2026-06-11): Pages git integration, GitHub App integration, custom domains; Pages-vs-Workers direction.
- Framework surfaces listed under `## Grounding Anchors`.

## Findings

**What Cloudflare allows (verified against current docs, 2026-06-11):**

1. `POST /accounts/{account_id}/pages/projects` accepts `source: {type: "github", config: {owner, repo_name, production_branch, ...}}` plus build config — git-connected project creation is fully API-automatable; pushes then trigger Cloudflare-side builds.
2. The one irreducible manual step is installing the "Cloudflare Workers & Pages" GitHub App on the GitHub account/org — a one-time browser step per GitHub↔CF account pair. Cloudflare advises one GitHub account points to only one CF account; the operator's "GitHub mirrors CF account" topology honors this.
3. Custom-domain attachment is API-automatable (`/pages/projects/{project}/domains` + DNS record in the same-account zone). The repo already has a proven primitive: `dev-cf-pages-deploy` `connectors/cf-custom-domain` attaches and polls via REST, and `validation/liveness` does bounded-retry liveness checks.
4. Wrangler cannot wire git integration; `wrangler pages project create` only makes direct-upload projects. The REST API is the lane for Phase A. Note Cloudflare is steering new projects toward Workers; Pages remains supported but this is a watch-item recorded under risks.
5. Because Cloudflare builds asynchronously after connect/push, Phase A verification needs deployment-status polling via the Pages deployments API before liveness checking — a new primitive not present in the direct-upload lanes.

**Framework facts:**

6. All three website blueprints share an identical manual Phase 6 (user deploys, orchestrator presents instructions only); the live URL feeds Phase 6a Analytics Apply. `advertising-landing-page` has an equivalent manual deployment ending.
7. `dev-cf-pages-deploy` already exists with `deploy_mode: satellite | pitch`, sticky account selection from `infrastructure.cf_hosting_pool[]`, env-var-pair credential resolution (`cf_account_id_env` / `cf_api_token_env`), redaction, typed halts, deploy evidence, and dry-run — but both lanes are direct-upload and the skill's stated purpose excludes GitHub integration.
8. Secrets follow `{ secret_env: "NAME" }` conventions with operator-owned transport and `redactSecretBindings` (`.claude/docs/secret-env-operator-setup.md`).
9. Blueprint changes require Phase Contracts coverage (`contracts-verify.ts`) and handoff-schema validation hooks; `meta-update-skill-subroutines` carries a blocking Phase Contracts impact gate for hard-pinned blueprint usage.

## Decision Framing

Forks for the consultant passes (not pre-decided here):

1. **Skill placement:** extend `dev-cf-pages-deploy` with a third deploy mode (e.g. `deploy_mode: website`) reusing its connectors/validation/redaction spine, vs a new skill dedicated to git-connected deployment. Weigh host-codebase fit: the existing skill owns the Cloudflare deployment primitives, but its invariants ("without browser OAuth or GitHub integration", immutable `07-build/dist/` input, satellite ledger coupling) were written for direct upload.
2. **Blueprint phase shape:** one deployment phase with an internal pause between pages.dev bring-up and go-live, vs two separate blueprint phases (deployment + go-live) with the analytics phase anchored between or after them. The two runtime steps are non-concurrent and may be separated by days.
3. **Config surface:** where the deployment-target config lives (workspace/project config file naming account label, env var names, GitHub owner, repo, production branch, domain — vs handoff inputs resolved at checkpoint).
4. **Build polling contract:** how long to poll Cloudflare-side builds, failure semantics (typed halt vs retry), and how build logs surface to the operator on failure.

## Detailed Checklist

### Workstream 1 — Deployment-target configuration contract
- [ ] Define the per-project deployment config shape: account label, `cf_account_id_env`, `cf_api_token_env`, GitHub owner, repo name, production branch, project name, custom domain(s), canonical host policy.
- [ ] Decide residency (workspace config vs handoff inputs) and validation (schema + halt on missing env).
- [ ] Document one-time per-account operator prerequisites: GitHub App install on the matching org, API token scopes (Pages:Edit, DNS:Edit, Account read), zone presence for the custom domain.

### Workstream 2 — Skill construction
- [ ] Resolve fork 1 (extend vs new skill); build via `meta-update-skill-subroutines` or `meta-create-skill` accordingly.
- [ ] Preflight subroutine: env vars present, account fingerprint match, repo/branch stated in config, GitHub App installation detectable (probe project-create error or repos endpoint), project-name collision check.
- [ ] Project-create connector: REST create with `source.github` + build config (build command, output dir, root dir) for Astro builds.
- [ ] Build-status polling subroutine: poll deployments API until success/failure with bounded retries; typed halt with captured build log reference on failure.
- [ ] pages.dev liveness verification (reuse `validation/liveness` pattern).
- [ ] Custom-domain phase: DNS record ensure (same-account zone), domain attach + poll (reuse/adapt `connectors/cf-custom-domain`), custom-domain liveness, canonical-host redirect handling.
- [ ] Deploy evidence artifacts + redaction parity with existing lanes; dry-run mode.
- [ ] Typed halt taxonomy: `MISSING_ENV`, GitHub-App-not-installed, repo-not-found, build-failed, domain-zone-missing, liveness-failed.

### Workstream 3 — Blueprint wiring
- [ ] Resolve fork 2 (phase shape) and update all four blueprints' deployment sections.
- [ ] Replace manual Phase 6 actions with skill-backed phase(s) + operator checkpoints; preserve the live-URL handoff into Analytics Apply.
- [ ] Add Phase Contracts rows and handoff-schema coverage; run `contracts-verify.ts` clean.
- [ ] Keep a documented manual-deploy fallback path for non-CF hosts.

### Workstream 4 — Verification and regression
- [ ] Dry-run fixture coverage for the new lane (no external mutation).
- [ ] Verify satellite and pitch lanes unaffected (regression on shared `deploy-core` surfaces if extended).
- [ ] `bun run hooks:typecheck` and `framework:verify` clean.
- [ ] End-to-end smoke on a real disposable repo + CF account documented as an operator-run validation step.

## Acceptance Criteria

- From an SEO-validated built site whose repo is already pushed to the correct GitHub org, the agent can bring up a live `*.pages.dev` site (project created, CF build succeeded, liveness verified) without any browser interaction.
- A later go-live invocation attaches the configured custom domain, ensures DNS in the deploying account's zone, and verifies liveness on the custom domain.
- Deployment target (Tamdoma vs partner account) is selected purely by configuration; no code changes per client.
- Missing one-time prerequisites (GitHub App, env vars, zone) produce typed halts with operator-actionable messages, not silent failures.
- Existing satellite and pitch deploy lanes pass their fixtures unchanged.

## Done Means

The four in-scope blueprints no longer instruct the operator to deploy by hand: an agent-executed phase brings each new website live on pages.dev after build approval, and a second agent-executed phase makes it live on its custom domain — both against a configurable Cloudflare account, with the operator's only standing duties being the git push and the one-time per-account setup.

## Grounding Anchors

- `.claude/docs/reference-index.md` (read, partial: skills/docs/workspaces sections relevant to deployment; remaining rows not consulted)
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/workflow/orchestrator.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- `dev-cf-pages-deploy` SKILL.md purpose states it deploys "without browser OAuth or GitHub integration" — the requested lane is exactly GitHub-integrated, so extending that skill requires rewriting its stated invariant, not just adding a mode. Recorded for fork 1.
- Cloudflare's own docs now steer new projects toward Workers static assets while the framework's deployment infrastructure is Pages-based; the operator chose to stay on Pages. Divergence accepted and recorded as a watch-item, not a blocker.

## Addendum Log

- 2026-06-11: Issue created from consult invocation; grill round 1 (scope) answers integrated: slug `automate-pages-deploy`; lanes = 3 website blueprints + advertising landing page; repo+push operator-owned; GitHub org mirrors CF account.

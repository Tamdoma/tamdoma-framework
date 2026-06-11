# Planning Brief

Issue: `issues/open/automate-pages-deploy/`

## User Intent Snapshot

- **Requested change:** Automate the manual deployment phases inside the website workspace blueprints (and the advertising landing page blueprint) so the agent wires up Cloudflare hosting — and later the custom domain — instead of the operator doing browser dashboard setup per project.
- **Outcome sought:** Push-to-GitHub stays the rebuild trigger: Cloudflare builds on push via Workers Builds. The agent automates everything around it — connecting the operator-pushed repo, creating the build trigger, verifying the first build and the `workers.dev` preview host, and a later operator-invoked go-live step that attaches the custom domain with a previewed, confirmed DNS cutover. Target Cloudflare account (Tamdoma or a partner's account) is configurable per project.
- **Why this matters now:** Every website blueprint deployment currently ends in a fully manual Phase 6 ("Deployment is entirely user-managed. The orchestrator does not deploy."), repeated browser work for each project.
- **Constraints and exclusions:** Platform is **Cloudflare Workers static assets + Workers Builds** — the operator chose to future-proof onto Cloudflare's supported-forward platform rather than Pages. GitHub repo creation and the initial push remain operator-owned; the agent connects an already-pushed repo. The GitHub org mirrors the CF account (Tamdoma CF ↔ Tamdoma GitHub; partner CF ↔ partner GitHub), honoring Cloudflare's one-GitHub-account-to-one-CF-account guidance. Custom domains always live as zones in the deploying CF account. Existing satellite/pitch lanes stay on Pages — their migration is seeded separately at `issues/open/migrate-deploy-workers.md`.
- **Decision trigger:** Planning is approved when the consultants converge on skill placement, the Workers bring-up sequence, and the per-site Workers config residency, and the operator signs off the synthesis.

## Scope

- An automated, agent-executable Workers deployment lane for four blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page`.
- Two non-concurrent runtime deployment phases:
  - **Phase A — bring-up (replaces manual Phase 6):** establish the Worker for the project, connect the operator-pushed GitHub repo via the Workers Builds API (repo connection + build trigger with build/deploy commands), run/await the first build, poll build status to success, and verify liveness on the `workers.dev` host. Operator checkpoint confirms the preview URL.
  - **Phase B — go-live (separate operator-invoked phase):** resolve the zone in the deploying account, **preview exactly which DNS records will be created or changed (including existing records currently serving an old site), require a hard Y/N confirm**, then attach the custom domain(s) to the Worker, handle the canonical-host policy (canonical host + redirect from the non-canonical form, per project config), and verify liveness on the custom domain. Existing-record conflicts are handled as a cutover after the confirm, not a halt.
- Configurable deployment target via **a small accounts registry** (account label → CF account-id/token env-var names + GitHub owner), mirroring the satellite lane's `cf_hosting_pool` pattern, **plus a per-project deploy config** (account label, repo, production branch, worker/project name, custom domain(s), canonical host).
- Skill construction through framework mechanics: a new skill via `meta-create-skill` or an extension of `dev-cf-pages-deploy` via `meta-update-skill-subroutines` — consultants to decide (note the existing skill's invariants are Pages- and direct-upload-shaped).
- Blueprint edits replacing the manual deployment phase and adding the go-live phase, including verifier-compatible Phase Contracts coverage and handoff schemas.
- Operator setup documentation for the one-time per-account-pair prerequisites.

## Non-Goals

- No automation of GitHub repo creation, git init, or the initial push (operator-owned, already part of their working flow).
- No mockup client-preview deploy automation (design-phase preview deploys stay as they are).
- No migration of the satellite (PBN) or pitch deployment lanes — deferred to the seeded issue `issues/open/migrate-deploy-workers.md`.
- No Netlify/Vercel/other-host automation; manual deploy survives only as a documented fallback for non-Cloudflare hosts.
- No domain registration (owned by `dev-cf-domain-purchase`; website-lane domains are assumed to already exist as zones in the deploying account).
- No GitHub Actions build engine — Workers Builds is the chosen engine (CF-side builds on push).
- No Google Search Console automation.

## Deliverables

- Skill surface (placement per fork 1) with partitioned subroutines covering: registry/config resolution, preflight (env vars present, account fingerprint match, GitHub App connection probe, repo/branch reachable, worker-name collision check), Worker establishment, Builds-API repo connection + trigger creation (build command, deploy command, production branch, env vars), build-status polling with typed halt + build-log reference on failure, `workers.dev` liveness, go-live DNS preview + Y/N gate + cutover + custom-domain attach + custom-domain liveness, deploy evidence artifacts with redaction parity, dry-run mode, typed halt taxonomy.
- Accounts registry + per-project deploy config contract with schema validation, consistent with `secret-env` conventions.
- Blueprint updates for the four in-scope blueprints: Phase 6 replaced by the skill-backed bring-up phase with checkpoint; a new operator-invoked go-live phase; live-URL handoff into Analytics Apply preserved (analytics can run against the `workers.dev` URL before go-live); Phase Contracts rows and handoff-schema coverage.
- Operator setup documentation: per account pair (GitHub org + CF account): one-time Cloudflare GitHub App install (browser), user-scoped API token creation under the shared team login (Workers Builds Configuration Edit + Workers Scripts permissions), build token retrieval, env-var provisioning, registry entry.

## Inputs Reviewed

- Operator intent from the consult invocation (2026-06-11).
- Grill rounds 1–4 operator answers (see `## Addendum Log`).
- Cloudflare docs (fetched 2026-06-11): Pages git/GitHub integration, Pages custom domains, Workers Builds API reference, Workers Builds limits & pricing, Pages-vs-Workers platform direction.
- Framework surfaces listed under `## Grounding Anchors`.

## Findings

**Platform decision context:**

1. Cloudflare steers new development to Workers static assets + Workers Builds; new features land Workers-first and `wrangler pages` nudges migration. The operator chose Workers for this new lane to future-proof, accepting divergence from the existing Pages-based satellite/pitch lanes (whose migration is seeded separately).

**What Cloudflare allows on the Workers path (verified against current docs, 2026-06-11):**

2. The Workers Builds REST API supports the full wiring programmatically: `PUT /builds/repos/connections` (repo connection), `GET /workers/scripts` (worker tag), `GET /builds/tokens` (build token UUID), `POST /builds/triggers` (trigger with build command, deploy command, branch includes), `PATCH /builds/triggers/{uuid}/environment_variables`, `POST /builds/triggers/{uuid}/builds` (kick first build). Push-to-origin then triggers CF-side builds.
3. The one irreducible manual step is installing the "Cloudflare Workers & Pages" GitHub App on the GitHub account/org — one-time browser step per GitHub↔CF account pair. The operator's "GitHub mirrors CF account" topology honors Cloudflare's one-GitHub-account-to-one-CF-account guidance.
4. The Builds API requires a **user-scoped** API token; account-scoped tokens are rejected. The operator's team shares one Tamdoma login (one Cloudflare user), so the user-scoped token is operationally equivalent to an account token for them; same pattern applies per partner account. Risk recorded: the token dies if that shared login is rotated — re-mint and re-paste one env var.
5. The Builds flow assumes the Worker already exists (triggers reference an existing worker tag), so Phase A needs a Worker-establishment step before trigger wiring — e.g., an initial `wrangler deploy` of the built static assets (which also yields immediate `workers.dev` liveness) or an equivalent scripts-API upload. Exact bring-up sequence is a consultant fork.
6. Workers serves static assets natively; static-asset requests are free and unlimited (not counted against request quotas). Workers Builds includes 3,000 free build minutes/month per account, 1 concurrent build on the free plan — effectively $0 at the operator's scale.
7. Workers custom domains are API-attachable and create the DNS record in the same-account zone automatically; the cutover preview must therefore read existing records first and present the diff before attach. Canonical-host policy (apex vs www) is per-project config; the non-canonical form is attached/redirected accordingly.
8. Workers static-assets projects expect a per-project Workers configuration file (e.g. `wrangler.jsonc` with an assets block) in the repo; the build output today does not produce one. Where this artifact is generated (build skill vs deploy lane vs repo-prep instruction) is a consultant fork.

**Framework facts:**

9. All three website blueprints share an identical manual Phase 6 (user deploys, orchestrator presents instructions only); the live URL feeds Phase 6a Analytics Apply. `advertising-landing-page` has an equivalent manual ending.
10. `dev-cf-pages-deploy` owns the existing Cloudflare deployment spine: account selection from a pool, env-var-pair credential resolution, redaction, typed halts, atomic evidence writes, liveness retries, dry-run. Roughly 60–70% of that core is host-agnostic and reusable; its connectors, stated invariants ("without browser OAuth or GitHub integration"), and satellite ledger coupling are Pages/direct-upload-shaped.
11. Secrets follow `{ secret_env: "NAME" }` conventions with operator-owned transport and `redactSecretBindings` (`.claude/docs/secret-env-operator-setup.md`).
12. Blueprint changes require Phase Contracts coverage (`contracts-verify.ts`) and handoff-schema validation hooks; `meta-update-skill-subroutines` carries a blocking Phase Contracts impact gate for hard-pinned blueprint usage.

## Decision Framing

Operator-locked decisions (not consultant forks): Workers static assets + Workers Builds as platform and build engine; new lane only (satellite/pitch deferred); Phase 6 replaced by the automated bring-up phase; go-live as a separate operator-invoked phase; registry + per-project config residency; DNS confirm-with-preview gate; existing-record cutover handling; per-project canonical host; poll-build-then-liveness verification; repo+push operator-owned; GitHub org mirrors CF account.

Remaining forks for the consultant passes:

1. **Skill placement:** new skill (clean Workers contract, no Pages invariant baggage; satellite migration later adopts its primitives) vs extending `dev-cf-pages-deploy` with a Workers mode (single deploy skill, but its stated purpose/invariants and naming are Pages-shaped). Weigh which placement best serves the seeded satellite migration as a future consumer of these primitives.
2. **Worker bring-up sequence:** initial `wrangler deploy` of built assets (instant liveness, then wire git for subsequent pushes) vs establish-then-first-CF-build (trigger does the first deploy). Affects preflight, failure modes, and what "Phase A verified" means.
3. **Per-project Workers config generation:** who emits `wrangler.jsonc` (build skill output, deploy-lane preflight that writes into the repo before the operator pushes, or documented repo-prep step). Constraint: the agent does not push to the repo (operator-owned push), so anything the repo must contain has to exist before the operator's push.
4. **Build polling contract details:** timeout budget, retry/halt semantics, and how CF build logs surface to the operator on failure.

## Detailed Checklist

### Workstream 1 — Configuration contract
- [ ] Define the accounts registry shape: account label → `cf_account_id_env`, `cf_api_token_env` (user-scoped token), build-token env or API retrieval, GitHub owner. Decide registry residency (framework-level vs workspace-level) consistent with existing config patterns.
- [ ] Define the per-project deploy config: account label ref, repo name, production branch, worker/project name, custom domain(s), canonical host (apex|www), build command, output dir.
- [ ] Schema validation + typed halt on missing env (`MISSING_ENV` parity with secret-env conventions).
- [ ] Operator setup doc: per account pair — GitHub App install, user-scoped API token (under shared team login) with Workers Builds Configuration Edit + Workers Scripts Read, build token, env provisioning, registry entry. Record the shared-login token-rotation caveat.

### Workstream 2 — Skill construction (placement per fork 1)
- [ ] Resolve fork 1; build via `meta-create-skill` or `meta-update-skill-subroutines` accordingly; reuse the host-agnostic deploy-core primitives (account resolution, redaction, liveness retry, atomic evidence, halt codes) rather than re-implementing.
- [ ] Preflight subroutine: env vars present, account fingerprint match, GitHub App connection probe (repo-connections endpoint), repo/branch reachable, worker-name collision check, per-project config validated, `wrangler.jsonc` presence check in repo (per fork 3 resolution).
- [ ] Worker establishment + Builds wiring connectors: repo connection (`PUT /builds/repos/connections`), trigger creation (`POST /builds/triggers` with build/deploy commands, production branch), env vars patch, first build kick.
- [ ] Build-status polling subroutine: poll to success/failure with bounded budget; typed halt with build-log reference on failure (fork 4 details).
- [ ] `workers.dev` liveness verification (reuse liveness retry pattern).
- [ ] Go-live subroutines: zone resolve, DNS records read + cutover diff preview, hard Y/N confirmation gate (posture parity with `dev-cf-domain-purchase`'s billable boundary), custom-domain attach (auto-DNS), canonical-host redirect setup, custom-domain liveness.
- [ ] Deploy evidence artifacts + redaction parity; dry-run mode covering both phases (preview-only, no mutation).
- [ ] Typed halt taxonomy: missing env, GitHub App not connected, repo not found, worker-name collision, build failed, zone missing, domain conflict requiring operator input, liveness failed.

### Workstream 3 — Blueprint wiring
- [ ] Replace Phase 6 in all four blueprints with the skill-backed bring-up phase + operator checkpoint (preview URL confirmation); document the manual fallback for non-Cloudflare hosts.
- [ ] Add the operator-invoked go-live phase; define its position relative to Phase 6a Analytics Apply (analytics runs against the `workers.dev` URL; go-live can follow analytics or run whenever the operator invokes it).
- [ ] Preserve the live-URL handoff contract into Analytics Apply; define which URL (workers.dev at bring-up, custom domain after go-live) feeds which consumer.
- [ ] Add Phase Contracts rows + handoff schemas for both phases; `contracts-verify.ts` clean.

### Workstream 4 — Verification and regression
- [ ] Fixture coverage for the new lane (dry-run, halt cases, cutover preview shapes) without external mutation.
- [ ] Regression: satellite and pitch lanes' fixtures pass unchanged (especially if fork 1 lands as an extension of `dev-cf-pages-deploy` or shared core is touched).
- [ ] `bun run hooks:typecheck` and `framework:verify` clean.
- [ ] Documented operator-run end-to-end smoke: disposable repo + Tamdoma account → bring-up → go-live on a test domain.

## Acceptance Criteria

- From an SEO-validated built site whose repo is already pushed to the correct GitHub org, the agent brings up a live `workers.dev` site (repo connected, trigger created, CF build succeeded, liveness verified) without any browser interaction.
- A subsequent push to the production branch triggers a Cloudflare-side rebuild with no agent involvement.
- The operator-invoked go-live phase shows the exact DNS changes (including existing records that will be replaced), requires Y/N, then attaches the configured custom domain(s) with the canonical-host policy applied and verifies liveness on the custom domain — handling the replace-an-existing-live-site cutover case.
- Deployment target (Tamdoma vs partner account) is selected purely by registry label in per-project config; no code changes per client.
- Missing one-time prerequisites (GitHub App connection, env vars, zone) produce typed halts with operator-actionable messages.
- Existing satellite and pitch deploy lanes pass their fixtures unchanged.

## Done Means

The four in-scope blueprints no longer instruct the operator to deploy by hand: an agent-executed phase brings each new website live on `workers.dev` after build approval with Cloudflare rebuilding on every push, and a second operator-invoked, preview-confirmed phase cuts the custom domain over — both against a configurable Cloudflare account, with the operator's only standing duties being the git push, the checkpoint confirmations, and the one-time per-account setup.

## Grounding Anchors

- `.claude/docs/reference-index.md` (read, partial: skills/docs/workspaces sections relevant to deployment; remaining rows not consulted)
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/workflow/orchestrator.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- `dev-cf-pages-deploy` SKILL.md states its purpose as deploying "without browser OAuth or GitHub integration" and is Pages/direct-upload-shaped throughout; the requested lane is GitHub-integrated and Workers-based, so extending that skill means superseding its stated invariants — weight for fork 1.
- The issue slug says `pages` but the chosen platform is Workers: the slug names the operator's original pain surface (manual "Pages deployment" setup) and is retained to avoid lifecycle churn; the deliverable is a Workers lane.
- Older community/tooling reports claim Workers Builds git wiring is dashboard-only; Cloudflare's current Builds API reference documents the full API flow. The API reference is treated as authoritative; preflight should still probe the repo-connection endpoint and halt with operator guidance if the GitHub App connection is absent.

## Addendum Log

- 2026-06-11: Issue created from consult invocation; grill round 1 (scope) answers integrated: slug `automate-pages-deploy`; lanes = 3 website blueprints + advertising landing page; repo+push operator-owned; GitHub org mirrors CF account.
- 2026-06-11: Grill round 2 (triggers/acceptance) integrated: replace Phase 6; go-live as separate operator-invoked phase; per-project canonical host; poll CF build then liveness.
- 2026-06-11: Grill round 3 (non-goals/risk) integrated: platform pivoted to Workers static assets ("future-proof; change the deploy primitives"); registry + per-project config; DNS confirm-with-preview gate; existing-record cutover handling.
- 2026-06-11: Grill round 4 (consequences of the Workers pivot) integrated: migration scope = new lane only; Workers Builds confirmed as build engine after the user-scoped-token constraint was resolved by the shared-team-login setup; satellite/pitch migration seeded at `issues/open/migrate-deploy-workers.md`.

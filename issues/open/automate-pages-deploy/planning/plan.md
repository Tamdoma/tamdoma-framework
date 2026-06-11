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
- Skill construction as a **new** `dev-cf-workers-deploy` skill via `meta-create-skill` (fork 1 resolved — see `## Judge Synthesis`).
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
- No shared Cloudflare-client extraction inside this issue beyond direct `secret-env` reuse — broader extraction is deferred to `issues/open/migrate-deploy-workers.md` (extraction-timing fork resolved — see `## Judge Synthesis`).

## Deliverables

- New skill `dev-cf-workers-deploy` (placement resolved in synthesis) with partitioned subroutines covering: registry/config resolution, `wrangler.jsonc` emission (pre-push), preflight (env vars present, account fingerprint match, GitHub App connection probe, repo/branch reachable, worker-name collision check, `workers.dev` subdomain enabled), Worker establishment, Builds-API repo connection + trigger creation (build command, deploy command, production branch, env vars), build-status polling with typed halt + build-log reference on failure, `workers.dev` liveness, go-live DNS preview + Y/N gate + cutover + custom-domain attach + canonical Redirect Rule + custom-domain liveness, deploy evidence artifacts with redaction parity, dry-run mode, typed halt taxonomy.
- Accounts registry + per-project deploy config contract with schema validation, consistent with `secret-env` conventions.
- Blueprint updates for the four in-scope blueprints: Phase 6 replaced by the skill-backed bring-up phase with checkpoint; a new operator-invoked go-live phase; live-URL handoff into Analytics Apply preserved (analytics can run against the `workers.dev` URL before go-live); Phase Contracts rows and handoff-schema coverage.
- Operator setup documentation: per account pair (GitHub org + CF account): one-time Cloudflare GitHub App install (browser), user-scoped API token creation under the shared team login (Workers Builds Configuration Edit + Workers Scripts permissions), build token retrieval, env-var provisioning, registry entry.

## Inputs Reviewed

- Operator intent from the consult invocation (2026-06-11).
- Grill rounds 1–4 operator answers (see `## Addendum Log`).
- Cloudflare docs (fetched 2026-06-11): Pages git/GitHub integration, Pages custom domains, Workers Builds API reference, Workers Builds limits & pricing, Workers custom domains + routing, Workers `workers.dev` routing, Wrangler configuration, Pages-vs-Workers platform direction.
- Both consultant positions, both rebuttal addendums, and the operator-requested rebuttal-of-rebuttal round in `planning/claude.md` and `planning/codex.md`.
- Framework surfaces listed under `## Grounding Anchors`.

## Findings

**Platform decision context:**

1. Cloudflare steers new development to Workers static assets + Workers Builds; new features land Workers-first and `wrangler pages` nudges migration. The operator chose Workers for this new lane to future-proof, accepting divergence from the existing Pages-based satellite/pitch lanes (whose migration is seeded separately).

**What Cloudflare allows on the Workers path (verified against current docs, 2026-06-11):**

2. The Workers Builds REST API supports the full wiring programmatically: `PUT /builds/repos/connections` (repo connection), `GET /workers/scripts` (worker tag), `GET /builds/tokens` (build token UUID), `POST /builds/triggers` (trigger with build command, deploy command, branch includes), `PATCH /builds/triggers/{uuid}/environment_variables`, `POST /builds/triggers/{uuid}/builds` (kick first build). Push-to-origin then triggers CF-side builds.
3. The one irreducible manual step is installing the "Cloudflare Workers & Pages" GitHub App on the GitHub account/org — one-time browser step per GitHub↔CF account pair. The operator's "GitHub mirrors CF account" topology honors Cloudflare's one-GitHub-account-to-one-CF-account guidance.
4. The Builds API requires a **user-scoped** API token; account-scoped tokens are rejected. The operator's team shares one Tamdoma login (one Cloudflare user), so the user-scoped token is operationally equivalent to an account token for them; same pattern applies per partner account. Risk recorded: the token dies if that shared login is rotated — re-mint and re-paste one env var.
5. The Builds flow assumes the Worker already exists (triggers reference an existing worker tag), so Phase A needs a Worker-establishment step before trigger wiring — an initial `wrangler deploy` of the built static assets (which also yields immediate `workers.dev` liveness). Bring-up sequence resolved as deploy-then-wire-then-prove (fork 2 — see `## Judge Synthesis`).
6. Workers serves static assets natively; static-asset requests are free and unlimited (not counted against request quotas). Workers Builds includes 3,000 free build minutes/month per account, 1 concurrent build on the free plan — effectively $0 at the operator's scale.
7. Workers custom domains are API-attachable and create the DNS record in the same-account zone automatically; the cutover preview must therefore read existing records first and present the diff before attach. Canonical-host policy (apex vs www) is per-project config; the non-canonical form is redirected to canonical via a zone-level Redirect Rule created at go-live (a static-assets-only Worker has no script to run a redirect in).
8. Workers static-assets projects expect a per-project Workers configuration file (`wrangler.jsonc` with an assets block) in the repo; the build output today does not produce one. The new deploy skill owns emission as a pre-push subroutine (fork 3 — see `## Judge Synthesis`).
9. Config-declared `routes` / `custom_domains` attach at deploy time. The emitted `wrangler.jsonc` must therefore declare **no** `routes`, `custom_domains`, or `workers_dev` keys, or the first CF build would publish the custom domain before the go-live Y/N gate ever runs. Custom-domain attach, redirect, and `workers.dev` policy are all API-owned at go-live.
10. Whether a push-triggered Build preserves API-set go-live state (attached custom domain, redirect rule, `workers.dev` policy) when `wrangler.jsonc` omits those keys is **unverified platform behavior**. Cloudflare's Wrangler docs lean toward treating the repo config as source of truth, which — if true on each Build — would reconcile deployed state back to the config and silently undo the API-set go-live on the next push. This is a blocking implementation-phase smoke gate, not a planning unknown to hand-wave (see `## Judge Synthesis`, fork 4 + config-sync gate).

**Framework facts:**

11. All three website blueprints share an identical manual Phase 6 (user deploys, orchestrator presents instructions only); the live URL feeds Phase 6a Analytics Apply via the `website_url` input. `advertising-landing-page` has an equivalent manual ending. `.claude/workspaces/website/blueprints/local-business-website.md`
12. `dev-cf-pages-deploy` is a `deploy_mode: satellite | pitch` discriminated union deploying to Cloudflare **Pages** with sticky account assignment, non-interactive Wrangler, and narrow REST — no GitHub integration. Its two variants carry wholly disjoint, satellite-ledger-/pitch-handoff-shaped inputs. Roughly 60–70% of its core (account resolution, env-var-pair credential resolution, redaction, typed halts, atomic evidence, liveness retries, dry-run) is host-agnostic and pattern-reusable; its connectors and stated invariants are Pages/direct-upload-shaped. `.claude/skills/dev-cf-pages-deploy/SKILL.md`
13. Secrets follow `{ secret_env: "NAME" }` conventions with operator-owned transport and `redactSecretBindings` (`.claude/docs/secret-env-operator-setup.md`). The `_shared` `secret-env` library is directly reusable.
14. Operator-edited, cross-workspace data lives under `.spec/` (project truth / "the memory"), not `.claude/` (the engine the operator does not edit); `.spec/shared/` holds cross-project assets. `.claude/docs/framework-overview.md`
15. Blueprint changes require Phase Contracts coverage (`contracts-verify.ts`) and handoff-schema validation hooks; `meta-update-skill-subroutines` carries a blocking Phase Contracts impact gate for hard-pinned blueprint usage. Phase 6a Analytics Apply is already a SPLIT-03 hard-gate-preflight phase group — the precedent for splitting the new deployment phase into prep + bring-up.

## Decision Framing

**Operator-locked decisions (not consultant forks):** Workers static assets + Workers Builds as platform and build engine; new lane only (satellite/pitch deferred); Phase 6 replaced by the automated bring-up phase; go-live as a separate operator-invoked phase; registry + per-project config residency; DNS confirm-with-preview gate; existing-record cutover handling; per-project canonical host; poll-build-then-liveness verification; repo+push operator-owned; GitHub org mirrors CF account.

**Consultant forks — all resolved in synthesis.** The four open forks plus three pinned design points were taken to one rebuttal round each and then an operator-requested rebuttal-of-rebuttal. Both consultants converged on every point; no fork is left for the operator to arbitrate. Resolutions and rationale are in `## Judge Synthesis`; the settled contract is in `## Decision`.

## Judge Synthesis

Both consultants ran independent positions, owned rebuttals, and a deeper operator-requested round. They land identically on every fork; the synthesis ratifies the convergence and pins the residual implementation-phase gate.

**Fork 1 — Skill placement → new `dev-cf-workers-deploy` via `meta-create-skill`.** Both consultants reject extending `dev-cf-pages-deploy`. Confirmed against the live skill: it is a `deploy_mode: satellite | pitch` union whose variants carry wholly disjoint, satellite-ledger-/pitch-handoff-shaped inputs and whose stated purpose is Pages, direct Wrangler, no GitHub integration `.claude/skills/dev-cf-pages-deploy/SKILL.md`. A Workers variant would be a third disjoint arm superseding the skill's purpose, riding every edit on the live satellite/pitch lane and its Phase Contracts gate, and the seeded `migrate-deploy-workers` issue would later have to gut the Pages half. A new skill carries zero regression surface for the existing lane and gives the migration a clean Workers target. The name follows the `dev-cf-pages-deploy` / `dev-cf-domain-purchase` convention. Weighed through DRY: the reuse is at the *pattern* level (replicate typed to new contracts), not the *skill* level. **No user fork remains.**

**Fork 2 — Bring-up sequence → deploy-then-wire-then-prove.** Initial `wrangler deploy` of the built `dist/` establishes the Worker (satisfying the Builds-API precondition that triggers reference an existing worker tag matching the repo `wrangler` `name`), yields immediate `workers.dev` liveness on a known-good artifact, then repo-connect + trigger-create + one CF build kicked and polled to success. "Phase A verified" = `workers.dev` liveness **and** one successful pipeline build. Both consultants note the safety property: a failed first CF build leaves the wrangler-deployed artifact live (Builds only replaces the deployment on success), so the operator never walks away from nothing-live. The non-interactive Wrangler spawn with explicit `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` is an existing proven framework pattern. **No user fork remains.**

**Fork 3 — `wrangler.jsonc` emission → the new deploy skill owns it as a pre-push `prep/emit-deploy-config` subroutine.** The apparent disagreement (Codex initially wanted the build side to own emission) dissolved once the post-push-mutation strawman was set aside: the emitter is ordered by the blueprint **before** the operator's push, never mutating a pushed repo. On the narrowed question — build skill vs Cloudflare skill — the host codebase favors the deploy skill: `dev-build-astro` is deploy-platform-agnostic, its input manifest carries no hosting key, and it explicitly prohibits "Scaffolding commands inside an existing project," enforced by `phases/environment-check` and `scripts/verify-astro-architecture.js` `.claude/skills/dev-build-astro/SKILL.md`. No repo-prep skill exists today, so a new surface is required either way; housing it in the single Cloudflare-owning skill keeps all CF contract knowledge in one place. Codex accepted this in both rebuttal rounds, with the boundary instruction synthesis now encodes: emit locally → checkpoint operator push → bring-up reads the pushed repo through Cloudflare's GitHub App. The emitted config carries the **premature-attach invariant**: minimal and preview-safe (`name`, `compatibility_date`, assets block) with **no** `routes` / `custom_domains` / `workers_dev` keys, so Phase A cannot publish the custom domain before the go-live gate. **No user fork remains.**

**Fork 4 — Build polling → one wall-clock budget covering queue + build.** Default 20 minutes (overridable in per-project config), fixed ~15s interval, terminal states mapped to typed halts `CF_BUILD_FAILED` / `CF_BUILD_TIMEOUT`, each carrying the build UUID, a dashboard deep link to the build logs, and a redacted log excerpt in deploy evidence. One budget rather than separate queue/build budgets because the free plan's 1-concurrent-build limit makes queue time normal and two budgets add config surface without changing the operator's action on halt; the halt message names queue state so a queue wait is not misread as a build hang. Codex's checklist independently endorses bounded poll + build-log references. **No user fork remains.**

**Pinned design points (both consultants agree):**

- **Canonical redirect = zone-level Redirect Rule created via API at go-live**, not Worker template code (a static-assets-only Worker has no script to run a redirect in; embedding it would re-couple build to hosting).
- **`workers.dev` after go-live + config-sync — one blocking implementation-phase smoke gate over the *entire* API-owned go-live.** The deeper round resolved this cleanly. Claude withdrew "disable `workers.dev` by default" because that default cannot be committed ahead of proof; Claude then sharpened — correctly — that config-sync is not a `workers.dev` detail: if CF Builds reconciles deployed state to the repo's `wrangler.jsonc` (which omits these keys by the premature-attach invariant), the same reconciliation that re-enables `workers.dev` would also **detach the API-attached custom domain and drop the redirect rule** on the next push. The caution must be symmetric. **Merged decision:** one empirical smoke validates whether a push-triggered Build preserves *all* API-set go-live state (custom domain + redirect rule + `workers.dev` policy) as a single gate. If it preserves them, go-live stays API-owned and `workers.dev`-disable becomes the safe default; if it reconciles to config, the full go-live state is declared into `wrangler.jsonc` at go-live via a second operator push, so it is config-declared and durable, never a transient API mutation. Either branch is operator-visible and survives rebuilds. `workers.dev` post-go-live policy is an explicit per-project config field; its default is set by the smoke result, never silently.

**Extraction timing → defer to `migrate-deploy-workers`.** Both agree on the floor (no early broad abstraction; direct `_shared` `secret-env` reuse). This issue has exactly one consumer of the would-be shared CF primitives, so "reuse is proven" cannot be demonstrated here; replicate the Pages lane's typed patterns against new website-lane contracts now and extract once the second real consumer (the migrate issue) exists. **No user fork remains.**

## Decision

Build a **new `dev-cf-workers-deploy` skill** via `meta-create-skill`, handoff-driven with partitioned subroutines mirroring the deploy-spine shape, owning both runtime phases:

- **Subroutine partition:** `prep/resolve-deploy-target` (registry + per-project config), `prep/emit-deploy-config` (pre-push `wrangler.jsonc`, domain-/route-/workers_dev-free), `validation/preflight`, `connectors/worker-establish` (initial wrangler deploy), `connectors/builds-wiring` (repo connection, trigger, env vars, first-build kick), `validation/build-poll`, `validation/workers-dev-liveness`, `phases/bring-up`; go-live set: `connectors/zone-resolve`, `validation/dns-cutover-preview` (read records, render diff, hard Y/N), `connectors/custom-domain-attach`, `connectors/canonical-redirect` (zone Redirect Rule), `validation/custom-domain-liveness`, `phases/go-live`. Production execution behind a single `deploy-core`-style script with run-script entrypoints, per the existing skill-shape contract.
- **Bring-up order:** preflight → wrangler establish-deploy → `workers.dev` liveness → repo connect → trigger create (+env vars) → kick first build → poll to success (single 20-min budget, ~15s interval) → re-verify liveness.
- **Go-live order:** zone resolve → DNS read + cutover diff → hard Y/N → custom-domain attach (API) → canonical Redirect Rule → `workers.dev` policy per config → custom-domain liveness. Governed by the config-sync smoke gate above.
- **Reuse strategy:** import `_shared` `secret-env` directly; replicate (not import) the Pages lane's typed patterns (env-pair resolution with `MISSING_ENV`, retry/backoff REST core, redacted wrangler spawn, atomic evidence, typed halt taxonomy) against new website-lane contracts. Defer any shared CF-client extraction to `migrate-deploy-workers`.
- **Config residency:** accounts registry at `.spec/shared/infrastructure/deploy-accounts.yaml` (label → `cf_account_id_env`, `cf_api_token_env`, `github_owner`), schema-validated, secrets in env per `{ secret_env }`. Per-project deploy config lives with workspace state under `.spec/workspaces/<name>/`. `.claude/docs/framework-overview.md`
- **Blueprint shape:** replace manual Phase 6 with a two-step phase group following the SPLIT-03 hard-gate-preflight precedent — **6-prep** (agent emits `wrangler.jsonc` + presents push instructions; checkpoint: operator confirms push) and **6-bringup** (preflight → establish → Builds wiring → first-build poll → `workers.dev` liveness; checkpoint: operator confirms preview URL). Analytics Apply's `website_url` is satisfied by the `workers.dev` URL at bring-up, preserving the existing Phase 6 → 6a handoff. Go-live is a separate operator-invoked phase after 6-bringup with no fixed position relative to analytics. Identical wording across all four blueprints; Phase Contracts rows + handoff schemas per blueprint; `contracts-verify.ts` clean.
- **Operator setup doc:** one doc for the per-account-pair one-time steps, cross-linked from `secret-env-operator-setup.md` rather than duplicating transport guidance; records the shared-login token-rotation caveat.

No decision fork remains for the operator. The phase is synthesized and awaiting approval to begin implementation planning.

## Dependencies

- `meta-create-skill` for scaffolding `dev-cf-workers-deploy`.
- `_shared` `secret-env` library (direct reuse).
- Cloudflare Workers Builds REST API + Wrangler (runtime).
- `contracts-verify.ts` / `framework:verify` for blueprint Phase Contracts coverage.
- Seeded follow-on `issues/open/migrate-deploy-workers.md` is the downstream consumer of any later primitive extraction.

## Detailed Checklist

### Workstream 1 — Configuration contract
- [ ] `deploy-accounts.yaml` registry at `.spec/shared/infrastructure/`: label → `cf_account_id_env`, `cf_api_token_env` (user-scoped token), `github_owner`; schema + `MISSING_ENV`-parity validation.
- [ ] Per-project deploy config: account label ref, repo name, production branch, worker/project name, custom domain(s), canonical host (apex|www), build command, output dir, optional poll-budget override, `workers.dev` post-go-live policy field; workspace-state residency under `.spec/workspaces/<name>/`.
- [ ] Build-token resolution via `GET /builds/tokens` at runtime; documented fallback to a stored env var if the API shape disallows runtime retrieval.
- [ ] Schema validation + typed halt on missing env (`MISSING_ENV` parity with secret-env conventions).
- [ ] Operator setup doc: per account pair — GitHub App install, user-scoped API token (under shared team login) with Workers Builds Configuration Edit + Workers Scripts Read, build token, env provisioning, registry entry; cross-linked from `secret-env-operator-setup.md`; records the shared-login token-rotation caveat.

### Workstream 2 — Skill construction (`dev-cf-workers-deploy` via `meta-create-skill`)
- [ ] Scaffold the skill; subroutine partition per `## Decision`; single deploy-core script ownership with run-script entrypoints on the existing skill-shape contract.
- [ ] `prep/emit-deploy-config`: emit `wrangler.jsonc` with `name`, `compatibility_date`, assets block, and **no** `routes` / `custom_domains` / `workers_dev` keys (premature-attach invariant). Ordered by the blueprint before the operator push.
- [ ] `validation/preflight`: env vars present, account fingerprint match, GitHub App connection probe (repo-connections endpoint) → `GITHUB_APP_NOT_CONNECTED`, repo/branch reachable, worker-name collision check, per-project config validated, local `wrangler.jsonc` presence + `name` match, `workers.dev` subdomain enabled (account subdomain endpoint).
- [ ] `connectors/worker-establish`: non-interactive `wrangler deploy` of built assets with explicit env (no cached login); pin wrangler as a project devDependency so local and CF-Builds wrangler resolve the same version; record both versions in evidence.
- [ ] `connectors/builds-wiring`: repo connection (`PUT /builds/repos/connections`), trigger creation (`POST /builds/triggers` with build/deploy commands, production branch), env-vars patch, first-build kick (`POST /builds/triggers/{uuid}/builds`).
- [ ] `validation/build-poll`: single wall-clock budget (default 20 min, config-overridable), ~15s interval; terminal states → `CF_BUILD_FAILED` / `CF_BUILD_TIMEOUT` carrying build UUID, dashboard log deep link, redacted log excerpt; halt message names queue state explicitly.
- [ ] `validation/workers-dev-liveness`: reuse the liveness-retry pattern (model on the existing Pages liveness subroutine).
- [ ] Go-live subroutines: `connectors/zone-resolve`; `validation/dns-cutover-preview` (read records, render create/update/replace diff, hard Y/N, posture parity with `dev-cf-domain-purchase`'s billable boundary); `connectors/custom-domain-attach` (API, auto-DNS); `connectors/canonical-redirect` (zone Redirect Rule); `workers.dev` policy application per config; `validation/custom-domain-liveness`.
- [ ] Typed halt taxonomy (const array + typed error, parity with existing pattern): `MISSING_ENV`, `INVALID_DEPLOY_CONFIG`, `GITHUB_APP_NOT_CONNECTED`, `REPO_NOT_FOUND`, `WORKER_NAME_COLLISION`, `WORKERS_DEV_DISABLED`, `CF_BUILD_FAILED`, `CF_BUILD_TIMEOUT`, `ZONE_MISSING`, `DNS_CONFLICT_UNCONFIRMED`, `LIVENESS_CHECK_FAILED`.
- [ ] Deploy evidence artifacts + redaction parity on all captured stdout/stderr/REST bodies; dry-run mode covering both phases (preview-only, no mutation).

### Workstream 3 — Blueprint wiring
- [ ] Replace Phase 6 in all four blueprints with the 6-prep / 6-bringup hard-gate pair (SPLIT-03 precedent) + operator checkpoints (push confirm, preview-URL confirm); document the manual fallback for non-Cloudflare hosts.
- [ ] Add the operator-invoked go-live phase; no fixed position relative to Phase 6a Analytics Apply.
- [ ] Preserve the `website_url` handoff into Analytics Apply (`workers.dev` at bring-up); document URL succession (`workers.dev` → custom domain after go-live) for downstream consumers.
- [ ] Add Phase Contracts rows + handoff schemas for both phases; `contracts-verify.ts` clean.

### Workstream 4 — Verification and regression
- [ ] Fixture coverage: dry-run, each typed halt, cutover-preview diff shapes, queue-state polling — no external mutation.
- [ ] **Blocking config-sync smoke (gates go-live model):** empirically verify whether a push-triggered Build preserves API-set go-live state — attached custom domain, redirect rule, and selected `workers.dev` policy — when `wrangler.jsonc` omits those keys. Branch the go-live durability model and the `workers.dev`-disable default on the result.
- [ ] Regression: satellite and pitch Pages lanes pass their fixtures byte-identical (no shared-code edits expected; assert anyway).
- [ ] `bun run hooks:typecheck`, `framework:verify`, `contracts-verify.ts` clean.
- [ ] Operator-run end-to-end smoke: disposable repo + Tamdoma account → bring-up → go-live on a test domain → push-triggered rebuild observed.

## Acceptance Criteria

- From an SEO-validated built site whose repo is already pushed to the correct GitHub org, the agent brings up a live `workers.dev` site (repo connected, trigger created, CF build succeeded, liveness verified) without any browser interaction.
- A subsequent push to the production branch triggers a Cloudflare-side rebuild with no agent involvement.
- The operator-invoked go-live phase shows the exact DNS changes (including existing records that will be replaced), requires Y/N, then attaches the configured custom domain(s) with the canonical-host policy applied (canonical attach + non-canonical Redirect Rule) and verifies liveness on the custom domain — handling the replace-an-existing-live-site cutover case.
- The emitted Phase A `wrangler.jsonc` declares no `routes` / `custom_domains` / `workers_dev` keys; no custom domain is published before the go-live Y/N gate.
- The config-sync smoke has run; the go-live durability model and the `workers.dev`-disable default are set by its result, not asserted blind.
- Deployment target (Tamdoma vs partner account) is selected purely by registry label in per-project config; no code changes per client.
- Missing one-time prerequisites (GitHub App connection, env vars, zone, `workers.dev` subdomain) produce typed halts with operator-actionable messages.
- Existing satellite and pitch deploy lanes pass their fixtures unchanged.

## Done Means

The four in-scope blueprints no longer instruct the operator to deploy by hand: an agent-executed phase brings each new website live on `workers.dev` after build approval with Cloudflare rebuilding on every push, and a second operator-invoked, preview-confirmed phase cuts the custom domain over — both against a configurable Cloudflare account, with the operator's only standing duties being the git push, the checkpoint confirmations, and the one-time per-account setup.

## Grounding Anchors

- `.claude/docs/reference-index.md` (read, partial: skills/docs/workspaces sections relevant to deployment; remaining rows not consulted)
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- `dev-cf-pages-deploy` SKILL.md is a `deploy_mode: satellite | pitch` union deploying to Cloudflare Pages with direct Wrangler and no GitHub integration (confirmed against the live frontmatter, 2026-06-11). The requested lane is GitHub-integrated and Workers-based with a disjoint input set, so extending that skill would supersede its stated invariants — confirmed support for the new-skill placement (fork 1).
- `.spec/` is project truth / "the memory" and `.claude/` is the engine the operator does not edit; `.spec/shared/` holds cross-project assets (confirmed against `framework-overview.md`, 2026-06-11) — confirms the accounts-registry residency at `.spec/shared/infrastructure/`.
- The issue slug says `pages` but the chosen platform is Workers: the slug names the operator's original pain surface (manual "Pages deployment" setup) and is retained to avoid lifecycle churn; the deliverable is a Workers lane.
- Older community/tooling reports claim Workers Builds git wiring is dashboard-only; Cloudflare's current Builds API reference documents the full API flow. The API reference is treated as authoritative; preflight still probes the repo-connection endpoint and halts with operator guidance if the GitHub App connection is absent.
- Whether CF Builds preserves API-set go-live state across a push-triggered rebuild when `wrangler.jsonc` omits `routes`/`custom_domains`/`workers_dev` is asserted from platform knowledge, not verified. Resolved as a blocking implementation-phase smoke gate with a config-declared fallback (declare full go-live state via a second operator push), not a planning hand-wave.

## Addendum Log

- 2026-06-11: Issue created from consult invocation; grill round 1 (scope) answers integrated: slug `automate-pages-deploy`; lanes = 3 website blueprints + advertising landing page; repo+push operator-owned; GitHub org mirrors CF account.
- 2026-06-11: Grill round 2 (triggers/acceptance) integrated: replace Phase 6; go-live as separate operator-invoked phase; per-project canonical host; poll CF build then liveness.
- 2026-06-11: Grill round 3 (non-goals/risk) integrated: platform pivoted to Workers static assets ("future-proof; change the deploy primitives"); registry + per-project config; DNS confirm-with-preview gate; existing-record cutover handling.
- 2026-06-11: Grill round 4 (consequences of the Workers pivot) integrated: migration scope = new lane only; Workers Builds confirmed as build engine after the user-scoped-token constraint was resolved by the shared-team-login setup; satellite/pitch migration seeded at `issues/open/migrate-deploy-workers.md`.
- 2026-06-11: Both consultants wrote independent positions, owned rebuttals, and an operator-requested rebuttal-of-rebuttal. Planning synthesis written: `plan.md` rewritten into the decision brief; all four forks + three design points resolved with full consultant convergence; new-skill placement and `.spec/shared` residency re-confirmed against live surfaces; config-sync pinned as a blocking implementation-phase smoke gate. No user fork remains; phase awaiting approval to begin implementation planning.

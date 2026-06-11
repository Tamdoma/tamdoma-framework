# Position

The brief is decision-complete on the operator-locked surface; all four remaining forks have evidence-favored answers, and the grounding pass surfaced three material design points the brief does not yet pin. Position summary:

1. **Fork 1 — placement: new skill `dev-cf-workers-deploy`, built via `meta-create-skill`.** Extending `dev-cf-pages-deploy` would mean adding a third variant to a `deploy_mode: satellite | pitch` discriminated union whose existing variants are satellite-ledger- and pitch-handoff-shaped, with a wholly disjoint input set (registry label, repo, branch, domains, canonical host) `.claude/skills/dev-cf-pages-deploy/SKILL.md`. It would also supersede that skill's stated purpose — "Deploy ... to Cloudflare Pages without browser OAuth or GitHub integration" — and mutate the production satellite/pitch lane, whose changes are exposed to a live deployment surface and to the `meta-update-skill-subroutines` blocking Phase Contracts impact gate for hard-pinned blueprint usage `.claude/docs/reference-index.md`. A new skill carries zero regression surface for the satellite/pitch lanes and gives the seeded `migrate-deploy-workers` issue a clean Workers target to adopt instead of a hybrid skill it must later strip Pages out of. The name `dev-cf-workers-deploy` follows the existing `dev-cf-pages-deploy` / `dev-cf-domain-purchase` naming convention.

2. **Fork 2 — bring-up: deploy-then-wire-then-prove.** Initial `wrangler deploy` of the already-built, SEO-validated `dist/` establishes the Worker (satisfying the Builds-API precondition that triggers reference an existing worker) and yields immediate `workers.dev` liveness on a known-good artifact; then connect the repo and create the trigger; then kick exactly one CF build (`POST /builds/triggers/{uuid}/builds`) and poll it to success. "Phase A verified" = `workers.dev` liveness **and** one successful pipeline build. This sequencing separates failure modes (artifact-deploy problems vs build-pipeline problems) and has a safety property the establish-then-first-CF-build alternative lacks: a failed first CF build leaves the wrangler-deployed artifact live rather than leaving nothing live, because Builds only replaces the deployment on success. It also proves the emitted Workers config file end-to-end before the operator walks away. The local `wrangler` spawn pattern with explicit env (`CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID`, no cached login) already exists and is proven `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`.

3. **Fork 3 — `wrangler.jsonc` emission: the new deploy skill owns it**, as a prep subroutine (`prep/emit-deploy-config`) generating the file into the project root from the per-project deploy config (worker name, assets dir, no routes — see Risks), ordered by the blueprint **after** build/SEO validation and **before** the operator's push. Not `dev-build-astro`: the build skill is deploy-platform-agnostic today (its input manifest carries no hosting knowledge) and is wrapped in architecture verification gates that know nothing of deploy config `.claude/skills/dev-build-astro/SKILL.md`. Keeping all Cloudflare contract knowledge in one skill follows the single-owner pattern the deploy spine already uses. Crucial constraint the brief implies but doesn't state: this design holds **no GitHub credentials** (GitHub side is operator-owned; CF's GitHub App mediates CF↔GitHub), so preflight cannot read the pushed repo to verify the config file landed. The guarantee is therefore: emit-before-push + local presence check + the kicked first build as the end-to-end proof.

4. **Fork 4 — polling: one wall-clock budget covering queue + build** (default 20 minutes, overridable in per-project deploy config), fixed ~15s poll interval, terminal states mapped to typed halts `CF_BUILD_FAILED` / `CF_BUILD_TIMEOUT`, each carrying the build UUID, a dashboard deep link to the build logs, and a redacted log excerpt in the deploy evidence. A single budget rather than separate queue/build budgets because the free plan's 1-concurrent-build limit makes queue time normal, and two budgets add config surface without changing the operator action on halt. Halt mechanics mirror the existing const-array + typed-error pattern `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`.

Three material points the brief should pin (feed to synthesis):

- **Premature-domain-attach risk:** the emitted `wrangler.jsonc` must declare **no routes or custom domains**. Config-declared domains attach at deploy time, which would put the custom domain live on the first CF build — before the go-live phase and its Y/N DNS gate ever runs. Domain attach must happen exclusively via API in Phase B.
- **Canonical-host redirect mechanism:** a static-assets-only Worker has no script to run redirects in. The non-canonical→canonical redirect should be a zone-level Redirect Rule created via API during go-live, not custom worker code in the repo (which would burden the repo template and re-couple build to hosting).
- **`workers.dev` after go-live:** leaving the `workers.dev` host serving after the custom domain attaches creates a duplicate-content surface — material for an SEO-centric framework. Recommend disabling the `workers.dev` route at go-live (configurable), with an implementation-time verification that subsequent Builds deploys neither re-enable it nor detach the API-attached custom domain (wrangler config-sync semantics around absent `workers_dev`/`routes` keys need empirical confirmation).

# Recommended Direction

**Skill.** New `dev-cf-workers-deploy` via `meta-create-skill`, handoff-driven with partitioned subroutines mirroring the deploy-spine shape (prep / validation / connectors / phases): `prep/resolve-deploy-target` (registry + per-project config), `prep/emit-deploy-config`, `validation/preflight`, `connectors/worker-establish` (initial wrangler deploy), `connectors/builds-wiring` (repo connection, trigger, env vars, first-build kick), `validation/build-poll`, `validation/workers-dev-liveness`, `phases/bring-up` (ordered composition), and the go-live set: `connectors/zone-resolve`, `validation/dns-cutover-preview` (read existing records, render diff, hard Y/N), `connectors/custom-domain-attach`, `connectors/canonical-redirect`, `validation/custom-domain-liveness`, `phases/go-live`. Production execution owned by a single `deploy-core.ts`-style script with run-script entrypoints, matching the existing pattern where subroutine docs describe and scripts execute `.claude/skills/dev-cf-pages-deploy/SKILL.md`.

**Reuse strategy.** Import `secret-env` read/redact directly from `_shared/libraries/` as the spine already does `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`. Replicate the *patterns* (env-pair resolution with `MISSING_ENV`, retry/backoff REST core, redacted wrangler spawn, atomic evidence writes, typed halt taxonomy) typed against new website-lane contracts rather than importing the Pages skill's libraries, which are typed to satellite `NetworkConfig` and would drag satellite contracts into the website lane `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`. Defer promotion of a shared CF client to `_shared/libraries/` to the seeded `migrate-deploy-workers` issue — that issue is the known second consumer and will see both implementations when it plans the extraction.

**Config residency.** Accounts registry in project memory, not the framework zone: `.spec/shared/` holds cross-workspace operator data while `.claude/` is the engine the operator doesn't edit `.claude/docs/framework-overview.md`. Concretely: `.spec/shared/infrastructure/deploy-accounts.yaml` (label → `cf_account_id_env`, `cf_api_token_env`, GitHub owner), schema-validated, secrets stay in env per the `{ secret_env }` convention. Per-project deploy config lives with workspace state alongside the project's other runtime artifacts.

**Blueprint shape.** Replace manual Phase 6 with a two-step phase group using the established hard-gate split precedent (Phase 6a/6b "Phase group with hard gate preflight", SPLIT-03) `.claude/workspaces/website/blueprints/local-business-website.md`: **6-prep** — agent emits `wrangler.jsonc` + presents push instructions; checkpoint: operator confirms push; **6-bringup** — preflight, worker establish, Builds wiring, first-build poll, `workers.dev` liveness; checkpoint: operator confirms preview URL. Analytics Apply's `website_url` input contract is satisfied by the `workers.dev` URL at bring-up, preserving the existing Phase 6 → 6a handoff rows (PCC-LBW-025/026 pattern). Go-live lands as a separate operator-invoked phase after 6-bringup with no fixed position relative to analytics. All four blueprints get identical wording; Phase Contracts rows and handoff schemas added per blueprint; `contracts-verify.ts` clean.

**Operator setup doc.** One doc covering the per-account-pair one-time steps (GitHub App install, user-scoped token under the shared team login with Workers Builds Configuration Edit + Workers Scripts permissions, env provisioning, registry entry), cross-linked from the existing secret-env operator setup doc rather than duplicating its transport guidance.

# Risks

1. **Wrangler config-sync semantics (highest planning uncertainty).** Whether subsequent Builds deploys preserve API-attached custom domains and a disabled `workers.dev` route when `wrangler.jsonc` omits those keys is asserted from platform knowledge, not verified. Mitigation: explicit implementation-phase empirical check in the smoke run; if semantics are hostile, fall back to declaring the go-live state into the config file at go-live time via a second operator push (degraded but safe).
2. **Builds API drift.** The plan already records the dashboard-only folklore vs current API reference tension; preflight's repo-connection probe with a typed `GITHUB_APP_NOT_CONNECTED` halt is the right containment. Inherited.
3. **Wrangler version skew** between the local establishment deploy and CF Builds' wrangler. Mitigation: pin wrangler as a devDependency in the project template so both paths resolve the same version; record both versions in deploy evidence.
4. **User-scoped token rotation** under the shared team login. Inherited from the brief; the setup doc records the re-mint procedure.
5. **`workers.dev` subdomain not enabled** on a fresh/partner account would break first liveness; add an explicit preflight check (account subdomain endpoint) with a typed halt rather than letting liveness fail opaquely.
6. **Four-blueprint wording drift.** Identical phase text duplicated across four blueprints will drift over time. Contained by identical Phase Contracts rows and the regression checklist; full dedup is out of scope here.
7. **Queue-time starvation on the free plan** (1 concurrent build) if multiple projects push together; the single 20-minute budget covers it, and the halt message should name queue state explicitly so the operator doesn't misread a queue wait as a build hang.

# Simpler Alternative

Extend `dev-cf-pages-deploy` with `deploy_mode: website`: one deploy skill, reusing the runner scaffolding, halt plumbing, and evidence writers in place. Rejected because the union's variants share almost no inputs, the skill's stated purpose and invariants would be superseded rather than extended, every edit rides on the production satellite/pitch lane and its Phase Contracts gate, and the seeded Workers migration would later need to gut the Pages half anyway — the short-term saving converts into churn on a live lane. A second simpler cut — a documented repo-prep step instead of the `prep/emit-deploy-config` subroutine — was rejected because nothing can verify the operator hand-authored the file correctly before the push, and the no-GitHub-credentials constraint means the failure surfaces only as a confusing first-build error.

# Checklist

## Workstream 1 — Configuration contract
- [ ] `deploy-accounts.yaml` registry at `.spec/shared/infrastructure/`: label → `cf_account_id_env`, `cf_api_token_env`, `github_owner`; schema + `MISSING_ENV`-parity validation.
- [ ] Per-project deploy config: account label, repo, production branch, worker name, custom domain(s), canonical host, build command, output dir, optional poll-budget override; workspace-state residency.
- [ ] Build-token resolution via `GET /builds/tokens` at runtime rather than a stored env var, falling back to documented retrieval if the API shape disallows it.
- [ ] Operator setup doc cross-linked from the secret-env setup doc; records the shared-login token-rotation caveat.

## Workstream 2 — Skill construction
- [ ] Scaffold `dev-cf-workers-deploy` via `meta-create-skill`; subroutine partition per Recommended Direction; single deploy-core script ownership.
- [ ] New typed halt taxonomy (const array + typed error, parity with the existing pattern): `MISSING_ENV`, `INVALID_DEPLOY_CONFIG`, `GITHUB_APP_NOT_CONNECTED`, `REPO_NOT_FOUND`, `WORKER_NAME_COLLISION`, `WORKERS_DEV_DISABLED`, `CF_BUILD_FAILED`, `CF_BUILD_TIMEOUT`, `ZONE_MISSING`, `DNS_CONFLICT_UNCONFIRMED`, `LIVENESS_CHECK_FAILED`.
- [ ] `prep/emit-deploy-config` emits `wrangler.jsonc` with assets block, **no routes/domains/workers_dev keys**.
- [ ] Bring-up order: preflight → wrangler establish-deploy → liveness on `workers.dev` → repo connect → trigger create (+env vars) → kick first build → poll to success → re-verify liveness.
- [ ] Go-live order: zone resolve → DNS read + cutover diff → hard Y/N → custom-domain attach (API) → canonical Redirect Rule → disable `workers.dev` route (if configured) → custom-domain liveness.
- [ ] Dry-run covers both phases shaped-evidence-only; redaction parity on all captured stdout/stderr/REST bodies.

## Workstream 3 — Blueprint wiring
- [ ] Replace Phase 6 in all four blueprints with the 6-prep/6-bringup hard-gate pair; preserve `website_url` handoff into Analytics Apply (workers.dev at bring-up).
- [ ] Add operator-invoked go-live phase; document URL succession (workers.dev → custom domain) for downstream consumers.
- [ ] Phase Contracts rows + handoff schemas per blueprint; manual fallback note for non-Cloudflare hosts retained.

## Workstream 4 — Verification and regression
- [ ] Fixture coverage: dry-run, each typed halt, cutover-preview diff shapes, queue-state polling.
- [ ] Empirical implementation-phase check: custom-domain + workers.dev-route persistence across a Builds deploy with omitted config keys (Risk 1).
- [ ] Satellite + pitch fixtures pass byte-identical (no shared-code edits expected; assert anyway).
- [ ] `bun run hooks:typecheck`, `framework:verify`, `contracts-verify.ts` clean.
- [ ] Operator-run smoke: disposable repo + Tamdoma account → bring-up → go-live on a test domain → push-triggered rebuild observed.

## Rebuttal Addendum

Pending rebuttal. To be written after Codex's independent position exists.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation; grill pass ran in place of the initial Claude position.
- 2026-06-11: Independent Claude planning position written from `planning/plan.md` plus live-surface grounding (deploy spine libraries, blueprint Phase 6 region, build-skill input manifest); `codex.md` not read. Surfaced three brief gaps for synthesis: premature-domain-attach via config keys, canonical redirect as zone Redirect Rule, workers.dev duplicate-content handling at go-live.

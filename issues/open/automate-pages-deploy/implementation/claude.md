# Position

The approved planning decision is settled and I do not re-open it: a new `dev-cf-workers-deploy` skill scaffolded through `meta-create-skill`, the partitioned subroutine set, the deploy-then-wire-then-prove bring-up order, the API-owned go-live, `.spec/`-resident config, the SPLIT-03 blueprint shape, and the blocking config-sync smoke. This position is only about *how* to execute that against the real codebase.

The host already contains a near-complete template for this skill. `dev-cf-pages-deploy` is a deploy-spine skill whose production logic lives in one owner script that all Wrangler calls, REST calls, atomic writes, halt codes, and redaction pass through, fronted by thin `run-*.ts` entrypoints and a markdown `SKILL.md` catalog. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` So the implementation is not a green-field build — it is a **disciplined replication of an existing, working spine against new Workers contracts**, reusing the host-agnostic libraries verbatim where the contract is identical and reshaping only the parts that are genuinely Workers-shaped.

The single most important execution truth from the grounding pass: the reuse boundary is sharper than "replicate the patterns" implies. Three of the existing libraries are reusable with little or no change; two need real reshaping; and one capability the existing spine does not have at all (zone-scoped REST for go-live) has to be added. Naming that split precisely up front is what keeps this from becoming a copy-paste-and-drift exercise.

**Reuse map (file-level, grounded against the live spine):**

- `wrangler-runner.ts` — reuse essentially verbatim. It already spawns `wrangler` with only `PATH` / `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`, records redacted invocations, and short-circuits on `dryRun`. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` The establish-deploy step is `wrangler deploy` instead of `wrangler pages deploy` — different args, identical runner. This is the proven no-cached-login pattern the Pages invariant depends on. `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `_shared` `secret-env` (`readSecret`, `redact`) — import directly, no copy. It is already the transitive dependency of both the runner and the REST client. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`
- `halt-codes.ts` — replicate the *shape* (closed `HALT_CODES` const array + `DeployHalt` typed error + `halt()` thrower) with the new Workers taxonomy from the plan; do not import the Pages array, because halt codes are a per-skill closed contract. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- `env-resolver.ts` — reshape, not reuse. The live resolver takes a `cf_hosting_pool[]` entry shaped `{ account_id_env, api_token_env }`; the Workers lane resolves a **registry label** to `{ cf_account_id_env, cf_api_token_env, github_owner }`, so the resolver reads the new `deploy-accounts.yaml` registry and keeps the same `MISSING_ENV` halt-on-absent-env behavior. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`
- `cf-rest.ts` — reshape and extend. The live client is purely account-scoped (`/accounts/{id}{path}`) with exactly two methods (`attachDomain`, `domainStatus`). `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts` The Workers lane needs the same `request` core (retry/backoff on 429/5xx, redact, `dryRun` short-circuit) but a much wider method surface **and a second base URL**: Builds wiring is account-scoped (`/accounts/{id}/builds/...`, `/accounts/{id}/workers/scripts`) while go-live touches zone-scoped endpoints (`/zones/{zone_id}/...` for DNS read, custom-domain attach, and the canonical Redirect Rule). That zone base does not exist in the Pages client and is the one net-new REST surface.
- `atomic-write.ts`, `contracts.ts`, `paths.ts`, `data/*.schema.json` + `data/wrangler-version.txt` — replicate the pattern (atomic JSON evidence writes validated against a schema; a pinned wrangler version file). `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`

# Recommended Direction

Build in dependency order, libraries-first, so every later layer compiles against settled contracts. Do not start at the blueprint or the config files; start at the typed core and let the skill grow outward from `deploy-core.ts`, exactly the way the Pages spine is layered.

**Stage 0 — Scaffold.** Drive `meta-create-skill` with `name: dev-cf-workers-deploy`, a 40–80-word description disambiguated from the Pages skill, `output-type: artifact`, the partitioned template (this skill has phases + repeated connector/validation units, so the catalog template is mandatory, not the whole-skill one), and the process-steps / validation-checks seeded from the plan. `.claude/skills/meta-create-skill/SKILL.md` Accept the generated `scripts/.gitkeep`, `kit/quickref.md`, and the `targeted/apply-change` default wrapper that the creator adds for `dev-` artifact skills. Treat the generated tree as a skeleton to fill, not a finished skill.

**Stage 1 — Typed core libraries.** In order: `halt-codes.ts` (new taxonomy), `contracts.ts` (handoff + registry + per-project-config + evidence types), `env-resolver.ts` (registry-label resolution reusing `readSecret`/`MISSING_ENV`), `wrangler-runner.ts` (copied, args-only delta), `cf-rest.ts` (replicated `request` core + account base + zone base + the Builds and go-live method set), `atomic-write.ts` + `paths.ts` (replicated), `data/*.schema.json` + `data/wrangler-version.txt`. Each library lands with its own typed surface before any subroutine imports it.

**Stage 2 — Subroutines as leaf executors.** One `subroutines/<partition>/<name>.md` procedure + `<name>/index.ts` leaf per unit, following the live partition layout (`prep`, `validation`, `connectors`, `phases`). `.claude/skills/dev-cf-pages-deploy/SKILL.md` Map exactly to the plan's partition: `prep/resolve-deploy-target`, `prep/emit-deploy-config`, `validation/preflight`, `connectors/worker-establish`, `connectors/builds-wiring`, `validation/build-poll`, `validation/workers-dev-liveness`, `phases/bring-up`; go-live set `connectors/zone-resolve`, `validation/dns-cutover-preview`, `connectors/custom-domain-attach`, `connectors/canonical-redirect`, `validation/custom-domain-liveness`, `phases/go-live`. Per the skill-shape contract, subroutines stay leaf executors — no sibling dispatch, no spawning — and production logic stays centralized in the core. `.claude/workflow/skill-shape-contract.md`

**Stage 3 — Core orchestration + entrypoints.** `scripts/deploy-core.ts` exports two phase functions — `runBringUp(handoffPath)` and `runGoLive(handoffPath)` — mirroring how the Pages core exports `runPerSiteDeploy` / `runPerPitchDeploy` and wraps the whole pipeline in a single try/catch that converts a `DeployHalt` into atomic `deploy_error.json` evidence. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` Two thin run scripts (`run-bring-up.ts`, `run-go-live.ts`) call them, matching the `bun .../run-per-site.ts "$ARGUMENTS"` entrypoint shape in the Pages `SKILL.md`. `.claude/skills/dev-cf-pages-deploy/SKILL.md`

**Stage 4 — `dryRun` parity across the new Builds surface.** The existing `dryRun` short-circuit returns a shaped-but-inert result in both the runner and the REST `request` core. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts` Every new Builds and go-live method must honor the same short-circuit so `dry_run` previews both phases with zero external mutation — this is a first-class requirement of the new methods, not an afterthought, because go-live mutates DNS.

**Stage 5 — Config contract.** `deploy-accounts.yaml` registry at `.spec/shared/infrastructure/` and per-project deploy config under `.spec/workspaces/<name>/`, both schema-validated, secrets by env per `{ secret_env }`. `.claude/docs/framework-overview.md` Build-token resolution via `GET /builds/tokens` at runtime with the documented stored-env fallback the plan names.

**Stage 6 — Blueprint wiring (do this once, then fan out).** Land the full edit on `local-business-website.md` first and get it green, then replicate the *identical* wording to the other three blueprints. The concrete edits, grounded against the live blueprint:

- Replace the single manual **Phase 6: Deployment** (`Skill: Manual`, user deploys) with a SPLIT-03 hard-gate pair: **6-prep** (agent emits `wrangler.jsonc`, presents push instructions; checkpoint: operator confirms push) and **6-bringup** (preflight → establish → Builds wiring → first-build poll → `workers.dev` liveness; checkpoint: operator confirms preview URL), following the existing Phase 6a Analytics-Apply preflight/execute precedent. `.claude/workspaces/website/blueprints/local-business-website.md`
- Preserve the `website_url` handoff into Phase 6a Analytics Apply — it is now produced by 6-bringup's `workers.dev` URL, satisfying the same input the live blueprint feeds from Phase 6. `.claude/workspaces/website/blueprints/local-business-website.md`
- Add the operator-invoked **go-live** phase after 6-bringup with no fixed position relative to 6a.
- Update the **Skill Assignments** table and the **Phase transitions** (`5d → 6`, `6 → 6a`) to the new phase YAML names, and document the manual non-Cloudflare fallback inline so the path survives.

**Stage 7 — Phase Contracts re-point + additions.** The live blocking-contract rows are handoff-schema rows keyed on phase YAML names: `local-business-seo-deployment-handoff` (seo-validation → deployment) and `local-business-deployment-analytics-preflight-handoff` (deployment → analytics-apply-preflight). `.claude/workspaces/website/blueprints/local-business-website.md` Re-point `consumed_by`/`produced_by` to the split phase names and add new rows for prep→bringup and bringup→golive, each with a handoff schema, so `contracts-verify.ts` stays clean across all four blueprints.

**Stage 8 — Tests, then the smoke gate.** Mirror the Pages test layout: `_helpers` (a Builds-API REST mock modeled on `cf-rest-mock.ts`, a `wrangler-shim.mjs`), `subroutines/*`, a `deploy-core.test.ts`, a `regression` test, and a guarded `smoke/real-cloudflare.test.ts`. `.claude/skills/dev-cf-pages-deploy/test/` Fixture-cover dry-run, every typed halt, the cutover-diff shapes, and queue-state polling with no external mutation. **Then** run the blocking config-sync smoke against a disposable repo + Tamdoma account to decide whether a push-triggered Build preserves API-set go-live state; branch the go-live durability model and the `workers.dev`-disable default on the result, exactly as the plan pins it.

**Sequencing call I'd defend:** land Stages 0–4 (a working, fixture-tested bring-up + go-live core in `dry_run`) **before** touching any blueprint. The blueprint edits ride a verifier gate (`contracts-verify.ts` / `framework:verify`) and are pure liability until the skill they point at actually exists and passes its own fixtures. Building the core first means the blueprint wiring is the last, smallest, most reversible step.

# Risks

Severity-ordered, each with the smallest safe mitigation:

1. **Config-sync reconciliation silently undoes go-live (highest).** If CF Builds reconciles deployed state to the repo `wrangler.jsonc` on every push, the next push detaches the API-attached custom domain and drops the Redirect Rule — not just `workers.dev`. Mitigation: the Stage 8 smoke is *blocking* and must run before the go-live durability model is declared final; ship the config-declared fallback (declare full go-live state into `wrangler.jsonc` via a second operator push) as a real code path, not a comment, so either smoke branch is executable.
2. **The zone-scoped REST surface is net-new and unproven in this codebase.** The Pages client never touches `/zones/...`; DNS read, custom-domain attach, and Redirect Rule creation are new request shapes with their own error bodies. Mitigation: build the zone base into the replicated `request` core with the same redact + retry + `dryRun` short-circuit, and fixture-test each zone method against the mock before any live call; gate the first live exercise behind `dns-cutover-preview`'s hard Y/N.
3. **Four-blueprint duplication drift.** The plan requires identical wording across four blueprints; hand-editing four files invites divergence that the Phase Contracts verifier may not fully catch. Mitigation: finalize one blueprint, then apply the byte-identical phase block to the other three in one pass and diff them against each other before running `contracts-verify.ts`.
4. **Wrangler version skew between local establish-deploy and CF-side Builds.** The local `wrangler deploy` and the CF Build run different wrangler binaries; a version gap can produce divergent output. Mitigation: pin wrangler as a project devDependency, record both the local pinned version (`data/wrangler-version.txt` pattern) and the CF Build version in deploy evidence, and assert the local version in preflight the way the Pages spine asserts it. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`
5. **Build-token retrieval shape uncertainty.** `GET /builds/tokens` returning a usable UUID at runtime is assumed from the API reference. Mitigation: implement the runtime call with the documented stored-env fallback already in the plan, and make preflight halt with an operator-actionable message (`MISSING_ENV` parity) if neither resolves.
6. **Premature-attach regression.** A future edit to `emit-deploy-config` could reintroduce `routes` / `custom_domains` / `workers_dev` keys and publish the domain before the go-live gate. Mitigation: a fixture that asserts the emitted `wrangler.jsonc` contains none of those three keys, run in CI alongside the typed-halt fixtures.
7. **Touching shared code by accident.** The reuse plan imports `_shared` `secret-env` but must not edit it. Mitigation: assert the satellite + pitch Pages fixtures pass byte-identical even though no shared-code change is expected, as the plan's regression item requires.

# Simpler Alternative

A genuinely smaller build I considered: collapse the skill to a **single `deploy-core.ts` plus two run scripts and no `subroutines/` partition** — keep the markdown catalog minimal and inline the unit logic as private functions in the core, the way much of the Pages pitch lane already lives directly in `deploy-core.ts` rather than in separate leaf files. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` This would cut the file count by roughly half and still satisfy the plan's pipeline.

I do **not** recommend it as the primary path, for one host-fit reason: the skill-shape contract and the scanner treat partitioned skills with a `## Subroutines` catalog as the norm for skills with repeated units and phases, and the plan's go-live phase is explicitly operator-invoked and separately testable from bring-up. `.claude/workflow/skill-shape-contract.md` Inlining everything makes step-level repair and targeted re-runs (the `targeted/apply-change` lane the creator adds for `dev-` skills) harder and pushes the skill toward a shape the scanner flags. The honest cost-benefit: the partition costs more files now but matches the host norm and the precedent skill it sits next to. I would only fall back to the inlined shape if `meta-create-skill` plus the partition proves materially heavier than the Pages skill in practice — and I would surface that as a deviation rather than choose it silently.

A second, narrower simplification I *do* fold in: do not write a bespoke retry/backoff or redaction layer — the existing `request` core and `wrangler-runner` already encode both, so the "simpler" move is maximal reuse of those two, not a fresh implementation.

# Checklist

### Stage 0 — Scaffold
- [ ] Run `meta-create-skill` with `dev-cf-workers-deploy`, partitioned template, disambiguated 40–80-word description, process-steps + validation-checks from the plan.
- [ ] Confirm generated `scripts/.gitkeep`, `kit/quickref.md`, `targeted/apply-change` wrapper, and a placeholder-free tree.

### Stage 1 — Typed core libraries
- [ ] `halt-codes.ts`: new closed `HALT_CODES` array (`MISSING_ENV`, `INVALID_DEPLOY_CONFIG`, `GITHUB_APP_NOT_CONNECTED`, `REPO_NOT_FOUND`, `WORKER_NAME_COLLISION`, `WORKERS_DEV_DISABLED`, `CF_BUILD_FAILED`, `CF_BUILD_TIMEOUT`, `ZONE_MISSING`, `DNS_CONFLICT_UNCONFIRMED`, `LIVENESS_CHECK_FAILED`) + `DeployHalt` + `halt()`.
- [ ] `contracts.ts`: handoff types for both phases, registry entry type, per-project deploy-config type, deploy-evidence types.
- [ ] `env-resolver.ts`: resolve registry label → `{ cf_account_id_env, cf_api_token_env, github_owner }` via `readSecret`, `MISSING_ENV` on absent env.
- [ ] `wrangler-runner.ts`: copy verbatim; only the establish-deploy args differ (`wrangler deploy`).
- [ ] `cf-rest.ts`: replicate `request` core (retry/backoff/redact/`dryRun`) with an account base **and** a zone base; methods — `connectRepo`, `getWorkerTag`, `getBuildToken`, `createTrigger`, `patchTriggerEnvVars`, `kickBuild`, `getBuildStatus`, `resolveZone`, `readDnsRecords`, `attachCustomDomain`, `createRedirectRule`, `setWorkersDevPolicy`.
- [ ] `atomic-write.ts` + `paths.ts` replicated; `data/*.schema.json` + `data/wrangler-version.txt` pinned.

### Stage 2 — Subroutines (leaf executors, `.md` + `index.ts`)
- [ ] `prep/resolve-deploy-target`, `prep/emit-deploy-config` (emit `wrangler.jsonc` with `name` + `compatibility_date` + assets block and **no** `routes`/`custom_domains`/`workers_dev`).
- [ ] `validation/preflight` (env present, account fingerprint, GitHub App connection probe → `GITHUB_APP_NOT_CONNECTED`, repo/branch reachable, worker-name collision, local `wrangler.jsonc` presence + name match, `workers.dev` subdomain enabled).
- [ ] `connectors/worker-establish` (initial `wrangler deploy`), `connectors/builds-wiring` (repo connection, trigger create, env-vars patch, first-build kick).
- [ ] `validation/build-poll` (single 20-min wall-clock budget, ~15s interval, queue-state-aware halts), `validation/workers-dev-liveness`.
- [ ] Go-live: `connectors/zone-resolve`, `validation/dns-cutover-preview` (read records, render create/update/replace diff, hard Y/N), `connectors/custom-domain-attach`, `connectors/canonical-redirect` (zone Redirect Rule), `validation/custom-domain-liveness`, `phases/bring-up`, `phases/go-live`.

### Stage 3 — Core orchestration + entrypoints
- [ ] `deploy-core.ts` exports `runBringUp` / `runGoLive`, each wrapping the pipeline in one try/catch → atomic `deploy_error.json` on `DeployHalt`.
- [ ] `run-bring-up.ts` / `run-go-live.ts` thin entrypoints; `SKILL.md` `## Process` shows both `bun .../run-*.ts "$ARGUMENTS"` lines.
- [ ] `SKILL.md` frontmatter + `## Subroutines` catalog + `## Invariants` (no cached login; no domain keys before go-live; redaction on all captured output).

### Stage 4 — dry-run parity
- [ ] Every Builds and go-live REST method honors the `dryRun` short-circuit; `dry_run` previews both phases with zero mutation.

### Stage 5 — Config contract
- [ ] `deploy-accounts.yaml` at `.spec/shared/infrastructure/`; per-project deploy config under `.spec/workspaces/<name>/`; both schema-validated.
- [ ] Build-token resolution via `GET /builds/tokens` with stored-env fallback.
- [ ] Operator setup doc cross-linked from `secret-env-operator-setup.md`; records shared-login token-rotation caveat.

### Stage 6 — Blueprint wiring
- [ ] `local-business-website.md` first: replace manual Phase 6 with 6-prep / 6-bringup hard-gate pair + checkpoints; add operator-invoked go-live phase; preserve `website_url` → Analytics Apply; document non-Cloudflare manual fallback; update Skill Assignments + Phase transitions.
- [ ] Replicate the byte-identical phase block to `national-brand-website`, `ecommerce-website`, `advertising-landing-page`; diff the four against each other.

### Stage 7 — Phase Contracts
- [ ] Re-point `*-seo-deployment-handoff` / `*-deployment-analytics-preflight-handoff` rows to split phase names; add prep→bringup and bringup→golive handoff-schema rows per blueprint; `contracts-verify.ts` clean.

### Stage 8 — Verification + regression + smoke
- [ ] Test layout mirrors the Pages skill: `_helpers` (Builds-API mock + wrangler shim), `subroutines/*`, `deploy-core.test.ts`, `regression`, guarded `smoke/real-cloudflare.test.ts`.
- [ ] Fixtures: dry-run, each typed halt, cutover-diff shapes, queue-state polling, emitted-`wrangler.jsonc`-has-no-domain-keys.
- [ ] Regression: satellite + pitch Pages fixtures pass byte-identical.
- [ ] `bun run hooks:typecheck`, `framework:verify`, `contracts-verify.ts` clean.
- [ ] **Blocking config-sync smoke** run; go-live durability model + `workers.dev`-disable default set by its result; config-declared fallback path exercised.
- [ ] Operator end-to-end smoke: disposable repo + Tamdoma account → bring-up → go-live on a test domain → push-triggered rebuild observed.

## Rebuttal Addendum

Pending rebuttal. To be written after Codex's independent implementation position exists in `implementation/codex.md`, answering that position only.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation.
- 2026-06-11: Independent Claude implementation position written from `implementation/plan.md` + inherited `planning/plan.md`, grounded against the live `dev-cf-pages-deploy` deploy spine (`deploy-core.ts`, `cf-rest.ts`, `wrangler-runner.ts`, `env-resolver.ts`, `halt-codes.ts`, `SKILL.md`), `meta-create-skill`, the skill-shape contract, and the live `local-business-website.md` Phase 6 / 6a / Phase Contracts shape. `codex.md` not read.

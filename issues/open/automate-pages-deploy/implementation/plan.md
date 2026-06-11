# Implementation Brief

Issue: `issues/open/automate-pages-deploy/`

## Inherited Intent Snapshot

- **Requested change:** Build the new `dev-cf-workers-deploy` skill and wire it into the four in-scope blueprints so the agent automates Cloudflare Workers bring-up (and a separate operator-invoked custom-domain go-live) instead of the operator doing per-project browser dashboard setup.
- **Execution outcome sought:** A working, fixture-tested deploy spine — replicated from the live `dev-cf-pages-deploy` architecture against Workers contracts — that emits a preview-safe `wrangler.jsonc`, establishes the Worker, wires Workers Builds, polls the first build, proves `workers.dev` liveness, and (separately) previews+confirms a DNS cutover before attaching the custom domain and canonical redirect; selectable per project by account-registry label with no per-client code change.
- **Why this implementation matters now:** Every website blueprint currently ends in a fully manual Phase 6 ("Deployment is entirely user-managed"), repeated browser work per project; this retires that work for new sites while keeping push-to-GitHub as the rebuild trigger.
- **Constraints and exclusions:** Platform is Cloudflare Workers static assets + Workers Builds (not Pages). New lane only — satellite/pitch Pages migration is deferred to `issues/open/migrate-deploy-workers.md`. Repo creation + initial push stay operator-owned. No early shared-CF-client extraction beyond direct `_shared` `secret-env` reuse. The existing satellite/pitch Pages lane must not regress.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a disciplined replication of a proven spine, not a green-field build.
- **Execution trigger:** Planning approved and implementation synthesis complete; advance to `I-ready` on operator approval, then execute.

## Implementation Scope

- A new `dev-cf-workers-deploy` skill scaffolded via `meta-create-skill` (partitioned template), owning both runtime phases (bring-up, go-live) behind a single `deploy-core`-style script with thin run entrypoints, on the existing skill-shape contract.
- A three-arm discriminated handoff `deploy_action: "prep" | "bring_up" | "go_live"`, each branch carrying its own required inputs (resolved during this synthesis from the convergence of both consultants — see `## Judge Synthesis`).
- The full subroutine partition (`prep`, `validation`, `connectors`, `phases`) from the approved planning decision.
- The accounts registry + per-project deploy config contract, schema-validated, `.spec/`-resident.
- Blueprint edits replacing manual Phase 6 with the SPLIT-03 hard-gate pair plus an operator-invoked go-live phase across the four in-scope blueprints, including Phase Contracts coverage.
- Operator setup documentation for the one-time per-account-pair prerequisites.
- A blocking config-sync smoke that decides the go-live durability model and the `workers.dev`-disable default.

## Non-Goals

Inherited verbatim from `planning/plan.md` `## Non-Goals`:

- No automation of GitHub repo creation, git init, or the initial push (operator-owned).
- No mockup client-preview deploy automation.
- No migration of the satellite (PBN) or pitch Pages lanes — deferred to `issues/open/migrate-deploy-workers.md`.
- No Netlify/Vercel/other-host automation; manual deploy survives only as a documented fallback for non-Cloudflare hosts.
- No domain registration (owned by `dev-cf-domain-purchase`).
- No GitHub Actions build engine — Workers Builds is the engine.
- No Google Search Console automation.
- No shared Cloudflare-client extraction inside this issue beyond direct `secret-env` reuse.

Implementation-phase additions:

- No editing of `_shared` `secret-env` or any `dev-cf-pages-deploy` file — the Pages lane is imported-from and pattern-replicated, never modified.
- No rewriting of the planning decision; the approved planning surface is fixed and only the execution plan is authored here.

## Deliverables

- `.claude/skills/dev-cf-workers-deploy/` — full skill: `SKILL.md` catalog, `kit/quickref.md`, partitioned `subroutines/<partition>/<name>.md` + `<name>/index.ts` leaf executors, `scripts/deploy-core.ts` + thin run entrypoints, `scripts/libraries/*`, `data/*.schema.json` + `data/wrangler-version.txt`, `test/` mirror.
- Accounts registry `.spec/shared/infrastructure/deploy-accounts.yaml` + per-project `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`, both schema-validated.
- Blueprint updates for `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`: Phase 6 → 6-prep/6-bringup hard-gate pair + operator-invoked go-live; `website_url` handoff preserved; Phase Contracts rows + handoff schemas; `contracts-verify.ts` clean.
- Operator setup doc cross-linked from `secret-env-operator-setup.md`, recording the shared-login token-rotation caveat.
- The executed config-sync smoke result and the durability model + `workers.dev`-default it sets.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. The host already contains a near-complete template (the `dev-cf-pages-deploy` deploy spine); the implementation reuses the host-agnostic libraries verbatim where the contract is identical, reshapes only the genuinely Workers-shaped parts, and adds exactly one net-new REST surface (the zone base). Naming that reuse boundary precisely up front is what keeps this from drifting into a copy-paste-and-diverge exercise.

## Reuse Map (file-level, grounded against the live spine)

Confirmed against the live `dev-cf-pages-deploy` libraries on 2026-06-11:

- **`wrangler-runner.ts` — copy near-verbatim, reshape exactly two constants.** The spawn path, the env allow-list (`PATH` / `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`), the stdout/stderr redaction, the `dryRun` inert-result short-circuit, and the retry/backoff loop are fully generic and reused as-is. Only two values are Pages-local and must change for Workers: the `quotaExhausted` regex (`too many pages projects | project limit`) and the default `failureCode` (`WRANGLER_PROJECT_FAILED`). The establish-deploy call is `wrangler deploy` instead of `wrangler pages deploy` — different caller args, identical runner. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`
- **`_shared` `secret-env` (`readSecret`, `redact`) — import directly, no copy.** Already the transitive dependency of both the runner and the REST client. `.claude/skills/_shared/libraries/secret-env/index.ts`
- **`cf-rest.ts` — replicate the `request` core, lift the base off the hardcoded interpolation, add a second base + the wider method set.** The live `request` core carries the 429/5xx retry+backoff, `redact` on every body, and the `dryRun` short-circuit — all reused — but it hardcodes the account base directly into the fetch URL (`https://api.cloudflare.com/client/v4/accounts/${id}${path}`) and exposes only two methods (`attachDomain`, `domainStatus`). The Workers client (new file, no import) copies that core and **parameterizes it by base URL**: an account base for Builds wiring (`/accounts/{id}/builds/...`, `/accounts/{id}/workers/scripts`) and a **net-new zone base** for go-live (`/zones/{zone_id}/...` DNS read, custom-domain attach, canonical Redirect Rule). The zone base exists nowhere in the live spine — it is the one truly new REST surface and must be named in the client design, not discovered mid-runtime. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- **`halt-codes.ts` — replicate the shape, new taxonomy.** Closed `HALT_CODES` const array + `DeployHalt` typed error + `halt()` thrower, with the Workers taxonomy below. Do not import the Pages array; halt codes are a per-skill closed contract. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- **`env-resolver.ts` — reshape, not reuse.** The live resolver reads a `cf_hosting_pool[]` entry `{ account_id_env, api_token_env }`; the Workers resolver resolves a **registry label** to `{ cf_account_id_env, cf_api_token_env, github_owner }` from `deploy-accounts.yaml`, keeping the same `readSecret` + `MISSING_ENV`-on-absent-env behavior. `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`
- **`atomic-write.ts`, `contracts.ts`, `paths.ts`, `data/*.schema.json` + `data/wrangler-version.txt` — replicate the pattern.** Atomic JSON evidence writes validated against a schema; a pinned wrangler-version file asserted in preflight. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`

## Judge Synthesis

Both consultants ran independent positions and owned rebuttals. They converge on the whole skill shape, the reuse floor, the premature-attach invariant, and the blocking config-sync smoke. Three residual refinements were resolved here on confirmed host-codebase evidence; four points where Claude conceded Codex fold straight in. No fork is left for the operator.

**Conceded to Codex (fold in):**

- **Handoff = three-arm discriminant.** `deploy_action: "prep" | "bring_up" | "go_live"` replaces Claude's two-function (`runBringUp` / `runGoLive`) framing. The approved blueprint puts the operator's git push *between* 6-prep (`emit-deploy-config`) and 6-bringup, so prep is a genuinely separate runtime invocation, not bring-up's first stage. Three operator touchpoints → three arms, matching the host's discriminated-union convention (`dev-cf-pages-deploy`'s `deploy_mode: satellite | pitch`).
- **Per-project config path = `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`.** The `infrastructure/` segment mirrors the shared registry's `.spec/shared/infrastructure/` symmetrically. Planning left the leaf unpinned, so this is a clean sharpening.
- **Prerequisite halts as a preflight principle.** The feature hinges on one-time GitHub App install + user-scoped token per account pair; preflight halts with *specific* prerequisite codes, never vague deploy failures.
- **Contract-first before deep runtime.** Lock the public contracts (handoff discriminant, evidence schemas, emitted `wrangler.jsonc` shape, subroutine IDs, blueprint phase names) *before* runtime work, so the runtime never compiles against names the blueprint verifier later rejects. This becomes Stage 1, ahead of the libraries.

**Resolved on confirmed grounding (the three residual forks):**

- **REST base split — name the two-base structure now; pin exact endpoints against the API docs at coding time.** Claude said name the account/zone split up front; Codex cautioned against freezing the base split before reading the API reference. Both are right about different things. The live `request` core literally hardcodes the account base into its fetch URL, so reaching `/zones/...` is impossible without lifting the base out — that is a structural design fact, not a detail to discover, so the **two-base structure is named in the plan**. But the specific endpoint paths and which operations are account- vs zone-scoped are confirmed against Cloudflare's live API reference *during implementation*, not frozen from memory. **Merged:** parameterize the replicated core by base; account base for Builds, zone base for go-live; treat exact paths/methods as docs-confirmed-at-coding.
- **Wrangler runner — copy near-verbatim, reshape exactly two Pages-local constants.** Grounding shows the runner mechanics are fully generic; only the `quotaExhausted` regex and the default `failureCode` are Pages-flavored. **Merged:** Claude's "verbatim" is correct for the spawn/env/redact/dryRun/retry core; Codex's "preserve-then-reshape" caution is correct for exactly those two constants. Copy the file, swap the two values, change the caller args.
- **Blueprint parity — byte-identical inserted block, semantic/contract parity at the seams.** The *new* deployment phase block (6-prep / 6-bringup / go-live narrative + checkpoints) is byte-identical across the four blueprints. The *integration points* — phase-transition wiring, Skill Assignments rows, and the per-blueprint-prefixed Phase Contracts row names (e.g. `local-business-seo-deployment-handoff`) — are fitted to each blueprint's existing vocabulary, because forcing literal identity there would fight existing contract identifiers. **Merged acceptance test is `contracts-verify.ts` clean across all four, not a literal four-way diff** — Claude's identity where it is safe (new prose), Codex's semantic parity where identity would collide with existing names.

**Smoke gating (both agree, made explicit):** the config-sync smoke is an implementation-phase gate that decides the *go-live durability model* and must not block Phase A. Phase A (bring-up) is shippable on `workers.dev`; Phase B (go-live) durability is blocked until the smoke proves whether a push-triggered Build preserves API-set state (custom domain + redirect rule + `workers.dev` policy) or reconciles it to the repo `wrangler.jsonc` — in which case the full go-live state is config-declared via a second operator push. Either branch is an executable code path, not a comment.

## Ordered Execution Structure

Build in dependency order so every later layer compiles against settled contracts. Stages 0–5 yield a working, fixture-tested bring-up + go-live core in `dry_run` **before** any blueprint edit; the blueprint wiring rides a verifier gate and stays the last, smallest, most reversible step.

**Stage 0 — Scaffold.** `meta-create-skill` with `name: dev-cf-workers-deploy`, partitioned (catalog) template, a 40–80-word description disambiguated from the Pages skill, `output-type: artifact`, process-steps + validation-checks seeded from this plan. Accept the generated `scripts/.gitkeep`, `kit/quickref.md`, and `targeted/apply-change` wrapper; treat the tree as a skeleton to fill.

**Stage 1 — Pin public contracts (contract-first).** Before runtime work, settle in `contracts.ts` and `SKILL.md`: the `deploy_action: "prep" | "bring_up" | "go_live"` handoff discriminant with each branch's required inputs; evidence/output schemas; the emitted `wrangler.jsonc` shape; the subroutine IDs; and the blueprint phase YAML names. These are the names Stages 2–8 and the blueprint verifier compile against.

**Stage 2 — Typed core libraries.** In order: `halt-codes.ts` (new closed taxonomy), `contracts.ts` (handoff + registry + per-project-config + evidence types), `env-resolver.ts` (registry-label resolution reusing `readSecret` / `MISSING_ENV`), `wrangler-runner.ts` (copied core, two reshaped constants, args-only call delta), `cf-rest.ts` (replicated `request` core parameterized by base + account base + net-new zone base + the Builds and go-live method set), `atomic-write.ts` + `paths.ts` (replicated), `data/*.schema.json` + `data/wrangler-version.txt` (pinned).

**Stage 3 — Subroutines as leaf executors.** One `subroutines/<partition>/<name>.md` procedure + `<name>/index.ts` leaf per unit, leaf-only (no sibling dispatch, no spawning), production logic centralized in the core: `prep/resolve-deploy-target`, `prep/emit-deploy-config`, `validation/preflight`, `connectors/worker-establish`, `connectors/builds-wiring`, `validation/build-poll`, `validation/workers-dev-liveness`, `phases/bring-up`; go-live — `connectors/zone-resolve`, `validation/dns-cutover-preview`, `connectors/custom-domain-attach`, `connectors/canonical-redirect`, `validation/custom-domain-liveness`, `phases/go-live`.

**Stage 4 — Core orchestration + entrypoints.** `scripts/deploy-core.ts` dispatches on `deploy_action`, wrapping each phase pipeline in one try/catch that converts a `DeployHalt` into atomic `deploy_error.json` evidence. Three thin run scripts — `run-prep.ts`, `run-bring-up.ts`, `run-go-live.ts` — match the `bun .../run-*.ts "$ARGUMENTS"` entrypoint shape. `SKILL.md` frontmatter + `## Subroutines` catalog + `## Invariants` (no cached login; no domain/route/`workers_dev` keys before go-live; redaction on all captured output).

**Stage 5 — dry-run parity.** Every Builds and go-live REST method honors the `dryRun` short-circuit so `dry_run` previews both phases with zero external mutation — first-class because go-live mutates DNS.

**Stage 6 — Config contract.** `deploy-accounts.yaml` at `.spec/shared/infrastructure/` (label → `cf_account_id_env`, `cf_api_token_env`, `github_owner`); per-project deploy config at `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` (account label, repo, production branch, worker/project name, custom domain(s), canonical host, build command, output dir, optional poll-budget override, `workers.dev` post-go-live policy). Both schema-validated; secrets by env per `{ secret_env }`. Build-token resolution via `GET /builds/tokens` at runtime with the documented stored-env fallback.

**Stage 7 — Blueprint wiring (one, then fan out).** Land the full edit on `local-business-website.md` first and get it green. Replace the single manual **Phase 6** with the SPLIT-03 hard-gate pair — **6-prep** (agent emits `wrangler.jsonc`, presents push instructions; checkpoint: operator confirms push) and **6-bringup** (preflight → establish → Builds wiring → first-build poll → `workers.dev` liveness; checkpoint: operator confirms preview URL) — and add the operator-invoked **go-live** phase after 6-bringup. Preserve the `website_url` → Phase 6a Analytics Apply handoff (now produced by 6-bringup's `workers.dev` URL). Update Skill Assignments + Phase transitions; document the non-Cloudflare manual fallback inline. Then apply the **byte-identical inserted phase block** to the other three blueprints, fitting only the per-blueprint seams (transition wiring, Skill Assignments rows, contract row names) to each blueprint's existing vocabulary.

**Stage 8 — Phase Contracts re-point + additions.** Re-point the live handoff rows (`*-seo-deployment-handoff`, `*-deployment-analytics-preflight-handoff`) to the split phase names and add prep→bringup and bringup→golive handoff-schema rows per blueprint, so `contracts-verify.ts` stays clean across all four.

**Stage 9 — Tests, then the smoke gate.** Mirror the Pages test layout: `_helpers` (a Builds-API REST mock modeled on `cf-rest-mock.ts`, a `wrangler-shim.mjs`), `subroutines/*`, `deploy-core.test.ts`, a `regression` test, a guarded `smoke/real-cloudflare.test.ts`. Fixture-cover dry-run, every typed halt, cutover-diff shapes, queue-state polling, and the emitted-`wrangler.jsonc`-has-no-domain-keys assertion — no external mutation. **Then** run the blocking config-sync smoke against a disposable repo + Tamdoma account; branch the go-live durability model and the `workers.dev`-disable default on the result.

## Risks

Severity-ordered, each with the smallest safe mitigation:

1. **Config-sync reconciliation silently undoes go-live (highest).** If CF Builds reconciles deployed state to the repo `wrangler.jsonc` on every push, the next push detaches the API-attached custom domain and drops the Redirect Rule — not just `workers.dev`. Mitigation: the Stage 9 smoke is *blocking* and runs before the go-live durability model is final; ship the config-declared fallback (declare full go-live state into `wrangler.jsonc` via a second operator push) as a real code path, so either branch is executable.
2. **The zone-scoped REST base is net-new and unproven in this codebase.** The live client never touches `/zones/...`; DNS read, custom-domain attach, and Redirect Rule creation are new request shapes with their own error bodies. Mitigation: build the zone base into the replicated `request` core with the same redact + retry + `dryRun` short-circuit, fixture-test each zone method against the mock before any live call, and gate the first live exercise behind `dns-cutover-preview`'s hard Y/N.
3. **Four-blueprint duplication drift.** Hand-editing four files invites divergence the verifier may not fully catch. Mitigation: finalize one blueprint, apply the byte-identical phase block to the other three in one pass, diff the inserted blocks against each other, and treat `contracts-verify.ts` clean as the acceptance test.
4. **Wrangler version skew between local establish-deploy and CF-side Builds.** Local `wrangler deploy` and the CF Build run different binaries; a version gap can diverge output. Mitigation: pin wrangler as a project devDependency, record both the local pinned version (`data/wrangler-version.txt`) and the CF Build version in evidence, and assert the local version in preflight.
5. **Build-token retrieval shape uncertainty.** `GET /builds/tokens` returning a usable UUID at runtime is assumed from the API reference. Mitigation: implement the runtime call with the documented stored-env fallback and a `MISSING_ENV`-parity preflight halt if neither resolves.
6. **Premature-attach regression.** A future edit to `emit-deploy-config` could reintroduce `routes` / `custom_domains` / `workers_dev` and publish the domain before the go-live gate. Mitigation: a CI fixture asserting the emitted `wrangler.jsonc` contains none of those three keys.
7. **Hidden operator prerequisite work.** The feature depends on one-time GitHub App install + user-scoped token per account pair. Mitigation: specific prerequisite halts (`GITHUB_APP_NOT_CONNECTED` and the broader preflight set), never vague deploy failures; the operator-setup doc enumerates the one-time steps.
8. **Touching shared code by accident.** The plan imports `_shared` `secret-env` but must not edit it. Mitigation: assert satellite + pitch Pages fixtures pass byte-identical even though no shared-code change is expected.

## Review Addendum

- 2026-06-11 (merge-issue, BLOCKED — held in `D-merge`): Merge cannot proceed safely. The managed branch `worktree-automate-pages-deploy` sits at `34289f99` (the `I-ready` advance), which is an ancestor of `main` and behind it — `merge-branch.ts` reports `fast-forward, 0 commits`. Every post-`I-ready` lifecycle advance on `main` (`implement`/`check`/`review-smoke`/`approve`, commits `f8da8f39`→`c1892e50`) was a one-line `state.yaml` phase bump that committed **no implementation**. All real deliverables exist only as **uncommitted working-tree changes inside the worktree** and are absent from `main` HEAD: new skill `.claude/skills/dev-cf-workers-deploy/` (full tree), `.spec/shared/infrastructure/deploy-accounts.yaml`, the four blueprint edits (local-business / national-brand / ecommerce / advertising-landing-page), `.claude/docs/{reference-index,secret-env-operator-setup}.md`, three `.claude/hooks/tests/*.ts`, and `.gitignore`. `auto-commit-if-dirty.ts` refused because the worktree dirty set also carries a lifecycle artifact (`issues/open/automate-pages-deploy/implementation/plan.md`); its remedy is to author lifecycle state from the control root, not the worktree. A blind merge would merge nothing and then prune the worktree, destroying the work. No push, no broadcast, worktree preserved (NOT pruned). Awaiting operator decision on the recovery path.

## Regression Checklist

- [ ] `dev-cf-pages-deploy` satellite and pitch fixtures pass byte-identical (no shared-code edit expected; assert anyway).
- [ ] `_shared` `secret-env` unchanged; its consumers unaffected.
- [ ] Emitted Phase A `wrangler.jsonc` declares no `routes` / `custom_domains` / `workers_dev` keys (CI fixture).
- [ ] Every Builds and go-live REST method honors the `dryRun` short-circuit (zero mutation in `dry_run`).
- [ ] `website_url` → Phase 6a Analytics Apply handoff preserved across all four blueprints (now sourced from `workers.dev` at 6-bringup).
- [ ] The inserted deployment phase block is byte-identical across the four blueprints; per-blueprint seams fit existing vocabulary.
- [ ] `contracts-verify.ts` clean across all four blueprints after re-point + additions.

## Verification Steps

- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run framework:verify` clean.
- [ ] `contracts-verify.ts` clean.
- [ ] New skill unit/fixture tests green: config parsing, typed halt mapping, DNS diff rendering, build-poll terminal states (queue-state-aware), liveness checks, dry-run no-mutation evidence, emitted-config-key assertion.
- [ ] **Blocking config-sync smoke** run on a disposable repo + Tamdoma account; durability model + `workers.dev`-disable default set by its result; the config-declared fallback path exercised.
- [ ] Operator end-to-end smoke: disposable repo + Tamdoma account → bring-up → go-live on a test domain → push-triggered rebuild observed.

## Rollout Notes

- Phase A (bring-up) is shippable on `workers.dev` independently; Phase B (go-live) durability stays blocked until the config-sync smoke passes or the config-declared fallback is implemented (Codex's Phase-A-first path, adopted as the smoke-contingent fallback).
- The skill ships dry-run-capable from Stage 5; both phases can be previewed against a real account with zero mutation before any live cutover.
- Per-account one-time prerequisites (GitHub App install, user-scoped token, env provisioning, registry entry) are operator-owned and documented; the skill halts with specific prerequisite codes when they are absent.

## Done Means

The four in-scope blueprints no longer instruct the operator to deploy by hand: an agent-executed phase brings each new website live on `workers.dev` after build approval with Cloudflare rebuilding on every push, and a second operator-invoked, preview-confirmed phase cuts the custom domain over — both against a configurable Cloudflare account selected by registry label, with the operator's only standing duties being the git push, the checkpoint confirmations, and the one-time per-account setup. The skill passes its own fixtures, the Pages lane regresses cleanly, and the config-sync smoke has set the go-live durability model.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/secret-env-operator-setup.md`

## Doc/Code Tensions

- `cf-rest.ts` `request` core hardcodes the account base into its fetch URL and exposes exactly two methods (`attachDomain`, `domainStatus`) — confirmed live 2026-06-11. The go-live zone base (`/zones/{zone_id}/...`) exists nowhere in the live client, so the Workers client must lift the base out of the core and add it; the account/zone split is a named structural decision, while the exact endpoint paths are confirmed against Cloudflare's API reference at coding time (resolves the REST-base fork).
- `wrangler-runner.ts` spawn/env/redact/`dryRun`/retry are generic and reusable as-is; only the `quotaExhausted` regex and the default `failureCode` (`WRANGLER_PROJECT_FAILED`) are Pages-local — confirmed live 2026-06-11. Reuse is copy-the-core + reshape-two-constants (resolves the runner-reuse fork: "verbatim" for mechanics, "reshape" for those two values).
- Whether CF Builds preserves API-set go-live state across a push-triggered rebuild when `wrangler.jsonc` omits `routes`/`custom_domains`/`workers_dev` is asserted from platform knowledge, not verified — carried from planning as the blocking implementation-phase smoke gate with a config-declared fallback.
- The issue slug says `pages` but the platform is Workers; the slug names the operator's original pain surface and is retained to avoid lifecycle churn.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation; awaiting planning synthesis.
- 2026-06-11: Both implementation consultants wrote independent positions and owned rebuttal addendums (state `I-synth`). Implementation synthesis written: `implementation/plan.md` rewritten from scaffold into the execution brief. Folded in the four points Claude conceded to Codex (three-arm `deploy_action` handoff, `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` config path, prerequisite-halt preflight principle, contract-first-before-runtime ordering). Resolved the three residual forks on confirmed grounding: REST base split named structurally with exact endpoints docs-confirmed-at-coding (`cf-rest.ts` request core hardcodes the account base, two methods); Wrangler runner copy-near-verbatim + reshape exactly two Pages-local constants (`wrangler-runner.ts` mechanics generic); blueprint parity = byte-identical inserted block + semantic/contract parity at the seams with `contracts-verify.ts` clean as the acceptance test. Config-sync smoke pinned as gating go-live durability only, Phase A shippable. No user fork remains; phase awaiting approval to advance to `I-ready`.

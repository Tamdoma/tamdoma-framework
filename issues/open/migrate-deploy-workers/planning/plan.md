# Planning Brief

Issue: `issues/open/migrate-deploy-workers/`
Seed: `issues/open/migrate-deploy-workers.md`

## User Intent Snapshot

- **Requested change:** Migrate the satellite (`deploy_mode: satellite`) and pitch (`deploy_mode: pitch`) deployment lanes — and the satellite teardown path — from Cloudflare Pages to Cloudflare Workers static assets, reusing the Workers primitives delivered by `automate-pages-deploy`.
- **Outcome sought:** Satellite and pitch deploys run `wrangler deploy` of the built output with a generated per-site Workers configuration, custom domains attach through the Workers custom-domains API (auto-creating the DNS record in the same-account zone), liveness verifies on the Workers-served hosts, and teardown drives a defined, tested Workers end-state. The host-agnostic deploy core (account pool selection, env/secret resolution, redaction, liveness retries, atomic evidence writes, halt codes, ledger transitions) survives unchanged.
- **Why this matters now:** Cloudflare has moved new platform development to Workers; `wrangler pages` nudges migration. Once `automate-pages-deploy` ships the website lane on Workers, the framework's deployment layer is permanently split across two platforms, with the higher-volume satellite fleet sitting on the maintenance-direction one.
- **Constraints and exclusions:** Hard implementation dependency barrier on `automate-pages-deploy`'s Workers connectors (planning may start earlier). Direct upload stays the model — no git integration or Workers Builds in these lanes. The website/landing lane is excluded (owned by `automate-pages-deploy`). No changes to the domain purchase lane beyond field compatibility. No forced migration work before the operator makes the fleet-policy decision.
- **Decision trigger:** Planning is approved when the consultants converge on the live-fleet policy recommendation, the Workers teardown end-state, the schema-evolution shape, and the connector adoption path from `automate-pages-deploy`, and the operator signs off the synthesis — including the explicitly operator-owned fleet-policy call.

## Observed Symptom

The satellite and pitch deployment lanes — and the satellite teardown path — are built entirely on Cloudflare Pages: direct-upload deploys through `wrangler pages deploy`, custom-domain attachment through the Pages projects domains REST surface, `pages.dev` liveness hosts, and a teardown stage whose end-state is "archive the CF Pages project."

Concrete live evidence:

- `dev-cf-pages-deploy` SKILL.md states its purpose as deploying to Cloudflare Pages "without browser OAuth or GitHub integration"; its connector subroutines are `connectors/wrangler-project` (Pages project create), `connectors/wrangler-deploy`, and `connectors/cf-custom-domain` (Pages REST) (`.claude/skills/dev-cf-pages-deploy/SKILL.md`).
- `cf-rest.ts` hardcodes the Pages domains endpoints (`/pages/projects/<name>/domains`) and a Pages-specific quota detector (`/quota|too many pages projects|project limit/i`) (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`).
- Teardown stage 2 calls `archiveCfPagesProject`, builds an `archive-project` handoff against `site.cf_pages_project`, requires the `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT` connector entrypoint, and reports `cf_pages_projects[]` rows (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`).
- The ledger site rows carry `cf_pages_project_name`; the network config carries `cf_pages_project_name_template`, `cf_pages_compatibility_date`, `cf_account_project_hard_limit`, and a `cloudflare_pages` provider enum (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`, `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`).

## Expected Behavior

Satellite and pitch deploys run on Workers static assets: `wrangler deploy` of the built output with a generated per-site Workers configuration, custom domains attached through the Workers custom-domains API, liveness verified on the Workers-served hosts (with the satellite lane's exposure policy decided in planning), and teardown driving a defined Workers end-state. Evidence writes, ledger guarantees, halt codes, and redaction behave exactly as the Pages lane provides today.

## Violated Intent

Framework deploy primitives should ride Cloudflare's supported-forward platform so the satellite fleet's full lifecycle (deploy, audit, drip cadence, status reporting, teardown) does not keep accumulating operational weight on a product line Cloudflare has placed in maintenance direction, and so the framework does not maintain two parallel platform-specific connector stacks indefinitely.

## Broken Systemic Contract

The deployment-primitive layer hardcodes "Cloudflare Pages project" as the unit of hosting throughout the satellite/pitch lanes: project naming, upload commands, domain-attach endpoints, liveness host shapes, ledger fields, and the teardown end-state all assume it. Workers has no equivalent of the Pages "archive project" operation, so the teardown contract cannot be renamed across — its end-state must be redefined. Platform identity leaks through every layer instead of being confined to the connector boundary.

## Scope

- The satellite (`deploy_mode: satellite`) and pitch (`deploy_mode: pitch`) deployment lanes and their connector subroutines under `.claude/skills/dev-cf-pages-deploy/`.
- Teardown stage 2's Pages-project archive semantics and its handoff contract in `.claude/skills/admin-pbn-network-teardown/`.
- The network ledger, network config, deploy log, deploy index, and teardown report schemas that carry Pages fields.
- Contract fixtures and the real-Cloudflare smoke suite for the deploy and teardown skills (`.claude/skills/dev-cf-pages-deploy/test/`, including `test/smoke/real-cloudflare.test.ts`, and the teardown skill's fixture tiers).
- The live fleet itself: existing satellite sites are deployed and serving on Pages, so the migration has an operational policy dimension, not just a code dimension.

## Non-Goals

- The website/landing-page deployment lane (owned by `automate-pages-deploy`).
- Domain registration (owned by `dev-cf-domain-purchase`); only field compatibility may be touched.
- Git-integration machinery, Workers Builds, and the user-scoped-token constraint — the satellite lane is direct-upload by design.
- Forced migration execution before the operator records the fleet-policy decision.

## Deliverables

- Reworked platform connectors for satellite and pitch modes: per-site generated Workers configuration, `wrangler deploy` upload, Workers custom-domains attach, Workers-host liveness — adopted from or shared with the `automate-pages-deploy` primitives.
- A redefined, tested Workers teardown end-state with documented stage-2 semantics and an updated handoff contract.
- Versioned/extended schemas (ledger, network config, deploy evidence, teardown report) under which Pages-era and Workers-era site records coexist legibly.
- Updated contract fixtures and real-Cloudflare smoke coverage for the Workers lane; Pages-era fixtures stay green for as long as the chosen fleet policy keeps Pages sites alive.
- A recorded live-fleet policy decision with its rollout consequences stated.
- Superseded/rewritten skill documentation (`dev-cf-pages-deploy` SKILL.md purpose and invariants are Pages-shaped today).

## Inputs Reviewed

- Imported seed report: `issues/open/migrate-deploy-workers.md` (also recorded as `seed_path` in `state.yaml`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`), including each side's independent position, rebuttal addendum, and the operator-requested rebuttal-of-rebuttal round.
- The live Workers deployment surface `.claude/skills/dev-cf-workers-deploy/` as the real dependency anchor (the `automate-pages-deploy` issue root cited by the seed does not exist in this checkout).
- Live codebase surfaces listed under `## Grounding Anchors`.

## Findings

1. **The pipeline core is centralized and mostly host-agnostic.** Production deployment is owned by `scripts/deploy-core.ts` so all Wrangler calls, REST calls, atomic writes, halt codes, and redaction pass through one implementation (`.claude/skills/dev-cf-pages-deploy/SKILL.md`). Platform-coupled library modules: `cf-rest.ts` (Pages endpoints + Pages quota regex), `wrangler-runner.ts`, `project-name.ts`. Host-agnostic library modules: `env-resolver.ts`, `atomic-write.ts`, `ledger.ts`, `halt-codes.ts`, `dist-tree-hash.ts`. This matches the seed's 60–70% host-agnostic estimate.
2. **The Workers quota detector already exists; only the Pages-named config is the gap.** The Pages library's `quotaExhausted` matches "too many pages projects | project limit" (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`), but the live Workers library already ships a Workers-shaped detector — `/quota|too many workers|worker limit|script limit/i`, raising the platform-neutral `CF_ACCOUNT_QUOTA_EXHAUSTED` halt (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 44–45, 101, 106, 226; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`). So the quota workstream is not "author a Workers detector" but "discriminate the Pages-named pool limit `cf_account_project_hard_limit` by platform and wire it to the existing Workers detector," with a smoke-pass sanity check on the live Workers error string (`.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`).
3. **Ledger state names are already platform-agnostic; only fields are coupled.** `site_state`/`network_state` enums (`deploying`, `live`, `tearing_down`, `archived`, …) carry no platform identity; the coupling is in `cf_pages_project_name` and teardown's `tear_down_archive_path`/report fields (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`). The terminal `archived` state can survive the migration verbatim; only the connector semantics behind it change.
4. **Teardown stage 2 is connector-isolated but contract-coupled.** `archiveCfPagesProject` is one connector call behind a typed handoff (`mode: "archive-project"`, `project_name: site.cf_pages_project ?? <network>-<site>`) and an env-resolved entrypoint; the report shape (`cf_pages_projects[]`) and the handoff mode string leak Pages identity into the durable contract (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`).
5. **Satellite `dist/` is immutable input.** The deployer never mutates `07-build/dist/` (`.claude/skills/dev-cf-pages-deploy/SKILL.md`), and the satellite lane has no repo — so the per-site Workers configuration (assets block, worker name, compatibility date) must be generated at deploy time outside `dist/`, not committed anywhere.
6. **The real dependency is a live library, not a phantom sibling issue.** The seed cited `automate-pages-deploy` as the source of the Workers primitives, but no `issues/open/automate-pages-deploy/` root exists in this checkout. The live Workers deployment surface is `.claude/skills/dev-cf-workers-deploy/`, which already owns static-assets `wrangler deploy`, a Workers custom-domain REST attach (PUT), `workers.dev`/custom-domain liveness, the quota detector, and redaction/retry behind its own `scripts/deploy-core.ts` (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). That skill is deliberately **website-shaped**, though: it requires GitHub repo identity (`repo_owner`/`repo_name`/`repo_id`), wires Workers Builds (`connectors/builds-wiring`), and splits into `prep | bring_up | go_live` with an operator-confirmed cutover gated on `config_sync_smoke`. Pulling its orchestration into the satellite lane would import all of that and break the locked direct-upload / no-Builds constraint. The reusable boundary is therefore the **library leaf** level (REST client, static-assets config renderer, Wrangler runner, liveness helpers, quota detector, redaction/retry), not the orchestration level.
7. **Workers host shape introduces a satellite-specific exposure question — with an in-code mechanism already present.** Pages preview hosts were `<project>.pages.dev`; Workers serves `<worker>.<account-subdomain>.workers.dev`, where the account subdomain is shared by every Worker on the hosting account — a new cross-site fingerprint for a fleet that avoids correlation surfaces. The disable mechanism is not novel: `dev-cf-workers-deploy` already writes `workers_dev: false` from the `workers_dev_post_go_live: disable_after_config_sync` option, exercised in its tests (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`). The satellite lane has no preview/go-live split, so it can emit `workers_dev: false` from its single deploy. The narrowed empirical item is first-deploy/domain timing — whether the custom domain (same-account-zone DNS auto-created) is reliably servable and verifiable without any transient `workers.dev` first-liveness fallback — not "does route-disable work."
8. **Teardown's delete-Worker operation is genuinely net-new.** The live Workers REST client exposes only GET/POST/PUT leaves and carries no DELETE method and no delete-Worker operation (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). So the chosen delete-after-snapshot end-state cannot assume idempotency from REST semantics — the deletion connector must be authored and its idempotency proven against the live API before deletion is made the only allowed end-state.
9. **Fixture surface is substantial and layered.** The deploy skill ships unit/subroutine tests, a concurrent-ledger-write regression test, and a real-Cloudflare smoke test (`.claude/skills/dev-cf-pages-deploy/test/`); the teardown skill ships fixture-driven safety-gate and contract-shape smoke tiers (per `.claude/docs/reference-index.md`). Both must gain Workers-lane coverage without losing Pages-era coverage while the fleet policy keeps Pages sites alive.

## Judge Synthesis

Both consultants ran independent positions, one rebuttal round each, and an operator-requested rebuttal-of-rebuttal round. They converged on every technical fork; the only decision left to a human is the operator-owned fleet policy, where both recommend the same default. The five planning forks resolve as follows, weighed through the host-codebase fit and the QA/Systems/Security/Scale/Intent/DRY lenses.

- **Fork 1 — Live-fleet policy → natural attrition (operator sign-off required).** New satellite/pitch sites deploy on Workers once the direct-upload connector exists; existing live Pages sites stay on Pages until their normal teardown. Forced migration would re-deploy and re-attach domains across the whole live network at once — a single correlated hosting-fingerprint change of exactly the kind the satellite tooling engineers around (Security/Intent lenses). Natural attrition's cost is bounded and mechanical: teardown dispatches per site on a platform discriminator, and the ledger's terminal states are already platform-neutral (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`). The decision remains the operator's; this is the recommendation presented for sign-off.
- **Fork 2 — Teardown Workers end-state → delete-after-snapshot, behind a verification gate.** Stage 1 already snapshots the deliverables tree to an immutable hashed archive before any destructive step, and the report/ledger machinery (`tear_down_archive_path`, terminal `archived`) is platform-agnostic (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`). The Workers end-state is: retire the domain, detach/remove custom-domain routing, then delete the Worker script. Grounding correction both sides accepted in the deeper round: the live Workers REST client has **no DELETE method and no delete-Worker operation** (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`), so deletion is net-new code whose idempotency must be proven against the live API before it becomes the only allowed end-state. Route-removal + `workers_dev: false` is retained as an acceptance-preserving **implementation contingency** if deletion idempotency cannot be verified — not an operator-facing co-equal fork. "Detach domains only" is rejected as insufficient because `archived` must mean "no longer publicly served by the framework-owned hosting unit."
- **Fork 3 — Schema evolution → additive platform discriminator, not parallel versions.** Add `hosting_platform: cloudflare_pages | cloudflare_workers` (absent ⇒ legacy `cloudflare_pages`) plus Workers fields (`cf_worker_name`, compatibility date) alongside the existing Pages fields, with conditional requirements keyed on the discriminator, and bump `_schema_version`. One schema validating both generations beats side-by-side versions because every ledger consumer (audit, drip cadence, status report, teardown) reads one shape and mixed-platform networks under natural attrition are representable in a single document (DRY/Systems lenses). The state enums need no change (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`).
- **Fork 4 — Connector adoption → reuse `dev-cf-workers-deploy` at the library-leaf boundary.** The phantom `automate-pages-deploy` dependency is replaced by the live surface. Reuse the REST client, static-assets config renderer, Wrangler runner, liveness helpers, quota detector, and redaction/retry pattern — but **not** the website orchestration (`prep | bring_up | go_live`), GitHub repo identity, Workers Builds wiring, or the `config_sync_smoke` gate, which would violate the locked direct-upload / no-Builds constraint (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). The website lane's `connectors/custom-domain-attach` is itself wired to the go-live durability model and cannot be imported wholesale — only the REST client beneath it.
- **Fork 5 — Satellite host exposure → emit `workers_dev: false` from the single deploy, verify on the custom domain only.** The mechanism already exists in code (`dev-cf-workers-deploy` writes `workers_dev: false` from `disable_after_config_sync`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`). The satellite lane has no preview/go-live split, so it disables the public `workers.dev` host from its first and only deploy rather than via a post-cutover toggle. Pitch mode keeps its own host semantics (pitch artifacts serve on an operator-chosen `target_host`). Cloudflare Access is left out of scope as heavier than an anonymity-oriented fleet needs. The remaining empirical item is narrowed to first-deploy/domain timing, not whether route-disable works.
- **Quota (the "hidden sixth surface") → discriminate config, reuse the existing detector.** The Workers-shaped quota detector already exists and raises the platform-neutral `CF_ACCOUNT_QUOTA_EXHAUSTED` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 44–45). The work is to discriminate the Pages-named pool limit `cf_account_project_hard_limit` by platform and wire it to that detector, with a smoke-pass check on the live Workers error string — not to author a detector.

Grounded reusable-primitive inventory after this synthesis: static-assets config renderer, Wrangler runner, custom-domain REST attach client, liveness helpers, redaction/retry, and the Workers quota detector — all already present at the library level in `dev-cf-workers-deploy`. The single genuinely net-new connector is the teardown delete-Worker operation. The host-agnostic deploy core (account selection, secrets, redaction, liveness retry engine, atomic evidence writes, halt codes, ledger transitions) stays intact; the migration is confined to connectors, schemas, fixtures, and the teardown end-state.

## Decision

Migrate the satellite and pitch deployment lanes — and satellite teardown stage 2 — from Cloudflare Pages to Workers static assets by reshaping the platform-coupled connector leaves while preserving the host-agnostic deploy core. Concretely:

1. Factor the direct-upload-compatible Workers library leaves out of `dev-cf-workers-deploy` (REST client, static-assets config renderer, Wrangler runner, liveness helpers, quota detector, redaction/retry) into an importable boundary both lanes share; exclude the website orchestration, GitHub identity, Workers Builds, and the go-live durability model.
2. Replace the Pages connector leaves in the satellite/pitch lane: per-site Workers config generated at deploy time outside immutable `dist/`, `wrangler deploy` upload, Workers custom-domain attach, custom-domain liveness with `workers_dev: false` from the single deploy, and Workers-discriminated quota handling.
3. Define teardown stage 2 as delete-after-snapshot (retire domain → detach routing → delete Worker), authoring and smoke-verifying an idempotent deletion connector; retain route-removal + `workers_dev: false` as the implementation contingency if idempotency cannot be verified.
4. Evolve the affected schemas with an additive `hosting_platform` discriminator so Pages-era and Workers-era records coexist and validate in one model.
5. Adopt **natural attrition** as the fleet policy, with a self-terminating dual-platform window (last Pages site reaching `archived` triggers a follow-up cleanup issue that removes the Pages connector path and Pages-era fixtures) — **pending operator sign-off**.

Inherited operator-locked decisions (settled, not re-opened): Workers static assets is the target platform; direct upload stays the model (no git integration / Workers Builds); the website lane is excluded; no forced migration before the operator's fleet-policy call.

**Status: awaiting operator approval of the fleet policy (natural attrition) and of this synthesis to advance to implementation planning.** Every technical fork is resolved; no fork remains where evidence is balanced between paths.

## Detailed Checklist

### Workstream 1 — Library-leaf factoring (dependency)
- [ ] Factor the direct-upload-compatible Workers leaves out of `dev-cf-workers-deploy` into an importable boundary: REST client, static-assets config renderer, Wrangler runner, liveness helpers, quota detector, redaction/retry (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).
- [ ] Explicitly exclude from reuse: the `prep | bring_up | go_live` orchestration, GitHub repo identity (`repo_owner`/`repo_name`/`repo_id`), Workers Builds wiring (`connectors/builds-wiring`), the `config_sync_smoke` gate, and `connectors/custom-domain-attach`'s go-live durability model (import only the REST client beneath it).
- [ ] Dependency barrier: implementation starts only once those leaves exist as importable code (the closest source today is `dev-cf-workers-deploy`, to be factored — not the absent `automate-pages-deploy` issue); planning proceeds now.
- [ ] Verify first-deploy/domain timing against live Cloudflare: whether a Worker with `workers_dev: false` is attachable, reachable, and verifiable through the same-account-zone custom domain without any transient `workers.dev` first-liveness fallback.

### Workstream 2 — Connector rework (satellite + pitch)
- [ ] Per-site Workers configuration generator: worker name (replacing `project-name.ts` Pages naming from `cf_pages_project_name_template`), assets block over `07-build/dist/`, compatibility date, `workers_dev: false` — generated at deploy time, never written into `dist/`.
- [ ] Replace `connectors/wrangler-project` (Pages project create) with Worker-establishment semantics; replace `wrangler pages deploy` with `wrangler deploy` in `wrangler-runner.ts` usage.
- [ ] Replace the Pages domains REST calls in `cf-rest.ts` with the factored Workers custom-domains attach/status; preserve the retry/backoff, redaction, and halt-code contract.
- [ ] Quota: discriminate `cf_account_project_hard_limit` by platform and wire it to the existing Workers detector (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 44–45) — no new detector; smoke-pass sanity check on the live Workers error string.
- [ ] Pitch mode adaptation: map `target_project_name`/`pitch_deploy_mode` (subfolder | subdomain) onto Workers (worker + custom domain or route); preserve the pitch evidence contract, the no-satellite-ledger-transition rule, and pitch's own host semantics (`target_host`).
- [ ] Liveness: emit `workers_dev: false` and verify on the custom domain only for satellites; keep the bounded-retry engine unchanged.

### Workstream 3 — Teardown end-state (delete-after-snapshot)
- [ ] Author an idempotent Worker-deletion connector (none exists today — the live REST client has no DELETE leaf) and smoke-verify against the live API: delete-of-absent is a no-op, and whether deleting a script with bound custom domains auto-releases them or requires explicit detach first.
- [ ] Document stage-2 Workers semantics: retire domain → detach/remove custom-domain routing → delete Worker; abort boundary and cooldown behavior; `archived` means "no longer publicly served by the framework-owned hosting unit."
- [ ] Encode route-removal + `workers_dev: false` as the acceptance-preserving contingency if deletion idempotency cannot be verified — an implementation fallback, not an operator-facing co-equal fork.
- [ ] Rework the `archive-project` handoff mode, `cf_pages_project` field, `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT` entrypoint, and `cf_pages_projects[]` report rows into platform-correct equivalents — discriminated so Pages-era teardown reports remain parseable.
- [ ] Stage 2 dispatches per site on the platform discriminator and handles mixed-platform networks in one run (natural attrition).

### Workstream 4 — Schema evolution (additive discriminator)
- [ ] Add `hosting_platform: cloudflare_pages | cloudflare_workers` (absent ⇒ legacy `cloudflare_pages`) plus Workers fields (`cf_worker_name`, compatibility date) with conditional requirements; bump `_schema_version`. Apply to: `ledger.schema.json`, `pbn-network-config.schema.json` (provider enum, naming template, compatibility date, hard limit), deploy log/deploy index evidence shapes (generated via `generate-schemas.ts`), and the teardown report/handoff schemas.
- [ ] Both platform generations of site records validate; fixtures cover a mixed-generation ledger; every ledger consumer (audit, drip cadence, status report, teardown) gets a regression pass against it.
- [ ] Domain purchase lane: field-compatibility check only (`08-domain/purchase_log.json` propagation stays untouched).

### Workstream 5 — Fleet policy and rollout (natural attrition)
- [ ] Operator sign-off on natural attrition recorded here and in the implementation plan's rollout notes; state explicit pacing rules forbidding batch re-deploys that would recreate a correlated fingerprint event.
- [ ] Self-terminating dual-platform window: the last Pages site reaching `archived` triggers a follow-up cleanup issue that removes the Pages connector path and Pages-era fixtures.

### Workstream 6 — Fixtures, smoke, and regression
- [ ] Workers-lane unit/contract fixtures mirroring the existing Pages coverage (deploy-core, subroutines, concurrent-ledger-write).
- [ ] Real-Cloudflare smoke for the Workers lane (`test/smoke/`), gated the same way the Pages smoke is.
- [ ] Teardown fixture tiers updated for the new stage-2 semantics, including mixed-platform networks under natural attrition.
- [ ] Pages-era fixtures remain green for as long as the fleet policy keeps Pages sites alive.
- [ ] `bun run hooks:typecheck` and the affected `test:*` framework scripts pass.

### Workstream 7 — Documentation supersession
- [ ] Rewrite `dev-cf-pages-deploy` SKILL.md purpose/invariants (currently Pages-shaped); decide whether the skill name itself migrates (coupled to the library-leaf factoring in Workstream 1).
- [ ] Update `.claude/docs/reference-index.md` rows for the affected skills at merge time.

## Acceptance Criteria

- A satellite site and a pitch artifact can deploy end-to-end on Workers static assets with custom domain attached and liveness verified, writing the same evidence and ledger guarantees the Pages lane provides today.
- Teardown executes a defined, tested Workers end-state; stage-2 semantics are documented and fixture-covered.
- Affected schemas are versioned and both platform generations of site records validate.
- Contract fixtures and the smoke suite pass against the Workers lane; existing Pages-era fixtures remain green for as long as the chosen fleet policy keeps Pages sites alive.
- The live-fleet policy is an explicit recorded decision with its rollout consequences stated.

## Done Means

A new satellite site or pitch artifact deploys, serves, and tears down entirely on Workers primitives with unchanged evidence and ledger guarantees, the operator's fleet policy for existing Pages sites is recorded and honored, and no skill or schema asserts "Cloudflare Pages project" as the unit of hosting outside whatever Pages support the fleet policy intentionally retains.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/framework-overview.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`

## Doc/Code Tensions

- Seed anchor `dev-cf-pages-deploy/SKILL.md` — **confirmed**: purpose ("without browser OAuth or GitHub integration", Pages throughout), connector table, and invariants are Pages-shaped exactly as the seed states; rewriting/superseding them is recorded planning work, not accidental divergence.
- Seed anchor `cf-rest.ts` — **confirmed**: Pages domains endpoints and a Pages-specific quota regex; the quota detector is an additional platform coupling the seed did not name explicitly.
- Seed anchor `teardown-core.ts` — **confirmed**: stage-2 `archive-project` handoff, `cf_pages_project` ledger field, Pages-named connector entrypoint env var, and `cf_pages_projects[]` report rows; Workers has no archive equivalent, so the end-state contract must be redefined (expected planning work).
- Seed claim "four-plus schema surfaces" — **confirmed and sharpened**: `ledger.schema.json` (`cf_pages_project_name`), `pbn-network-config.schema.json` (provider enum `cloudflare_pages`, `cf_pages_project_name_template`, `cf_pages_compatibility_date`, `cf_account_project_hard_limit`), plus the deploy evidence shapes generated by the skill's `generate-schemas.ts` and the teardown report/handoff shapes in `teardown-core.ts`.
- Vocabulary: the seed says "satellite-network (PBN)"; the codebase uses both ("satellite network" in prose, `pbn` in skill prefixes and schema filenames). Resolved term for this issue's artifacts: **satellite**, with `pbn`-prefixed paths cited verbatim.
- Planning dependency anchor `issues/open/automate-pages-deploy/planning/plan.md` — **diverged (resolved at synthesis)**: no `issues/open/automate-pages-deploy/` issue root exists in this checkout. The dependency is restated as a contract — importable direct-upload Workers static-assets primitives with halt/redaction/retry parity — whose live source today is `.claude/skills/dev-cf-workers-deploy/`, to be factored at the library-leaf level (its `prep | bring_up | go_live` orchestration, GitHub identity, and Workers Builds wiring are website-shaped and excluded).
- Workers REST surface `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — **confirmed**: exposes only GET/POST/PUT leaves (PUT at 127/238, GET at 146/157/191/202, POST at 168/179/214) with no DELETE method and no delete-Worker operation, so teardown's delete-after-snapshot end-state needs a net-new, idempotency-verified deletion connector.
- Workers quota detector `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (lines 44–45) and `wrangler-runner.ts` — **confirmed**: a Workers-shaped detector (`/quota|too many workers|worker limit|script limit/i`) already raises the platform-neutral `CF_ACCOUNT_QUOTA_EXHAUSTED` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`); the quota work is config discrimination plus wiring, not authoring a detector.
- `workers_dev: false` precedent `dev-cf-workers-deploy/scripts/deploy-core.ts` + `data/project-deploy.schema.json` — **confirmed**: the `workers_dev_post_go_live: disable_after_config_sync` option writes `workers_dev: false`, so satellite host-disable is an existing config mechanism, narrowing fork 5's empirical item to first-deploy/domain timing.

## Addendum Log

- 2026-06-11: Issue imported from portable seed `issues/open/migrate-deploy-workers.md`; planning brief translated from the seed with all five seed anchors re-resolved against live surfaces (all confirmed); single-issue import (acceptance-coupled contract migration; no qualifying series split).
- 2026-06-13: Codex planning position pass recorded the missing `automate-pages-deploy` artifact versus the live `dev-cf-workers-deploy` surface as a doc/code tension.
- 2026-06-13: Planning synthesis written — both consultant positions plus both rebuttal addendums and the operator-requested rebuttal-of-rebuttal round merged into one decision brief; all five forks resolved or converged (natural attrition, delete-after-snapshot behind a verification gate, additive discriminator, library-leaf reuse of `dev-cf-workers-deploy`, `workers_dev: false` from the single deploy); awaiting operator sign-off on the fleet policy to advance to implementation planning.

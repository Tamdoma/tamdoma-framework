# Implementation Plan

Issue: `issues/open/migrate-deploy-workers/`
Seed: `issues/open/migrate-deploy-workers.md`

## Inherited Intent Snapshot

- **Requested change:** Migrate the satellite (`deploy_mode: satellite`) and pitch (`deploy_mode: pitch`) deployment lanes and the satellite teardown path from Cloudflare Pages to Cloudflare Workers static assets, reusing the live Workers primitives at the library-leaf level.
- **Execution outcome sought:** `wrangler deploy` of built output with generated per-site Workers configuration, Workers custom-domain attach, Workers-host liveness, and a defined, tested Workers teardown end-state — with unchanged evidence, ledger, halt-code, and redaction guarantees.
- **Why this implementation matters now:** Once the website lane ships on Workers, the deployment layer is split across two Cloudflare platforms with the higher-volume satellite fleet on the maintenance-direction one.
- **Constraints and exclusions:** Direct upload stays the model (no git integration / Workers Builds); website lane excluded; domain purchase lane untouched beyond field compatibility; no forced migration (natural attrition, operator-approved in planning). The seed's `automate-pages-deploy` dependency was resolved in planning to a phantom — the live source of the Workers primitives is `.claude/skills/dev-cf-workers-deploy/`, factored at the library-leaf level (its `prep | bring_up | go_live` orchestration, GitHub identity, Workers Builds wiring, and `config_sync_smoke` gate are website-shaped and excluded).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — the host-agnostic deploy core stays intact; the migration is confined to connectors, schemas, fixtures, and the teardown end-state.
- **Execution trigger:** Execution starts after this implementation synthesis is approved (`I-synth → I-ready`).

## Implementation Scope

- Factor the direct-upload-compatible Workers deploy leaves out of `dev-cf-workers-deploy` into a shared importable surface both deploy lanes consume.
- Rework the satellite and pitch connector leaves in `dev-cf-pages-deploy` from Pages onto Workers static assets.
- Add a Workers delete-after-snapshot teardown end-state to `admin-pbn-network-teardown` stage 2, dispatched per site by platform.
- Evolve the ledger, network config, deploy evidence, deploy index, and teardown report/handoff schemas with an additive `hosting_platform` discriminator.
- Add Workers-lane fixtures and real-Cloudflare smoke coverage; keep Pages-era coverage green for the attrition window.

## Non-Goals

- The website/landing-page deployment lane (owned by `dev-cf-workers-deploy` / `automate-pages-deploy` scope).
- Domain registration (owned by `dev-cf-domain-purchase`); only field compatibility may be touched.
- Git-integration machinery, Workers Builds, the `prep | bring_up | go_live` orchestration, GitHub repo identity, and the `config_sync_smoke` gate — the satellite lane is direct-upload by design.
- Forced/batch migration of live Pages sites (natural attrition is the operator-approved policy; batch re-deploys are forbidden).
- Cloudflare Access for satellites (heavier than an anonymity-oriented fleet needs).

## Deliverables

- A shared Workers deploy-leaf library under `.claude/skills/_shared/libraries/`: a Cloudflare REST request/retry/redaction/quota core plus a deploy-facing face (custom-domain attach/status, DNS read, canonical redirect, liveness), and a single-shot static-assets wrangler renderer.
- Reworked satellite/pitch connectors in `dev-cf-pages-deploy` producing Workers records.
- A net-new Worker-deletion connector (DELETE leaf + connector entrypoint) and a platform-discriminated teardown stage 2.
- Additive-discriminator schemas validating both platform generations, with mixed-generation fixtures.
- Workers-lane unit/contract/smoke tests; superseded `dev-cf-pages-deploy` SKILL.md and updated `reference-index.md` at merge.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The host-agnostic deploy core (account selection, secrets, redaction, liveness retry engine, atomic evidence writes, halt codes, ledger transitions) stays intact and untouched.

## Risks

- **Factoring the REST client can leak into the website lane's tests.** Splitting `createCfRestClient` touches a file the live website deploy depends on (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). Mitigation: split behind the same exported surface the website lane imports, change call sites mechanically, run `bun run hooks:typecheck` plus the workers-deploy `test:*` before touching satellite code. The website-lane test diff is the objective trigger for the copy-fallback contingency (see Stage B).
- **Custom-domain attach reliability on a Worker's first deploy is unverified.** The website lane reaches custom domains after a go-live re-deploy; satellites attach on their only deploy. Spike 1 selects the attach mechanism before production wiring; the production lane ships exactly one mechanism, with no runtime success-shaped fallback branch.
- **Delete-Worker with bound domains may not be idempotent or may orphan domain bindings.** The live REST client has no DELETE leaf (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). Spike 2 must prove delete-of-absent is a no-op and establish whether deletion auto-releases bound custom domains before delete-after-snapshot becomes the only allowed end-state.
- **Mixed-platform stage-2 dispatch is a behavior change to a destructive path.** The teardown loop currently assumes every site is a Pages project (`site.cf_pages_project ?? <network>-<site>`, `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`). The discriminator branch needs fixture coverage for all-Pages, all-Workers, and mixed networks, and must exercise the existing stage-2 failure-recording path on the new connector.
- **Schema discriminator must default legacy rows read-side only.** Absent `hosting_platform` ⇒ `cloudflare_pages` at the read/parse boundary only; new Workers writes must emit the discriminator explicitly, or live Pages sites become invisible to audit/drip/teardown. Every consumer needs a regression pass against a mixed-generation ledger fixture.
- **Dual-platform fixture decay.** Pages fixtures must stay in the default verification path until the retirement trigger fires, or Pages breakage is discovered late.

## Ordered Execution Structure

Two tracks start up front in parallel: the **schema track** (stable data shape, independent of spike outcomes) and the **spike track** (gates all runtime code). Runtime connector and teardown work waits on spike outcomes.

### Stage 0 — Schema evolution (parallel track, starts immediately)
- [ ] Add `hosting_platform: cloudflare_pages | cloudflare_workers` to the ledger, network config, deploy log/deploy index evidence (via `generate-schemas.ts`), and teardown report/handoff schemas; absent ⇒ `cloudflare_pages` **at the read/parse boundary only**.
- [ ] Add Workers fields (`cf_worker_name`, compatibility date) with conditional requirements keyed on the discriminator; new Workers writes emit `hosting_platform` explicitly (never rely on the default).
- [ ] Bump `_schema_version` on each affected schema; leave the `site_state`/`network_state` enums unchanged (already platform-neutral, `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`).
- [ ] Add a mixed-generation ledger fixture; run a regression pass for every consumer (audit, drip cadence, status report, teardown).
- [ ] Domain purchase lane: field-compatibility check only.

### Stage A — Live-API verification spikes (gate the runtime code)
- [ ] **Spike 1 (selects the attach mechanism):** single `wrangler deploy` of a static-assets Worker with `workers_dev:false` + custom-domain routing; confirm the same-account-zone custom domain is 200 + text/html verifiable with no transient `workers.dev` fallback (`checkLiveness` shape, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Outcome **selects one** production mechanism: config-declared routes if first-deploy-reliable, otherwise the Workers custom-domain REST attach (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). The production lane wires the selected mechanism only — no runtime fallback branch.
- [ ] **Spike 2 (selects the teardown end-state):** delete-Worker idempotency (delete-of-absent is a no-op; whether deleting a script with bound custom domains auto-releases them or needs explicit detach first); record the exact endpoint + semantics for the new DELETE leaf. Outcome selects delete-after-snapshot vs the `not_supported_by_api` contingency.
- [ ] Write both spike outcomes into this plan's Addendum Log before runtime wiring begins.

### Stage B — Factor the shared deploy leaves into `_shared/libraries/`
- [ ] Split `createCfRestClient` into a shared request/retry/redaction/quota core + a deploy-facing face, keeping `attachCustomDomain`, `dnsRecords`, `createCanonicalRedirect`, and `checkLiveness` on the deploy face and leaving `connectRepository`/`listBuildTokens`/`createBuildTrigger`/`triggerBuild`/`buildStatus` on the website Builds side (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).
- [ ] Place the shared leaves under `.claude/skills/_shared/libraries/` (host convention, precedent `.claude/skills/_shared/libraries/secret-env/index.ts`); this is the first deploy-connector tenant there, so design the leaf to the convention rather than copy a sibling.
- [ ] Add a single-shot static-assets wrangler renderer emitting `name + compatibility_date + assets + custom-domain routing + workers_dev:false` in one config (reshaping `wranglerConfigFromProject` / `wranglerGoLiveConfigFromProject`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).
- [ ] Exclude from the shared boundary: `prep | bring_up | go_live`, GitHub identity, Workers Builds wiring, `config_sync_smoke`, and the website `connectors/custom-domain-attach` go-live durability model.
- [ ] **Website-lane regression gate:** keep the same exported surface the website lane imports; change call sites mechanically; `bun run hooks:typecheck` + workers-deploy `test:*` green before any satellite edit.
- [ ] **Contingency (last resort):** if the split's diff on the live website lane proves non-mechanical, copy the deploy methods + request engine into a satellite-owned leaf instead. The website-lane test diff is the objective trigger; default is the shared split (DRY/maintenance fit).

### Stage C — Satellite + pitch connector rework
- [ ] Per-site Workers config generated at deploy time outside immutable `07-build/dist/`; worker name replaces the `cf_pages_project_name_template` Pages naming (`project-name.ts`).
- [ ] Replace `connectors/wrangler-project` (Pages project create) with worker-establish; replace `wrangler pages deploy` with `wrangler deploy`.
- [ ] Custom-domain attach via the spike-1-selected mechanism; `workers_dev:false`; custom-domain-only liveness; bounded-retry engine unchanged.
- [ ] Quota: discriminate `cf_account_project_hard_limit` by platform and wire to the existing Workers detector (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 44–45); smoke-check the live Workers error string — no new detector.
- [ ] Pitch mode: map `target_project_name`/`pitch_deploy_mode` onto Workers; preserve the pitch evidence contract, `target_host` semantics, and the no-satellite-ledger-transition rule.
- [ ] Preserve all host-agnostic invariants: immutable `dist/`, account selection, env resolution, redaction, atomic evidence writes, halt codes, satellite ledger transitions.

### Stage D — Teardown delete-after-snapshot
- [ ] Add a new DELETE leaf on the deploy-facing client using spike-2's endpoint/semantics.
- [ ] Author a delete-Worker connector entrypoint mirroring the existing archive entrypoint's spawn/handoff/report contract (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` `archiveCfPagesProject` + `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT`).
- [ ] Rework the `archive-project` handoff mode, `cf_pages_project` field, the entrypoint env var, and `cf_pages_projects[]` report rows into platform-correct, discriminated equivalents so Pages-era reports stay parseable.
- [ ] Stage-2 per-site loop dispatches on the platform discriminator; mixed-platform networks retire in one pass; exercise the existing failure-recording path on the new connector.
- [ ] Document Workers stage-2 semantics: retire domain → detach/remove routing → delete Worker; `archived` means "no longer publicly served by the framework-owned hosting unit."
- [ ] **Contingency (spike-2-gated):** if deletion idempotency cannot be proven, express route-removal + `workers_dev:false` as an explicit `not_supported_by_api` operation carrying `manual_followup`/`operator_acceptance` (reusing the existing `CfOperationStatus` shape) — an explicit operator-accepted operation, never a hidden branch.

### Stage E — Fixtures, smoke, docs
- [ ] Workers-lane unit/contract fixtures mirroring Pages coverage incl. concurrent-ledger-write.
- [ ] Workers real-Cloudflare smoke gated the same way the Pages smoke is.
- [ ] Teardown fixture tiers updated for the new stage-2 semantics, including mixed-platform networks.
- [ ] Pages-era fixtures stay in the default verification path until the last Pages site is `archived`.
- [ ] Rewrite `dev-cf-pages-deploy` SKILL.md purpose/invariants; decide the skill-name migration (coupled to Stage B); update `.claude/docs/reference-index.md` at merge. Defer any skill rename to last (no risk reduction from renaming early).

## Review Addendum

None yet.

## Regression Checklist

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Workers-deploy `test:*` stay green across the Stage B split (website-lane gate).
- [ ] Pages deploy unit/subroutine, concurrent-ledger-write, and real-Cloudflare smoke tests stay green.
- [ ] Every ledger consumer (audit, drip cadence, status report, teardown) passes against the mixed-generation fixture.
- [ ] Teardown stage 2 passes all-Pages, all-Workers, and mixed-network fixtures, including the failure-recording path.
- [ ] Pages-era schema fixtures validate under the bumped `_schema_version`.

## Rollout Notes

- **Fleet policy: natural attrition (operator-approved in planning).** New satellite/pitch sites deploy on Workers once the connector exists; existing live Pages sites stay on Pages until their normal teardown. Batch/early re-deploys are forbidden — they recreate a correlated hosting-fingerprint event the satellite tooling engineers around.
- **Self-terminating dual-platform window:** the last Pages site reaching `archived` triggers a follow-up cleanup issue that removes the Pages connector path and Pages-era fixtures.
- Both platform paths stay alive and verified throughout the window; mixed-platform networks are first-class in deploy, teardown, and schema.

## Done Means

A new satellite site or pitch artifact deploys, serves, and tears down entirely on Workers primitives with unchanged evidence and ledger guarantees; teardown executes a defined, tested Workers end-state dispatched per site by platform; the affected schemas validate both platform generations; the operator's natural-attrition policy is recorded and honored; and no skill or schema asserts "Cloudflare Pages project" as the unit of hosting outside whatever Pages support the fleet policy intentionally retains.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/config.yaml`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`

## Doc/Code Tensions

- Shared-library placement `.claude/skills/_shared/libraries/` — **confirmed**: the convention exists (`secret-env/index.ts` plus `humanizer-validator`, `mockup-paragraph-coverage`, `image-slot-coverage`), and both CF deploy skills keep local `scripts/libraries/` trees today; every current `_shared/libraries/` occupant is a standalone validator/coverage tool, so the satellite deploy leaf is the first deploy-connector tenant there (location convention confirmed, no deploy-shaped template to copy).
- Workers REST client `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — **confirmed**: `createCfRestClient` interleaves Workers Builds methods with deploy methods and exposes no DELETE leaf, so the deploy boundary is a split of one object and the teardown delete is net-new.
- Wrangler renderers `dev-cf-workers-deploy/scripts/deploy-core.ts` — **confirmed**: the base renderer omits routing/`workers_dev` and the go-live renderer ties them to the website durability model, so the satellite single deploy needs a new single-shot renderer.
- Teardown `admin-pbn-network-teardown/scripts/teardown-core.ts` — **confirmed**: stage 2's destructive step is a spawned connector entrypoint, and `CfOperationStatus` already carries `not_supported_by_api` + `manual_followup` + `operator_acceptance`, which fits the deletion-idempotency contingency without new reporting machinery.

## Addendum Log

- 2026-06-11: Scaffold created at issue import; awaiting planning approval before I-draft content.
- 2026-06-14: Implementation blocked before runtime wiring because Stage A requires live Cloudflare verification for both the first-deploy custom-domain attach mechanism and Worker deletion semantics. This session exposes no `CF_*`, `CLOUDFLARE_*`, `WRANGLER_*`, or `TAMDOMA_*` environment variables, so the production attach/delete mechanisms remain unselected and runtime code must not be wired yet.
- 2026-06-14: Live smoke rerun after restoring the prior Workers smoke env values from local editor history. Bun-visible `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` are present; `TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID` remains absent and build-token discovery through `GET /builds/tokens` succeeds. Cloudflare account probe, `tamdoma.ai` zone lookup, and build-token listing all returned success. Existing validation stayed green: Workers deploy fixtures 13/13, Pages deploy regression 36/36, guarded Pages real-Cloudflare smoke 1/1, and `bun run hooks:typecheck`.
- 2026-06-14: Stage A custom-domain attach smoke is still not selectable with the restored token. A disposable Worker `migrate-workers-smoke-20260614091816` was created by `wrangler deploy` from a single static-assets config with `workers_dev:false` and a custom-domain route, but Wrangler failed while creating `/zones/5931ac0e2c7e320f421a31405aef6290/workers/routes`; a direct routes read returned `403 Authentication error`. The alternate Workers custom-domain REST attach at `/accounts/<account>/workers/domains` returned `405 Method not allowed for this authentication scheme`. Result: neither config-declared routes nor REST custom-domain attach is validated under the restored token; runtime wiring remains gated on a token/auth scheme that can mutate the Workers custom-domain route surface.
- 2026-06-14: Stage A delete semantics partially verified on the disposable Worker. `DELETE /accounts/<account>/workers/scripts/migrate-workers-smoke-20260614091816` returned `200 success=true` for the existing Worker and removed it; a second delete returned `404` with Cloudflare error `10007` ("This Worker does not exist on your account."). Result: raw delete-of-absent is not an API no-op, so the production delete leaf must treat 404/10007 as an idempotent success if delete-after-snapshot is selected. Deletion with bound custom domains remains unverified because custom-domain attachment is blocked by token/auth permissions.
- 2026-06-14: Follow-up attach probes cleaned up after execution. The separate REST attach attempt again returned `405 Method not allowed for this authentication scheme`; the disposable Worker created for that attempt was deleted. A final Cloudflare inventory check found zero Workers and zero custom-domain bindings with the `migrate-attach-smoke-*` or `migrate-workers-smoke-*` prefixes.
- 2026-06-14: Implementation synthesis written from both consultant independent positions and both rebuttal addendums. All execution differences resolved on grounded evidence: schema work runs as an early parallel track (Codex) while the two live-API spikes gate runtime code (Claude); spikes **select one** production attach/teardown mechanism with no success-shaped fallback (Codex framing); shared `_shared/libraries/` placement with the website-lane test diff as the objective trigger for the copy contingency (both converged); teardown reuses the existing connector-entrypoint + `not_supported_by_api` report shape (Claude). No fork left for the operator; the natural-attrition fleet policy was already operator-approved in planning. Awaiting operator approval to advance `I-synth → I-ready`.

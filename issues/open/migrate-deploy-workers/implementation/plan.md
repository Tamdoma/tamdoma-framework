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
- [x] Add `hosting_platform: cloudflare_pages | cloudflare_workers` to the ledger, network config, deploy log/deploy index evidence (via `generate-schemas.ts`), and teardown report/handoff schemas; absent ⇒ `cloudflare_pages` **at the read/parse boundary only**.
- [x] Add Workers fields (`cf_worker_name`, compatibility date) with conditional requirements keyed on the discriminator; new Workers writes emit `hosting_platform` explicitly (never rely on the default).
- [x] Bump `_schema_version` on each affected schema; leave the `site_state`/`network_state` enums unchanged (already platform-neutral, `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`).
- [x] Add a mixed-generation ledger fixture; run a regression pass for every consumer (audit, drip cadence, status report, teardown).
- [x] Domain purchase lane: field-compatibility check only.

### Stage A — Live-API verification spikes (gate the runtime code)
- [x] **Spike 1 (selects the attach mechanism):** single `wrangler deploy` of a static-assets Worker with `workers_dev:false` + custom-domain routing; confirm the same-account-zone custom domain is 200 + text/html verifiable with no transient `workers.dev` fallback (`checkLiveness` shape, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`). Outcome **selects one** production mechanism: config-declared routes if first-deploy-reliable, otherwise the Workers custom-domain REST attach (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). The production lane wires the selected mechanism only — no runtime fallback branch.
- [x] **Spike 2 (selects the teardown end-state):** delete-Worker idempotency (delete-of-absent is a no-op; whether deleting a script with bound custom domains auto-releases them or needs explicit detach first); record the exact endpoint + semantics for the new DELETE leaf. Outcome selects delete-after-snapshot vs the `not_supported_by_api` contingency.
- [x] Write both spike outcomes into this plan's Addendum Log before runtime wiring begins.

### Stage B — Factor the shared deploy leaves into `_shared/libraries/`
- [x] Factor the selected direct-upload Workers leaves into a shared request/retry/redaction/quota core plus deploy-facing primitives. Spike 1 selected config-declared routes, so the website Builds/client methods (`attachCustomDomain`, `dnsRecords`, `createCanonicalRedirect`, Builds wiring) stayed local to the website lane instead of being moved unnecessarily.
- [x] Place the shared leaves under `.claude/skills/_shared/libraries/` (host convention, precedent `.claude/skills/_shared/libraries/secret-env/index.ts`); this is the first deploy-connector tenant there, so design the leaf to the convention rather than copy a sibling.
- [x] Add a single-shot static-assets wrangler renderer emitting `name + compatibility_date + assets + custom-domain routing + workers_dev:false` in one config (reshaping `wranglerConfigFromProject` / `wranglerGoLiveConfigFromProject`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).
- [x] Exclude from the shared boundary: `prep | bring_up | go_live`, GitHub identity, Workers Builds wiring, `config_sync_smoke`, and the website `connectors/custom-domain-attach` go-live durability model.
- [x] **Website-lane regression gate:** keep the same exported surface the website lane imports; change call sites mechanically; `bun run hooks:typecheck` + workers-deploy `test:*` green before any satellite edit.
- [x] **Contingency not triggered:** the website-lane diff stayed mechanical enough for the shared split, so no satellite-owned copy fallback was created.

### Stage C — Satellite + pitch connector rework
- [x] Per-site Workers config generated at deploy time outside immutable `07-build/dist/`; worker name replaces the `cf_pages_project_name_template` Pages naming (`project-name.ts`).
- [x] Replace `connectors/wrangler-project` (Pages project create) with worker-establish; replace `wrangler pages deploy` with `wrangler deploy`.
- [x] Custom-domain attach via the spike-1-selected mechanism; `workers_dev:false`; custom-domain-only liveness; bounded-retry engine unchanged.
- [x] Quota: discriminate `cf_account_project_hard_limit` by platform and wire to the existing Workers detector (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 44–45); smoke-check the live Workers error string — no new detector.
- [x] Pitch mode: map `target_project_name`/`pitch_deploy_mode` onto Workers; preserve the pitch evidence contract, `target_host` semantics, and the no-satellite-ledger-transition rule.
- [x] Preserve all host-agnostic invariants: immutable `dist/`, account selection, env resolution, redaction, atomic evidence writes, halt codes, satellite ledger transitions.

### Stage D — Teardown delete-after-snapshot
- [x] Add a new DELETE leaf on the deploy-facing client using spike-2's endpoint/semantics.
- [x] Author a delete-Worker connector entrypoint mirroring the existing archive entrypoint's spawn/handoff/report contract (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` `archiveCfPagesProject` + `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT`).
- [x] Rework the `archive-project` handoff mode, `cf_pages_project` field, the entrypoint env var, and `cf_pages_projects[]` report rows into platform-correct, discriminated equivalents so Pages-era reports stay parseable.
- [x] Stage-2 per-site loop dispatches on the platform discriminator; mixed-platform networks retire in one pass; exercise the existing failure-recording path on the new connector.
- [x] Document Workers stage-2 semantics: retire domain → detach/remove routing → delete Worker; `archived` means "no longer publicly served by the framework-owned hosting unit."
- [x] **Contingency not triggered:** deletion idempotency was proven live, so the `not_supported_by_api` route-removal fallback was not implemented.

### Stage E — Fixtures, smoke, docs
- [x] Workers-lane unit/contract fixtures mirroring Pages coverage incl. concurrent-ledger-write.
- [x] Workers real-Cloudflare smoke gated the same way the Pages smoke is.
- [x] Teardown fixture tiers updated for the new stage-2 semantics, including mixed-platform networks.
- [x] Pages-era fixtures stay in the default verification path until the last Pages site is `archived`.
- [x] Rewrite `dev-cf-pages-deploy` SKILL.md purpose/invariants; decide the skill-name migration (coupled to Stage B); update `.claude/docs/reference-index.md` at merge. Defer any skill rename to last (no risk reduction from renaming early).

## Review Addendum

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: ready for independent check-issue
- Summary: Workers migration is broadly implemented, and the two Codex repair findings are fixed and covered by focused deploy/teardown verification.

#### Fix Checklist
- [x] Replace the satellite deploy preflight's stale `pages.dev`-specific `_headers` gate with a Workers-appropriate noindex contract.
  - [x] Update `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` so `assertHeadersNoindex` no longer requires a `pages.dev` target for Workers deployments.
  - [x] Update the deploy fixtures/tests that currently encode `https://*.pages.dev/*` as the accepted satellite Workers header shape.
- [x] Keep teardown JSONL evidence schema version consistent on the stage-2 connector-failure path.
  - [x] Change `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` `recordStage2ConnectorFailure` to emit the same tear-down log entry schema version as the rest of the log stream, or intentionally bump and validate the whole log contract.
  - [x] Add or update teardown fixture assertions so the connector-failure log entry schema version is covered.

### Review - Claude

- Last review date: 2026-06-14
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (current session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-check after the post-`main` shared-transport reconciliation (rebase onto current `main` + collapse of `cf-transport`/`cf-workers-deploy`). All prior fix findings remain resolved; the Medium "single home for the quota detector" finding is now satisfied more completely — `cf-transport` (main's lib) is the single home (`export const quotaExhausted`), `cf-workers-deploy` re-exports it, and the website `cf-rest.ts` consumes `cf-transport` directly, so the duplicate regex is gone. `requestCloudflareWorkersApi` is intentionally retained as the raw-status GET/DELETE contract for idempotent 404 delete (distinct from `requestCf`'s envelope/throw shape; unifying would require a mode flag). All gates re-verified green: migrated-slice typecheck, `cf-transport` (5/0), website `dev-cf-workers-deploy` deploy-core (13/0), `dev-cf-pages-deploy` deploy-core (40/0) + concurrent-ledger (1/0), `test:pbn-network-teardown` (all tiers), `hooks:typecheck`, `test:satellite-network-blueprint` (all). Reference-index drift audit clean. Residual (non-blocking): two retry/backoff control structures remain across `requestCf` and `requestCloudflareWorkersApi` — pre-existing, already-reviewed scope serving genuinely different error contracts, not introduced by this reconciliation.

#### Fix Checklist
- [x] **(High) Ledger `_schema_version` const bump `0.2.0 → 0.3.0` has no migration; first validated write to any live/blueprinted `0.2.0` ledger will halt.** `writeJsonAtomic` runs `assertValidSchema` before writing (`.claude/skills/dev-cf-pages-deploy/scripts/libraries/atomic-write.ts`), and `updateLedgerAtomic` validates every ledger write against the `const: "0.3.0"` schema (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`, `scripts/libraries/ledger.ts`). Nothing in the migrated code emits `0.3.0`; `updateSite`/`transitionSite` carry the existing version through. The deploy suite passes only because the fixture helper was re-authored to `0.3.0` (`test/_helpers/site-fixture.ts`). This breaks the plan's natural-attrition guarantee (existing Pages networks must keep accepting deploy/teardown writes) and also breaks freshly-blueprinted networks.
  - [x] Add a read→write version upgrade (bump `_schema_version` to `0.3.0` when a `0.2.0` ledger is read, before the first validated write) **or** gate the additive fields without a hard `const` bump.
  - [x] Update the live ledger producers still emitting `0.2.0`: `.claude/workflow/scripts/test-satellite-network-blueprint.ts:124` and `.claude/skills/write-pbn-drip-cadence/scripts/regenerate-fixture.ts:65`.
  - [x] Add a fixture that exercises a `0.2.0`-origin ledger through deploy write; teardown's separate stage-2 write path is covered by the connector-failure fixture.
- [x] **(High) The asserted `hooks:typecheck` gate type-checks none of the migrated code, and a real type violation is hidden behind it.** `tsconfig.hooks.json` `include` is `.claude/hooks/**` + `.claude/workflow/**` only — the entire implementation under `.claude/skills/` is excluded, so regression-checklist item "`bun run hooks:typecheck` … pass" gives false confidence. Confirmed latent error: `teardown-core.ts:785` emits `_schema_version: "1.1.0"` into `appendLog(entry: TearDownLogEntry)` whose `_schema_version` is `const "1.0.0"` (`teardown-core.ts:134`).
  - [x] Either add a typecheck pass that covers the changed skills (and fix the resulting errors) or strike/qualify the typecheck claim in the regression checklist as non-covering, leaving the fixture suites as the real gate.
  - [x] Fix the `TearDownLogEntry` version mismatch at `teardown-core.ts:785` (ties to Codex finding #2).
- [x] **(Medium) Quota detector duplicated, contradicting the plan's "no new detector."** `_shared/libraries/cf-workers-deploy/index.ts:123` `workersQuotaExhausted` (`/quota|too many workers|worker limit|script limit/i`) is a verbatim duplicate of the existing `quotaExhausted` at `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:44-45`. Stage C requires wiring to the existing Workers detector, not adding a new one.
  - [x] Make the shared lib the single home for the detector and have `dev-cf-workers-deploy/cf-rest.ts` import it (true reuse), or import the existing detector instead of redefining it.
- [x] **(Medium) Dead/inconsistent legacy connector code left in the tree.** `subroutines/connectors/wrangler-deploy/index.ts` still exports the full Pages `deployPages`/`verifyProductionDeployment` (`pages deploy` / `pages deployment list`) with no remaining caller, while `cf-custom-domain/index.ts`, `wrangler-project/index.ts`, and `scripts/libraries/cf-rest.ts` were reduced to `export {}` stubs. Inconsistent cleanup; the largest dead block retains a live Pages implementation. Conflicts with the complexity posture ("remove existing code … instead of layering parallel paths").
  - [x] Remove the orphaned Pages connector modules, or, if retaining purely as migration history, make them consistent (stub all) and reference them from the SKILL.md migration note.
- [x] **(Low) Hardcoded `compatibility_date` magic literal; pitch lane ignores config.** `deploy-core.ts` satellite falls back to `"2026-06-14"`; the pitch path hardcodes `compatibilityDate: "2026-06-14"` and never reads the new `cf_workers_compatibility_date` config field added to the schema.
  - [x] Lift the default to a named constant and route the pitch lane through the same config resolution as satellite.
- [x] **(Low) Verification claims to confirm.** Drip-cadence "mixed-generation" coverage (regression checklist) was run with an `--accept-stale-inventory` override and `write-pbn-drip-cadence/scripts/regenerate-fixture.ts` still emits `0.2.0`, so the "every consumer passes against the mixed-generation fixture" claim is not clearly substantiated for drip; and `run-delete-worker.ts` defaults the delete token to `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (Builds-scoped) without threading the per-account token env the deploy lane resolves.
  - [x] Confirm the drip consumer was exercised against a `0.3.0` mixed-platform ledger, or correct the checklist claim.
  - [x] Confirm a Builds-scoped token can `DELETE /workers/scripts`, or thread the per-account token env through the delete-worker handoff.

## Regression Checklist

- [x] `bun run hooks:typecheck`, `bun run test:migrate-deploy-workers:typecheck`, and `bun run hooks:verify` pass. The broad `tsconfig.skills.json` is not used as this issue's gate because it reports unrelated pre-existing skill errors outside the changed migration slice.
- [x] Workers-deploy `test:*` stay green across the Stage B split (website-lane gate).
- [x] Satellite deploy unit/subroutine, concurrent-ledger-write, and real-Cloudflare smoke tests stay green.
- [x] Every ledger consumer (audit, drip cadence, status report, teardown) passes against the mixed-generation fixture; drip cadence compatibility was verified with its existing `--accept-stale-inventory` fixture override because the full fixture runner is wall-clock-sensitive on page-inventory freshness after 2026-06-09.
- [x] Teardown stage 2 passes all-Pages, all-Workers, and mixed-network fixtures, including the failure-recording path.
- [x] Pages-era schema fixtures validate under the bumped `_schema_version`.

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

- 2026-06-14: C-fix repair pass resolved the Codex and Claude findings: removed `pages.dev` coupling from the noindex preflight, added ledger `0.2.0` to `0.3.0` write upgrade and producer updates, added a targeted migrated-slice typecheck gate, consolidated Workers quota detection, stubbed the orphaned legacy Pages deploy connector, routed pitch compatibility-date override through config/handoff resolution, threaded Worker delete credential envs, and covered teardown connector-failure log schema version. Verification: `bun run test:migrate-deploy-workers:typecheck`, `bun test .\.claude\skills\dev-cf-pages-deploy\test\deploy-core.test.ts`, `bun .\.claude\skills\admin-pbn-network-teardown\test\run-fixtures.ts`, `bun run hooks:typecheck`, `bun run test:satellite-network-blueprint`, `bun run hooks:verify`, and drip dry-run with `--accept-stale-inventory` against the generated `0.3.0` mixed-platform ledger all passed. The full drip fixture runner still fails on stale page inventory under the 2026-06-14 wall clock and is not used as the compatibility gate.
- 2026-06-14: Review - Codex / GPT-5 Codex (current session) checked the C-ready implementation against the plan and moved it to C-fix. Required fixes: remove stale `pages.dev`-specific satellite Workers preflight coupling and repair/cover the stage-2 connector-failure tear-down log schema version.
- 2026-06-14: Implementation QA narrowed the Stage B shared boundary to the Workers primitives selected by the live spikes: single-shot static-assets Wrangler config rendering, Workers quota detection, bounded Cloudflare Workers API request/retry/redaction, and Worker delete outcome normalization. Website-only Builds methods and REST custom-domain attach stayed in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` because Stage A selected config-declared routes and the satellite/pitch lanes do not consume the website go-live durability model.
- 2026-06-14: Stage A rerun after replacing the Cloudflare token. Account, zone, Workers script, Workers domain, and Workers route reads succeeded. A disposable static-assets Worker deployed with `workers_dev:false` and a config-declared custom domain; Cloudflare created the custom-domain binding and DNS record, and liveness returned HTTP 200 with the expected HTML marker when the test bypassed the local Windows negative-DNS cache through a fresh 1.1.1.1 lookup. **Spike 1 outcome:** use config-declared `routes[].custom_domain: true` on the single-shot `wrangler deploy`; do not wire the Workers custom-domain REST attach path for satellite runtime.
- 2026-06-14: Stage A delete semantics verified on disposable Workers with bound custom domains. `DELETE /accounts/{account_id}/workers/scripts/{worker_name}` returned `200 success=true` for the existing Worker; a second delete returned `404` with Cloudflare error `10007` ("This Worker does not exist on your account."). Deleting the Worker removed the generated Workers custom-domain binding and DNS record without an explicit detach. **Spike 2 outcome:** use delete-after-snapshot as the Workers teardown end-state, and implement the delete leaf so `404`/`10007` is normalized as idempotent success.

- 2026-06-11: Scaffold created at issue import; awaiting planning approval before I-draft content.
- 2026-06-14: Implementation synthesis written from both consultant independent positions and both rebuttal addendums. All execution differences resolved on grounded evidence: schema work runs as an early parallel track (Codex) while the two live-API spikes gate runtime code (Claude); spikes **select one** production attach/teardown mechanism with no success-shaped fallback (Codex framing); shared `_shared/libraries/` placement with the website-lane test diff as the objective trigger for the copy contingency (both converged); teardown reuses the existing connector-entrypoint + `not_supported_by_api` report shape (Claude). No fork left for the operator; the natural-attrition fleet policy was already operator-approved in planning. Awaiting operator approval to advance `I-synth → I-ready`.
- 2026-06-14: Review - Claude / Claude Opus 4.8 (current session) checked the C-fix implementation against the plan and the committed worktree diff (35 files). Ran `hooks:typecheck` (passes but covers no skill code), `test:pbn-network-teardown` (all tiers pass incl. mixed-platform dispatch + failure path), and the dev-cf-pages-deploy deploy/concurrent-ledger tests (37/0). Independently confirmed both open Codex findings. New required fixes: (High) ledger `_schema_version` `const` bump to `0.3.0` with no migration for live `0.2.0` ledgers — first validated write halts; (High) `tsconfig.hooks.json` excludes `.claude/skills/` so the asserted typecheck gate covers none of the migrated code and hides a real `TearDownLogEntry` version type error; (Medium) duplicated quota detector vs the plan's "no new detector"; (Medium) dead/inconsistent legacy Pages connector modules; (Low) hardcoded compatibility-date literal + pitch ignores config; (Low) drip mixed-generation and delete-worker token claims to confirm. Held at C-fix (composed target equals current phase; no transition).
- 2026-06-14: Review - Claude / Claude Opus 4.8 (current session) re-checked the post-`main` shared-transport reconciliation against the plan, the regression checklist, and the rebased worktree diff (42 files vs `main`). Confirmed the Medium "single home for the quota detector" finding is satisfied (single home now `cf-transport`; `cf-workers-deploy` re-exports; website `cf-rest.ts` consumes `cf-transport`; no duplicate regex), and that `requestCloudflareWorkersApi` is a defensibly distinct raw-status contract. Re-ran and verified all gates green (migrated-slice typecheck, cf-transport 5/0, website deploy-core 13/0, pages deploy-core 40/0 + concurrent-ledger 1/0, teardown all tiers, hooks:typecheck, satellite-network-blueprint all); reference-index drift audit clean. Verdict: merge-ready, awaiting operator approval. Held at C-ready (composed target equals current phase; no transition).
- 2026-06-14: **Reconciliation applied (D-merge → C-fix → C-ready).** Rebased `worktree-migrate-deploy-workers` onto current `main` (now a fast-forward base). Resolved the two rebase conflicts: `reference-index.md` by row-union (kept `atomic-write`, `cf-transport`, and the issue's `cf-workers-deploy` rows, descriptions updated); `dev-cf-workers-deploy/cf-rest.ts` by adopting `main`'s `cf-transport`-based `request` and dropping the now-moot `workersQuotaExhausted` swap. Collapsed the two shared transports: `cf-transport` is the single home for the Cloudflare quota detector (`export const quotaExhausted`), `_shared/libraries/cf-workers-deploy` re-exports it as `workersQuotaExhausted` (no duplicate regex), and the website `cf-rest.ts` consumes `cf-transport` directly. `requestCloudflareWorkersApi` was intentionally kept as the raw-status GET/DELETE contract (idempotent 404 delete via `workerScriptDeleteOutcome`), which is a different contract from `requestCf`'s envelope/throw shape — not a duplicate. Also extended the branch's `return`-terminal convention to `main`'s `cf-transport` catch block (a latent TS2366 that `main`'s skills-excluding `hooks:typecheck` never surfaced — the same gap the High finding flagged). Verification all green: `test:migrate-deploy-workers:typecheck`, `cf-transport` (5/0), website `dev-cf-workers-deploy` deploy-core (13/0), `dev-cf-pages-deploy` deploy-core (40/0) + concurrent-ledger (1/0), `test:pbn-network-teardown` (all tiers), `hooks:typecheck`, and `test:satellite-network-blueprint` (all). Ready for independent re-check then operator approve → D-merge → re-run `/merge-issue`.
- 2026-06-14: **MERGE BLOCKED at NORMALIZE (SHARED-LOGIC collision) — held at D-merge, branch `worktree-migrate-deploy-workers` intact.** Since this issue reached D-merge, `main` advanced (the `deploy-setup-wizard` merge) and rewrote `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`: its `request` function was refactored to delegate to a new `_shared/libraries/cf-transport` (centralized request/retry/redaction/quota via `requestCf`/`CfTransportError`). This branch independently edited the same `request` body to use `workersQuotaExhausted` from this issue's new `_shared/libraries/cf-workers-deploy`. `git merge-tree main worktree-migrate-deploy-workers` reports two conflicts: `cf-rest.ts` (content) and `.claude/docs/reference-index.md` (row-union, resolvable); `deploy-core.ts` and `package.json` auto-merge clean. `cf-rest.ts` is SHARED-LOGIC — both sides changed the semantics of one destructive-adjacent live website-lane file, and the post-merge tree would carry two overlapping shared transports (`cf-transport` vs `cf-workers-deploy`), so the satellite migration's quota/transport boundary must be re-reconciled against `cf-transport` before merge. Per the SHARED-LOGIC and Failure rules, merge-issue stopped without starting the merge to avoid leaving a conflicted tree on `main` or regressing the live website deploy lane. Operator decision needed: route the satellite/website quota+transport through the single `cf-transport` core (likely retiring `cf-workers-deploy`'s duplicate request/quota engine) — this is a re-review of the Stage B shared boundary against current `main`, i.e. route back to `C-fix`, not a mechanical merge.

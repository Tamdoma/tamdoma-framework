# Position

Codex recommends planning this as one ordered repair to the Workers go-live contract, with `dev-cf-workers-deploy` remaining the single owner of the website deploy flow. The live framework already routes website deployment through `prep`, `bring_up`, and `go_live` phases, while satellite and pitch deployment still rely on `dev-cf-pages-deploy`, so this issue should not remove or reshape the Pages skill. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`; `.claude/skills/dev-create-pitch/SKILL.md`

The remaining open planning decision should resolve in favor of bring-up producing `config_sync_smoke`. The current go-live gate reads `config.go_live.config_sync_smoke` before DNS reads, custom-domain attach, Wrangler config mutation, or readiness collection, while bring-up already verifies real workers.dev liveness and persists deploy config resources through the same schema-checked config path. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

Go-live inline re-observation is acceptable only as a bounded revalidation of already-recorded evidence, not as the primary producer. Making go-live create the missing precondition in the same routine that is blocked by that precondition would blur the current safety boundary and make `CONFIG_SYNC_SMOKE_REQUIRED` less meaningful. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`

# Recommended Direction

Keep the phase brief's four workstreams and make Workstream A explicit: after a successful non-dry-run bring-up liveness check, persist a schema-valid `go_live.config_sync_smoke` block into the project deploy config with the settled `durability_model`, `workers_dev_post_go_live`, `smoke_target`, and `observed_at`. Use the existing atomic YAML/config write lane rather than a separate evidence-only file, because `assertConfigSyncSmokeSettled` already validates the project config as the go-live boundary. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

For occupied-zone cutover, extend the existing go-live DNS preview instead of creating a parallel preflight skill. `runGoLive` already resolves DNS records per hostname and the `validation/dns-cutover-preview` / `connectors/zone-resolve` subroutine names already describe this lane; the missing behavior is classification, snapshotting, conflict selection, and confirmed deletion of apex web records. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/subroutines/validation/dns-cutover-preview.md`; `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/zone-resolve.md`

Add the pre-cutover snapshot as a first-class deploy artifact: introduce `WORKERS_GO_LIVE_PRECUTOVER_SNAPSHOT_NAME` in `scripts/libraries/paths.ts`, define a schema for the snapshot payload, and write it with `writeJsonAtomic` before any DNS deletion, config mutation, REST attach, redirect write, or readiness probe. This matches the repo's existing artifact pattern for `workers-prep.json`, `workers-bring-up.json`, `workers-go-live.json`, and `workers-deploy-error.json`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts`; `.claude/skills/_shared/libraries/atomic-write/index.ts`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

For DNS mutation, add the smallest Cloudflare REST extension needed: a typed delete operation for selected DNS record ids, using the same `createCfRestClient` transport, halt mapping, redaction, dry-run shaping, and retry behavior already used for DNS reads and custom-domain attach. The current client can list records and attach domains, but it has no record-deletion primitive, so this addition is necessary rather than a new abstraction layer. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `.claude/skills/_shared/libraries/cf-transport/index.ts`

For atomicity, make `config_declared` non-stranding by avoiding a durable `wrangler.jsonc` overwrite until the attach deploy succeeds, or by restoring the previous preview-safe config and redeploying it on `WRANGLER_DEPLOY_FAILED`. The lower-complexity preferred route is to render the go-live Wrangler config for the deploy attempt without committing the project config file first, then persist the final `wrangler.jsonc` only after a successful attach deploy. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`

Keep `api_preserved` in the same preflight and snapshot contract even though it does not currently strand by local config mutation. The occupied-zone user outcome is not only rollback safety; it is also explicit live-site replacement, durable audit evidence, and preservation of non-web records. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `issues/open/go-live-cutover/planning/plan.md`

# Risks

- **Evidence timing risk:** if bring-up writes smoke evidence before the first production build and liveness are truly successful, go-live could pass from stale or synthetic data. The write must happen only after successful non-dry-run workers.dev liveness and must preserve the exact durability settings that go-live later validates. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- **Fixture masking risk:** current tests manually inject `config_sync_smoke` for live go-live fixtures, which can hide the absence of a real producer. Tests should make the normal prep plus bring-up path produce the block and reserve manual injection only for isolated negative cases. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- **DNS deletion risk:** the cutover classifier must select only conflicting apex web records and must not treat mail, verification, delegation, or subdomain records as disposable conflicts. The snapshot schema should preserve enough record detail to support audit and rollback reasoning without secrets. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`; `issues/open/go-live-cutover/planning/plan.md`
- **Config-declared rollback risk:** writing `wrangler.jsonc` before the deploy succeeds reproduces the incident shape. The implementation plan should require a regression that forces `WRANGLER_DEPLOY_FAILED` after the go-live config is rendered and proves the previous serving hostname remains available. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- **Documentation drift risk:** the reference index currently describes go-live as custom-domain attach after operator confirmation, but does not describe occupied-zone replacement, pre-cutover snapshotting, or atomic failure behavior. The docs update should be part of done, not a follow-up. `.claude/docs/reference-index.md`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`

# Simpler Alternative

The simplest acceptable implementation is not a new planner, new skill, or new deploy mode. It is a surgical expansion of `dev-cf-workers-deploy`: bring-up writes the missing config-sync evidence, go-live upgrades its current DNS preview into an occupied-zone cutover plan with a snapshot and confirmed web-record deletion, and the `config_declared` attach path becomes transactionally non-stranding. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`

Do not implement a manual operator workaround, fixture-authored `config_sync_smoke`, or a docs-only warning. Those paths leave the normal launch flow unable to satisfy its own gate or unable to replace an existing live site without manual recovery. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `issues/open/go-live-cutover/planning/plan.md`

# Checklist

- [ ] Lock Workstream A to bring-up-owned `config_sync_smoke` production after successful workers.dev liveness.
- [ ] Preserve `assertConfigSyncSmokeSettled` as a go-live reader/validator and add tests for missing, mismatched durability model, and mismatched workers.dev policy.
- [ ] Add a regression where prep plus bring-up produces schema-valid `config_sync_smoke` without hand-authored fixture data.
- [ ] Extend go-live DNS preview to classify greenfield vs occupied zones and identify only conflicting apex web records.
- [ ] Register and schema-validate `workers-go-live-precutover-snapshot.json` through the existing path/artifact conventions.
- [ ] Write the pre-cutover snapshot before any Cloudflare DNS deletion, domain attach, Wrangler config write, redirect write, or readiness probe.
- [ ] Add a typed Cloudflare DNS record delete method and use it only after explicit operator cutover confirmation.
- [ ] Prove non-web records are preserved by tests that include mail, verification, delegation, and subdomain records.
- [ ] Make `config_declared` attach failure non-stranding, preferably by avoiding durable `wrangler.jsonc` overwrite until deploy success.
- [ ] Keep `api_preserved` in the same occupied-zone preflight and snapshot path.
- [ ] Update `dev-cf-workers-deploy/SKILL.md` and `.claude/docs/reference-index.md` to describe the self-sufficient, occupied-zone, atomic go-live contract.
- [ ] Run targeted deploy-core tests and the relevant framework verification lane that covers schemas, skill shape, and docs/index drift.

## Rebuttal Addendum

Pending rebuttal addendum - write after Claude's independent position exists.

## Addendum Log

- 2026-06-22 - Codex independent planning position written from `planning/plan.md` and live grounding surfaces without reading `planning/claude.md`.

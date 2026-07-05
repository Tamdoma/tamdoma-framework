# Position

Implement this leaf as a new `dev-lens-connector` skill plus one narrow Lens integration boundary amendment, not as an orchestrator script or a direct Lens API consumer. There is no existing `.claude/skills/dev-lens-connector/` directory, so the skill work is net-new scaffold, but the shape is not new: framework skills live under `.claude/skills/<name>/`, partitioned skills advertise exact `subroutines/<partition>/<name>.md` targets in `SKILL.md`, and non-empty `handoff.subroutines` arrays execute in order without substitution (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`).

The implementation should start by making the planning decision executable: add `integrations/lens/commands/partner.ts`, register it in `integrations/lens/index.ts`, list it in `integrations/lens/config.yaml`, document it in `integrations/lens/README.md`, and cover it in `integrations/tests/lens.test.ts`. The existing integration contract requires declared commands to match the module command keys, and the Lens registry currently exposes no `partner` command (`integrations/docs/integration-contract.md`, `integrations/lens/config.yaml`, `integrations/lens/index.ts`). The command should mirror the read-only style of `project.ts`, but exchange the partner key command-locally with `partner.read` and call `GET /partner`, reusing `parseLensPartner`, `exchangeLensPartnerSession`, `lensProvisioningRequestJson`, and `writeLensCommandArtifact` rather than inventing a second HTTP path (`integrations/lens/commands/project.ts`, `integrations/lens/shared.ts`, `integrations/lens/commands/ensure-domain.ts`, `integrations/lens/commands/ensure-mockup-host.ts`). It must not be added to `writeCommands`, and it should not require `--confirmed-by-user true` because it is a read surface, not a guarded mutation (`integrations/lens/index.ts`, `integrations/lens/README.md`).

After the runner surface exists, scaffold `.claude/skills/dev-lens-connector/` with `SKILL.md`, five files under `subroutines/connectors/`, `data/lens-connector-handoff.schema.json`, `data/review-state.schema.json`, focused scripts, and fixture tests. The closest local precedent is `dev-cf-workers-deploy`: it uses a partitioned `## Subroutines` catalog, handoff schema, deterministic TypeScript core for repeatable transforms/checks, and connector/validation subroutines without letting subroutines spawn sibling workers (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`, `.claude/workflow/skill-shape-contract.md`). This leaf should stay smaller than that precedent: no `phases/client-review`, no `run-client-review.ts`, and no TypeScript coordinator that hides operator pauses. `SKILL.md` should load/validate handoff once, record the chosen plan, execute explicit subroutines exactly in array order, and map omitted direct-mode client-review intent to `connectors/doctor`, `connectors/provision`, and `connectors/publish` (`.claude/workflow/skill-shape-contract.md`).

The subroutines should be markdown-owned execution procedures with scripts only for deterministic work that is awkward or risky in prose: schema validation/read-write helpers, gallery index generation, mockup-host probe, review-state update, and fixture runners. This keeps operator interactions where they belong: the project-id paste pause in `connectors/provision`, DNS wait in `connectors/doctor`, and resolve confirmation in `connectors/resolve`. The Lens README already establishes that `ensure-project` runs before `LENS_PROJECT_ID_PROD`, then the operator pastes the project id before `ensure-mockup-host`, `ensure-domain`, and `ensure-review-link` continue (`integrations/lens/README.md`). The resolve lane must preserve the runner's one-id contract: `resolve.ts` accepts exactly one `--id`, and the runner guards write commands, so the skill can ask for one batch confirmation but must dispatch N single-id `resolve --id <id> --confirmed-by-user true` calls (`integrations/lens/commands/resolve.ts`, `integrations/lens/index.ts`).

For artifacts, implement `_lens-review/session.json` and `_lens-review/round-NNN/` as the skill's durable workspace state, and treat `.temp/integrations/lens/` as integration scratch only. `pull.ts` writes `annotations.latest.json` and `annotations.latest.md` in place under the integration artifact directory, so the connector must copy the JSON snapshot into the round folder immediately after pull and pass that durable path to mockup refine (`integrations/lens/commands/pull.ts`, `integrations/lens/shared.ts`, `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`). The review state must not duplicate the refine manifest's dispositions; `_applied-annotations.json` is owned by mockup refine and appends one round block per refine round (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`).

The implementation should finish by wiring discoverability and verification: add the Direct-mode domain row to `.claude/workflow/orchestrator/domain-routing.md`, add reference-index rows for the new skill and the new Lens command, run the Lens integration tests, run `bun run integrations:verify`, run the new fixture runner, run `bun run skills:scan --json`, and at least run `bun run hooks:typecheck`. The scanner enforces catalog presence, catalog-to-disk surjection, plural `handoff.subroutines`, singular-field residue, and leaf-static subroutine rules for partitioned skills (`.claude/hooks/scripts/scan-skill-shape.ts`, `package.json`).

# Recommended Direction

Use this implementation order:

1. Add the read-only Lens `partner` command first.
   - Create `integrations/lens/commands/partner.ts`.
   - Import/register it in `integrations/lens/index.ts`.
   - Add `partner` to `integrations/lens/config.yaml`.
   - Add README command and scope rows.
   - Add `integrations/tests/lens.test.ts` cases proving `partner.read`, `GET /partner`, no `PATCH`, no write guard, artifact path, and typed error propagation.
   - Run `bun test integrations/tests/lens.test.ts` and `bun run integrations:verify`.

2. Scaffold the skill shell.
   - Create `.claude/skills/dev-lens-connector/SKILL.md` with framework frontmatter, handoff startup, `## Subroutines` catalog, exact ordered dispatch, local planning for omitted targets, halt-code inventory, and output contract.
   - Create `data/lens-connector-handoff.schema.json` and `data/review-state.schema.json`.
   - Keep handoff validation strict: required `$schema: "handoff-v1"`, `inputs`, `outputs.log_path`, and action-specific inputs; no invented defaults.

3. Add deterministic script helpers.
   - Use TypeScript under `.claude/skills/dev-lens-connector/scripts/`.
   - Keep helpers single-purpose: read/validate handoff, read/write review state, generate gallery index, probe host/served path, run Lens runner command with captured stdout/stderr/status, and fixture-test halt paths.
   - Do not add a script that sequences the full client-review flow.

4. Write the five connector subroutines.
   - `connectors/doctor`: partner YAML gate, integration doctor, `partner` read, host reachability probe, DNS prompt/wait state.
   - `connectors/provision`: `ensure-project`, operator project-id paste, `ensure-mockup-host`, `ensure-domain`, `mint-key`.
   - `connectors/publish`: gallery index, upload command boundary to leaf 06, `ensure-review-link`, content round-trip probe, review state write.
   - `connectors/pull`: runner pull, copy snapshot to `_lens-review/round-NNN/annotations.json`, record freshness.
   - `connectors/resolve`: read `_applied-annotations.json`, require one explicit batch confirmation, dispatch one runner command per id, record per-id outcomes and final failure list.

5. Wire documentation and verification.
   - Add `dev-lens-connector` to Direct-mode domain routing.
   - Add reference-index rows for the skill, subroutines, schemas/scripts worth indexing, and `integrations/lens/commands/partner.ts`.
   - Add fixture tests for missing partner YAML, malformed partner YAML, dead mockup host, unprovisioned project, upload unavailable, missing manifest, unconfirmed resolve, and partial resolve failure.
   - Run targeted tests plus `bun run skills:scan --json` and `bun run hooks:typecheck`.

# Risks

- The current `implementation/plan.md` is still scaffold text saying implementation scope is pending planning synthesis. That is stale relative to the lifecycle state and the approved planning brief, so synthesis should rewrite it before execution rather than letting implementers treat the placeholder as the contract.
- The `partner` command touches the integration registry's command cross-check. Missing any of `config.yaml`, `index.ts`, the command file, README, or tests will create a half-registered command shape (`integrations/docs/integration-contract.md`, `integrations/lens/config.yaml`, `integrations/lens/index.ts`).
- `publish` depends on the leaf 06 upload command that is not present in the current Lens integration command list. This leaf should encode `UPLOAD_COMMAND_UNAVAILABLE` and fixture coverage, but live upload acceptance belongs to leaf 06, not to this skill (`integrations/lens/README.md`, `integrations/lens/index.ts`).
- Host identity before upload is only reachability unless implementation later confirms a stable Mockups Worker signal. The skill should not pretend a root 404 proves the Worker; identity proof belongs after publishing a known path.
- The largest complexity risk is accidentally reintroducing orchestration in scripts. If scripts begin to own the client-review sequence, they will blur the skill-shape contract and make operator pauses harder to audit (`.claude/workflow/skill-shape-contract.md`).

# Simpler Alternative

The simplest acceptable implementation is still the full five-subroutine skill, but with narrow scripts and fixture-only verification at first. Do not build optional verification gates unless the fixture runner produces a gate-worthy artifact and the hook contract is straightforward. Do not implement the planning fallback that reads stale `.temp` artifacts; if the `partner` command cannot be added cleanly, block synthesis for a new implementation decision instead of encoding a degraded runner bypass.

# Checklist

- [ ] Confirm `implementation/plan.md` synthesis rewrites the stale placeholder before execution.
- [ ] Add and test `integrations/lens/commands/partner.ts`.
- [ ] Register `partner` in Lens config, command map, README, and tests.
- [ ] Scaffold `.claude/skills/dev-lens-connector/SKILL.md` with exact ordered `handoff.subroutines` dispatch and local planning.
- [ ] Add five `subroutines/connectors/*.md` files and keep them leaf-static.
- [ ] Add handoff and review-state schemas.
- [ ] Add deterministic helper scripts only for validation, gallery generation, host probing, runner invocation, review-state writes, and fixture execution.
- [ ] Add fixture tests for the accepted halt paths and happy-path command sequencing.
- [ ] Add Direct-mode routing and reference-index rows.
- [ ] Verify with `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, the new fixture runner, `bun run skills:scan --json`, and `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with mine and improves the execution plan in three concrete places. I would adopt those changes into synthesis rather than treat them as disagreement.

First, Claude is right that the new `partner` command must be added to `credentialTolerantCommands`, not only kept out of `writeCommands`. The integration contract says credential-tolerant commands skip the runner-managed project-key exchange and own their command-local credential checks; Lens already uses that lane for the partner-key bootstrap commands that run before `LENS_PROJECT_API_KEY_PROD` exists (`integrations/docs/integration-contract.md`, `integrations/lens/index.ts`, `integrations/lens/README.md`). Since `partner` would exchange `LENS_PARTNER_API_KEY_PROD` command-locally with `partner.read`, it belongs beside `ensure-project`, `ensure-mockup-host`, `ensure-domain`, `ensure-review-link`, `mint-key`, and `rotate-key` in that list, while still staying out of `writeCommands` (`integrations/lens/index.ts`, `integrations/lens/README.md`). Claude also correctly narrows the command body: `ensure-mockup-host.ts` already performs `exchangeLensPartnerSession(ctx, ['partner.read', 'partner.write'])`, `lensProvisioningRequestJson(..., 'GET', '/partner')`, `parseLensPartner`, and unscoped artifact writing when no `projectId` is present, so `partner.ts` should reuse that exact read half with only `partner.read` (`integrations/lens/commands/ensure-mockup-host.ts`, `integrations/lens/shared.ts`).

Second, Claude's fixture-first handling of `connectors/publish` is the right constraint. Leaf 06 says the Lens-side upload route is blocked until deployed and discoverable through production OpenAPI, so this leaf must fixture-test `UPLOAD_COMMAND_UNAVAILABLE` and the upload composition point, not mock a successful upload in a way that implies live acceptance (`issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`). That is a sharper version of my original risk note and should be explicit in the synthesized implementation plan.

Third, Claude's pull/refine boundary is correct: the pulled JSON should be copied byte-for-byte into `_lens-review/round-NNN/annotations.json`, because refine validates the Lens snapshot as a JSON object with an `annotations` array and owns all annotation normalization/disposition logic afterward (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`). The connector should preserve the integration snapshot shape instead of reshaping it into a connector-native format.

The one place I would tighten Claude's plan is the SKILL.md/template language. `dev-cf-workers-deploy` is a strong precedent, but the framework contract does not say a new partitioned skill must copy every deploy frontmatter choice or its action-mode structure. The durable requirements are the `## Subroutines` catalog, local planning when `handoff.subroutines` is omitted, exact ordered execution when it is non-empty, plural-field visibility, catalog-to-disk surjection, and leaf-static subroutines (`.claude/workflow/skill-shape-contract.md`, `.claude/hooks/scripts/scan-skill-shape.ts`). The deploy skill can supply shape and vocabulary for frontmatter inputs, dispatch, and return contract, but synthesis should avoid overfitting `deploy_action`-style variants, phase aliases, or `model`/`output-type` choices beyond what this smaller Lens connector actually needs (`.claude/skills/dev-cf-workers-deploy/SKILL.md`). In practice: use a strict schema and explicit subroutine inputs, but do not let the scaffold become a Cloudflare deploy clone wearing Lens labels.

I would also keep Claude's proposed `review-state.ts` helper, with a scope guard: it should own schema-backed read/write of `_lens-review/session.json` and round artifacts, but not grow crash-recovery policy beyond the planning decision. The planning synthesis says no secret values, no duplicate refine dispositions, and no stale `.temp` fallback; it does not require sophisticated partial-round repair. If implementation sees a partial round, the helper should report a typed halt or status and let the operator decide, not silently repair or infer missing facts.

So my rebuttal position is convergence with these edits: adopt Claude's `credentialTolerantCommands` correction, W1-W6 ordering, fixture-first publish lane, and byte-identical pull copy; preserve my earlier guardrail that the deploy precedent is a precedent, not a full template; and keep helper scripts deterministic rather than letting them become orchestration or recovery engines.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent implementation position written from the approved planning synthesis and live repo grounding, without reading the peer implementation file.
- 2026-07-05: Codex rebuttal addendum written against Claude's independent implementation position.

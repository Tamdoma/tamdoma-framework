# Planning — Foundation Workspace And Config

## User Intent Snapshot

- **Requested change**: Lay the foundation for the `satellite-network` blueprint by registering it under the existing `seo` workspace package, defining the master config schema (`pbn-network-config.json`), the per-network ledger schema (`ledger.json`), the per-site filesystem convention, and the slug rule for `network_id` — without yet implementing any leaf skill or the orchestrator wiring.
- **Outcome sought**: An operator can run `admin-activate-workspace seo` followed by `admin-select-blueprint satellite-network` and reach a state where an empty network instance can be initialized at a deterministic path, with both schemas validating against a sample config and a sample ledger, and with no other leaf skill present.
- **Why this matters now**: Every other leaf in the series (persona generator, content weaver, deployer, status report, orchestrator) reads or writes against this foundation. If config keys, ledger keys, or per-site folder paths shift after the parallel batches start, the parallel work will collide on shape changes. Foundation must freeze the contracts upstream of the parallel work.
- **Constraints and exclusions**: No leaf skills implemented here. No orchestrator phase manifest filled in (only stubbed). No CF API, no Wrangler, no domain purchase. No design-system bootstrap. The DS pool blueprint is a separate downstream seed. Foundation is contract-only.
- **Decision trigger**: Both Claude and Codex sign off that the schemas, paths, and slug rules are stable enough that the 02-05 parallel batches can be opened in worktrees without thrash.

## Scope

In scope:

- Confirm or correct the placement of the new blueprint inside the existing `seo` workspace package at `.claude/workspaces/seo/blueprints/satellite-network.md` (the seed file referenced `.claude/blueprints/satellite-network/blueprint.md`, which is not the actual framework convention — see Findings).
- Author the blueprint manifest stub: frontmatter (workspace_package, workspace_scope, artifact_root, planning_root, phases array with placeholder names referencing skills that the leaves will create), workflow diagram placeholder, and a body that documents the multi-instance loop contract this blueprint introduces.
- Define `pbn-network-config.schema.json` (JSON Schema, draft 2020-12) covering the full master config in the parent seed: `network_id`, `package`, `client`, `niche`, `geography`, `site_type_mix`, `page_anatomy`, `link_payload`, `infra` (purchasing + hosting pool + rotation strategy + registrar), `deployment` (jitter + window), `operational_toggles`, `per_site_overrides`. Defaults documented in-schema.
- Define `ledger.schema.json` (JSON Schema, draft 2020-12) covering the full ledger in the parent seed: `network_id`, timestamps, `current_state`, `halt_reason`, `sites[]` with the 3-state `state`, `future_states_reserved` enum, `phase_log[]`, deploy fields, drip history, indexing.
- Decide where the schemas live on disk. Two candidates: under the blueprint package at `.claude/workspaces/seo/blueprints/satellite-network/schemas/` (couples schema to blueprint, easy to find) vs under a shared schemas root at `.claude/schemas/satellite-network/` (matches the existing `.claude/schemas/blueprint.schema.yaml` convention).
- Define the per-network instance-state path: `.spec/workspaces/seo/satellite-network/<network_id>/` for control state (config + ledger) and `.spec/workspaces/seo/deliverables/satellite-network/<network_id>/` for deliverables (per-site folders + STATUS.html). This corrects the seed's `.spec/workspaces/seo/orchestrator/pbn-network-config.json` path, which would collide across blueprints in the same workspace.
- Define the per-site filesystem convention exactly as specified in the parent seed (the 8 phase folders under `<site_id>/`), as an empty template directory shipped with the blueprint, plus a typed contract that downstream skills MUST honor (skills must not write outside their owning phase folder).
- Define the `network_id` slug rule: lowercase kebab-case, ASCII a-z 0-9 -, 3-64 chars, must include city + niche + year-quarter prefix or similar (e.g., `chicago-hvac-2026-q2`). Validator emits a clear error on violation.
- Decide whether a new skill (`admin-init-seo-network`) is needed or whether the existing `admin-activate-workspace` plus a minimal blueprint-side init step is sufficient. The seed mentions `admin-init-seo-workspace` but the `seo` workspace already exists; the real need is per-network initialization, not workspace initialization.
- Stub the operator command surface placeholders that downstream leaves will fill: ledger query, status regen, halt/resume, mark-handoff. Names are TBD; foundation only reserves the surface.

Non-goals:

- No leaf skill is created here.
- No orchestrator wiring; the blueprint manifest enumerates phase names and skill placeholders only.
- No Cloudflare credentials, no Wrangler invocation.
- No design-system pool or operator-tooling DS bootstrap.
- No status HTML produced.
- No content, no domain purchase, no audit, no deploy.
- No drip, no tear-down.

## Deliverables

1. `.claude/workspaces/seo/blueprints/satellite-network.md` — blueprint manifest stub validated against `.claude/schemas/blueprint.schema.yaml`.
2. `.claude/workspaces/seo/blueprints/satellite-network/schemas/pbn-network-config.schema.json` (or shared-root equivalent — chosen by synthesis).
3. `.claude/workspaces/seo/blueprints/satellite-network/schemas/ledger.schema.json` (placement matches the config schema decision).
4. `.claude/workspaces/seo/blueprints/satellite-network/per-site-template/` — empty directory tree mirroring the 8 phase folders with `.gitkeep` markers, used as the source for per-site folder bootstrap.
5. A short `README.md` next to the schemas listing the slug rule, the path conventions, and the operator command surface placeholders.
6. (If chosen by synthesis) `.claude/skills/admin-init-seo-network/SKILL.md` — minimal skill that creates `.spec/workspaces/seo/satellite-network/<network_id>/` with an empty ledger validated by `ledger.schema.json`.
7. A reference `pbn-network-config.example.json` (a fully-populated 5-site fake-business example) committed alongside the schema for downstream leaves to test against.

## Inputs Reviewed

- Parent seed at `issues/P-draft-seo-satellite-network-blueprint.md`.
- `issue-series-structure.md`.
- `.claude/skills/meta-create-blueprint/SKILL.md`.
- `.claude/skills/admin-project-init/SKILL.md`.
- `.claude/skills/admin-activate-workspace/SKILL.md`.
- Existing seo workspace blueprints: `.claude/workspaces/seo/blueprints/{backlink-portfolio-audit,technical-seo-audit}.md`.
- Existing workspace blueprint placement: `.claude/workspaces/{seo,website,landing-pages,global}/blueprints/`.

## Inherited Agreements

None — this is the foundation leaf. No earlier consult-issue cycles in this series.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, no artifact in this series may be hand-authored when a meta-skill channel exists. Foundation has three artifact kinds, each with a different channel:

### Blueprint manifest (`satellite-network.md`)

The full blueprint manifest is generated by `meta-create-blueprint` invoked from Leaf 17 (orchestrator integration), which is the only leaf that has the complete phase list, handoffs, and checkpoints. Foundation does NOT hand-author the final manifest. Foundation's job is to **pre-stage the inputs** that Leaf 17's `meta-create-blueprint` handoff will consume:

- `name`: `satellite-network`
- `description`: 20+ char summary (drafted in this brief; refined at Leaf 17)
- `phases`: placeholder phase names + the leaf-mapped skills (each leaf reserves its phase name + skill name; Leaf 17 collects them into the array)
- `handoffs`: per-phase context + validation criteria (each leaf documents its own handoff requirements; Leaf 17 collects)
- `checkpoints`: at minimum the network-level human gate before deploy (this leaf reserves the slot; Leaf 17 wires it)
- `prerequisites`: the workspace activation, the schemas authored here, the per-site template authored here, the leaf skills (which Leaf 17 lists as `prerequisites: [list of leaf skills]`)

Foundation MAY ship a minimal stub manifest at `.claude/workspaces/seo/blueprints/satellite-network.md` for downstream leaves to test against (frontmatter only + a one-paragraph body documenting the loop primitive). The stub is replaced at Leaf 17 by the `meta-create-blueprint` output. The decision whether to ship a stub vs defer the file entirely to Leaf 17 is recorded under Decision Framing.

### Optional `admin-init-seo-network` skill

If synthesis closes Decision 2 in favor of a sibling admin skill (rather than blueprint preflight), the skill is generated by `meta-create-skill`, NOT hand-authored. The handoff fields:

- `name`: `admin-init-seo-network`
- `description`: 40-80 word semantic description: "Initializes a single satellite-network instance under the seo workspace. Creates the per-network instance-state directory at .spec/workspaces/seo/satellite-network/<network_id>/, writes an empty ledger validated against ledger.schema.json, and records the resolved network_id slug. Idempotent: re-invocation against an existing network is a no-op that reports the existing path. Used once per network at the start of the satellite-network blueprint loop."
- `output-type`: `artifact`
- `process-steps`: parse and validate `network_id` against the slug rule; resolve the per-network path; halt if a network with that slug already exists with a different config; create the directory tree (control state + deliverables); write an empty ledger from `ledger.schema.json`'s minimal valid example; emit the execution log.
- `validation-checks`: the slug validator emits a one-line operator-facing example on violation; the ledger writer's output validates against `ledger.schema.json`; re-invocation produces no filesystem changes and reports the existing path; the skill halts cleanly when called with a valid slug pointing at an existing network with a divergent config.
- `subroutines`: omit (whole-skill default fits — a single small skill with no branches or repeated units).

If synthesis closes in favor of blueprint preflight, this skill is not created and Decision 2 is recorded as "preflight phase, no admin skill."

### Direct-authored artifacts (no meta-skill applies)

- `pbn-network-config.schema.json` — JSON Schema, draft 2020-12, direct-authored at this leaf's implementation phase.
- `ledger.schema.json` — same.
- `pbn-network-config.example.json` — reference example, direct-authored, must validate against the config schema.
- `ledger.example.json` — reference example, direct-authored, must validate against the ledger schema.
- Per-site template directory at `.claude/workspaces/seo/blueprints/satellite-network/per-site-template/` with `.gitkeep` markers in every phase folder — direct-authored.
- Schema README — direct-authored markdown listing every field, its default, and the leaf that reads or writes it.

Each direct-authored artifact is a JSON file or a directory tree, not a skill or a blueprint. The validation step is the JSON Schema validator running against the reference examples plus the framework verification gate (`bun run framework:verify`).

### Implementation phase contract

Per the Skill Creation Standard, this leaf's `implementation/plan.md` (synthesized at `I-synth`) MUST include in order: (1) compose the optional `meta-create-skill` handoff for `admin-init-seo-network` if Decision 2 closes in its favor, OR document the blueprint preflight contract instead; (2) direct-author the schemas, reference examples, per-site template, and README; (3) run JSON Schema validation against the reference examples; (4) run `bun run framework:verify`; (5) (optional) ship the blueprint manifest stub if Decision 4 closes in its favor; (6) record every cross-leaf coordination ask (Leaf 17 inherits the blueprint pre-staging) in the implementation log.

## Findings

1. **The `seo` workspace already exists.** The parent seed says "stand up the `seo` workspace, scaffold the `satellite-network` blueprint." The first half is already done — `.claude/workspaces/seo/` ships with `backlink-portfolio-audit` and `technical-seo-audit` blueprints. Foundation only adds a sibling blueprint; it does not create the workspace.
2. **The seed's blueprint path is wrong for this framework.** The seed says `.claude/blueprints/satellite-network/blueprint.md`. The framework convention (per `meta-create-blueprint` and the existing seo blueprints) is `.claude/workspaces/<package>/blueprints/<name>.md`. Foundation must use the framework convention, not the seed path.
3. **The seed's instance-state path is too generic.** The seed says `.spec/workspaces/seo/orchestrator/pbn-network-config.json`. Multiple blueprints in the seo workspace would collide on the `orchestrator/` path. Foundation must namespace by blueprint and by `network_id`: `.spec/workspaces/seo/satellite-network/<network_id>/`.
4. **The missing primitive is multi-instance phase looping.** The framework's blueprint manifest format has no documented contract for "run this phase chain N times under one shared ledger." Foundation must either define that contract here (preferred) or document the orchestrator gap clearly so the integration leaf in batch 06 can land it. Either way, the schema for the ledger and the blueprint manifest must accommodate the loop semantics.
5. **`admin-init-seo-workspace` is the wrong skill name.** The workspace exists; per-network init is the real need. The new skill (if needed) is `admin-init-seo-network` or equivalent. Alternative: bake initialization into the first blueprint phase rather than a sibling admin skill.
6. **The blueprint manifest must declare the human-gate placement.** The parent seed mandates a single network-level human gate after every site is built and audited but before deploy. Foundation must reserve that checkpoint slot in the blueprint manifest so the integration leaf can wire it without renumbering phases.
7. **The 8 per-site phase folders must be a typed contract**, not just a documentation note. Without a contract, downstream leaves will drift. Recommend a small validator (or just a documented invariant table) that maps each phase to its owning skill and forbids writes to other phases' folders.

## Decision Framing

Decisions to resolve before this leaf exits to `P-synth`:

1. **Schema placement**: under the blueprint package vs under a shared schemas root.
2. **Init skill vs blueprint preflight**: introduce `admin-init-seo-network` vs make per-network init the first phase of the blueprint itself.
3. **Multi-instance loop contract**: define it in the foundation blueprint manifest now (with a documented loop primitive the orchestrator leaf will implement) vs only document the gap and defer the contract to the integration leaf.
4. **Slug rule strictness**: enforce structure (city + niche + year-quarter) vs only enforce kebab-case-with-length. Stricter helps memorability and folder grepability; looser keeps the operator unblocked when the case shape is non-obvious (e.g., multi-niche networks).
5. **Operator command surface**: reserve specific command names now (`/pbn-status`, `/pbn-mark-handoff`, `/pbn-resume`) vs defer all naming to the integration leaf.
6. **Per-site contract enforcement**: ship a runtime validator that fails skill output when files appear outside the owning phase folder vs document the convention only.

## Detailed Checklist

### Section A — Workspace and blueprint manifest

- [ ] Confirm the existing `seo` workspace package's `workspace_scope` and `artifact_root` to match in the new blueprint frontmatter.
- [ ] Author `.claude/workspaces/seo/blueprints/satellite-network.md` with frontmatter: `name`, `version` 0.1.0, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`, and a `phases` array enumerating the placeholder phase names: `network-init`, `per-site-loop` (with a documented loop contract for the orchestrator), `human-review-gate`, `deploy-loop`, `live-status-refresh`. The skill names inside the phases reference the leaves that have not yet shipped (acceptable; per `meta-create-blueprint`, missing skills surface in the gap analysis instead of blocking blueprint creation).
- [ ] Body of the blueprint manifest: workflow diagram (ASCII), per-phase intent paragraphs, the multi-instance loop note, and the network-level human gate note.
- [ ] Validate the manifest against `.claude/schemas/blueprint.schema.yaml`.
- [ ] Run `meta-create-blueprint`'s skill-gap analysis (manually, by reading the SKILL doc — the actual skill will be invoked when the orchestrator leaf lands) and record the gaps that the leaves in 02-05 will close.

### Section B — Schemas

- [ ] Decide schema placement (Decision 1).
- [ ] Author `pbn-network-config.schema.json` covering every key from the parent seed's master config schema, with `default` values populated where the seed lists defaults, with strict `additionalProperties: false` at every object level, with explicit enums for `package` (5/10/15), `client.source`, `infra.rotation_strategy`, `infra.registrar`, `operational_toggles.image_strategy`, `operational_toggles.indexing_provider`, and with a per-site `link_payload_overrides` that mirrors the network-level `link_payload` shape.
- [ ] Author `ledger.schema.json` covering: `network_id`, timestamps, `current_state` enum (planning, building, awaiting_human_gate, deploying, live, halted), `halt_reason` (string|null), `sites[]` with `site_id`, `type` enum, `state` enum (planned, built, handoff), `future_states_reserved` enum array (deployed, submitted, indexed, linked), `phase_log[]` with `phase`, `started_at`, `completed_at`, `status` enum (ok, failed), `deliverables[]`. Include `domain`, `cf_hosting_label`, `deploy_log`, `live_url`, `drip_history[]`, `indexing` object.
- [ ] Author a reference `pbn-network-config.example.json` (5-site fake-business HVAC network in Chicago) that validates against the config schema.
- [ ] Author a reference `ledger.example.json` (initial state for the same example) that validates against the ledger schema.
- [ ] Document each schema with a short README that lists every field, its default, and which leaf reads or writes it.

### Section C — Per-site filesystem convention

- [ ] Author the per-site template at `.claude/workspaces/seo/blueprints/satellite-network/per-site-template/` mirroring the parent seed's 8 phase folders (`01-persona`, `02-schema`, `03-ia`, `04-content`, `05-design-system`, `06-images`, `07-build`, `08-audit`) plus the inner `pages/` subfolders.
- [ ] Add `.gitkeep` markers in every leaf folder so the template ships intact under git.
- [ ] Document the contract: each phase folder is owned by exactly one leaf skill; no leaf may write outside its owning phase folder; the build phase's `dist/` folder is the only post-anonymization output. Decide whether to ship a runtime validator (Decision 6).
- [ ] Document the path map for instance-time bootstrap: `.spec/workspaces/seo/deliverables/satellite-network/<network_id>/<site_id>/` is the actual write target; the template under `.claude/` is read-only.

### Section D — Slug rule and identifiers

- [ ] Author the `network_id` slug rule (Decision 4). Default: kebab-case `[a-z0-9-]+`, 3-64 chars, must contain at least one hyphen, must end in a recognizable time token (`q[1-4]` quarter or `YYYY-MM`).
- [ ] Author the `site_id` slug rule: `site-<n>` where `n` is 1..N for the network's package size.
- [ ] Validators emit operator-facing errors with a one-line example of a valid slug.

### Section E — Init flow

- [ ] Resolve Decision 2 (admin skill vs blueprint preflight).
- [ ] If admin skill: scaffold `.claude/skills/admin-init-seo-network/SKILL.md` with the standard skill frontmatter, `disable-model-invocation: true`, `user-invocable: true`, inputs (`network_id`, optional config path), outputs (instance-state directory + empty ledger written and validated), and acceptance gates (idempotent, validates ledger schema, never overwrites an existing network).
- [ ] If blueprint preflight: document the preflight phase in the blueprint manifest body with the same idempotency contract.
- [ ] Either way: idempotent re-invocation on an existing network is a no-op that reports the existing path.

### Section F — Operator command surface placeholders

- [ ] Resolve Decision 5.
- [ ] If reserved: list the command names (`/pbn-status`, `/pbn-mark-handoff`, `/pbn-resume`, `/pbn-halt`) in the blueprint manifest body so the integration leaf wires them deterministically.
- [ ] If deferred: write a one-paragraph TBD note pointing at the integration leaf.

### Section G — Multi-instance loop contract

- [ ] Resolve Decision 3.
- [ ] If defined here: write the loop primitive into the blueprint manifest body — phase chain runs once per `site_id` in the config, ledger updates per site, halt-on-failure short-circuits the entire loop.
- [ ] If deferred: write a TBD note plus a recommendation for the integration leaf.

### Section H — Verification

- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest <new-skill>` for any new skill scaffolded.
- [ ] Run `bun run hooks:typecheck` after any TS edits (the skill scaffold should not require TS edits).
- [ ] Validate `pbn-network-config.example.json` against `pbn-network-config.schema.json` (use Ajv or equivalent — invoke via `bun` one-liner or a small script under `.claude/workflow/scripts/`; the script itself is a downstream-leaf concern, but a one-shot validation here is enough).
- [ ] Validate `ledger.example.json` against `ledger.schema.json`.
- [ ] Validate `satellite-network.md` against `.claude/schemas/blueprint.schema.yaml`.
- [ ] Confirm `admin-activate-workspace seo` resolves the new blueprint via the resolver (or that the resolver picks it up correctly when `admin-select-blueprint` is run).

## Acceptance Criteria

- The `seo` workspace package contains a registered, discoverable `satellite-network` blueprint stub at the framework's canonical blueprint path.
- The blueprint manifest validates against the framework's blueprint schema.
- The `pbn-network-config.schema.json` validates the reference example, and the schema rejects malformed inputs (extra keys, missing required keys, wrong enums).
- The `ledger.schema.json` validates the reference example with the same strictness.
- The per-site filesystem template ships intact under git, with the 8 phase folders present and documented.
- The `network_id` and `site_id` slug rules are documented and have working validator behavior described.
- An empty network can be initialized at `.spec/workspaces/seo/satellite-network/<network_id>/` either by a new admin skill or by the blueprint's preflight phase, and re-invocation is a no-op.
- All cross-cutting decisions in this plan are resolved (or explicitly deferred to the integration leaf) and recorded.

## Done Means

- The 02-05 parallel batches can be opened in worktrees and start writing leaf skills against frozen schemas and frozen path conventions, without needing to renegotiate the foundation.
- The integration leaf in batch 06 can wire phases without renumbering or renaming.
- The orchestrator can resolve the blueprint, walk its phases, and produce a deterministic per-site folder layout once the leaves ship.

## Addendum Log

- (none yet — initial draft)

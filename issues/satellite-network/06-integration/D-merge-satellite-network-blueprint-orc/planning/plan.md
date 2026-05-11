# Planning — Satellite-Network Blueprint Orchestrator (Integration Leaf)

## User Intent Snapshot

- **Requested change**: Wire every leaf (1-16) into a single runnable `satellite-network` blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md`. Implement the orchestration semantics: per-network state machine driven by the ledger, halt-on-failure across the network, network-level human gate before deploy, status-report regeneration triggers tied to ledger transitions, explicit operator-driven resume semantics, drip-cadence and tear-down lifecycle hooks. Compose the existing framework orchestrator runtime; do not fork a new runtime. Define and ship the operator command surface for the network lifecycle (`/pbn-status`, `/pbn-resume`, `/pbn-mark-handoff`, `/pbn-teardown`, `/pbn-drip`, etc.) — this command-surface decision is explicitly deferred from the seed to this leaf's dual-consult round.
- **Outcome sought**: An operator runs the framework-canonical entry-point pair `/admin-activate-workspace seo` followed by `/admin-select-blueprint satellite-network`, and the orchestrator drives a 5+ site network end-to-end through the 16 upstream leaves: foundation init (validates and consumes the operator-supplied `pbn-network-config.json`) → per-site persona/IA/links/images/DS pick → per-site content weave → per-site build + DOM-anonymize + audit → status refresh → human gate → domain purchase → CF Pages deploy → status report → drip-cadence schedule → (operator-triggered later) tear-down. No out-of-framework glue. No new entry-point command — `admin-select-blueprint` is the existing universal blueprint launcher. Halt on any per-site failure freezes the entire network at that phase boundary; resume is an explicit operator command. Re-running the blueprint on a network already in `live` state is a deterministic no-op.
- **Why this matters now**: This leaf is the only thing that turns 16 disconnected skill folders into a usable system. Every upstream leaf has been designed with the orchestrator boundary in mind (per-site folder convention, ledger fields, coordination asks) but none of those contracts are *exercised* until this manifest exists. Without it, the framework has the parts but not the assembly. This leaf also resolves the longest-deferred open decision in the entire series: the operator command surface — a question that cuts across status report rendering, resume semantics, drip invocation, tear-down invocation, and ledger-state mutations. Locking that surface in this leaf prevents every downstream consumer from inventing their own incompatible operator UX.
- **Constraints and exclusions**:
  - The orchestrator runtime is not forked or rewritten. This leaf composes the existing runtime via the blueprint manifest contract.
  - The blueprint manifest itself MUST be generated through `meta-create-blueprint`, not hand-authored, per the framework Skill Creation Standard documented in `issues/satellite-network/SERIES.md`.
  - The generated manifest's frontmatter must contain only fields supported by `.claude/schemas/blueprint.schema.yaml` (`name`, `version`, `type`, `phases` with the documented per-phase fields, plus the existing global keys `workspace_package`, `workspace_scope`, `artifact_root`, `planning_root`). Any rich orchestration vocabulary (handoff descriptions, prerequisite skill versions, lifecycle command tables, deliverable-path objects) lives in manifest prose, the runbook, or the meta-skill handoff JSON — never as unsupported frontmatter fields.
  - Halt-on-failure is at network granularity: any per-site failure in any upstream phase halts the entire network at that phase boundary. Sites already past the failed phase are preserved. Sites before the failed phase remain at their last successful state.
  - Resume is operator-explicit. The orchestrator never auto-retries a failed phase. Operator invokes `/pbn-resume` (or per-site variant) to re-enter a halted phase.
  - The network-level human gate sits between the per-site audit phase and the deploy phase. It is mandatory: deploy cannot start until the operator runs an explicit approval command after reviewing the regenerated status report. The mandatory gate runs independent of `strategy.approval_mode`, which only controls per-site versus network-aggregate review granularity inside the gate.
  - Drip-cadence and tear-down are post-deploy lifecycle hooks invoked via operator command, not auto-fired by the orchestrator. They do **not** appear as rows in the manifest's `phases` array; the framework runtime has only one schedule lane (ordered phases), so lifecycle behavior lives in user-invocable `/pbn-*` operator-wrapper skills, manifest prose, and the runbook.
  - Re-invocation idempotency is mandatory: running the blueprint on a network in `live` state must produce no side effects unless the operator explicitly invokes drip or tear-down. Idempotency is computed per phase as `canonical-input-path-set + normalized-parsed-content-hash`; semantically identical inputs (e.g., same JSON re-serialized with different key ordering) must not trigger re-runs.
  - The operator command surface ships as slash commands (`/pbn-*`) through the framework's existing user-invocable skill primitive, not natural-language intent parsing and not a parallel `.claude/commands/` tree. Every state-changing command wrapper binds to a stable `intent_id` from `.claude/workspaces/seo/satellite-network/README.md`'s Operator Intent Vocabulary table.
  - No external service integration in v1 (no Slack, email, GitHub-issue surfaces). Status surface is the live HTML status report (Leaf 13) plus the ledger.
- **Decision trigger**: Synthesis is complete; this brief is the locked decision plan. Move issue root from `P-synth` to `I-draft` once the user approves.

## Scope

In scope:

- A new blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md`, generated by `meta-create-blueprint` from the handoff bundle defined under Creation Path. Frontmatter is schema-strict; all enrichment lives in manifest prose, the runbook, or the handoff JSON.
- A complete `phases` array of 16 ordered build-sequence phases (foundation init → per-site planning + build + audit → preapproval status refresh → human gate → domain purchase → deploy → final status + initial drip schedule). No lifecycle phases in the array.
- Manifest prose that documents drip and tear-down as named operator-triggered lifecycle hooks (their slash command names, intent_ids, preconditions, ledger writes). This is documentation under the manifest umbrella, not a runtime row.
- Operator slash commands shipped as thin user-invocable skills under `.claude/skills/pbn-*/SKILL.md`: `pbn-status`, `pbn-resume`, `pbn-approve`, `pbn-reject`, `pbn-drip`, `pbn-teardown`, `pbn-teardown-stage2`, `pbn-teardown-abort`, `pbn-mark-handoff`, and `pbn-help` (ten commands total). No `/pbn-init` — entry is the existing `admin-activate-workspace` + `admin-select-blueprint` framework pair, and phase 1 (`foundation-init`) consumes the operator's `pbn-network-config.json` interactively or via convention path during phase 1 execution. Each state-changing wrapper declares `user-invocable: true`, declares its bound `intent_id`, and validates the documented preconditions before invoking its owning skill or framework primitive. Approve/reject integrate with the framework's existing checkpoint-gate enforcement (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` plus `hook-state.ts`'s `getCheckpointGate` / `resolveCheckpointGate`); they do not invent a parallel approval surface.
- Halt-on-failure semantics expressed through ledger state: each per-site phase records `current_state = halted` plus `halt_reason` on failure and freezes the network at that phase boundary. Resume re-enters the failed phase after re-validating upstream prerequisite artifacts.
- A `--from-phase <phase-id> --confirm-reset` sub-mode on `/pbn-resume` for the legitimate case where the operator intentionally invalidated upstream artifacts. Affected deliverable paths are computed from the handoff map, archived to `08-audit.failed.event-<N>/` (never deleted), and recorded on the ledger `phase_log` with `event_type: "force_reset"`. The command refuses if the targeted site is in `live` or `handed_off` state.
- Status-report regeneration triggered on every ledger transition with a stable-window debounce: collect transitions until no ledger transition occurs for ≥ 2 seconds, hard-cap at 30 seconds, then emit one regeneration. Implementation detail owned by the orchestrator wrapper, not the manifest.
- Idempotency at the per-phase level via canonical input path sets plus normalized-parsed-content hashes (JSON parse-and-re-serialize with sorted keys + Unix line endings; Markdown trailing-whitespace + line-ending normalization; YAML parse-and-re-emit with sorted keys). A single `hash-canonical(path)` helper at `.claude/hooks/infrastructure/hash-canonical.ts` is the only call site every phase uses.
- A network-level audit-evidence staleness guard at the human gate: `/pbn-approve` reads `09-network/network-deploy-readiness.json`'s `network_audit_completed_at` timestamp and refuses if `now - that_timestamp > strategy.audit_evidence_ttl_days` (config-schema-owned default 30, operator-overridable per network). The gate also records `gate_opened_at` on the ledger for the audit trail.
- A `## Coordination Ask Registry` section in this plan that enumerates every cross-leaf ask filed across leaves 1-16. The registry is the source of truth for the integration-test coordination-ask audit; new asks filed during implementation append rows in the same PR that filed the ask.
- A blueprint integration test fixture at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` with a 5-site fixture network config, frozen seeds, fixture deployer + domain purchaser, and a fixture clock for deterministic timestamps. The test covers happy path, halt-and-resume, force-reset (including live-state refusal), human gate, gate-staleness refusal, partial-deploy recovery, idempotency-with-input-change (including byte-different-semantically-identical re-serialization), stable-window debounce assertion, coordination-ask registry audit, lifecycle-command isolation, and `approval_mode` independence.
- An operator runbook at `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` containing the network state machine diagram, the 16-phase reference, the ten-command reference with bound intent_ids, halt/resume patterns, the force-reset envelope, the per-phase failure-mode table compiled from each upstream leaf's Risks section, the partial-deploy recovery pattern, the cooldown-overdue recovery pattern, the prerequisite skill-version pinning convention, and the fixture-replay command.
- Coordination asks filed against any upstream leaf whose contract changed during integration (locked list in the registry section).
- Network state machine documented in the manifest header: `pending` → `planning` → `building` → `audited` → `awaiting_approval` → `approved` → `deploying` → `live` → (optional `tearing_down` → `cooldown` → `archived`). Halt: any phase can transition the network to `halted` with `halt_reason`. Resume: operator-triggered transition from `halted` back to the failed phase.

Out of scope (explicit non-goals):

- No fork of the orchestrator runtime.
- No new capability skills beyond thin user-invocable operator-wrapper skills. All 16 upstream leaves provide the actual capabilities.
- No lifecycle lane in framework runtime; lifecycle hooks live in user-invocable command wrappers plus runbook.
- No GUI / TUI surface beyond slash commands backed by user-invocable skills and the status report HTML.
- No multi-network orchestration. Each network runs as an independent blueprint instance.
- No automatic re-launch / re-build of decommissioned networks.
- No external workflow scheduling. Resume, drip, tear-down stage 2 are all operator-driven.
- No natural-language intent parsing.
- No backwards compatibility shims for pre-Leaf-1 satellite-network artifacts.
- No field-granular idempotency in v1 (deferred to v2 as an optimization on top of the canonical-path + normalized-parsed-content hashing baseline).
- No automatic CF live-deploy smoke in v1 (runbook-only; manual or nightly path against operator's own CF account).
- No prerequisite skill version pinning enforced by the manifest in v1 (runbook documents the pinning convention; v2 framework feature).
- No `mixed_handoff` aggregate network state. Per-site `handed_off` is sufficient; status report renders the mix.

## Non-Goals

- This leaf does not own the per-leaf skill behavior. Each upstream leaf owns its skill; this leaf only wires invocation.
- This leaf does not own the per-network ledger schema. Leaf 1 owns it; this leaf reads and respects coordination asks for new fields.
- This leaf does not own the per-leaf data files. Each upstream leaf ships its own.
- This leaf does not own the operator-tooling design system. Leaf 14 bootstraps it; this leaf invokes the bootstrap as part of phase 1 prerequisites.
- This leaf does not implement `browser-core`, CF API clients, or any low-level connector.

## Deliverables

1. The blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md`, generated by `meta-create-blueprint` from the locked handoff bundle. Frontmatter restricted to schema-supported fields.
2. Ten operator slash commands backed by user-invocable skills under `.claude/skills/pbn-*/SKILL.md`. No `/pbn-init` — entry is the framework-canonical `admin-activate-workspace` + `admin-select-blueprint` pair. Each state-changing PBN wrapper declares its bound `intent_id` and validates preconditions.
3. The shared idempotency helper at `.claude/hooks/infrastructure/hash-canonical.ts` plus its TypeScript companion test.
4. A blueprint integration test fixture at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` (5-site fixture, frozen seeds, fixture deployer, fixture domain purchaser, fixture clock, fixture browser-core stub).
5. An end-to-end integration test that exercises every acceptance criterion below.
6. The operator runbook at `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` (direct-authored).
7. The locked Coordination Ask Registry inline in this plan (and carried into the implementation plan).
8. Coordination asks filed against Leaves 1, 9, 13, 15, 16 (and any drift discovered during implementation).

## Inputs Reviewed

- `issues/P-draft-seo-satellite-network-blueprint.md`, lines 394-398 (Halt-On-Failure And Resume), lines 594-603 (this leaf's seed), lines 605-613 (Cross-Cutting Open Decisions), lines 614-625 (full series Acceptance Criteria).
- `issues/satellite-network/SERIES.md` — channel-selection table, 7-step implementation contract, required handoff fields.
- `.claude/skills/meta-create-blueprint/SKILL.md` — handoff inputs.required contract.
- `.claude/skills/admin-activate-workspace/SKILL.md` and `.claude/skills/admin-select-blueprint/SKILL.md` — the framework-canonical operator entry-point pair. `admin-select-blueprint` resolves the manifest, copies it to `/.spec/schema.md`, flips `/.spec/config.md` to `mode: blueprint`, and writes orchestrator state with `phase: <first-phase-name>` and `current_phase_index: 0`. No PBN-specific entry-point is needed.
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `.claude/hooks/infrastructure/hook-state.ts`, and `.claude/hooks/userprompt/userprompt-controls.ts` — existing framework enforcement that blocks Task/Skill spawns past a checkpoint phase until approval. Gate creation flows through `setCheckpointGate(...)` after checkpoint phases complete; approval/stop flows through `resolveCheckpointGate({ action: 'approve' | 'stop' })`, normally triggered by UserPromptSubmit. PBN approve/reject wrappers integrate with this gate; they do not invent a parallel approval surface.
- `.claude/schemas/blueprint.schema.yaml` — frontmatter field set: `name`, `version`, `type`, `phases` with per-phase `name`, `skill`, `checkpoint`, optional `actor` ∈ `{user, system, skill}`, `scope`, `parallelizable`, `parallel-with`, `subroutines`, `browser_packs`. No `handoffs:`, no top-level `checkpoints:`, no `prerequisites:`, no `lifecycle:`.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — existing precedent for `skill: manual` + `actor: user` + `checkpoint: true`.
- `.claude/hooks/infrastructure/phase-actor.ts` and `.claude/hooks/validation/validate-phase-sequence.ts` — runtime helpers that schedule the `phases` array as the ordered workflow; no separate lifecycle lane.
- `.claude/workspaces/seo/satellite-network/README.md` — Operator Intent Vocabulary table at lines 127-141 (`init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`).
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` — existing `strategy.approval_mode` enum (`site`, `network`); closed-schema requires explicit coordination ask to add `audit_evidence_ttl_days` and `network_concurrency_cap`.
- `09-network/network-deploy-readiness.json` rollup contract from Leaf 9 (`overall_status: pass | blocked | fail | skipped`; `halt_code: INSUFFICIENT_SITES` policy).
- All 16 upstream leaf planning briefs (1-16) and their accumulated cross-leaf coordination asks.
- Both consultant files (`planning/claude.md`, `planning/codex.md`) including independent positions, Round 1 rebuttals, and Claude's Round 2 rebuttal-of-rebuttal (deeper-debate round explicitly authorized by user).

## Creation Path

This leaf creates one new framework artifact: a blueprint manifest. Per the Skill Creation Standard, blueprint manifests MUST be generated through `meta-create-blueprint`. Slash commands, runbook, fixture, and the `hash-canonical` helper are direct-authored.

### Channel Selection

| Artifact | Channel | Rationale |
|---|---|---|
| `.claude/workspaces/seo/blueprints/satellite-network.md` | `meta-create-blueprint` (Task subagent + handoff JSON) | Standard requires meta-skill for blueprints. |
| `.claude/skills/pbn-*/SKILL.md` (10 user-invocable command-wrapper skills) | Direct-author | The framework's existing command primitive is `user-invocable: true` skills (for example `admin-select-blueprint`). These wrappers expose `/pbn-*` slash commands without inventing a parallel `.claude/commands/` placement. |
| `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` | Direct-author | Operator-facing documentation; not a skill artifact. |
| `.claude/hooks/infrastructure/hash-canonical.ts` | Direct-author | Framework-level orchestration support (canonical content normalization for idempotency). Lives alongside `phase-actor.ts` and `validate-phase-sequence.ts` per existing infrastructure-helper convention. |
| `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/*` | Direct-author | Test fixtures are direct-authored. |
| Cross-leaf coordination asks | Filed under each peer's Review Addendum | Standard prohibits silent cross-leaf edits. |

### Frontmatter Discipline

The generated manifest's YAML frontmatter is schema-strict. Allowed top-level keys: `name`, `version`, `type`, `phases`, plus the existing global keys present in `backlink-portfolio-audit.md` (`workspace_package`, `workspace_scope`, `artifact_root`, `planning_root`). Each phase row carries only schema-supported keys: `name`, `skill`, `checkpoint`, optional `actor`, `scope`, `parallelizable`, `parallel-with`, `subroutines`, `browser_packs`. All other orchestration vocabulary (handoff data, prerequisite skill list, lifecycle command table, deliverable-path mapping, idempotency contract narrative) lives in manifest prose, the runbook, and the meta-skill handoff JSON.

### Handoff Bundle for `meta-create-blueprint`

Implementation spawns `meta-create-blueprint` once with the following handoff (locked):

- **name**: `satellite-network`
- **description** (≥ 20 chars):
  > Multi-phase blueprint that drives end-to-end execution of a satellite-network (PBN-style partner-link minisite cluster): foundation init, per-site planning and content build, per-site audit, preapproval status refresh, network-level human gate, domain purchase, CF Pages deploy, status report, and initial drip-cadence schedule. Halts entire network on any per-site failure. Resume is operator-explicit. Re-running on a `live` network is a no-op except when the operator invokes drip or tear-down. Drip and tear-down are operator-triggered lifecycle commands documented in manifest prose, not phases.
- **version**: `1.0.0`
- **phases** (16 phases, all ordered build-sequence; no lifecycle rows):

  | # | Name | Purpose | Skill | Actor | Checkpoint | Parallelizable | Parallel-with |
  |---|---|---|---|---|---|---|---|
  | 1 | `foundation-init` | Validate `pbn-network-config.json`; enforce `network_id` slug + cross-field invariants; create `.spec/workspaces/seo/satellite-network/<network_id>/` and `seo/satellite-network/<network_id>/<site_id>/` for each site; copy per-site template; write initial ledger; refuse divergent re-init for existing networks. | `manual` | `system` | `false` | no | — |
  | 2 | `per-site-persona` | Generate `01-persona/persona.json` per site | Leaf 2 | (default) | `false` | yes | 3, 4 |
  | 3 | `per-site-ia` | Generate `03-ia/sitemap.json` per site | Leaf 4 | (default) | `false` | yes | 2, 4 |
  | 4 | `per-site-design-system` | Pick `05-design-system/chosen-ds.json` per site | Leaf 7 | (default) | `false` | yes | 2, 3 |
  | 5 | `per-site-schema-discovery` | Generate `02-schema/schema.json` per site | Leaf 3 | (default) | `false` | yes | 6 |
  | 6 | `per-site-authority-links` | Generate `04-content/dilutors.json` and `link-plan.json` per site | Leaf 5 | (default) | `false` | yes | 5 |
  | 7 | `per-site-image-bootstrap` | Generate `06-images/` per site | Leaf 6 | (default) | `false` | no | — |
  | 8 | `per-site-content-weave` | Generate `04-content/pages/<slug>.md` per site | Leaf 10 | (default) | `false` | no | — |
  | 9 | `per-site-build` | Build site to `07-build/dist/` | `dev-build-astro` | (default) | `false` | yes | 10 |
  | 10 | `per-site-dom-anonymize` | Sanitize built HTML | Leaf 8 | (default) | `false` | yes | 9 |
  | 11 | `per-site-audit` | Run audit checks; emit `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, `09-network/network-deploy-readiness.json` rollup with `network_audit_completed_at` | Leaf 9 | (default) | `false` | yes | — |
  | 12 | `network-preapproval-status` | Regenerate STATUS.html so the operator never approves on stale data | `cast-pbn-status-report` | (default) | `false` | no | — |
  | 13 | `network-human-gate` | Pause for operator approval via `/pbn-approve` or `/pbn-reject`. Mandatory regardless of `strategy.approval_mode`. | `manual` | `user` | `true` | no | — |
  | 14 | `per-site-domain-purchase` | Buy domain via Leaf 12; populate `domain` ledger field | Leaf 12 | (default) | `false` | no (CF Registrar rate limits + operator approval flow) | — |
  | 15 | `per-site-deploy` | Deploy `07-build/dist/` to CF Pages | Leaf 11 | (default) | `false` | yes (within `cf_account_concurrency_cap`) | — |
  | 16 | `network-status-and-drip` | Regenerate STATUS.html; run drip-cadence engine for the planning horizon | Leaf 13 + Leaf 15 | (default) | `false` | no | — |

  Lifecycle behavior (operator commands; **not** phases):

  - `/pbn-drip` → `write-pbn-drip-cadence`
  - `/pbn-teardown`, `/pbn-teardown-stage2`, `/pbn-teardown-abort` → `admin-pbn-network-teardown` (sub-modes)

- **prerequisites** (recorded in handoff JSON and runbook, not in frontmatter):
  - Skills (every must be in `D-merge` state at handoff-construction time AND at integration-test invocation time): all 16 upstream leaf skills, plus `dev-build-astro`, `browser-core`, `meta-create-skill`, `meta-update-skill-subroutines`, `cast-pbn-status-report`, `admin-bootstrap-operator-ds`, `admin-pbn-network-teardown`, `write-pbn-drip-cadence`.
  - Folders: `.spec/workspaces/seo/satellite-network/<network_id>/`, `seo/satellite-network/<network_id>/`, `.spec/workspaces/seo/archives/satellite-network/`, `.claude/shared/design-systems/_operator/`, `.claude/shared/design-systems/<industry>/`.
  - User inputs: validated `pbn-network-config.json` against the foundation schema.
  - External services: CF Registrar API token, CF Pages API tokens, `browser-core` browser binary.

### Implementation Phase 7-Step Contract (Standard)

1. Lock the meta-skill handoff JSON from this Creation Path.
2. Write the handoff to `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json`.
3. Spawn `Task` subagent invoking `meta-create-blueprint` with the handoff path as `$ARGUMENTS`.
4. Verify the manifest exists at `.claude/workspaces/seo/blueprints/satellite-network.md`. Verify generated frontmatter contains only schema-supported fields (no `handoffs:`, no `prerequisites:`, no `lifecycle:`).
5. Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
6. Direct-author `hash-canonical.ts`, the ten user-invocable command-wrapper skills, the runbook, and the fixture. Each direct-authored file is recorded in the implementation log.
7. Re-run framework verification after enrichment edits, then run the end-to-end integration test against the fixture and validate every acceptance criterion.

## Findings

1. **The blueprint manifest is the only place all 16 upstream contracts meet at runtime.** Every coordination ask filed by leaves 2-16 against leaves 1-16 (or against this leaf) becomes a runtime requirement here. The Coordination Ask Registry below is this leaf's audit point, machine-readable; the integration test reads it directly.
2. **Phase parallelization is the dominant performance lever.** With per-site parallelization plus inter-phase parallelization where dependencies allow (phases 2/3/4 parallel; phases 5/6 parallel after persona+IA; phases 9/10 parallel; per-site phase 11 parallel), wall-clock drops to roughly the critical path length (~7 sequential phases per site).
3. **The human gate is split into two phases.** A status-refresh-plus-checkpoint single phase cannot be represented by the actor model, which permits one of `{user, system, skill}` per row. Phase 12 (`network-preapproval-status`, `skill: cast-pbn-status-report`, checkpoint false) immediately precedes phase 13 (`network-human-gate`, `skill: manual`, `actor: user`, checkpoint true). The gate reads `09-network/network-deploy-readiness.json`'s `overall_status` and `network_audit_completed_at`.
4. **Resume re-validates upstream prerequisites before re-running.** Default resume cannot succeed against a corrupted upstream artifact. The `--from-phase --confirm-reset` sub-mode is the deliberate escape for operator-intentional invalidation; archive-not-delete preserves recoverability.
5. **Idempotency uses canonical input path sets plus normalized-parsed-content hashing.** Each phase declares the input paths it consumes; each input is hashed via the shared `hash-canonical(path)` helper which parse-and-re-serializes JSON/YAML with sorted keys + Unix line endings, and normalizes Markdown trailing whitespace and line endings. Field-granular hashing is deferred to v2 because the runtime does not own a per-field dependency graph.
6. **Status-report regeneration uses a stable-window debounce.** The orchestrator wrapper collects ledger transitions until ≥ 2 seconds elapse with no transition, hard-capped at 30 seconds, then emits one regeneration. This produces one regeneration per logical phase boundary without inventing a new transition-class taxonomy.
7. **The operator command surface is locked as ten `/pbn-*` slash commands backed by user-invocable skills** plus the framework-canonical entry-point pair (`/admin-activate-workspace seo` + `/admin-select-blueprint satellite-network`). The PBN wrappers bind to the foundation `intent_id` vocabulary. `/pbn-help` is documentation-only (no intent_id, no ledger writes); the other nine map to the seven `intent_id` values used post-init (the three teardown variants share `intent_id: teardown` with sub-mode arguments). The `init` intent from the foundation README is consumed by phase 1 (`foundation-init`) of the manifest itself, not by a PBN slash command, because `admin-select-blueprint` is the universal blueprint launcher and inventing a parallel `/pbn-init` would duplicate it.
8. **Drip and tear-down are not phases.** They are operator commands that invoke their owning skills directly. The manifest prose introduces them as named lifecycle hooks; the runbook is the detailed operator manual; the integration test asserts they are reachable only via slash-command invocation, never as a side effect of running the blueprint.
9. **Foundation-init is encoded as `skill: manual`, `actor: system`, `checkpoint: false`.** The actor enum permits `system`, and the live actor resolver treats `skill: manual` plus `actor: system` as orchestrator-owned work. The phase prose spells out the validate-and-scaffold contract.
10. **Foundation init is the only sequential predecessor.** Every other leaf can run in parallel with siblings within its phase, but foundation must complete first.
11. **The CF API rate-limit reality forces phase 14 (domain purchase) to be sequential.** Phase 15 (deploy) parallelizes within `cf_account_concurrency_cap` (existing config field).
12. **The command wrappers self-validate against ledger state and bound preconditions** declared in the foundation README's Operator Intent Vocabulary table. The "bouncer pattern" — state validation in the wrapper, not in the underlying skill — keeps invalid-state behavior consistent across the surface.
13. **The audit-evidence staleness guard is config-owned.** `strategy.audit_evidence_ttl_days` lives in `pbn-network-config.schema.json` (closed schema; coordination ask to Leaf 1 to add it; default 30, operator-overridable). The clock is `09-network/network-deploy-readiness.json`'s `network_audit_completed_at`, not a command-wrapper-hard-coded constant.
14. **Partial-deploy halt is a recoverable state.** Phase 15's failure handler records `deployed_at` for the partial successes; resume re-targets only the failed sites. The runbook documents this as a known operational state, not a corruption.
15. **Approve/reject integrate with the existing framework checkpoint-gate.** The framework already blocks Task/Skill spawns past a checkpoint phase via `checkpoint-gate.ts` (priority 12, critical-blocking) reading `getCheckpointGate()` from hook-state. Checkpoint phases create gates via `setCheckpointGate(...)`; approval and stop resolve the existing gate through `resolveCheckpointGate({ action: 'approve' })` or `resolveCheckpointGate({ action: 'stop' })`, preserving the UserPromptSubmit trust boundary that prevents Task-prompt spoofing. `/pbn-approve` is the PBN-specific UX wrapper that performs the gate-staleness check (audit-evidence TTL), records `gate_opened_at` if first entry, then delegates approval to the existing checkpoint resolver so the orchestrator can advance to phase 14. `/pbn-reject` adds per-site `halt_reason` writes that the generic gate does not model, then either delegates approval (advance with rejected sites halted) or stop (freeze the network) through the same resolver. Final approve/reject integration semantics are an implementation-time question recorded as Coordination Ask Registry row #9.
16. **Phase 1 receives the per-network config interactively or by convention.** `admin-select-blueprint` only records the blueprint choice in orchestrator state; it has no slot for arbitrary per-network config. Two viable paths: (a) phase 1 interactively prompts the operator for the config path during phase 1 execution (consistent with `skill: manual` + `actor: system` semantics); or (b) phase 1 lists eligible network_ids under `.spec/workspaces/seo/satellite-network/` and prompts the operator to pick. The runbook documents whichever path implementation chooses; the integration-test fixture pre-stages the config to make the test deterministic.

## Judge Synthesis

This synthesis weighs both consultant positions through the six planning review lenses (QA, Systems, Security, Scale, Intent, DRY) plus host-codebase fit. The convergence is real: by the end of Round 2, both consultants agree on every point that materially affects the merged plan. Where they differ on framing, host-codebase fit decides.

**Codex wins on framework mechanics.** The frontmatter schema is closed; the actor model is closed; the runtime has only one schedule lane. Codex grounded each correction in a specific live artifact (`.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `phase-actor.ts`, the foundation README). Claude's independent position over-described the manifest as if rich orchestration vocabulary went into the frontmatter; that representation was wrong. The merged plan adopts Codex's frontmatter discipline, the `skill: manual` + `actor: system` encoding for foundation-init, the lifecycle-out-of-phases rule, the status/gate split, the `intent_id` binding, the `approval_mode` clarification, and the `09-network/network-deploy-readiness.json` rollup as the canonical gate contract.

**Claude wins on integration-time audit and safety-net deliverables.** Codex's independent position correctly identified upstream-readiness as a precondition, but Claude's coordination-ask audit goes further — it catches the case where a leaf is in `D-merge` but the asked-for change inside the merged artifact is missing. Round 2 closed the loop: the audit runs against a structured `Coordination Ask Registry` (deterministic, not prose-scraping), the registry is a planning-phase deliverable so the work happens once, and new asks during implementation append rows in the same PR. Similarly, Claude's gate-staleness, runbook failure-mode table, force-reset escape, and partial-deploy recovery survive synthesis. Codex's rebuttal tightened each into a framework-fit shape: config-owned TTL with audit-evidence timestamp, archive-not-delete with `--confirm-reset` flag and live-state refusal, runbook-only smoke pairing.

**Where the merged plan strictly dominates either consultant alone.** The integration test now asserts (a) frontmatter schema strictness; (b) the registry-driven coordination-ask audit; (c) gate-staleness refusal; (d) force-reset envelope including live-state refusal; (e) idempotency under byte-different-semantically-identical re-serialization; (f) one regeneration per stable-window boundary; (g) partial-deploy recovery; (h) lifecycle-command-only reachability for drip and tear-down. None of these eight assertions exists in either consultant's independent position alone.

**Deferrals reflect risk budget, not disagreement.** Field-granular hashing (deferred to v2) genuinely needs a per-field dependency graph the runtime does not yet model. Skill-version pinning (deferred to v2) genuinely needs `meta-create-blueprint` schema support. CF live-deploy smoke (runbook-only) genuinely involves billable third-party calls. `mixed_handoff` aggregate state (dropped) was a UX problem the status report can already solve via per-site rendering.

**Decision Framing forks — all twelve resolved without `User choice required`:**

1. Operator command surface → ten `/pbn-*` slash commands backed by user-invocable skills (nine bound to `intent_id` vocabulary plus `/pbn-help` documentation-only), with the framework-canonical entry-point pair `/admin-activate-workspace` + `/admin-select-blueprint` as the launcher (no `/pbn-init`). Approve/reject integrate with the existing framework checkpoint-gate, not a parallel approval surface.
2. Phase numbering granularity → 16 phases (was 15) due to status/gate split. Per-site parallelization stays at runtime layer.
3. Status-report regeneration debounce → stable-window (no transition for ≥ 2s, hard cap 30s).
4. Human-gate rejection granularity → per-site rejection; network-wide is "reject every site_id".
5. Resume primitive granularity → both per-site and per-network; per-network refuses if any site has unrecoverable halt.
6. Phase 1 skill identity → `skill: manual`, `actor: system`, `checkpoint: false` (no separate bootstrap skill).
7. Idempotency scope → canonical input path sets + `hash-canonical(path)` over normalized-parsed content. Field-granular deferred to v2.
8. Network state machine enum location → Leaf 1's ledger schema (coordination ask).
9. Tear-down lifecycle command count → three commands (operator clarity beats flag economy); not in phases array.
10. `/pbn-mark-handoff` v1 mode → ships; per-site `handed_off` state only (no `mixed_handoff`).
11. Integration-test fixture builder reality → real `dev-build-astro`; CF deploy mocked.
12. Integration test runs in CI → nightly + on-demand via PR label.

## Decision

The merged plan above is the locked planning decision for Leaf 17. No fork ends with `User choice required`. The implementation phase will:

1. Lock the handoff JSON exactly as specified in Creation Path.
2. Spawn `meta-create-blueprint` to generate a manifest whose frontmatter contains only schema-supported fields.
3. Direct-author `hash-canonical.ts`, the ten user-invocable command-wrapper skills (each state-changing one binding to a foundation `intent_id`), the runbook, and the fixture.
4. File the coordination asks listed in the Coordination Ask Registry below.
5. Run the integration test fixture against all acceptance criteria.

## Coordination Ask Registry

This registry is the source of truth for the integration-test coordination-ask audit. New asks filed during implementation append a row in the same PR that filed the ask. Each row's verification probe is testable from the integration fixture.

| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |
|---|---|---|---|---|---|
| 1 | 17 | 1 (foundation) | `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` | Add network state enum (`pending`, `planning`, `building`, `audited`, `awaiting_approval`, `approved`, `deploying`, `live`, `halted`, `tearing_down`, `cooldown`, `archived`, `aborted`); add per-site `halt_reason` field; add network `gate_opened_at` field; add per-site `handed_off` state. | Schema validates; integration test asserts each transition resolves through the schema. |
| 2 | 17 | 1 (foundation) | `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` | Add `strategy.audit_evidence_ttl_days` (integer, default 30); add `network_concurrency_cap` (integer, optional). Closed schema requires explicit additive edit. | Schema validates; example config validates; integration test exercises both fields. |
| 3 | 17 | 9 (test-audit-pbn-network) | `09-network/network-deploy-readiness.json` rollup | Include `network_audit_completed_at` ISO timestamp; document `overall_status` semantics (`pass` deploy-eligible after gate; `blocked`/`fail` halt; `skipped` with `halt_code: INSUFFICIENT_SITES` is a small-network policy decision owned by Leaf 17). | Rollup file validates; integration test reads timestamp; staleness test refuses approval beyond TTL. |
| 4 | 17 | 13 (cast-pbn-status-report) | `cast-pbn-status-report/SKILL.md` + atomic-write implementation | Stable-window debounce contract: one regeneration per stable ledger boundary (≥ 2s no-transition, hard cap 30s). STATUS.html header includes the ten-command reference and a `/pbn-help` link. Atomic-write supports rapid-succession invocation. | Integration test simulates burst of 10 transitions in 1s; asserts exactly one regeneration after stable window; STATUS.html header inspection asserts command list. |
| 5 | 17 | 15 (write-pbn-drip-cadence) | `write-pbn-drip-cadence/phases/per-network` | Programmatic invocation entry-point preserved; orchestrator passes through. | `/pbn-drip` invocation regenerates `drip-suggestions.json` without re-entering build phases. |
| 6 | 17 | 16 (admin-pbn-network-teardown) | `admin-pbn-network-teardown/SKILL.md` | Tear-down stage transitions trigger status-report regeneration. Three command variants (`teardown`, `teardown-stage2`, `teardown-abort`) share `intent_id: teardown` with sub-mode args. | Integration test runs full stage-1 → stage-2 → archived; asserts STATUS.html updates per transition. |
| 7 | 17 | 12 (dev-cf-domain-purchase) | (already locked; carried forward from Addendum Log) | Orchestrator owns `purchase_at` scheduling and `09-network/purchase-index.json` polling cadence; respects `domain.cf_purchase_max_concurrent_per_account`; sequential across accounts when concurrency-safe plan absent. | Phase 14 fixture invocation uses sequential default; assertion on purchase log ordering. |
| 8 | 17 | 14 (admin-bootstrap-operator-ds) | (already locked; carried forward from Addendum Log) | Pre-invoke before every Leaf 13 status-report invocation; default second invocation is idempotent no-op with `reason: "deliverable already exists"`. | Integration test invokes Leaf 13 twice; asserts second bootstrap call is a no-op; current-DS provenance read from sibling audit log. |
| 9 | 17 | framework infrastructure (`hook-state.ts`, `checkpoint-gate.ts`, `userprompt-controls.ts`) | `.claude/hooks/infrastructure/hook-state.ts` checkpoint-gate API | `/pbn-approve` and `/pbn-reject` integrate with the existing checkpoint-gate enforcement: approve performs staleness validation and then delegates to `resolveCheckpointGate({ action: 'approve' })`; reject writes per-site `halt_reason` to the ledger AND delegates to either `resolveCheckpointGate({ action: 'approve' })` (advance with rejected sites halted) or `resolveCheckpointGate({ action: 'stop' })` (freeze the network) per operator argument. The PBN wrappers do not invent a parallel approval surface or mutate a checkpoint into an unsupported status shape. | Integration test asserts `/pbn-approve` advances the orchestrator past phase 13 only after the existing resolver clears the gate; per-site rejection halts only the named sites; no Task spawn past phase 13 succeeds while the gate is pending. |

## Detailed Checklist

### Workstream A — Blueprint manifest creation through `meta-create-blueprint`

- [ ] Lock the blueprint name (`satellite-network`).
- [ ] Lock the handoff JSON: 16 build-sequence phases (no lifecycle rows), foundation-init encoded as `skill: manual` + `actor: system` + `checkpoint: false`, status/gate split (phases 12 and 13), description ≥ 20 chars, version 1.0.0.
- [ ] Verify every `phases[*].skill` reference resolves to a skill in `D-merge` state at handoff-construction time AND that issue-state in `issues/satellite-network/SERIES.md` agrees.
- [ ] Write the handoff JSON to `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json`.
- [ ] Spawn `meta-create-blueprint` via Task subagent.
- [ ] Capture meta-skill run log into the implementation plan's Review Addendum.
- [ ] Verify the manifest exists at `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Verify generated frontmatter contains only schema-supported keys (no `handoffs:`, no `prerequisites:`, no `lifecycle:`, no `deliverable-path` objects, no top-level `checkpoints:`).
- [ ] Verify the manifest passes `bun run skills:scan --json` (blueprint validator integrated into skills:scan).

### Workstream B — Idempotency helper

- [ ] Author `.claude/hooks/infrastructure/hash-canonical.ts` exposing `hashCanonical(path: string): Promise<string>` that:
  - Parses JSON via `JSON.parse`, re-serializes with sorted keys, strips trailing whitespace, normalizes line endings to `\n`.
  - Parses YAML, re-emits with sorted keys, normalizes line endings to `\n`.
  - For Markdown: strips trailing whitespace per line; normalizes line endings to `\n`.
  - For unknown extensions: hashes raw bytes (explicit fallback).
  - Returns a hex SHA-256 over the normalized bytes.
- [ ] Author the companion test under `.claude/hooks/__tests__/` covering: same-content-different-key-order JSON returns same hash; same-content-different-line-endings Markdown returns same hash; trailing whitespace stripped consistently; raw fallback for `.bin`.
- [ ] Wire `hashCanonical` into the orchestrator's per-phase precondition check.

### Workstream C — Direct-authored user-invocable command-wrapper skills

(No `/pbn-init` — the operator launches the blueprint via the framework-canonical pair `/admin-activate-workspace seo` + `/admin-select-blueprint satellite-network`. Phase 1 (`foundation-init`) consumes the `pbn-network-config.json` interactively or by convention path. The runbook documents this entry-point flow.)

(Frontmatter convention: every state-changing wrapper sets both `user-invocable: true` AND `disable-model-invocation: true`, matching the existing operator-only pattern in `admin-select-blueprint`/`admin-project-status`. `/pbn-help` may keep model-invocation enabled if the team wants the model to be able to print the command reference; the rest are operator-only and must block model invocation to preserve the UserPromptSubmit trust boundary that the checkpoint-gate enforcement relies on.)

- [ ] Author `.claude/skills/pbn-status/SKILL.md` with `user-invocable: true` → `intent_id: status`. No ledger writes. Reads full ledger; invokes Leaf 13 to regenerate STATUS.html for the active network.
- [ ] Author `.claude/skills/pbn-resume/SKILL.md` with `user-invocable: true` → `intent_id: resume`. Default mode re-enters the failed phase after re-validating upstream prerequisites. `--from-phase <phase-id> --confirm-reset` sub-mode: computes affected deliverable paths from the handoff map; archives them to `08-audit.failed.event-<N>/`; records reset event on `phase_log` with `event_type: "force_reset"`; refuses if `<phase-id>` is not a known build-sequence phase for the targeted site OR if the targeted site is in `live` or `handed_off` state.
- [ ] Author `.claude/skills/pbn-approve/SKILL.md` with `user-invocable: true` → `intent_id: approve`. Reads `09-network/network-deploy-readiness.json`'s `overall_status` (must be `pass`) and `network_audit_completed_at`. Refuses if `now - network_audit_completed_at > strategy.audit_evidence_ttl_days`. Records `gate_opened_at` on first gate entry. Transitions `awaiting_approval → approved` AND delegates to `resolveCheckpointGate({ action: 'approve' })` so the existing framework checkpoint-gate resolver advances past phase 13.
- [ ] Author `.claude/skills/pbn-reject/SKILL.md` with `user-invocable: true` → `intent_id: reject_or_halt`. Operator supplies a reason. Per-site rejection transitions specified sites to `halted` with `halt_reason = operator_rejected`. Network-wide is "reject every site_id". Delegates to `resolveCheckpointGate({ action: 'stop' })` for freeze or `resolveCheckpointGate({ action: 'approve' })` for advance-with-rejected-sites based on operator argument. Final approve/reject integration semantics tracked under Coordination Ask Registry row #9.
- [ ] Author `.claude/skills/pbn-drip/SKILL.md` with `user-invocable: true` → `intent_id: drip`. Refuses if no target sites are `live` or `handed_off`. Invokes `write-pbn-drip-cadence`.
- [ ] Author `.claude/skills/pbn-teardown/SKILL.md` with `user-invocable: true` → `intent_id: teardown` (sub-mode `stage1`). Requires `--confirm` flag.
- [ ] Author `.claude/skills/pbn-teardown-stage2/SKILL.md` with `user-invocable: true` → `intent_id: teardown` (sub-mode `stage2`). Refuses if cooldown not elapsed.
- [ ] Author `.claude/skills/pbn-teardown-abort/SKILL.md` with `user-invocable: true` → `intent_id: teardown` (sub-mode `abort`).
- [ ] Author `.claude/skills/pbn-mark-handoff/SKILL.md` with `user-invocable: true` → `intent_id: mark_handoff`. Transitions per-site state from `live` to `handed_off`.
- [ ] Author `.claude/skills/pbn-help/SKILL.md` with `user-invocable: true` (documentation-only; no `intent_id` binding). Prints the entry-point flow (`admin-activate-workspace seo` → `admin-select-blueprint satellite-network`), the ten-command reference, the `intent_id` binding table, and the runbook entry-point link.
- [ ] Each state-changing wrapper declares its bound `intent_id` in frontmatter or an equivalent header, matching the existing `user-invocable` command primitive.
- [ ] Each wrapper performs ledger-state-precondition validation before invoking its owning skill or framework primitive; refuses with precise reason on invalid state.

### Workstream D — Direct-authored runbook

- [ ] Author `.claude/workspaces/seo/blueprints/satellite-network.runbook.md` containing:
  - Network state machine diagram including halt transitions.
  - 16-phase reference table (matches the Creation Path table).
  - Ten-command reference: each command with bound `intent_id` (or "documentation-only" for `/pbn-help`), preconditions, ledger reads/writes, state transitions, sample invocation.
  - Halt-on-failure / resume pattern documentation.
  - Force-reset envelope: `--from-phase --confirm-reset` semantics, archive location, refusal conditions including live/handed-off-state refusal.
  - Idempotency contract: canonical input path sets + `hash-canonical` semantics; per-artifact-type normalization; deferred field-granular as v2.
  - Status-report regeneration trigger: stable-window debounce (≥ 2s no-transition, 30s hard cap).
  - Audit-evidence staleness guard: `strategy.audit_evidence_ttl_days` config field; `network_audit_completed_at` timestamp; refusal behavior.
  - Per-phase failure-mode table compiled from each upstream leaf's Risks section: Leaf 12 `clientHold/serverHold`, Leaf 5 dilutor verification timeout, Leaf 9 audit threshold drift, Leaf 11 CF rate-limit, Leaf 13 atomic-write race, Leaf 14 persona schema version mismatch, Leaf 15 calendar horizon overflow, Leaf 16 link-removal verification miss, plus any others surfaced during implementation.
  - Partial-deploy halt recovery pattern.
  - Cooldown-overdue recovery pattern.
  - Prerequisite skill-version pinning convention (v1: documentation; v2: framework support).
  - `/pbn-mark-handoff` v1-mode semantic and the per-site `handed_off` state distinction (no `mixed_handoff` aggregate; status report renders the mix).
  - CF live-deploy smoke documentation as a manual or nightly path.
  - Fixture-replay command for operators to run the integration test locally.

### Workstream E — Integration-test fixture

- [ ] Author `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/network-config.json` (5-site fixture; exercises both `approval_mode: site` and `approval_mode: network` via separate config copies).
- [ ] Author per-leaf frozen seeds for every randomization input.
- [ ] Author the fixture deployer (records deploy invocations; no CF call).
- [ ] Author the fixture domain-purchaser (records purchase invocations; no CF Registrar call).
- [ ] Author the fixture `browser-core` stub (canned dilutor-verification responses).
- [ ] Author the fixture clock for deterministic timestamps and TTL advancement.
- [ ] Document fixture invocation and limits (real `dev-build-astro` in scope; real CF deploy mocked) in the runbook.

### Workstream F — Cross-leaf coordination asks

(Each row corresponds to a registry entry above.)

- [ ] File against Leaf 1 (ledger schema): network state enum + per-site `halt_reason` + network `gate_opened_at` + per-site `handed_off`.
- [ ] File against Leaf 1 (config schema): `strategy.audit_evidence_ttl_days` and `network_concurrency_cap`.
- [ ] File against Leaf 9: `network_audit_completed_at` in rollup; `overall_status` gate semantics.
- [ ] File against Leaf 13: stable-window debounce; STATUS.html header command reference; rapid-succession atomic-write.
- [ ] File against Leaf 15: programmatic entry-point pass-through.
- [ ] File against Leaf 16: stage-transition status-report triggers; three-command sub-mode contract.
- [ ] (Already filed) Leaf 12 sequential-across-accounts default; Leaf 14 idempotent-bootstrap.

### Workstream G — End-to-end integration test

- [ ] Run the blueprint against the 5-site fixture from a clean state. Assert: all 16 build-sequence phases complete; STATUS.html exists with all 5 sites; `drip-suggestions.json` exists per site; no halts.
- [ ] Inject a per-site failure at phase 11 (audit fails for site-3). Assert: network halts with `halt_reason`; sites 1, 2, 4, 5 remain at `audited`; site 3 at `halted`; no advancement to phase 12.
- [ ] Resolve site-3 manually; invoke `/pbn-resume site-3`. Assert: site-3 transitions to `audited`; no other site advances.
- [ ] Invoke `/pbn-approve <network_id>`. Assert: network advances to phase 14.
- [ ] Run remaining phases. Assert: deploy logs recorded for all 5 sites; ledger transitions to `live`.
- [ ] Re-invoke the blueprint on the `live` network. Assert: every phase reports "skipped: already complete"; no artifacts modified.
- [ ] **Idempotency-with-input-change**: Modify persona for site-2. Assert phases that consume persona re-run for site-2; other sites remain skipped; phases that do not consume persona do not re-run.
- [ ] **Byte-different-semantically-identical**: Re-serialize site-2's persona.json with different key ordering and trailing whitespace. Assert no phases re-run (`hash-canonical` produces the same hash).
- [ ] **Coordination-ask audit**: Run the registry-driven audit step. Assert every row in the registry resolves to a present, asked-for change in the merged framework. Hard-fail on any unhonored row with the source/target/artifact/probe naming.
- [ ] **Gate-staleness**: Hold the gate open; advance the fixture clock past `strategy.audit_evidence_ttl_days`. Invoke `/pbn-approve`; assert refusal with the precise reason and a pointer back to phase 11.
- [ ] **Force-reset**: Invoke `/pbn-resume site-N --from-phase 2 --confirm-reset`. Assert: affected paths archived to `08-audit.failed.event-<N>/`, not deleted; ledger `phase_log` records the reset; phases re-run from phase 2 for site-N only; no other site affected.
- [ ] **Force-reset live-state refusal**: Attempt the same on a `live` site. Assert: command refuses; no state change.
- [ ] **Stable-window debounce**: Simulate burst of 10 ledger transitions in 1 second followed by 5 seconds of quiet. Assert exactly one STATUS.html regeneration after the stable window.
- [ ] **Discoverability**: Invoke `/pbn-help`. Assert the ten-command reference and the `intent_id` table are printed.
- [ ] **`approval_mode` independence**: Run the fixture twice — once with `approval_mode: site`, once with `network`. Assert the gate phase fires in both cases.
- [ ] **Partial-deploy recovery**: Inject phase-15 rate-limit on one CF account mid-flight. Assert: succeeded sites have `deployed_at`; failed sites are halted; resume re-targets only the failed sites.
- [ ] **Per-site rejection**: Invoke `/pbn-reject <network_id> site-2`. Assert site-2 transitions to `halted`; remaining sites still pending operator approval.
- [ ] **Lifecycle isolation**: Run the blueprint to `live`. Assert that no phase row in the manifest invokes `write-pbn-drip-cadence` or `admin-pbn-network-teardown`. Invoke `/pbn-drip` and the three teardown commands; assert each invokes its skill exactly once and does not re-enter the build sequence.
- [ ] **Multi-site simultaneous halt**: Sites 1 and 3 fail at audit. Assert per-site resume works independently.

## Acceptance Criteria

1. The blueprint manifest is generated through `meta-create-blueprint` (not hand-authored). Handoff JSON and meta-skill run log are recorded in the implementation plan's Review Addendum.
2. The generated frontmatter contains only schema-supported keys; `bun run skills:scan --json` reports no blueprint errors.
3. Foundation-init lands as `skill: manual`, `actor: system`, `checkpoint: false` and the inline phase 1 contract is fully documented in manifest prose.
4. The manifest's `phases` array contains exactly 16 ordered build-sequence rows; no lifecycle rows; lifecycle behavior lives in user-invocable command wrappers, prose, and runbook.
5. Ten slash commands exist as user-invocable skills under `.claude/skills/pbn-*/SKILL.md` (no `/pbn-init`; entry is the framework-canonical `admin-activate-workspace` + `admin-select-blueprint` pair). Each state-changing PBN wrapper is bound to a foundation `intent_id` (or marked documentation-only for `/pbn-help`) and performs ledger-state-precondition validation before invoking its owning skill or framework primitive. `/pbn-approve` and `/pbn-reject` integrate with the existing framework checkpoint-gate (`resolveCheckpointGate`) rather than inventing a parallel approval surface.
6. The shared `hash-canonical(path)` helper exists at `.claude/hooks/infrastructure/hash-canonical.ts`, has tests covering JSON, YAML, Markdown, and unknown-extension paths, and is invoked by every per-phase precondition check.
7. The end-to-end integration test passes from a clean state on the 5-site fixture: every per-site phase produces its expected artifacts; STATUS.html renders with all 5 sites; `drip-suggestions.json` exists per site.
8. Halt-on-failure works: a per-site failure at any phase halts the entire network at that phase boundary; sites past the failed phase preserved; sites before preserved at last-successful state.
9. Resume works in both default and force-reset modes: `/pbn-resume site-N` re-enters the failed phase only after upstream re-validation; `/pbn-resume site-N --from-phase <id> --confirm-reset` archives downstream artifacts, records the reset on `phase_log`, refuses on `live` or `handed_off` state, refuses on unknown phase id.
10. The human gate is mandatory: deploy phase 14 cannot start until `/pbn-approve` is invoked; gate fires regardless of `strategy.approval_mode`; `/pbn-approve` refuses if `now - network_audit_completed_at > strategy.audit_evidence_ttl_days`.
11. Idempotency: re-running on `live` produces only "skipped" entries; modifying an upstream input causes only the affected site's downstream phases to re-run; byte-different-semantically-identical re-serialization triggers zero re-runs.
12. Lifecycle hooks work and are isolated: `/pbn-drip`, the three `/pbn-teardown*` commands, and `/pbn-mark-handoff` invoke their skills exactly once and never re-enter the build sequence.
13. Status-report regeneration uses stable-window debounce: one regeneration per stable ledger boundary (≥ 2s no-transition, 30s hard cap).
14. The Coordination Ask Registry audit passes: every registry row resolves to a present, asked-for change in the merged framework.
15. The runbook is complete and an operator unfamiliar with the framework can drive the fixture network end-to-end using only the runbook.
16. The CI / nightly integration job runs the fixture and reports green.

## Done Means

This planning phase is done when:

- Both consultant files (`planning/codex.md` and `planning/claude.md`) contain substantive independent positions and substantive rebuttal addendums (achieved).
- This `plan.md` has been rewritten as one coherent decision document with all twelve Decision Framing forks resolved (achieved).
- The Coordination Ask Registry is locked inline (achieved).
- The handoff bundle for `meta-create-blueprint` is locked: name, description, version, 16-phase array, prerequisites recorded in handoff JSON not in frontmatter (achieved).
- The user-invocable command-wrapper list is locked: ten `/pbn-*` commands (nine bound to the foundation `intent_id` vocabulary plus `/pbn-help` documentation-only; no `/pbn-init` — entry is the framework-canonical `admin-activate-workspace` + `admin-select-blueprint` pair) (achieved).
- The integration-test fixture scope is locked (achieved).
- The user approves this synthesized plan; on approval, the issue root advances from `P-synth-...` to `I-draft-...`.

The leaf is implementation-done when all 16 acceptance criteria pass and the integration test runs green from a clean fixture state on Windows + POSIX.

## Addendum Log

- 2026-05-10: Coordination from Leaf 14 (`admin-bootstrap-operator-ds`). Framework-install or first status-report use may pre-invoke skill `admin-bootstrap-operator-ds`; the shared output remains `.claude/shared/design-systems/_operator/`, and the sibling audit log remains `.claude/shared/design-systems/_operator-bootstrap-log.json`. Default second invocation must be treated as an idempotent no-op with `reason: "deliverable already exists"`; current-DS provenance is read from the sibling audit log, not from no-op return fields.
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Orchestrator owns `purchase_at` scheduling and `09-network/purchase-index.json` polling cadence. It must respect `domain.cf_purchase_max_concurrent_per_account`, treat a deferred billable smoke test as domain-purchase not-ready, and keep Leaf 12 sequential across accounts when the operator has not supplied a concurrency-safe plan.
- 2026-05-06: Coordination from Leaf 9 (`test-audit-pbn-network`). Phase 11 should gate deploy on the network-level `09-network/network-deploy-readiness.json`, not only the per-site `08-audit/deploy-readiness.json` files. The orchestrator should treat `overall_status: "pass"` as deploy-eligible after the human gate, `overall_status: "blocked"` / `"fail"` as a halt, and `halt_code: "INSUFFICIENT_SITES"` with `overall_status: "skipped"` as a small-network policy decision owned by this leaf. Failed-audit forensics use `08-audit.failed.event-<N>/` where `<N>` is the ledger `phase_log` event index.
- Leaf 17/17 (final integration leaf) planning brief authored from the satellite-network seed plus the SERIES.md Skill Creation Standard plus `meta-create-blueprint`'s inputs.required contract.
- Operator command surface lock: ten `/pbn-*` slash commands backed by user-invocable skills plus the framework-canonical entry-point pair (`/admin-activate-workspace seo` + `/admin-select-blueprint satellite-network`). Nine PBN wrappers are bound to foundation `intent_id` values; one (`/pbn-help`) is documentation-only. No `/pbn-init` — `admin-select-blueprint` is the existing universal blueprint launcher and inventing a parallel command would duplicate it.
- Phase ordering and parallelization locked: 16 build-sequence phases, status/gate split between phases 12 and 13. Phases 2/3/4 parallel; phases 5/6 parallel after persona+IA; phases 9/10 parallel; phase 14 sequential due to CF Registrar rate limits; phase 15 parallel within `cf_account_concurrency_cap`. No lifecycle phases.
- Idempotency contract locked: canonical input path sets + `hash-canonical(path)` over normalized-parsed content. Field-granular deferred to v2.
- Status-report regeneration debounce locked at stable-window (≥ 2s no-transition, 30s hard cap).
- Audit-evidence staleness contract locked: `strategy.audit_evidence_ttl_days` config-owned (closed-schema coordination ask to Leaf 1); clock is `09-network/network-deploy-readiness.json`'s `network_audit_completed_at`.
- Force-reset escape locked: `/pbn-resume site-N --from-phase <id> --confirm-reset`; archive-not-delete to `08-audit.failed.event-<N>/`; refuses on live/handed-off state; refuses on unknown phase id; recorded on `phase_log` with `event_type: "force_reset"`.
- Frontmatter discipline locked: only `name`, `version`, `type`, `phases` (with documented per-phase keys) plus existing global keys (`workspace_package`, `workspace_scope`, `artifact_root`, `planning_root`). All other vocabulary moves to manifest prose, runbook, or handoff JSON.
- Network state machine enum specified for coordination ask against Leaf 1's ledger schema.
- Cross-leaf coordination asks captured inline in the Coordination Ask Registry table; this is the audit source of truth for the integration test.
- Per-network init responsibility absorbed into phase 1 as `skill: manual` + `actor: system` + `checkpoint: false`, matching the existing `backlink-preflight` precedent and the `backlink-review` actor-model precedent (where `skill: manual` + `actor: user` + `checkpoint: true` represents the human gate).
- 2026-05-10: Coordination from Leaf 13 (`cast-pbn-status-report`). Sequence Leaf 14 operator-tooling DS bootstrap before every Leaf 13 status-report invocation. Invoke Leaf 13 at the canonical `seo/satellite-network/<network_id>/STATUS.html` path after ledger state changes, with stable-window debounce behavior. STATUS.html header includes the ten-command reference and a `/pbn-help` link.
- 2026-05-10: Synthesis pass complete. Both consultant independent positions, both Round 1 rebuttal addendums, and Claude's Round 2 rebuttal-of-rebuttal (deeper-debate round explicitly authorized by user) merged into this plan. All twelve Decision Framing forks resolved without `User choice required`. Codex won on framework mechanics (frontmatter discipline, actor model, lifecycle out of phases, status/gate split, intent_id binding, approval_mode clarification, network-deploy-readiness as gate contract). Claude won on integration-time audit and safety nets (registry-driven coordination-ask audit, gate-staleness, force-reset escape, runbook failure-mode table, partial-deploy recovery, normalized-parsed-content hashing). The merged plan is strictly stronger than either consultant alone. Field-granular hashing deferred to v2; `mixed_handoff` aggregate state dropped; CF live-deploy smoke runbook-only; skill-version pinning runbook-only.
- 2026-05-10: Post-synthesis correction. User flagged that the synthesized plan invented `/pbn-init` as a parallel entry-point that duplicates the framework-canonical `admin-select-blueprint`. Verified by reading `.claude/skills/admin-select-blueprint/SKILL.md` (lists workspace blueprints, copies the selected manifest to `/.spec/schema.md`, flips `mode: blueprint`, writes orchestrator state with `phase: <first-phase-name>` and `current_phase_index: 0`). The operator entry-point is therefore the existing pair `/admin-activate-workspace seo` + `/admin-select-blueprint satellite-network`. `/pbn-init` removed from the slash command list (eleven → ten). Foundation README's `intent_id: init` is consumed by phase 1 (`foundation-init`, `skill: manual` + `actor: system`) of the manifest itself, not by a PBN slash command. Phase 1 receives the per-network config via interactive prompt or convention path during phase 1 execution; the integration-test fixture pre-stages the config to keep the test deterministic.
- 2026-05-10: Host-codebase-fit correction. Verified the existing command primitive is `user-invocable: true` skills, not a `.claude/commands/` tree. The ten `/pbn-*` commands are therefore thin user-invocable wrappers under `.claude/skills/pbn-*/SKILL.md`. Also verified `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `.claude/hooks/infrastructure/hook-state.ts`, and `.claude/hooks/userprompt/userprompt-controls.ts`; `/pbn-approve` and `/pbn-reject` integrate with the existing checkpoint resolver (`resolveCheckpointGate`) rather than inventing a parallel approval surface or mutating the gate through an unsupported `setCheckpointGate({status: ...})` shape (recorded as Coordination Ask Registry row #9).
- 2026-05-10: Post-Codex-patch verification. Cross-checked Codex's two substantive corrections (placement under `.claude/skills/pbn-*/SKILL.md` with `user-invocable: true`; `resolveCheckpointGate({action})` instead of `setCheckpointGate({status})`) against the live code at `hook-state.ts:1189,1217,1225` and the `user-invocable: true` precedent in `admin-select-blueprint` and `admin-project-status`. Both check out. Repaired one mechanical bug Codex did not catch: the Findings list ordering on disk had findings #15 and #16 inserted between #7 and #8; renumbered to read 1-14 then 15-16 at the end. Added a frontmatter-convention note to Workstream C: state-changing wrappers must declare both `user-invocable: true` AND `disable-model-invocation: true` (matching the existing operator-only pattern), so model-invocation cannot bypass the UserPromptSubmit trust boundary that the checkpoint-gate relies on. `/pbn-help` may keep model-invocation enabled at implementation discretion.

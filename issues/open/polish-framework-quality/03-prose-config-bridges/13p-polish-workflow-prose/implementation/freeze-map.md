# Freeze Map

Generated from a live source sweep of the primary checkout on 2026-07-04.
Every token listed here is byte-frozen in `.claude/workflow/**/*.md` prose: hooks, validators, tests, or verifier scripts match these strings exactly, or prose quotes them as contract vocabulary. Do not rephrase, re-case, re-punctuate, or re-space any of them during prose polish.

## .claude/hooks/userprompt/userprompt-controls.ts

Operator control tokens matched by literal regexes against user prompts; workflow prose quotes them verbatim as the operator vocabulary.

- `PROCEED` — regex `^PROCEED(?:\s+(B\d+))?[.!]?$` (case-insensitive exact-line match).
- `PROCEED B<n>` — prose form of the batch alias arm of the same regex (`B\d+`).
- `APPROVE` / `APPROVED` — checkpoint response regex `^(A|APPROVE|APPROVED?)[.!]?$`.
- `REVIEW` — checkpoint response regex `^(B|REVIEW)[.!]?$`.
- `CHANGES` / `REVISE` / `REVISION` — checkpoint response regex `^(C|CHANGES?|REVISE|REVISION)[.!]?$`.
- `STOP` — checkpoint response regex `^(D|STOP)[.!]?$`.
- `RESUME` — regex `^RESUME[.!]?$`.
- `CHECKPOINT OVERRIDE: SKIP` — regex `^\s*CHECKPOINT OVERRIDE:\s*SKIP\s*$` (exact-line).
- `SPAWN OVERRIDE: NO PROCEED` — regex `^\s*SPAWN OVERRIDE:\s*NO PROCEED\s*$` (exact-line).
- `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL` — regex `^\s*PARALLEL OVERRIDE:\s*ALLOW_SEQUENTIAL\s*$` (exact-line).
- `awaiting_operator_resume` — exact string compared against `workflow_state` frontmatter value.
- `workflow_state` — frontmatter key read from workspace `state.md`.
- `Workspace Resume State` — literal phrase in the compact-boundary guidance message; prose (compact-boundary-resume.md) uses the same proper-noun phrase.
- `admin-create-resume-state` — skill name named in the compact-boundary guidance message.

## .claude/hooks/infrastructure/gates.ts

Gate name constants and TTL keys; workflow prose (spec.md, state-and-modes.md) tabulates them verbatim.

- `spawn_gate` — GATE_TYPES key (exact string).
- `checkpoint_gate` — GATE_TYPES key (exact string).
- `pending_halt` — GATE_TYPES key (exact string).
- `parallel_override` — GATE_TYPES key (exact string).
- `pending_log_read` — GATE_TYPES key (exact string).
- `spawn_gate_ttl_ms` — TIMING_DEFAULTS key.
- `pending_halt_ttl_ms` — TIMING_DEFAULTS key.
- `intent_gate_ttl_ms` — TIMING_DEFAULTS key.
- `parallel_override_ttl_ms` — TIMING_DEFAULTS key.
- Gate status values `active` / `pending` / `consumed` / `expired` / `cleared` and clearOn values `consumed` / `manual` are enum constants; they are generic single words, so they are documented here but deliberately kept out of the Machine Token List (see Judgment calls).

## .claude/hooks/validation/validate-handoff-schema.ts

handoff-v1 schema keys, error codes, and literal values; prose (handoff-schema.md, input-resolution.md, etc.) quotes them as the handoff contract.

- `handoff-v1` — exact `$schema` value check.
- `$schema` — required schema key.
- `outputs.log_path` — required output key (exact error-message token).
- `outputs.deliverable_path` — XOR output key.
- `outputs.deliverable_dir` — XOR output key.
- `outputs.ownership` — optional key; allowed values `workspace` / `shared` (exact string comparison).
- `work.items` — batch contract key; requires `deliverable_dir`.
- `user_confirmation` — required object key.
- `user_confirmation.proceed` — hard gate; must be `proceed: true`.
- `verified_inputs` — verification provenance field; enforcement message cites `Step 1.5` literally.
- `Step 1.5` — orchestrator step reference embedded in two blocking error messages.
- `operator_invariant_refs` — invariant propagation field.
- `INV_DECLARATION_OUT_OF_WORKSPACE` — invariant error code (message prefix).
- `INV_DECLARATION_NOT_FOUND` — invariant error code.
- `INV_INVALID_SUPERSESSION` — invariant error code.
- `INV_MISSING_ACTIVE_REF` — invariant error code.
- `phase-not-in-blueprint` — blueprint continuity error code.
- `phase-subroutines-not-carried` — blueprint continuity error code.
- `handoff-subroutines-without-phase-controller` — blueprint continuity error code.
- `cross-entry-ownership-conflict` — ownership conflict error code.
- `subroutines` — plural handoff field; entries must match regex `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$` (`partition/name`).
- `prep/extract-unit-specs` — example subroutine id embedded in the format error message.
- `one_of` — manifest constraint key; modes `any_of` / `exactly_one` (exact allowed-values list).
- `when_mode` — one_of conditional key; values must be `blueprint` or `direct`.
- `items_type` — array manifest key; values `path` / `string`.
- `deliverable` — only allowed `source:` value on manifest entries.
- Manifest entry types `string`, `path`, `boolean`, `number`, `array`, `enum`, `object` — exact allowed-types list (generic words; kept out of Machine Token List).
- Mode values `blueprint` / `direct` — exact allowed-mode comparison (generic words; kept out of Machine Token List).
- `delta.enabled` — delta extension key (must be `true`).
- `delta.reason` — allowed values `revision` / `followup` / `retry` (values are generic words, section-only).
- `delta.base_handoff_id` — delta key.
- `delta.items_in_scope` — delta key.
- `delta.items_excluded` — delta key.
- `delta.apply_to` — delta key.
- `delta.selection_reason` — delta key.
- `delta.generated_at` — delta key (ISO timestamp).
- `delta.context_sources` — delta key.
- `business_data_path` — framework input key; value anchored to `.spec/shared/business/` (exact normalized-path comparison).
- `.spec/shared/business/` — the only allowed `business_data_path` anchor value.
- PCC-DLPR-003 blueprint-specific inputs (`angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`) target `.claude/workspaces/seo/...`, not workflow prose — documented here, excluded from the Machine Token List (see Judgment calls).

## .claude/hooks/validation/validate-parallel-execution.ts

Parallel-mandate halt code, override surface, manifest fields, and prose anchors embedded in block messages. **[coordinated-triple]** legs are enforced simultaneously by this validator + workflow prose + test-parallel-execution-mandate.ts.

- `PARALLEL_EXECUTION_MANDATE_VIOLATION` — exported halt/block code constant. **[coordinated-triple]**
- `options.parallel_override` — handoff override surface named literally in the notice message. **[coordinated-triple]**
- `applies_to_round` — required non-empty override field. **[coordinated-triple]**
- `authorized_by` — required non-empty override field. **[coordinated-triple]**
- `reason` — required non-empty override field (generic word; section-only, not in Machine Token List). **[coordinated-triple]**
- `parallel-mandate-override` — notice code recorded on accepted overrides. **[coordinated-triple]**
- `phases/whole-skill-default` — exact subroutine entry rejected for internal-parallel skills. **[coordinated-triple]**
- `parallelizable: true` — frontmatter condition (key + value quoted verbatim in prose and block messages).
- `parallel_mode: internal` — frontmatter condition quoted verbatim in block messages and prose.
- `unit_execution` — frontmatter key.
- `unit_execution.batching` — frontmatter key named in block messages.
- `units_per_agent_per_round` — batching config key echoed in mandate-violation messages.
- `unit_execution.allowed_prep` — allowed prep list key echoed in mandate-violation messages.
- `unit_execution.subroutine_path` — config key echoed in mandate-violation messages.
- `parallel_recommend_min_items` — frontmatter threshold key (default 3).
- `parallel_mandatory_min_items` — frontmatter threshold key (default 10).
- `batch/` — partition prefix check `subroutine.startsWith('batch/')`.
- `units/` — partition check (`partition === 'units'`).
- `prep/` — partition prefix check `subroutine.startsWith('prep/')`.
- `batch_id` — required batch input key.
- `manifest_path` — required batch input key.
- `batch_assignments_path` — required batch input key.
- `unit_spec_path` — required unit input key.
- `PARALLEL EXECUTION` — regex `\bPARALLEL EXECUTION\b` matched against spawn prompt content; prose instructs including a "PARALLEL EXECUTION block".
- `parallel_execution` — state.md frontmatter block key (regex `parallel_execution:` block extraction).
- `group_id` — state field; must match pattern `pg-\d{4}-\d{2}-\d{2}-\d{3}` (the `pg-YYYY-MM-DD-NNN` id shape is frozen; prefix too short for the Machine Token List).
- `current_phase_index` — state.md frontmatter field (regex match).
- `.claude/workflow/orchestrator/parallel.md` — workflow file path embedded in block/notice messages; file must not be renamed.
- `parallel.md#adding-batch-support-to-an-existing-skill` — anchor cited in the mixed-parallel-mode block message; the heading `## Adding Batch Support to an Existing Skill` in parallel.md must keep this slug.
- `invoke-contract.md#parallelizable-skills-required-infrastructure` — anchor cited in the missing-batch-infrastructure block message; the heading `### Parallelizable Skills Required Infrastructure` in invoke-contract.md must keep this slug (patterns.md also links `orchestrator/parallel.md#parallelizable-skills-required-infrastructure`, so `## Parallelizable Skills: Required Infrastructure` in parallel.md must keep its slug too).

## .claude/hooks/infrastructure/enforcement/engine.ts

Rule IDs (allowlisted in RULE_PRIORITIES) and diagnostic message framing; prose cites rule IDs and the `[tamdoma][...]` framing when documenting enforcement.

- `pending-log-read` — rule ID (exact allowlist key).
- `checkpoint-gate` — rule ID.
- `pending-halt` — rule ID.
- `user-phase-gate` — rule ID.
- `verification-gate-failure` — rule ID.
- `skill-invocation-non-canonical` — rule ID.
- `handoff-schema` — rule ID (also an `enforced_by` value in contracts-verify).
- `phase-sequence` — rule ID.
- `library-injection` — rule ID.
- `manifest-enforcement` — rule ID.
- `context-embed` — rule ID.
- `mode-drift` — rule ID.
- `parallel-execution` — rule ID.
- `haiku-model-guard` — rule ID.
- `spawn-gate` — rule ID.
- `[tamdoma][BLOCK]` — block message prefix format `[tamdoma][BLOCK][<code>]`.
- `[tamdoma][WARN]` — warning message prefix format.
- `[tamdoma][NOTICE]` — notice message prefix format.

## .claude/hooks/infrastructure/enforcement/normalize.ts

Agent→Task canonicalization for the spawn lane. **[coordinated-triple]** with workflow prose (orchestrator.md, delegation.md, halt.md, patterns.md, skill-shape-contract.md) and test-normalize-agent-canonicalization.ts.

- `Agent` — canonical spawn surface name normalized to `Task` (`toolName === 'Agent' ? 'Task' : toolName`). **[coordinated-triple]**
- `Task` — internal canonical tool name. **[coordinated-triple]**
- Canonical spawn-lane parenthetical, repeated byte-for-byte in five workflow files: **[coordinated-triple]**

  ```
  (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)
  ```

- `.claude/hooks/infrastructure/enforcement/normalize.ts` — file path quoted inside the canonical sentence in prose. **[coordinated-triple]**
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — lock test path named in the normalize.ts header comment and quotable in prose.
- `general-purpose` — allowed skill subagent type (exact lowercase comparison, empty string also allowed).
- `SPAWN_LANE_UNAVAILABLE` — halt code used by prose for the no-spawn-surface case; part of the same spawn-lane contract vocabulary (halt.md, orchestrator.md, delegation.md).

## .claude/hooks/tests/test-workflow-forbidden-phrases.ts

Forbidden phrases scanned via `content.includes(...)` across every `.md` file under `.claude/workflow/`. Polished prose must NOT contain these exact substrings (full matched strings, byte-exact):

- `Skip PROCEED Gate` — forbidden substring.
- `Skip waiting for PROCEED` — forbidden substring.
- `valid skip-gate case` — forbidden substring.
- ``Spawn immediately with `Status: ALL VERIFIED` `` — forbidden substring; the exact bytes are:

  ```
  Spawn immediately with `Status: ALL VERIFIED`
  ```

## .claude/hooks/tests/test-normalize-agent-canonicalization.ts

Lock test for the Agent→Task canonicalization triple. **[coordinated-triple]** with normalize.ts and the canonical spawn-lane prose sentence.

- `handoff-v1` — `$schema` value in the fixture handoff (exact).
- `Handoff ($ARGUMENTS):` — spawn-prompt convention parsed by `extractHandoffPathFromText`; workflow prose spawn templates use this literal prefix.
- `general-purpose` — fixture `subagent_type`.
- Asserts `normalizeInvocation('Agent', ...)` yields `tool === 'Task'` — freezes the `Agent` / `Task` name pair.

## .claude/hooks/tests/test-parallel-execution-mandate.ts

Lock test for the parallel mandate triple. **[coordinated-triple]** with validate-parallel-execution.ts and prose (parallel.md, skill-shape-contract.md, halt.md, handoff-schema.md).

- `PARALLEL_EXECUTION_MANDATE_VIOLATION` — asserted block code (via exported constant). **[coordinated-triple]**
- `parallel-mandate-override` — asserted notice code. **[coordinated-triple]**
- `phases/whole-skill-default` — fixture subroutine refused by the mandate. **[coordinated-triple]**
- `applies_to_round`, `authorized_by`, `reason` — asserted `options.parallel_override` field names in notice meta. **[coordinated-triple]**
- `batch_id`, `manifest_path`, `batch_assignments_path` — batch inputs accepted in fixture (freezes the required-batch-input key set).
- `handoff-v1`, `Handoff ($ARGUMENTS):`, `general-purpose` — fixture contract vocabulary (same as above).

## .claude/workflow/scripts/contracts-verify.ts

Parses `## Phase Contracts` sections from blueprint markdown (via phase-contracts-coverage.ts) and pins canonical evidence paths; workflow prose documents this vocabulary and one canonical evidence path is itself a workflow file.

- `## Phase Contracts` — section heading parse (regex `^##\s+Phase Contracts\s*$`).
- `### Blocking` — table heading parse (exact heading text `Blocking`).
- `### Advisory` — table heading parse.
- `### No Blocking Cross-Phase Contract` — table heading parse.
- `### Coverage` — coverage-only table heading parse.
- `id`, `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, `evidence` — exact Blocking table column headers.
- `reason_blocking_not_owned` — Advisory table column header.
- `reason_no_blocking_contract` — No Blocking table column header.
- `enforced_by` values: `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, `framework-verify` — exact enum strings.
- `blocks_at_kind` values: `phase`, `checkpoint`, `hook`, `verification-phase`, `skill-gate-script`, `framework-verify-script` — exact enum strings (`phase`/`checkpoint`/`hook` are generic words; section-only).
- `.claude/hooks/validation/validate-handoff-schema.ts` — canonical evidence path for `handoff-schema` (exact equality).
- `.claude/workflow/orchestrator/verification.md` — canonical evidence path for `deterministic-deliverable-verification`; this workflow file must not be renamed or moved.
- `handoff:` — logical source-artifact token prefix (regex `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$`, test-verify rows only).
- `runtime:` — logical consumer-artifact token prefix (regex `^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$`).
- `owner created by issue` — required phrase in sibling advisory reasons (regex `owner created by issue [A-Za-z0-9-]+`).
- `promotion criterion:` — required phrase in sibling advisory reasons (case-insensitive regex).
- `handoff.subroutine` — FORBIDDEN singular reference; scanned with word-boundary regex across every file under `.claude/` (including workflow markdown). Prose must keep using the plural `handoff.subroutines`.
- `inputs.subroutine` — FORBIDDEN singular reference (same scan). Plural `inputs.subroutines` only.
- `skill-dependencies.yaml` — generated file name checked at `.claude/workflow/skill-dependencies.yaml`.
- `bun run generate:deps` — remediation command printed on stale deps.
- `framework:verify` — script name whose command chain is walked to collect valid framework-verify evidence paths.

## package.json

Gate script names that workflow prose references (npm script keys; exact bytes):

- `contracts:verify` — runs contracts-verify.ts.
- `hooks:selftest` — hook test suite (includes test-workflow-forbidden-phrases.ts, test-normalize-agent-canonicalization.ts, test-parallel-execution-mandate.ts).
- `hooks:typecheck` — type-check gate (referenced in CLAUDE.md/prose).
- `hooks:verify` — full hook verification chain.
- `hooks:parity` — enforcement parity gate (part of hooks:verify).
- `framework:verify` — full framework gate; also parsed by contracts-verify.ts to validate framework-verify evidence.
- `generate:deps` — remediation script (`bun run generate:deps` quoted in workflow prose).
- `skills:scan` — skill shape scan (quoted in skill-shape-contract.md).
- `sections:scan` — section shape alignment scan (part of framework:verify).

## Source Divergences

None. All eleven listed paths exist and were read live on 2026-07-04. One note: contracts-verify.ts delegates its markdown heading/table parsing to `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; the heading and column-header literals above were confirmed in that file.

## Judgment calls

- Generic single words that are enum values in code (`active`, `pending`, `consumed`, `expired`, `cleared`, `manual`, `blueprint`, `direct`, `workspace`, `shared`, `revision`, `followup`, `retry`, `phase`, `checkpoint`, `hook`, `path`, `string`, `reason`, and the manifest type names) are documented in their source sections but excluded from the Machine Token List: a grep snapshot on them would false-positive across all prose. They remain frozen when quoted as contract values (in backticks next to their keys).
- Single-letter checkpoint responses `A`/`B`/`C`/`D` are excluded from the Machine Token List for the same noise reason; the word forms (`APPROVE`, `REVIEW`, `CHANGES`, `REVISE`, `STOP`, `RESUME`) are included.
- PCC-DLPR-003 blueprint input keys target `.claude/workspaces/seo/` blueprints, not `.claude/workflow/` prose; excluded.
- No-fill placeholder patterns (TBD/TODO/placeholder/lorem ipsum) match handoff input values, not workflow prose; excluded.
- The `pg-` group-id prefix is too short for a snapshot grep; the full pattern `pg-YYYY-MM-DD-NNN` is frozen via its source section instead.
- Forbidden phrases (from test-workflow-forbidden-phrases.ts and the singular-subroutine scan in contracts-verify.ts) ARE included in the Machine Token List: their frozen count in workflow prose is zero, and the snapshot must keep it zero.
- The two heading anchors cited by runtime block messages freeze three prose headings byte-for-byte: `## Adding Batch Support to an Existing Skill` (parallel.md), `## Parallelizable Skills: Required Infrastructure` (parallel.md), `### Parallelizable Skills Required Infrastructure` (invoke-contract.md).

## Machine Token List

```
PROCEED
PROCEED B<n>
APPROVE
APPROVED
REVIEW
CHANGES
REVISE
REVISION
STOP
RESUME
CHECKPOINT OVERRIDE: SKIP
SPAWN OVERRIDE: NO PROCEED
PARALLEL OVERRIDE: ALLOW_SEQUENTIAL
awaiting_operator_resume
workflow_state
Workspace Resume State
admin-create-resume-state
spawn_gate
checkpoint_gate
pending_halt
parallel_override
pending_log_read
spawn_gate_ttl_ms
pending_halt_ttl_ms
intent_gate_ttl_ms
parallel_override_ttl_ms
handoff-v1
$schema
outputs.log_path
outputs.deliverable_path
outputs.deliverable_dir
outputs.ownership
work.items
user_confirmation
user_confirmation.proceed
verified_inputs
Step 1.5
operator_invariant_refs
INV_DECLARATION_OUT_OF_WORKSPACE
INV_DECLARATION_NOT_FOUND
INV_INVALID_SUPERSESSION
INV_MISSING_ACTIVE_REF
phase-not-in-blueprint
phase-subroutines-not-carried
handoff-subroutines-without-phase-controller
cross-entry-ownership-conflict
subroutines
prep/extract-unit-specs
one_of
any_of
exactly_one
when_mode
items_type
delta.enabled
delta.reason
delta.base_handoff_id
delta.items_in_scope
delta.items_excluded
delta.apply_to
delta.selection_reason
delta.generated_at
delta.context_sources
business_data_path
.spec/shared/business/
PARALLEL_EXECUTION_MANDATE_VIOLATION
options.parallel_override
applies_to_round
authorized_by
parallel-mandate-override
phases/whole-skill-default
parallelizable: true
parallel_mode: internal
unit_execution
unit_execution.batching
units_per_agent_per_round
unit_execution.allowed_prep
unit_execution.subroutine_path
parallel_recommend_min_items
parallel_mandatory_min_items
batch_id
manifest_path
batch_assignments_path
unit_spec_path
PARALLEL EXECUTION
parallel_execution
group_id
current_phase_index
.claude/workflow/orchestrator/parallel.md
parallel.md#adding-batch-support-to-an-existing-skill
invoke-contract.md#parallelizable-skills-required-infrastructure
## Adding Batch Support to an Existing Skill
## Parallelizable Skills: Required Infrastructure
### Parallelizable Skills Required Infrastructure
pending-log-read
checkpoint-gate
pending-halt
user-phase-gate
verification-gate-failure
skill-invocation-non-canonical
handoff-schema
phase-sequence
library-injection
manifest-enforcement
context-embed
mode-drift
parallel-execution
haiku-model-guard
spawn-gate
[tamdoma][BLOCK]
[tamdoma][WARN]
[tamdoma][NOTICE]
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)
.claude/hooks/infrastructure/enforcement/normalize.ts
.claude/hooks/tests/test-normalize-agent-canonicalization.ts
general-purpose
Handoff ($ARGUMENTS):
SPAWN_LANE_UNAVAILABLE
Skip PROCEED Gate
Skip waiting for PROCEED
valid skip-gate case
Spawn immediately with `Status: ALL VERIFIED`
handoff.subroutine
inputs.subroutine
## Phase Contracts
### Blocking
### Advisory
### No Blocking Cross-Phase Contract
### Coverage
produced_by
consumed_by
source_artifact
consumer_artifact
enforced_by
blocks_at_kind
blocks_at_target
failure_code
reason_blocking_not_owned
reason_no_blocking_contract
deterministic-deliverable-verification
skill-gate-script
test-verify
framework-verify
framework-verify-script
verification-phase
.claude/hooks/validation/validate-handoff-schema.ts
.claude/workflow/orchestrator/verification.md
handoff:
runtime:
owner created by issue
promotion criterion:
skill-dependencies.yaml
bun run generate:deps
contracts:verify
hooks:selftest
hooks:typecheck
hooks:verify
hooks:parity
framework:verify
generate:deps
skills:scan
sections:scan
```

## Pre-Edit Snapshot (Stage 1, 2026-07-04)

Generated by fixed-string `rg -c` per machine-list token over `.claude/workflow` markdown in the issue worktree. Stage 4 regenerates this and diffs; the diff must be empty.

```text
## Adding Batch Support to an Existing Skill	.claude/workflow\orchestrator\parallel.md:1
## Parallelizable Skills: Required Infrastructure	.claude/workflow\orchestrator\parallel.md:1
## Phase Contracts	.claude/workflow\orchestrator\compact-boundary-resume.md:1
### Parallelizable Skills Required Infrastructure	.claude/workflow\orchestrator\invoke-contract.md:1
$schema	.claude/workflow\orchestrator\extension-composition.md:1
$schema	.claude/workflow\orchestrator\handoff-schema.md:15
$schema	.claude/workflow\orchestrator\input-resolution.md:1
$schema	.claude/workflow\orchestrator\kit\input-verification-prompts.md:2
$schema	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
$schema	.claude/workflow\orchestrator\parallel.md:5
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\compact-boundary-resume.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\delegation.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\halt.md:2
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\handoff-schema.md:3
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\input-resolution.md:2
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\interaction-checkpoints.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\invoke-contract.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\parallel.md:5
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\orchestrator\resume-round-trip-example.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\patterns.md:1
(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)	.claude/workflow\skill-shape-contract.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\compact-boundary-resume.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\delegation.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\halt.md:3
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\handoff-schema.md:3
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\input-resolution.md:2
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\interaction-checkpoints.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\invoke-contract.md:2
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\parallel.md:5
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\orchestrator\resume-round-trip-example.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\patterns.md:1
.claude/hooks/infrastructure/enforcement/normalize.ts	.claude/workflow\skill-shape-contract.md:1
.claude/workflow/orchestrator/parallel.md	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
.claude/workflow/orchestrator/verification.md	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
.spec/shared/business/	.claude/workflow\orchestrator\halt.md:11
.spec/shared/business/	.claude/workflow\orchestrator\handoff-drafting.md:1
.spec/shared/business/	.claude/workflow\orchestrator\handoff-schema.md:6
.spec/shared/business/	.claude/workflow\orchestrator\input-resolution.md:4
.spec/shared/business/	.claude/workflow\orchestrator\interaction-checkpoints.md:1
.spec/shared/business/	.claude/workflow\orchestrator\kit\input-verification-prompts.md:4
.spec/shared/business/	.claude/workflow\orchestrator\parallel.md:1
.spec/shared/business/	.claude/workflow\orchestrator\startup.md:4
.spec/shared/business/	.claude/workflow\orchestrator\workspace-activation.md:2
admin-create-resume-state	.claude/workflow\orchestrator\compact-boundary-resume.md:2
admin-create-resume-state	.claude/workflow\orchestrator\resume-round-trip-example.md:2
any_of	.claude/workflow\orchestrator\input-manifest.md:2
any_of	.claude/workflow\orchestrator\input-resolution.md:1
applies_to_round	.claude/workflow\orchestrator\handoff-schema.md:2
applies_to_round	.claude/workflow\orchestrator\parallel.md:1
authorized_by	.claude/workflow\orchestrator\handoff-schema.md:2
authorized_by	.claude/workflow\orchestrator\parallel.md:1
awaiting_operator_resume	.claude/workflow\orchestrator\compact-boundary-resume.md:4
awaiting_operator_resume	.claude/workflow\orchestrator\startup.md:1
awaiting_operator_resume	.claude/workflow\orchestrator\state-and-modes.md:1
awaiting_operator_resume	.claude/workflow\templates\state-template.md:1
batch_assignments_path	.claude/workflow\orchestrator\parallel.md:2
batch_id	.claude/workflow\orchestrator\parallel.md:7
bun run generate:deps	.claude/workflow\orchestrator\kit\input-verification-prompts.md:1
business_data_path	.claude/workflow\orchestrator\handoff-drafting.md:1
business_data_path	.claude/workflow\orchestrator\parallel.md:1
CHECKPOINT OVERRIDE: SKIP	.claude/workflow\orchestrator\invoke-contract.md:1
checkpoint_gate	.claude/workflow\orchestrator\extension-composition.md:1
checkpoint_gate	.claude/workflow\orchestrator\interaction-checkpoints.md:3
checkpoint_gate	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
checkpoint_gate	.claude/workflow\orchestrator\startup.md:1
checkpoint_gate	.claude/workflow\orchestrator\state-and-modes.md:2
checkpoint_gate	.claude/workflow\spec.md:1
checkpoint_gate	.claude/workflow\templates\state-template.md:1
checkpoint-gate	.claude/workflow\orchestrator\handoff-schema.md:1
current_phase_index	.claude/workflow\orchestrator\startup.md:2
current_phase_index	.claude/workflow\templates\state-template.md:1
delta.apply_to	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.base_handoff_id	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:2
delta.context_sources	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.enabled	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.generated_at	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.items_excluded	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.items_in_scope	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.reason	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
delta.selection_reason	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
exactly_one	.claude/workflow\orchestrator\input-manifest.md:1
exactly_one	.claude/workflow\orchestrator\input-resolution.md:1
framework:verify	.claude/workflow\skill-shape-contract.md:1
general-purpose	.claude/workflow\orchestrator\parallel.md:1
generate:deps	.claude/workflow\orchestrator\kit\input-verification-prompts.md:1
group_id	.claude/workflow\orchestrator\parallel.md:2
group_id	.claude/workflow\templates\state-template.md:3
Handoff ($ARGUMENTS):	.claude/workflow\orchestrator\invoke-contract.md:1
Handoff ($ARGUMENTS):	.claude/workflow\orchestrator\parallel.md:1
Handoff ($ARGUMENTS):	.claude/workflow\patterns.md:2
handoff.subroutine	.claude/workflow\orchestrator.md:2
handoff.subroutine	.claude/workflow\orchestrator\extension-composition.md:1
handoff.subroutine	.claude/workflow\orchestrator\handoff-drafting.md:1
handoff.subroutine	.claude/workflow\orchestrator\handoff-schema.md:1
handoff.subroutine	.claude/workflow\orchestrator\input-resolution.md:1
handoff.subroutine	.claude/workflow\orchestrator\invoke-contract.md:1
handoff.subroutine	.claude/workflow\skill-shape-contract.md:7
handoff:	.claude/workflow\orchestrator\extension-composition.md:1
handoff:	.claude/workflow\orchestrator\handoff-schema.md:3
handoff:	.claude/workflow\orchestrator\invoke-contract.md:1
handoff-schema	.claude/workflow\orchestrator.md:2
handoff-schema	.claude/workflow\orchestrator\batching.md:1
handoff-schema	.claude/workflow\orchestrator\delegation.md:1
handoff-schema	.claude/workflow\orchestrator\extension-composition.md:1
handoff-schema	.claude/workflow\orchestrator\halt.md:1
handoff-schema	.claude/workflow\orchestrator\handoff-schema.md:1
handoff-schema	.claude/workflow\orchestrator\input-manifest.md:2
handoff-schema	.claude/workflow\orchestrator\input-resolution.md:2
handoff-schema	.claude/workflow\orchestrator\invoke-contract.md:5
handoff-schema	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
handoff-schema	.claude/workflow\orchestrator\kit\input-verification-prompts.md:1
handoff-schema	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
handoff-schema	.claude/workflow\orchestrator\parallel.md:2
handoff-schema	.claude/workflow\skill-shape-contract.md:2
handoff-schema	.claude/workflow\spec.md:1
handoff-v1	.claude/workflow\orchestrator\extension-composition.md:2
handoff-v1	.claude/workflow\orchestrator\handoff-schema.md:18
handoff-v1	.claude/workflow\orchestrator\input-resolution.md:1
handoff-v1	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
handoff-v1	.claude/workflow\orchestrator\parallel.md:5
INV_MISSING_ACTIVE_REF	.claude/workflow\orchestrator\handoff-schema.md:1
items_type	.claude/workflow\orchestrator\input-manifest.md:2
library-injection	.claude/workflow\orchestrator.md:1
library-injection	.claude/workflow\orchestrator\handoff-schema.md:2
library-injection	.claude/workflow\orchestrator\invoke-contract.md:1
manifest_path	.claude/workflow\guides\skill-partitioning-migration.md:1
manifest_path	.claude/workflow\orchestrator\batching.md:1
manifest_path	.claude/workflow\orchestrator\kit\input-verification-prompts.md:2
manifest_path	.claude/workflow\orchestrator\parallel.md:3
manifest-enforcement	.claude/workflow\orchestrator\parallel.md:3
one_of	.claude/workflow\orchestrator\input-manifest.md:4
one_of	.claude/workflow\orchestrator\input-resolution.md:1
operator_invariant_refs	.claude/workflow\orchestrator\handoff-drafting.md:2
operator_invariant_refs	.claude/workflow\orchestrator\handoff-schema.md:6
operator_invariant_refs	.claude/workflow\orchestrator\input-resolution.md:1
options.parallel_override	.claude/workflow\orchestrator\handoff-schema.md:1
options.parallel_override	.claude/workflow\orchestrator\parallel.md:2
options.parallel_override	.claude/workflow\skill-shape-contract.md:1
outputs.deliverable_dir	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
outputs.deliverable_path	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
outputs.deliverable_path	.claude/workflow\templates\state-template.md:1
outputs.log_path	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
outputs.log_path	.claude/workflow\templates\state-template.md:1
outputs.ownership	.claude/workflow\orchestrator\handoff-schema.md:1
outputs.ownership	.claude/workflow\orchestrator\input-resolution.md:1
outputs.ownership	.claude/workflow\orchestrator\invoke-contract.md:1
PARALLEL EXECUTION	.claude/workflow\orchestrator\parallel.md:2
PARALLEL OVERRIDE: ALLOW_SEQUENTIAL	.claude/workflow\orchestrator\invoke-contract.md:1
parallel_execution	.claude/workflow\orchestrator\parallel.md:3
parallel_execution	.claude/workflow\templates\state-template.md:1
PARALLEL_EXECUTION_MANDATE_VIOLATION	.claude/workflow\orchestrator.md:1
PARALLEL_EXECUTION_MANDATE_VIOLATION	.claude/workflow\orchestrator\halt.md:2
PARALLEL_EXECUTION_MANDATE_VIOLATION	.claude/workflow\orchestrator\handoff-schema.md:2
PARALLEL_EXECUTION_MANDATE_VIOLATION	.claude/workflow\orchestrator\parallel.md:1
PARALLEL_EXECUTION_MANDATE_VIOLATION	.claude/workflow\skill-shape-contract.md:1
parallel_mode: internal	.claude/workflow\orchestrator\invoke-contract.md:1
parallel_mode: internal	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
parallel_mode: internal	.claude/workflow\orchestrator\parallel.md:5
parallel_mode: internal	.claude/workflow\patterns.md:1
parallel_mode: internal	.claude/workflow\skill-shape-contract.md:1
parallel_override	.claude/workflow\orchestrator\handoff-schema.md:2
parallel_override	.claude/workflow\orchestrator\parallel.md:2
parallel_override	.claude/workflow\orchestrator\state-and-modes.md:1
parallel_override	.claude/workflow\skill-shape-contract.md:1
parallel_override	.claude/workflow\spec.md:1
parallel-execution	.claude/workflow\orchestrator.md:1
parallel-execution	.claude/workflow\orchestrator\handoff-schema.md:2
parallel-execution	.claude/workflow\orchestrator\parallel.md:2
parallel-execution	.claude/workflow\skill-shape-contract.md:2
parallelizable: true	.claude/workflow\orchestrator.md:1
parallelizable: true	.claude/workflow\orchestrator\invoke-contract.md:1
parallelizable: true	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
parallelizable: true	.claude/workflow\orchestrator\parallel.md:6
parallelizable: true	.claude/workflow\patterns.md:1
parallelizable: true	.claude/workflow\skill-shape-contract.md:2
parallel-mandate-override	.claude/workflow\orchestrator\handoff-schema.md:1
parallel-mandate-override	.claude/workflow\orchestrator\parallel.md:1
pending_halt	.claude/workflow\orchestrator\state-and-modes.md:1
pending_halt	.claude/workflow\spec.md:1
pending_log_read	.claude/workflow\orchestrator\state-and-modes.md:1
pending_log_read	.claude/workflow\spec.md:1
phases/whole-skill-default	.claude/workflow\orchestrator\handoff-schema.md:1
phases/whole-skill-default	.claude/workflow\orchestrator\parallel.md:2
phases/whole-skill-default	.claude/workflow\skill-shape-contract.md:1
prep/extract-unit-specs	.claude/workflow\guides\skill-partitioning-migration.md:1
prep/extract-unit-specs	.claude/workflow\orchestrator\handoff-schema.md:1
prep/extract-unit-specs	.claude/workflow\orchestrator\parallel.md:1
PROCEED B<n>	.claude/workflow\orchestrator\invoke-contract.md:1
PROCEED B<n>	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
PROCEED	.claude/workflow\orchestrator\handoff-drafting.md:1
PROCEED	.claude/workflow\orchestrator\handoff-schema.md:4
PROCEED	.claude/workflow\orchestrator\input-resolution.md:2
PROCEED	.claude/workflow\orchestrator\interaction-checkpoints.md:5
PROCEED	.claude/workflow\orchestrator\invoke-contract.md:5
PROCEED	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
PROCEED	.claude/workflow\skill-shape-contract.md:1
skill-dependencies.yaml	.claude/workflow\orchestrator.md:1
skill-dependencies.yaml	.claude/workflow\orchestrator\handoff-drafting.md:3
skill-dependencies.yaml	.claude/workflow\orchestrator\handoff-schema.md:3
skill-dependencies.yaml	.claude/workflow\orchestrator\input-resolution.md:6
skill-dependencies.yaml	.claude/workflow\orchestrator\kit\input-verification-prompts.md:4
skill-invocation-non-canonical	.claude/workflow\orchestrator\invoke-contract.md:2
skills:scan	.claude/workflow\skill-shape-contract.md:1
SPAWN OVERRIDE: NO PROCEED	.claude/workflow\orchestrator\invoke-contract.md:2
SPAWN OVERRIDE: NO PROCEED	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
spawn_gate	.claude/workflow\orchestrator\state-and-modes.md:1
spawn_gate	.claude/workflow\spec.md:1
SPAWN_LANE_UNAVAILABLE	.claude/workflow\orchestrator.md:2
SPAWN_LANE_UNAVAILABLE	.claude/workflow\orchestrator\delegation.md:1
SPAWN_LANE_UNAVAILABLE	.claude/workflow\orchestrator\halt.md:5
SPAWN_LANE_UNAVAILABLE	.claude/workflow\orchestrator\invoke-contract.md:1
SPAWN_LANE_UNAVAILABLE	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
Step 1.5	.claude/workflow\orchestrator\input-resolution.md:3
STOP	.claude/workflow\orchestrator\interaction-checkpoints.md:1
subroutines	.claude/workflow\guides\skill-partitioning-migration.md:12
subroutines	.claude/workflow\orchestrator.md:2
subroutines	.claude/workflow\orchestrator\compact-boundary-resume.md:1
subroutines	.claude/workflow\orchestrator\delegation.md:1
subroutines	.claude/workflow\orchestrator\domain-routing.md:1
subroutines	.claude/workflow\orchestrator\extension-composition.md:11
subroutines	.claude/workflow\orchestrator\handoff-drafting.md:2
subroutines	.claude/workflow\orchestrator\handoff-schema.md:12
subroutines	.claude/workflow\orchestrator\input-manifest.md:3
subroutines	.claude/workflow\orchestrator\input-resolution.md:11
subroutines	.claude/workflow\orchestrator\invoke-contract.md:6
subroutines	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
subroutines	.claude/workflow\orchestrator\parallel.md:28
subroutines	.claude/workflow\orchestrator\verification.md:1
subroutines	.claude/workflow\patterns.md:1
subroutines	.claude/workflow\phase-decomposition-rules.md:1
subroutines	.claude/workflow\skill-shape-contract.md:25
test-verify	.claude/workflow\orchestrator\extension-composition.md:3
test-verify	.claude/workflow\orchestrator\handoff-schema.md:2
test-verify	.claude/workflow\orchestrator\interaction-checkpoints.md:1
test-verify	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
test-verify	.claude/workflow\orchestrator\parallel.md:2
test-verify	.claude/workflow\orchestrator\state-and-modes.md:1
test-verify	.claude/workflow\orchestrator\verification.md:4
test-verify	.claude/workflow\phase-decomposition-rules.md:1
unit_execution	.claude/workflow\guides\skill-partitioning-migration.md:2
unit_execution	.claude/workflow\orchestrator\invoke-contract.md:2
unit_execution	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
unit_execution	.claude/workflow\orchestrator\parallel.md:15
unit_execution	.claude/workflow\patterns.md:1
unit_execution	.claude/workflow\skill-shape-contract.md:1
unit_execution.allowed_prep	.claude/workflow\orchestrator\parallel.md:1
unit_execution.allowed_prep	.claude/workflow\skill-shape-contract.md:1
unit_execution.batching	.claude/workflow\orchestrator\invoke-contract.md:1
unit_execution.batching	.claude/workflow\orchestrator\mini-blueprint-plan.md:2
unit_execution.batching	.claude/workflow\orchestrator\parallel.md:5
unit_execution.batching	.claude/workflow\patterns.md:1
unit_execution.batching	.claude/workflow\skill-shape-contract.md:1
unit_spec_path	.claude/workflow\guides\skill-partitioning-migration.md:1
unit_spec_path	.claude/workflow\orchestrator\input-manifest.md:1
unit_spec_path	.claude/workflow\orchestrator\invoke-contract.md:1
units_per_agent_per_round	.claude/workflow\orchestrator\parallel.md:4
user_confirmation	.claude/workflow\orchestrator\compact-boundary-resume.md:3
user_confirmation	.claude/workflow\orchestrator\handoff-drafting.md:1
user_confirmation	.claude/workflow\orchestrator\handoff-schema.md:16
user_confirmation	.claude/workflow\orchestrator\input-resolution.md:2
user_confirmation	.claude/workflow\orchestrator\invoke-contract.md:1
user_confirmation	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
user_confirmation	.claude/workflow\orchestrator\parallel.md:3
user_confirmation	.claude/workflow\orchestrator\resume-round-trip-example.md:1
user_confirmation	.claude/workflow\orchestrator\startup.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\compact-boundary-resume.md:3
user_confirmation.proceed	.claude/workflow\orchestrator\handoff-drafting.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\input-resolution.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\invoke-contract.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\mini-blueprint-plan.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\resume-round-trip-example.md:1
user_confirmation.proceed	.claude/workflow\orchestrator\startup.md:1
verification-phase	.claude/workflow\orchestrator\extension-composition.md:1
verified_inputs	.claude/workflow\orchestrator\handoff-drafting.md:1
verified_inputs	.claude/workflow\orchestrator\handoff-schema.md:8
verified_inputs	.claude/workflow\orchestrator\input-resolution.md:1
verified_inputs	.claude/workflow\orchestrator\invoke-contract.md:2
verified_inputs	.claude/workflow\orchestrator\kit\input-verification-prompts.md:1
when_mode	.claude/workflow\orchestrator\input-manifest.md:3
work.items	.claude/workflow\orchestrator.md:1
work.items	.claude/workflow\orchestrator\handoff-schema.md:8
work.items	.claude/workflow\orchestrator\kit\delta-handoff-checklist.md:1
work.items	.claude/workflow\orchestrator\mini-blueprint-plan.md:3
work.items	.claude/workflow\orchestrator\parallel.md:2
workflow_state	.claude/workflow\orchestrator\blueprint-call.md:1
workflow_state	.claude/workflow\orchestrator\compact-boundary-resume.md:3
workflow_state	.claude/workflow\orchestrator\startup.md:1
workflow_state	.claude/workflow\orchestrator\state-and-modes.md:1
workflow_state	.claude/workflow\templates\state-template.md:2
workflow_state	.claude/workflow\templates\workspace-state-template.md:1
Workspace Resume State	.claude/workflow\orchestrator.md:1
Workspace Resume State	.claude/workflow\orchestrator\resume-round-trip-example.md:1
```

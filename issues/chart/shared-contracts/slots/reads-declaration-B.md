# Reads declaration: blind position B

Question: What does a skill's file-read declaration hold, which skills must declare it, and does contracts-verify fail on an unpaired or mismatched writer and reader?

## 1. Pick, reason and cost

**D1. Require every executable skill to declare its operational file reads in frontmatter, with an explicit empty list when there are none.** Include reads performed by its scripts and subroutines, paths derived from directories, and reads of its own earlier outputs. Operational files are data used to decide, execute or verify work. Existing kit/library declarations continue to cover instructional context. Dependency source, test-only fixtures and arbitrary source files being edited do not become producer-reader artifacts merely because a tool opens them.

Each read holds the local input key, its path binding or path pattern, its origin, and its canonical format contract. A framework-produced origin identifies the producing skill and artifact key. An outside origin identifies the operator/provider boundary instead. Structured data names the actual shared schema and supported version, not just `json` or `object`. A directory or unstructured document names its applicable structural validator rather than inventing a JSON schema. Conditional reads identify their existing route/subroutine scope and whether absence is permitted there. An always-used read needs no repeated route list.

**D2. Extend the existing producer declaration, rather than create another inventory.** Use `produces` as the artifact contract surface and keep `outputs` as handoff destinations. Populate missing producer entries, including the link planner's current `outputs`-only artifacts. Writer and readers reference one schema definition, with their boundary validation and derived types using it. Different local handoff keys may refer to the same artifact. Pair by producer identity and artifact key, then check path binding, format and schema/version agreement. Do not pair by filename or globally unique input key alone.

**D3. Make disagreement a blocking contracts-verify finding.** Fail missing declarations, unresolved or ambiguous framework producers, missing schema/validator targets, mismatched path/format/schema/version, and an output advertised for downstream consumption without its reader declaration. Optional existence does not make contract checking optional. An explicitly outside input has no framework writer. A final report or human deliverable can legitimately have no executable reader, but its producer declaration must identify that destination. These are meaningful endpoints, not a blanket waiver for unpaired artifacts.

Reason: the check feeds changes back to both owners before merge. It stops accumulating separate interpretations of the same artifact without introducing a second registry. Cost: a repository-wide inventory and migration of operational reads, missing producer declarations and duplicated boundary types. This is larger than fixing only dilutors. Declaration checking alone cannot prove that every read was declared or that running code follows its schema. Review and concrete producer-to-consumer tests remain necessary.

## 2. Rejected options

- **O1. Declare only handoff path inputs.** The audit discovers `04-content/dilutors.json` beneath `site_root`; this leaves the reported mismatch invisible.
- **O2. Declare only affected skills or emit warnings.** Unmigrated skills remain a path for the same failure. Migrate the inventory before enabling the required blocking rule, rather than retain a permanent exemption list.
- **O3. Match file names and format labels.** Two unrelated `config.json` files need not be the same artifact, and two JSON objects can have incompatible fields.
- **O4. Require a framework writer and executable reader for every opened or written file.** Outside inputs, final deliverables and instructional files have different origins and destinations. Fabricated pairings make the declarations inaccurate.
- **O5. Use schema references only, with separate handwritten reader interfaces.** The declarations can agree while code still reads `urls` from a `pages[].dilutors[]` artifact.
- **O6. Add a registry, infer arbitrary reads by source scanning, or rely only on round trips.** A registry and tests-only agreement are already foreclosed. Arbitrary dynamic paths and prose cannot be exhaustively inferred by a mechanical scan. Explicit declarations are the authoring contract, with tests checking actual behavior.

## 3. Evidence

All sources inspected 2026-10-10. Repository HEAD: `b7ff45e46e014d544e34291b40497e110682a078`.

- **E1 · operator · `issues/chart/shared-contracts/forks/systemic-structure.md`, Taken 2a, and the brief's verbatim correction.** Shared-schema pairing and blocking before merge are settled. No new registry is allowed. The remaining choice is the declaration and its coverage, not whether to implement the shared rule.
- **E2 · better-than-training · `.claude/schemas/skill.schema.yaml:250-288`; `.claude/skills/write-network-link-plan/SKILL.md:61-67,123`.** `produces` currently names artifact keys, paths and formats without a schema reference. The link planner names destination paths under `outputs` and validates against local schemas in prose. Both surfaces need a coherent artifact contract, not a new independent writer list.
- **E3 · better-than-training · `.claude/skills/write-network-link-plan/dilutors.schema.json:8-39`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:143-145,923-926`.** The writer schema requires `pages` with nested `dilutors`; the reader's separate interface accepts optional `urls` and defaults absence to an empty list. A valid writer artifact therefore bypasses that reader's check. Shared boundary types and a real artifact consumption test are necessary beyond matching metadata.
- **E4 · better-than-training · `.claude/workflow/scripts/generate-skill-deps.ts:69-107`; `.claude/hooks/infrastructure/skill-registry.ts:178-179,262`; `.claude/workflow/scripts/contracts-verify.ts:295-335`.** Existing dependency generation assigns producers by key, preserves old entries and has no reader-schema pairing. The new check must use live declarations rather than treat preserved generated metadata as authority. Frontmatter checks already enforce `context` conditions while the skill schema lacks that field, showing why parser, schema and verifier must be changed together for this declaration.
- **E5 · better-than-training · `.claude/skills/dev-render-satellite/SKILL.md:31-43`; `.claude/skills/arch-create-analytics-config/SKILL.md:132-152`.** Existing outputs include directories, JSON, YAML and human-readable guides. A universal JSON-only schema rule or mandatory executable reader would misrepresent supported artifacts.
- **E6 · better-than-training · `.claude/hooks/validation/validate-handoff-schema.ts:1004,1334`; `issues/chart/shared-contracts/forks/step-checks.md`; `issues/config.yaml:9-12`.** File-read declarations must not make internally produced files mandatory at initial dispatch. Route timing belongs to the step-checks contract. `contracts:verify` already participates in lifecycle checks, so blocking pairing belongs there without another gate.

## 4. Pitfalls and what removes each

- **R1. Metadata agrees while code reads a different shape.** Remove duplicated boundary definitions, use the shared validator/types, and require the owning bug chart's test to pass a writer-valid artifact through the actual reader. For dilutors, assert nested URLs are consumed and malformed input fails. Liveness still needs its separate behavioral proof.
- **R2. A derived path or optional branch disappears from the inventory.** Audit script and subroutine operational reads during migration. Declare path derivation and existing branch scope, and test representative conditional readers. An empty declaration is an explicit claim reviewed against behavior, not proof obtained from static pairing.
- **R3. Generic keys or stale generated entries select the wrong producer.** Pair live producer identity plus artifact key and check the reader's binding. Fail ambiguity. Preserve no stale producer as a substitute for a missing live declaration.
- **R4. Outside inputs and terminal outputs become invented dependency edges.** Declare origin/destination at the existing boundary. Validate outside files on entry and terminal files on output. Fail unexplained orphans rather than all files without two skill owners.
- **R5. Read declarations demand future files at dispatch.** Keep existence timing in the step-checks fork. Static agreement is checked before merge; file contents are checked once the corresponding external input or step output exists.
- **R6. Moving a schema silently forces old artifacts onto today's format.** Identify supported versions explicitly and check each permitted writer-reader pairing. Any compatibility change for frozen artifacts stays with its owning chart. Equality of a schema name does not authorize migration.

## 5. Questions this fork does not ask

- **Q1. Does “unpaired” explicitly exclude declared outside inputs and terminal human outputs?** This should be recorded, since a literal every-output-must-have-a-skill-reader rule conflicts with existing guides and reports.
- **Q2. Who verifies declaration completeness and runtime use of the shared contract?** Recommend migration review plus owning-chart behavior tests. The static verifier must not claim it discovers every hidden file read.
- **Q3. How are non-skill writers/readers represented?** Handoff infrastructure and outside tools must have an identified boundary, rather than an invented skill owner. The implementation should inspect actual occurrences before deciding the smallest representation.
- **Q4. What is the migration completion boundary?** Recommend all executable skills covered before making the new required field blocking. If delivery needs stages, settle a finite completion criterion rather than silently limiting the shared rule to the first bug.

No source or lifecycle changes made. This file is the requested blind return.

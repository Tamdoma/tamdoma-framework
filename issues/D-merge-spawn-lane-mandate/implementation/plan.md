# Spawn-Lane Mandate — Implementation Plan

## Inherited Intent Snapshot

- **Requested change**: Make the framework's spawn-lane mandate load-bearing, name-stable across the Anthropic `Task` → `Agent` rename in Claude Code v2.1.63, and HALT-gated when the canonical spawn surface is perceived unavailable.
- **Execution outcome sought**: After the implementation pass, an orchestrator reading the framework's runbook prose and vocabulary surfaces cannot re-derive the four observable defects from the seed's `## Observed Symptom`: silent lane downgrade, surface-name misidentification, PreToolUse-injection-contract-attached-to-surface-name, operator-authorization conflation. A new HALT code is in the taxonomy, the structured lane-availability precondition is in `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 plus Session-Crash Resume step 4, the no-silent-downgrade rule is explicit, and the canonical-spawn-lane stable-phrase pattern appears in every orchestrator-facing prose surface.
- **Why this implementation matters now**: Same as planning. The defect has fired once in a consumer-project walk; every future walk on Claude Code v2.1.63+ will re-derive the same misperception until the prose contract surface is fixed.
- **Constraints and exclusions**: No new orchestrator runtime mode, schema field, gate type, or state-machine state. No retroactive sweep of consumer-project walks. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token. No participation by any existing override token (including `SPAWN OVERRIDE: NO PROCEED`) in the `SPAWN_LANE_UNAVAILABLE` recovery protocol. No change to `PARALLEL_EXECUTION_MANDATE_VIOLATION` or the parallel cohort spawn lane. No change to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`. No coupling to `P-draft-merge-audit-remediation`.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Extend the existing precondition pattern in `mini-blueprint-plan.md` Plan Walking Step 1 instead of inventing a new precondition shape. Borrow the structural template from `parallel.md`'s `PARALLEL_EXECUTION_MANDATE_VIOLATION` documentation for the new `SPAWN_LANE_UNAVAILABLE` halt entry; do not invent a new halt-doc layout — adopt the additive default (compact taxonomy note plus a parallel `## SPAWN_LANE_UNAVAILABLE` section that mirrors the existing `MISSING_INPUT` shape) rather than restructuring `halt.md` into a per-code re-home.
- **Execution trigger**: Implementation synthesis complete; this brief is the merged execution contract. Operator approval gates the move from `I-synth` → `I-ready` and the start of `tamdoma-implement-issue` execution.

## Framework Anchors

- `.claude/docs/reference-index.md` is the first lookup surface for every touched framework file and was audited in the implementation pass.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` are the vocabulary anchors for the resolved term "canonical spawn lane."
- `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/orchestrator/delegation.md`, and `.claude/workflow/orchestrator/halt.md` are the primary runtime/runbook anchors for spawn-lane behavior.
- `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/orchestrator/handoff-schema.md`, and `.claude/workflow/skill-shape-contract.md` bound the parallel-mandate and handoff-shape contracts that the prose repair must not change.
- `.claude/docs/validation.md`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `.claude/hooks/tests/test-parallel-execution-mandate.ts` anchor verification of internal `Task` canonicalization and parallel-mandate behavior.

## Doc/Code Tensions

- Claude Code v2.1.63+ exposes the external spawn surface as `Agent`, while framework enforcement still normalizes both `Agent` and `Task` to internal `Task`. Resolution: use the stable term "canonical spawn lane" in prose and keep the code canonicalization unchanged.
- "Task" can mean at least four things in this issue: external/historical spawn surface, internal enforcement lane, worker instance, and non-spawn lifecycle/task language. Resolution: Workstream A.5 classifies each remaining mention and only rewrites spawn-surface references.
- Workstream E's "`parallel.md` untouched" means `PARALLEL_EXECUTION_MANDATE_VIOLATION` behavior/code-path preservation, not prose immutability. Resolution: terminology-only `parallel.md` prose edits are allowed; validator and test files stay unchanged.
- `Task dispatch gate` in `compact-boundary-resume.md` remains a named gate label, while surrounding prose now points to the canonical spawn lane.
- The native `Skill` prohibition sentence in `invoke-contract.md` is preserved verbatim by contract; nearby Step 6 prose supplies the canonical-spawn-lane stable phrase and the `SPAWN_LANE_UNAVAILABLE` link.
- `.claude/workflow/orchestrator/craftsmanship.md` contains the COAT acronym's non-spawn "Task" at line 7, which remains unchanged; the former standalone spawn-tool wording later in the file was category 1 and was rewritten to "canonical spawn-lane invocation."

## Implementation Scope

**Primary spawn-lane surfaces** (eight surfaces from the synthesized planning brief `## Scope` — Primary spawn-lane surfaces):

- `.claude/workflow/orchestrator.md` — Runtime Model (lines 6-24); Mandatory Skill Delegation (lines 94-106).
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn (lines 128-152) plus the native-`Skill` prohibition at line 150 (preserved unchanged).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 (line 54); Session-Crash Resume step 4 (lines 122-130).
- `.claude/workflow/orchestrator/halt.md` — HALT taxonomy.
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table (lines 36-42): new sixth row plus existing fifth-row rewrite.
- `.claude/docs/framework-overview.md` — `Branch 2 — The Execution Hierarchy` and `Full Picture — Everything Together`; future-rename coordination procedure paragraph.
- `.claude/docs/llm-context.md` — Key Rules or How Things Are Created.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — narrow three-fact block comment immediately above `function normalizeInvocation` (currently line 116). The top-of-file block at lines 1-10 is preserved unchanged.

**Secondary spawn-lane surfaces** (nine surfaces from the synthesized planning brief `## Scope` — Secondary spawn-lane surfaces, swept under Workstream A.5's per-mention classification rule):

- `.claude/workflow/orchestrator/input-resolution.md` (lines 10, 185).
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (line 345; lifecycle-mode headers preserved).
- `.claude/workflow/orchestrator/parallel.md` (lines 25, 179, 286, 464, 473, 481, 514, 587 — prose only; `PARALLEL_EXECUTION_MANDATE_VIOLATION` contract semantics preserved).
- `.claude/workflow/orchestrator/resume-round-trip-example.md` (line 38).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (line 31; `Task dispatch gate` retains its named-gate label, surrounding prose adopts the stable-phrase pattern).
- `.claude/workflow/orchestrator/handoff-schema.md` (lines 73, 97).
- `.claude/workflow/patterns.md` (lines 115, 131).
- `.claude/docs/batched-delivery.md` (line 20; diagram-friendly variant permitted).
- `.claude/workflow/skill-shape-contract.md` (line 54; "if needed" deferral resolved).

**Cross-cutting audit**:

- `.claude/docs/reference-index.md` — content-change audit (no automatic row churn). Rows updated only where purpose text, related-doc links, additions, removals, or renames would otherwise become stale after the spawn-lane prose repair.

**Out-of-scope `\bTask\b` mentions** (preserved verbatim under Workstream A.5's classification categories 4 and 5):

- COAT acronym in `.claude/workflow/orchestrator/craftsmanship.md:7` (category 4). The former standalone spawn-tool mention later in `craftsmanship.md` was category 1 and rewritten to "canonical spawn-lane invocation."
- Lifecycle-mode headers `Mid-Task` / `Quick Task` / `Batch Task` in `interaction-checkpoints.md` (category 4).
- Template placeholders in `.claude/workflow/templates/skill-log-template.md:9` and `state-template.md:49,79` (category 4).
- `// Task commit` code comment in `.claude/workflow/scripts/git-executor.ts:210` (category 4).
- Rule-file enforcement-lane literals under `.claude/hooks/infrastructure/enforcement/rules/` (category 5).
- Regression-test source code under `.claude/hooks/tests/` (category 5).

## Non-Goals

- No changes to Anthropic's Claude Code tool surface (the framework does not own it).
- No retroactive cleanup of the consumer-project mini-blueprint walk that exposed the bug.
- No changes to the `skill-invocation-non-canonical` guard or its PreToolUse priority slot `19` position.
- No changes to the PreToolUse skill-injection internals (which libraries get injected, how `updatedInput.prompt` is constructed).
- No changes to the `parallelizable: true` cohort spawn lane or `PARALLEL_EXECUTION_MANDATE_VIOLATION` enforcement contract semantics (terminology in `parallel.md` prose updates under Workstream A.5; contract behavior preserved).
- No internal-canonical flip from `Task` to `Agent` inside `normalize.ts`, `NormalizedInvocation.tool`, the rule files, or the assertions at `test-normalize-agent-canonicalization.ts:87-103`. The internal canonical stays `Task`.
- No new override-token semantics anywhere. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token introduced; no extension of `SPAWN OVERRIDE: NO PROCEED` into `SPAWN_LANE_UNAVAILABLE` recovery.
- No `halt.md` taxonomy restructure that moves the existing `MISSING_INPUT` content; the additive default is the merged direction.

## Deliverables

1. Updated prose in every primary spawn-lane runbook (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`) adopting the canonical-spawn-lane stable-phrase pattern, carrying the explicit no-silent-downgrade rule, the structured lane-availability precondition, and the HALT-on-unavailable path.
2. Extended `halt.md` HALT taxonomy via the additive default: a compact taxonomy note at the top of the file naming both first-class codes plus a new first-class `## SPAWN_LANE_UNAVAILABLE` section mirroring the existing `MISSING_INPUT` shape (`### HALT Signal Format`, `### Orchestrator Response`, `### State Tracking`, `### Example`, `### Validation`). The existing `MISSING_INPUT` content is not moved. Cross-referenced from `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4.
3. New sixth row in `delegation.md` Common Delegation Mistakes table capturing the "I thought I couldn't delegate" failure mode, plus a rewrite of the existing fifth row's "Right" column (currently "delegate through `Task`") to the canonical-spawn-lane stable-phrase pattern. The new row reads: "Orchestrator believes delegation is impossible because `Task` is not visible → Use the canonical spawn lane exposed as `Agent`/`Task`; if neither is available, halt with `SPAWN_LANE_UNAVAILABLE`."
4. Updated vocabulary surfaces in `framework-overview.md` and `llm-context.md` adopting the canonical-spawn-lane stable-phrase pattern. `framework-overview.md` additionally hosts the future-rename coordination procedure as a paragraph in `Branch 2 — The Execution Hierarchy`, adjacent to where the stable-phrase pattern lands: the canonicalization map at `normalize.ts:117`, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the regression test at `test-normalize-agent-canonicalization.ts` form a coordinated triple that must update together on any future Anthropic rename.
5. `normalize.ts` carries a narrow three-fact block comment immediately above `function normalizeInvocation` at line 116: (a) current Claude Code (v2.1.63+) exposes the canonical spawn surface as `Agent`; (b) the framework normalizes both `Agent` and `Task` invocations to internal `Task` at PreToolUse; (c) the canonicalization is locked by `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. The top-of-file block at lines 1-10 (which describes all four supported tools generically) is preserved unchanged. No rename-coordination procedure embedded inside the comment.
6. `reference-index.md` audited in the implementation pass: content changes trigger an audit, not automatic row churn. Rows updated only where purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale. The `delegation.md`, `halt.md`, and `framework-overview.md` rows are the most likely candidates for purpose-text refresh; the `invoke-contract.md` and `mini-blueprint-plan.md` rows are the most likely candidates for related-doc-links updates (cross-reference to `halt.md`).
7. Secondary spawn-lane surfaces (nine additional files enumerated under `## Implementation Scope`) swept under Workstream A.5's classification rule — spawn-tool references rewritten to the stable-phrase pattern (category 1); worker-instance references kept with nearby context (category 2); dual-named pairs kept (category 3); non-spawn concepts unchanged (category 4); framework-internal enforcement-lane literals out of scope (category 5). Per-mention classification capture lives in this implementation-plan checklist itself; no temporary classification artifact is required. The post-edit `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` is the deterministic verification gate.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Extend the existing precondition pattern in `mini-blueprint-plan.md` Plan Walking Step 1 instead of inventing a new precondition shape. Borrow the structural template from `parallel.md`'s `PARALLEL_EXECUTION_MANDATE_VIOLATION` documentation for the new `SPAWN_LANE_UNAVAILABLE` halt entry; do not invent a new halt-doc layout (the additive default to `halt.md` satisfies this constraint).

## Risks

1. **Partial landing of the atomic edit pass.** The implementation touches 17 files (eight primary plus nine secondary plus `halt.md` plus `normalize.ts` plus `reference-index.md`). A partial landing creates the failure mode the brief prevents — a short-context orchestrator reads one updated surface and one stale surface and re-derives the misperception. Mitigation: the atomicity invariant is the verified post-edit worktree-state property, not the commit topology. Run the full regression set against the post-edit tree before the PR merges. Commit topology is implementer discretion — single commit, or multiple commits if pre-commit hooks force a split, both satisfy the atomicity invariant as long as the pre-merge tree is verified atomically.

2. **Stable-phrase pattern variant drift across 17 files.** If one surface uses a near-but-not-identical variant (e.g., "the canonical spawn surface" instead of "the canonical spawn lane"), the orchestrator's pattern-matching against the framework-text grounding could miss the variant and re-derive the misperception. Mitigation: the stable-phrase is reproduced verbatim in `## Rollout Notes` below as a literal text block; every implementation-pass insertion of canonical-spawn-lane prose uses this literal text or a documented contextual variant (diagram-friendly shorthand on `batched-delivery.md` line 20).

3. **Workstream A.5 classification drift during the manual sweep.** The five-category rule is precise but easy to over-apply during a manual sweep. A reviewer in spawn-lane mindset might be tempted to "improve" lifecycle-mode headers (`Mid-Task` / `Quick Task` / `Batch Task` in `interaction-checkpoints.md`) or the COAT acronym mention in `craftsmanship.md`. Mitigation: per-mention category decisions are captured in the Workstream A.5 checklist below per-file and per-line; any mention not enumerated as category 1 there is out-of-scope by default. The post-edit `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` is the deterministic verification gate.

4. **Test-fixture untouchability ambiguity.** Acceptance Criterion 5 says `test-normalize-agent-canonicalization.ts` is unchanged — the internal canonical stays `Task`. The regression checklist runs the test, which means a failure after the implementation pass signals a broken canonicalization invariant, not a test that needs updating. Mitigation: run the test BEFORE editing `normalize.ts` to establish baseline pass; edit only the header comment (zero behavioral change); re-run the test AFTER (must still pass). Any test failure between the two runs indicates an accidental behavioral edit that must be reverted.

5. **Regression-test invocation paths under `hooks:verify`.** Acceptance Criterion 8 lists `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts`. The `hooks:verify` script may or may not invoke both individual tests depending on its current definition. Mitigation: read `package.json` (or the script that `hooks:verify` runs) before the implementation pass begins; if either test is not in the `hooks:verify` chain, run it individually after `hooks:verify` to satisfy Acceptance Criterion 8.

6. **`reference-index.md` audit drift.** If the implementation pass changes content in any framework file without auditing `reference-index.md` in the same edit pass, the lookup map can quietly drift. Mitigation: the Workstream E audit step explicitly walks every content-changed file in this pass against the index's purpose-text and related-doc-links columns. The audit's negative result (no row needs updating) is a valid outcome.

7. **Operator-override token drift in `SPAWN_LANE_UNAVAILABLE` recovery protocol.** If the response protocol for the new HALT permits any "substitute and continue" path (via `SPAWN OVERRIDE: NO PROCEED`, a hypothetical `SPAWN OVERRIDE: SUBSTITUTE_LANE`, or any other token), the silent-downgrade door is reopened. Mitigation: the response protocol explicitly lists exactly three recovery options (restore the lane, restart in a different session, update the canonicalization map) and explicitly disclaims any override-token participation. The existing `SPAWN OVERRIDE: NO PROCEED` token retains its existing scope as defined in `invoke-contract.md` Step 4 (lines 68-80) and the Override Options table (lines 122-126) without extension.

## Ordered Execution Structure

One atomic edit pass landing all 17 files. Within the pass, the recommended internal sub-ordering (implementer discretion — both Codex's reader-natural and Claude's editor-natural sequences produce identical final state inside the verified-tree invariant):

1. **Add the additive `halt.md` entry** (Workstream B; executed first because subsequent steps cross-reference its anchors). Add the compact taxonomy note at the top of the file naming both first-class codes (`MISSING_INPUT` and `SPAWN_LANE_UNAVAILABLE`) plus a one-line summary of each. Add the new first-class `## SPAWN_LANE_UNAVAILABLE` section mirroring the existing `MISSING_INPUT` shape. The existing `MISSING_INPUT` content is not moved.

2. **Insert the lane-availability precondition at the three call sites** (Workstream A; executed after step 1 so the cross-references point at finalized `halt.md` anchors). The verbatim assertion text from `## Rollout Notes` below is inlined at `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4.

3. **Edit the primary runbook prose** with the stable-phrase pattern (Workstream A continued): `orchestrator.md` Runtime Model and Mandatory Skill Delegation; `delegation.md` new row 6 plus row 5 rewrite.

4. **Edit the vocabulary surfaces** (Workstream C): `framework-overview.md` `Branch 2 — The Execution Hierarchy` and `Full Picture — Everything Together` plus the rename-coordination paragraph; `llm-context.md` Key Rules or How Things Are Created.

5. **Apply the Workstream A.5 secondary-surface sweep** with the per-mention classification rule from the Workstream A.5 checklist below.

6. **Add the narrow three-fact comment to `normalize.ts`** (Workstream D) immediately above `function normalizeInvocation` at line 116. Pre-edit and post-edit `test-normalize-agent-canonicalization.ts` runs frame this step.

7. **Audit `reference-index.md`** (Workstream E). Update only rows where the audit finds staleness.

8. **Run the regression set against the post-edit tree** (Workstream E): `bun run hooks:typecheck`, `bun run hooks:verify`, `test-normalize-agent-canonicalization.ts`, `test-parallel-execution-mandate.ts`, and the post-implementation `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/`.

## Detailed Checklist

### Workstream B — HALT taxonomy (executed first)

- [x] `halt.md` add the compact taxonomy note at the top of the file naming both first-class codes plus a one-line summary of each. Do not move the existing `MISSING_INPUT` content. (`.claude/workflow/orchestrator/halt.md`)
- [x] `halt.md` add the new first-class `## SPAWN_LANE_UNAVAILABLE` section mirroring the existing `MISSING_INPUT` shape:
  - `### HALT Signal Format`: `HALT: SPAWN_LANE_UNAVAILABLE: [perceived_gap]\nReason: [explanation]`.
  - `### Orchestrator Response`: surface the perceived gap; list canonical lane requirement; list the three recovery options.
  - When-to-emit criterion: neither `Agent` nor `Task` exposed in the active session's tool surface.
  - When-not-to-emit criterion: seeing `Agent` instead of `Task` is not lane unavailability because PreToolUse normalizes the two names.
  - `### State Tracking` under `halted_task` (consistent with the existing `MISSING_INPUT` state schema).
  - `### Example` showing a concrete halt envelope.
  - `### Validation` criteria.
- [x] `halt.md` `SPAWN_LANE_UNAVAILABLE` recovery options listed verbatim: (a) restore or identify the canonical spawn lane in the active session; (b) restart the walk in a session where either `Agent` or `Task` is exposed; (c) update the `normalize.ts` canonicalization map and the prose canonical (per the future-rename coordination procedure in `framework-overview.md`) if Anthropic has renamed the spawn tool again. No override-token participation.
- [x] `halt.md` explicit disclaimer distinguishing `SPAWN_LANE_UNAVAILABLE` from `PARALLEL_EXECUTION_MANDATE_VIOLATION`: the parallel code fires at PreToolUse against a wrong-lane spawn; the new HALT fires before any spawn attempt against a perceived missing lane.
- [x] `halt.md` cross-reference list naming the three call sites where the precondition runs: `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, `mini-blueprint-plan.md` Session-Crash Resume step 4.

### Workstream A — Primary spawn-lane runbooks

- [x] `invoke-contract.md` Step 6 (lines 128-152): inline the verbatim lane-availability precondition assertion from `## Rollout Notes` below; cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`; update prose to acknowledge that the PreToolUse skill-injection contract is bound to the canonicalized invocation at the hook layer rather than to the surface tool name. (`.claude/workflow/orchestrator/invoke-contract.md`)
- [x] `invoke-contract.md` line 150 native-`Skill` prohibition: preserve unchanged (out of scope).
- [x] `mini-blueprint-plan.md` Plan Walking Step 4 (line 54): inline the verbatim precondition; cross-reference `halt.md`. (`.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- [x] `mini-blueprint-plan.md` Session-Crash Resume step 4 (lines 122-130): inline the verbatim precondition; cross-reference `halt.md`.
- [x] `orchestrator.md` Runtime Model section (lines 6-24): apply the canonical-spawn-lane stable-phrase pattern from `## Rollout Notes`; preserve the runtime-flow diagram and the `context: fork` semantics. (`.claude/workflow/orchestrator.md`)
- [x] `orchestrator.md` Mandatory Skill Delegation section (lines 94-106): add the no-silent-downgrade rule naming `SPAWN_LANE_UNAVAILABLE` as the only permissible response when the orchestrator perceives the canonical spawn lane unavailable.
- [x] `delegation.md` Common Delegation Mistakes table (lines 36-42): add the new sixth row — "Orchestrator believes delegation is impossible because `Task` is not visible → Use the canonical spawn lane exposed as `Agent`/`Task`; if neither is available, halt with `SPAWN_LANE_UNAVAILABLE`." (`.claude/workflow/orchestrator/delegation.md`)
- [x] `delegation.md` existing fifth row (lines 36-42): rewrite the "Right" column to the stable-phrase pattern — current text "delegate through `Task`" becomes "delegate through the canonical spawn lane (`Agent`/`Task`)". (`.claude/workflow/orchestrator/delegation.md`)

### Workstream C — Vocabulary surfaces

- [x] `framework-overview.md` `Branch 2 — The Execution Hierarchy` and `Full Picture — Everything Together` diagram: apply the canonical-spawn-lane stable-phrase pattern. (`.claude/docs/framework-overview.md`)
- [x] `framework-overview.md` `Branch 2 — The Execution Hierarchy`: add the future-rename coordination procedure paragraph as a follow-on after the stable-phrase introduction. Verbatim proposed text: "The framework's canonicalization anchor is `.claude/hooks/infrastructure/enforcement/normalize.ts`. The canonicalization map there, the prose canonical here and in `orchestrator.md`/`llm-context.md`, and the regression test at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` form a coordinated triple. Any future upstream rename of the canonical spawn tool requires updating all three in one PR."
- [x] `llm-context.md` Key Rules or How Things Are Created section: add the canonical-spawn-lane stable-phrase pattern so short-context orchestrators have a docs-grounded anchor without reading the full runbook stack. (`.claude/docs/llm-context.md`)

### Workstream A.5 — Secondary spawn-lane sweep (classification rule applied per mention)

- [x] `input-resolution.md` line 10 ("spawning any skill via Task tool"): rewrite to stable-phrase (category 1). Line 185 ("after Task completion"): preserve as worker-instance reference (category 2); verify the surrounding paragraph carries canonical-lane context, add if absent. (`.claude/workflow/orchestrator/input-resolution.md`)
- [x] `interaction-checkpoints.md` line 345 ("After Task returns with first item"): rewrite to stable-phrase (category 1). `Mid-Task` / `Quick Task` / `Batch Task` section headers and table entries: preserve unchanged (category 4 — lifecycle-mode concepts, not spawn-tool references). (`.claude/workflow/orchestrator/interaction-checkpoints.md`)
- [x] `parallel.md` lines 25, 179, 286, 464, 473, 481, 514, 587: rewrite spawn-surface references to stable-phrase (category 1). `PARALLEL_EXECUTION_MANDATE_VIOLATION` references and the parallel-cohort enforcement contract: preserve untouched (prose changes only, no contract semantics changes — see `## Acceptance Criteria` AC 9). (`.claude/workflow/orchestrator/parallel.md`)
- [x] `resume-round-trip-example.md` line 38 ("the normal Task invoke lane"): rewrite to stable-phrase (category 1). (`.claude/workflow/orchestrator/resume-round-trip-example.md`)
- [x] `compact-boundary-resume.md` line 31 ("Task dispatch gate ... Task dispatch ... Task exception"): rewrite spawn-surface references (category 1). `Task dispatch gate` as a named gate retains its name; the surrounding prose acknowledges canonicalization. (`.claude/workflow/orchestrator/compact-boundary-resume.md`)
- [x] `handoff-schema.md` lines 73, 97 (`Task prompt` references for the library-injection payload): rewrite to stable-phrase (category 1); the `library-injection.ts` rule-file reference at line 97 keeps its existing path anchor. (`.claude/workflow/orchestrator/handoff-schema.md`)
- [x] `patterns.md` lines 115, 131 (`Task prompt:` heading in two pattern examples): rewrite to stable-phrase (category 1). (`.claude/workflow/patterns.md`)
- [x] `batched-delivery.md` line 20 (`Orchestrator → Task(agent)` flow-diagram label): rewrite to a diagram-friendly variant of the stable-phrase pattern (e.g., `Orchestrator → Spawn(Agent/Task)`); the literal stable phrase must appear in a nearby sentence. (`.claude/docs/batched-delivery.md`)
- [x] `skill-shape-contract.md` line 54: rewrite (category 3 → category 1, deferral resolved). Current text "`Agent` is the current Claude Code tool name. `Task` is the historical framework runbook name for the same delegation lane; deeper naming alignment is a follow-up issue if needed." is replaced by the stable-phrase pattern pointing at the normalize-layer anchor at `.claude/hooks/infrastructure/enforcement/normalize.ts`; the "if needed" deferral is dropped (this issue IS that follow-up). (`.claude/workflow/skill-shape-contract.md`)
- [x] Confirm out-of-scope mentions stay untouched (categories 4 and 5): COAT acronym in `craftsmanship.md:7`; lifecycle-mode headers in `interaction-checkpoints.md`; template placeholders in `skill-log-template.md:9` and `state-template.md:49,79`; `// Task commit` code comment in `git-executor.ts:210`; rule-file enforcement-lane literals under `.claude/hooks/infrastructure/enforcement/rules/`; regression-test source code under `.claude/hooks/tests/`. The former standalone spawn-tool wording later in `craftsmanship.md` was category 1 and was rewritten.

### Workstream D — Enforcement layer alignment

- [x] Run `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` BEFORE the `normalize.ts` edit to establish baseline pass. (`.claude/hooks/tests/test-normalize-agent-canonicalization.ts`)
- [x] `normalize.ts`: add a three-fact block comment immediately above `function normalizeInvocation` at line 116. Verbatim content:
  ```ts
  /**
   * Canonical-tool normalization for the spawn lane:
   * - Current Claude Code (v2.1.63+) exposes the canonical spawn surface as `Agent`.
   * - This layer normalizes both `Agent` and `Task` invocations to internal `Task` at PreToolUse.
   * - The canonicalization is locked by .claude/hooks/tests/test-normalize-agent-canonicalization.ts.
   */
  ```
  Preserve the top-of-file block at lines 1-10 unchanged. No rename-coordination procedure embedded in the comment. (`.claude/hooks/infrastructure/enforcement/normalize.ts`)
- [x] Re-run `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` AFTER the `normalize.ts` edit; must still pass (header-comment-only change is zero behavioral). Any test delta indicates an accidental functional edit that must be reverted.
- [x] `test-normalize-agent-canonicalization.ts` unchanged. The internal canonical stays `Task`; the existing assertions at lines 87-103 remain correct.

### Workstream E — Cross-cutting verification

- [x] `reference-index.md` audit (not automatic row churn): walk every row covering files touched in this pass. For each row, ask: (a) Does the purpose text still accurately describe what the file does? (b) Do the related-doc links still reflect accurate cross-references? (c) Are any new file paths required? Update only rows where the audit finds staleness. The `delegation.md`, `halt.md`, and `framework-overview.md` rows are the most likely candidates for purpose-text refresh; the `invoke-contract.md` and `mini-blueprint-plan.md` rows are the most likely candidates for related-doc-links updates (cross-reference to `halt.md`). The audit's negative result (no row needs updating) is a valid outcome. (`.claude/docs/reference-index.md`)
- [x] Confirm no new schema field, gate type, runtime mode, or state-machine state introduced anywhere.
- [x] Confirm no retroactive consumer-project cleanup work attached to this issue.
- [x] Confirm no `SPAWN OVERRIDE: SUBSTITUTE_LANE` token added anywhere; no override-token participation in `SPAWN_LANE_UNAVAILABLE` recovery. The existing `SPAWN OVERRIDE: NO PROCEED` token retains its existing scope as defined in `invoke-contract.md` Step 4 (lines 68-80) and the Override Options table (lines 122-126) without extension.
- [x] Confirm `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path and `parallel.md`'s lane-enforcement contract semantics untouched. Terminology in `parallel.md` prose changed under Workstream A.5; contract behavior preserved.
- [x] Confirm `skill-invocation-non-canonical` guard at PreToolUse priority slot `19` untouched.
- [x] Verify both checkouts (main + worktree) agree on exactly one `I-*-spawn-lane-mandate/` root via `git ls-files --stage -- issues` (filesystem-plus-index trust per the Duplicate-State Guard) before the next prefix change. No reconciliation work is required unless that verification fails.

### Pre-implementation housekeeping

- [x] Confirm `bun run hooks:typecheck` and `bun run hooks:verify` pass against the current `worktree-spawn-lane-mandate` branch state before any source-tree edits begin (establishes a clean baseline so any post-edit failure is attributable to the implementation pass, not to inherited state).

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-spawn-lane-mandate
- Summary: Codex re-check pass clean. The prior AC 9 finding is repaired (`halt.md`'s `SPAWN_LANE_UNAVAILABLE` recovery protocol no longer references `SPAWN OVERRIDE: NO PROCEED`; three recovery options intact; generic override-token disclaimer preserved; `invoke-contract.md` Step 4 and Override Options table still own the token scope). All four regression gates are green; post-edit `\bTask\b` grep returns only keep-category mentions.

### Fix Checklist

- [x] Remove the `SPAWN OVERRIDE: NO PROCEED` reference from `.claude/workflow/orchestrator/halt.md`'s `SPAWN_LANE_UNAVAILABLE` section.
  - [x] Keep the section's exactly three recovery options intact.
  - [x] Keep the generic "no override token participates" disclaimer without naming existing `invoke-contract.md` override tokens inside the new HALT entry.
  - [x] Verify `.claude/workflow/orchestrator/invoke-contract.md` still owns the existing `SPAWN OVERRIDE: NO PROCEED` scope.

## Regression Checklist

- [x] `bun run hooks:typecheck` passes against the post-edit tree.
- [x] `bun run hooks:verify` passes overall.
- [x] `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` passes both before and after the `normalize.ts` edit. Zero behavioral change is the invariant; any test delta between the two runs is the abort signal.
- [x] `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` passes. The canonicalization layer is the test's actual subject and prose around the canonicalization layer's contract is changing, so this test runs even though `parallel.md` prose-only changes do not affect the parallel-mandate contract semantics.
- [x] Post-implementation `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` returns only category 2-5 mentions per planning Acceptance Criterion 11. No standalone spawn-tool `Task` reference remains in prose without canonical-spawn-lane context.
- [x] An orchestrator reading the updated `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` (and any of the nine Workstream A.5 secondary surfaces in isolation) cannot re-derive the four observable defects from the seed: silent lane downgrade, surface-name misidentification, PreToolUse-injection-contract-attached-to-surface-name, operator-authorization conflation.

## Rollout Notes

**Atomicity invariant (post-edit worktree-state).** The 17-file edit set lands as one verified post-edit worktree-state property: no partial landing window between the PR opening and merge. Run `bun run hooks:typecheck`, `bun run hooks:verify`, both regression tests, and the post-implementation `\bTask\b` grep against the post-edit tree before the PR merges. Commit topology is implementer discretion — single commit, or multiple commits if pre-commit hooks force a split, both satisfy the atomicity invariant as long as the pre-merge tree is verified atomically. The load-bearing rule is "no partial landing of the prose surfaces," not "exactly one commit."

**Canonical-spawn-lane stable-phrase pattern (reproduced verbatim).** Every primary and secondary spawn-lane surface uses this literal text or a documented contextual variant:

> the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)

Contextual variants are permitted only where the surface requires diagram-friendly shorthand — e.g., the `batched-delivery.md` line 20 flow-diagram label rewrites to `Orchestrator → Spawn(Agent/Task)` — and only when the literal stable phrase appears in a nearby sentence so the orchestrator can pattern-match either form.

**Lane-availability precondition (reproduced verbatim).** Inlined at three call sites (`invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, `mini-blueprint-plan.md` Session-Crash Resume step 4):

> Before spawning any phase, confirm the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose) is reachable through either accepted surface name in the active session's tool surface. The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes both names to the framework `Task` enforcement lane, so the presence of either name in the session's tool surface satisfies the precondition. If neither `Agent` nor `Task` is exposed in the active session, HALT with `SPAWN_LANE_UNAVAILABLE`. Inline execution is never a permissible fallback.

**Workstream A.5 classification capture.** Per-mention category decisions for every secondary-surface `\bTask\b` mention live in the Workstream A.5 checklist above (per-file, per-line). The post-edit `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` is the deterministic verification gate. No temporary classification artifact is required; the commit message may reference the implementation-plan checklist anchor for reviewer convenience.

**Issue-root state sync.** Both the main checkout and the active worktree are at `I-ready-spawn-lane-mandate/` per the live filesystem state and `git ls-files --stage -- issues`. Per the Duplicate-State Guard, trust filesystem-plus-index over `git status --short` source-side rename display. After execution and QA complete, the durable prefix change is `I-ready` to `C-ready` in both checkouts.

## Acceptance Criteria

(Inherited from `planning/plan.md` `## Acceptance Criteria` 1-11, plus the Workstream A.5 vs Workstream E `parallel.md` disambiguation lifted from Round 1 Concession 2.)

1. `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` all carry the canonical-spawn-lane stable-phrase pattern (verbatim from `## Rollout Notes`). No surface pins either Anthropic surface name as the anchor.
2. `halt.md` defines `SPAWN_LANE_UNAVAILABLE` via the additive default (compact taxonomy note plus a parallel first-class section mirroring the existing `MISSING_INPUT` shape; existing `MISSING_INPUT` content unmoved). The entry includes structured halt envelope, when-to-emit and when-not-to-emit criteria, the three recovery options (a/b/c) with no override-token participation, and the disclaimer distinguishing it from `PARALLEL_EXECUTION_MANDATE_VIOLATION`. Cross-referenced from `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4.
3. `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 and Session-Crash Resume step 4 all require the structured lane-availability precondition before spawn; all name `SPAWN_LANE_UNAVAILABLE` as the HALT path; all reject inline execution as a fallback.
4. `orchestrator.md` Mandatory Skill Delegation explicitly states the no-silent-downgrade rule and references `SPAWN_LANE_UNAVAILABLE`. `delegation.md` Common Delegation Mistakes carries the matching new sixth row, and the existing fifth row's "Right" column is rewritten to the stable-phrase pattern.
5. `enforcement/normalize.ts` is unchanged in behavior; `Task` remains the internal canonical. A narrow three-fact block comment is added immediately above `function normalizeInvocation` at line 116 (verbatim per Workstream D). The top-of-file block at lines 1-10 is preserved unchanged.
6. `framework-overview.md` hosts the future-rename coordination procedure in `Branch 2 — The Execution Hierarchy`: the canonicalization map at `normalize.ts:117`, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the regression test at `test-normalize-agent-canonicalization.ts` form a coordinated triple that must update together on any future Anthropic rename.
7. `reference-index.md` rows whose purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale are updated in the same edit pass. Rows that the audit finds non-stale are unchanged.
8. `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` all pass against the post-edit tree.
9. **Workstream A.5 vs Workstream E `parallel.md` disambiguation (Round 1 Concession 2):** Workstream E's "untouched" clause means the `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path, the parallel-cohort enforcement contract, and the multi-spawn cohort mechanism semantics are unchanged. The prose in `parallel.md` is edited per Workstream A.5's classification rule (terminology only). No override-token participation is added to either `SPAWN_LANE_UNAVAILABLE` or `PARALLEL_EXECUTION_MANDATE_VIOLATION`; the existing `SPAWN OVERRIDE: NO PROCEED` retains its existing scope as defined in `invoke-contract.md` Step 4 and the Override Options table without extension or reference inside the new HALT entry.
10. The secondary spawn-lane surfaces enumerated in `## Implementation Scope` (nine additional files) have all spawn-tool `Task` mentions rewritten to the canonical-spawn-lane stable-phrase pattern per Workstream A.5's classification rule. Out-of-scope mentions (categories 4 and 5) are preserved unchanged.
11. A post-implementation `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` returns only mentions that match the classification rule's keep categories (worker-instance with nearby canonical-lane context, dual-named pair, non-spawn concept, or framework-internal enforcement-lane literal). No standalone spawn-tool `Task` reference remains in prose without canonical-spawn-lane context.

## Done Means

The implementation phase is done when:
1. Every checklist item in Workstreams A, A.5, B, C, D, E, the Pre-implementation housekeeping section, and the Regression Checklist is checked.
2. The regression set passes against the post-edit tree.
3. All eleven Acceptance Criteria above hold.
4. `check-issue` confirms no review-phase repair items remain.

## Addendum Log

- 2026-05-25: Codex contract re-check authored by Codex (Checker LLM: Codex (GPT-5)). Independently verified the repaired `SPAWN_LANE_UNAVAILABLE` section in `.claude/workflow/orchestrator/halt.md`: no `SPAWN OVERRIDE: NO PROCEED` reference remains inside the new HALT entry, the exactly three recovery options remain intact, and the generic no-override-token disclaimer is preserved without naming existing override tokens. Confirmed `SPAWN OVERRIDE: NO PROCEED` remains outside the new HALT entry in the owned authority surfaces inspected this pass (`invoke-contract.md` Step 4, `invoke-contract.md` Override Options table, and `mini-blueprint-plan.md` authority-source list), and `SPAWN OVERRIDE: SUBSTITUTE_LANE` is absent from `.claude/`. Ran `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` (4/4), `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11), `git --no-pager diff --check`, and the post-edit `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/`; no findings remain. Issue state remains `D-merge-spawn-lane-mandate`.
- 2026-05-25: Claude (Tamdoma checker; Opus 4.7) ran the Tamdoma `check-issue` re-check against Codex's repaired implementation. Independently confirmed the AC 9 fix in `.claude/workflow/orchestrator/halt.md`'s `## SPAWN_LANE_UNAVAILABLE` recovery protocol: the offending `SPAWN OVERRIDE: NO PROCEED` reference is removed; the generic disclaimer at line 228 now reads "No override token participates in this recovery protocol. Do not create or use any substitute-lane spawn override token."; the three recovery options (restore the lane / restart the walk / update `normalize.ts` plus prose canonical and regression test) remain intact at lines 223-226. Verified `SPAWN OVERRIDE: NO PROCEED` retains its scope in `.claude/workflow/orchestrator/invoke-contract.md:75` (token definition) and `:125` (Override Options table) and in `.claude/workflow/orchestrator/mini-blueprint-plan.md:43` (authority-source list) — all outside the new HALT entry. `SUBSTITUTE_LANE` is absent from `.claude/`. Ran the full regression set against the post-fix tree: `bun run hooks:typecheck` (no diagnostics), `bun run hooks:verify` (32 fixture tests passed + context-loading scan + mojibake scan + image-prop-wiring all passed), `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` (4/4 passed), `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11 passed including case (i) for `Agent`→`Task` canonicalization). Post-edit `\bTask\b` grep across `.claude/docs/` (6 mentions across 4 files) and `.claude/workflow/` (49 mentions across 18 files): every remaining mention classified into keep categories 2-5 per AC 11. All eleven Acceptance Criteria hold; six-item Regression Checklist green; no further findings. Advancing issue state `C-ready-spawn-lane-mandate/` → `D-merge-spawn-lane-mandate/` in both the main checkout and the active worktree per the Issue State Sync Rule.
- 2026-05-25: Codex mandatory QA reviewer pass verified the `SPAWN OVERRIDE: NO PROCEED` reference is absent from `halt.md`, the three `SPAWN_LANE_UNAVAILABLE` recovery options remain intact, `invoke-contract.md` still owns the token at Step 4 and the Override Options table, `SPAWN OVERRIDE: SUBSTITUTE_LANE` is absent from `.claude`, and `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` (4/4), and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11) passed.
- 2026-05-25: Codex implementation pass marked the review addendum repair complete and advanced the issue state to `C-ready-spawn-lane-mandate` for independent check.
- 2026-05-25: Claude (Tamdoma checker; Opus 4.7) independently ran the Tamdoma `check-issue` contract review against Codex's implementation. Independently inspected every diff in the 17-file edit set against the per-workstream checklist, the eleven Acceptance Criteria, the six-item Regression Checklist, and the `## Rollout Notes` verbatim text blocks. Ran `bun run hooks:typecheck` (no diagnostics), `bun run hooks:verify` (32 fixture tests, all passing scans), `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` (4/4 passed), and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` (11/11 passed including case (i) for `Agent`→`Task` canonicalization). Executed the post-edit `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/`; every remaining mention classified into keep categories 2-5. Concurring contract finding: independently confirmed the Codex contract review finding above — `.claude/workflow/orchestrator/halt.md` lines ~228-230 inside the new `## SPAWN_LANE_UNAVAILABLE` section read "Do not create a substitute-lane spawn override token, and do not extend `SPAWN OVERRIDE: NO PROCEED` beyond its existing user-authority scope in [invoke-contract.md](./invoke-contract.md)." That sentence references `SPAWN OVERRIDE: NO PROCEED` inside the new HALT entry, which Acceptance Criterion 9 forbids ("the existing `SPAWN OVERRIDE: NO PROCEED` retains its existing scope as defined in `invoke-contract.md` Step 4 and the Override Options table without extension or reference inside the new HALT entry"). All other reviewed surfaces match the plan and no further findings identified. Issue stays at `C-fix-spawn-lane-mandate/` pending the one-line repair.
- 2026-05-25: Codex contract review authored by Codex (Checker LLM: Codex (GPT-5)). Routed issue to `C-fix-spawn-lane-mandate` because `halt.md`'s `SPAWN_LANE_UNAVAILABLE` section names `SPAWN OVERRIDE: NO PROCEED` despite Acceptance Criterion 9 requiring no reference inside the new HALT entry; other reviewed implementation surfaces matched the plan.
- 2026-05-25: Codex repaired the QA review addendum items: added `## Framework Anchors` and `## Doc/Code Tensions`, added explicit `SPAWN_LANE_UNAVAILABLE` call-site links and the `halt.md` call-site list, restored the preserved native-`Skill` prohibition sentence, corrected `craftsmanship.md` classification capture, and refreshed issue-root sync wording to the current `I-ready` state.
- 2026-05-25: Codex QA review addendum authored by Codex (Checker LLM: Codex (GPT-5)). Verified clean hook/typecheck/test results and remaining `Task` categories, but left repair items for missing implementation-plan grounding sections, incomplete `SPAWN_LANE_UNAVAILABLE` cross-references, native-`Skill` prohibition drift, and Workstream A.5 classification capture drift. Issue root left at `I-ready-spawn-lane-mandate/` per this QA-pass scope.

- 2026-05-25: Implementation plan scaffolded with inherited intent snapshot and constraint mirror from planning brief. Execution scope, deliverables, ordered steps, risks, and rollout notes pending planning synthesis approval.
- 2026-05-25: Implementation synthesis pass rewrote this brief from the scaffold-with-placeholders shape into a fully populated execution brief. Inputs: synthesized `planning/plan.md`; `implementation/claude.md` (substantive independent position + Round 1 `## Rebuttal Addendum` + Round 2 `### Rebuttal Of Codex's Rebuttal Addendum`); `implementation/codex.md` (substantive independent position + Round 1 `## Rebuttal Addendum` + Round 2 pre-emptive `### Rebuttal Of Claude's Rebuttal`). Merged direction lands six concessions plus four holds plus one procedural-preference acknowledgement. **Concessions (1-2 from Round 1, 3-6 from Round 2)**: (1) implementation-plan sync is this synthesis pass's deliverable, not Workstream 0 of execution; (2) Workstream A.5 vs Workstream E `parallel.md` disambiguation is now explicit in Acceptance Criterion 9 ("untouched" means behavior/code-path preservation, not prose immutability); (3) `halt.md` adopts the additive default (compact taxonomy note plus a parallel first-class `SPAWN_LANE_UNAVAILABLE` section; existing `MISSING_INPUT` content unmoved) per the Complexity Posture's "do not invent a new halt-doc layout" rule; (4) atomicity invariant is the verified post-edit worktree-state property (commit topology is implementer discretion); (5) Workstream A.5 per-mention classification capture lives in this implementation-plan checklist itself (no temporary artifact); (6) main-checkout rename display is cosmetic per the Duplicate-State Guard's filesystem-plus-index trust rule (no restaging precondition). **Holds (2, 3, 7 bilateral; 5 synthesis-time merge)**: Hold 2 `normalize.ts` three-fact comment immediately above `function normalizeInvocation` at line 116; Hold 3 `framework-overview.md` rename-coordination paragraph in `Branch 2 — The Execution Hierarchy`; Hold 5 before/after `test-normalize-agent-canonicalization.ts` discipline around the `normalize.ts` edit; Hold 7 `delegation.md` row 5 rewritten alongside the new row 6 addition. **Procedural preference**: internal sub-ordering of the atomic edit pass is implementer discretion (both Codex's reader-natural order and Claude's editor-natural order produce identical final state). No real decision fork remains. Brief is ready for operator approval to advance the issue root from `I-synth-spawn-lane-mandate/` to `I-ready-spawn-lane-mandate/`.

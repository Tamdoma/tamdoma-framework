# 01 Skill Shape Contract

## Inherited Intent Snapshot

**Requested change:** Publish the framework-wide skill-shape contract — the durable rules that govern `SKILL.md`, `subroutines/[partition]/[name].md`, `handoff.subroutines` field semantics, and blueprint-phase target encoding — as one canonical document with frozen citation anchors that issues 02–08 cite verbatim.

**Execution outcome sought:** One file at `/.claude/workflow/skill-shape-contract.md` plus thin pointer notes in three sibling orchestrator-family docs plus a docs-only schema-vocabulary update with explicit legacy compatibility, plus a workspace-blueprint audit-and-safe-conversion sweep. Hook code, runtime validation, scanner work, generator changes, template edits, and per-skill migrations are explicitly out of scope (issues 02, 03, 04, 05–08 own those).

**Why this implementation matters now:** Every later issue depends on one stable vocabulary and one set of frozen anchor IDs. Without this contract publishing first, issues 02 (generators), 03 (runtime validation), 04 (scanner), and 05–08 (skill migrations) would each re-derive incompatible phrasings of the same rules and the framework would drift.

**Constraints and exclusions:**

- Do not migrate any skill (issues 05–08).
- Do not change hook behavior (issue 03). This includes `library-injection.ts`, `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests.
- Do not add scanner enforcement or set line-count thresholds (issue 04).
- Do not edit `meta-create-skill/SKILL.md` or `_template/SKILL.md` (issue 02).
- Do not redefine the handoff schema's existing semantics; *additive expansion* of the optional handoff field from singular `subroutine` (scalar) to plural `subroutines` (ordered array, 0..N) is permitted as a docs-only edit in `handoff-schema.md` and `invoke-contract.md`, with an explicit `Compatibility` subsection noting that the schema continues to accept the legacy singular field until issue 03 deprecates it.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Under the converged scope, this is documentation publication plus thin pointer edits — no new code paths, no parallel runtime behavior.

**Execution trigger:** Approved synthesis advances the issue from `I-synth` to `I-ready`. Execute before meta-skill enforcement (02), runtime validation (03), scanner enforcement (04), or individual skill migrations (05).

## Implementation Scope

- Add one canonical contract document at `/.claude/workflow/skill-shape-contract.md` containing all 13 merged planning decisions, the field-shape relationship table, the three-layer leaf-executor defense framing, the Claude Code reconciliation paragraph, and the registry of 14 frozen anchor IDs.
- Update `handoff-schema.md` and `invoke-contract.md` (docs-only) to describe plural `subroutines` (ordered array, 0..N) as the contract target, each with an explicit `Compatibility` subsection noting that the singular `subroutine` field remains accepted until issue 03 deprecates it.
- Add cross-link pointer notes from `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`, and `reference-index.md`.
- Audit `.claude/workspaces/*/blueprints/**` for singular `subroutine:` usage; mechanically convert to single-entry plural `subroutines: [<partition>/<name>]` where unambiguous; flag-and-leave the rest for downstream issues.
- Conditional informational-doc cleanup of `creating-components.md` and `framework-overview.md` if grep finds singular-`subroutine` examples or contract-contradicting prose.
- Update the umbrella tracker README's Global Guardrails rows to point at the published contract path with frozen anchors.

## Non-Goals

- No skill is migrated in this issue.
- No hook code is touched. The library-injection rule, schema validator, context embedder, shared-promotion logic, and hook tests all continue to read singular `handoff.subroutine` until issue 03 migrates them.
- No scanner is built and no line-count threshold is set.
- `meta-create-skill` and `_template/SKILL.md` are untouched.
- The handoff schema's existing semantics are not redefined — the docs-only field-vocabulary update is additive with explicit legacy compatibility.

## Target Surfaces

**Created:**

- `/.claude/workflow/skill-shape-contract.md` (canonical contract).

**Edited (active prose):**

- `/.claude/workflow/orchestrator.md` (one-row pointer in Reference Files block).
- `/.claude/workflow/orchestrator/invoke-contract.md` (vocabulary update + Compatibility subsection + one-line pointer).
- `/.claude/workflow/orchestrator/handoff-schema.md` (vocabulary update + Compatibility subsection + one-line pointer).
- `/.claude/docs/reference-index.md` (one row for the new contract).
- `.claude/workspaces/*/blueprints/**` (audit + safe single-entry conversions; residual flag-and-leave).
- `/issues/skill-shape-migration/README.md` (Global Guardrails pointer flips + state-prefix advance + done-evidence update).

**Conditional (only if grep finds singular-`subroutine` or contract-contradicting prose):**

- `/.claude/docs/creating-components.md`.
- `/.claude/docs/framework-overview.md`.

**Explicitly NOT touched (deferred to other issues):**

- `meta-create-skill/SKILL.md` (issue 02).
- `_template/SKILL.md` (issue 02).
- Any `.claude/hooks/**` file including `library-injection.ts`, `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, hook tests (issue 03).
- Any scanner script (issue 04).
- Any specific skill's `SKILL.md` body or `subroutines/` folder (issues 05–08).
- `/.claude/skills/_shared/conventions/skill-shape.md` (deferred to evidence-driven discoverability judgment; not an acceptance criterion).

## Contract To Encode

The contract document at `/.claude/workflow/skill-shape-contract.md` has six normative sections.

### Section 1 — Purpose & Scope

One paragraph defining what the contract governs (SKILL.md ownership, subroutines/ ownership, handoff `subroutines` field semantics, blueprint phase encoding) and what it does not (skill migrations, hook validation, scanner thresholds, generator/template changes).

### Section 2 — `SKILL.md` Ownership (`#skill-md-allowed-content`)

Principle-based, not heading-list-based:

- `SKILL.md` content is "universal within this skill" — applies regardless of which subroutine (if any) is selected. Skill-wide invariants (e.g., a render-coverage rule that holds for every subroutine) belong here.
- `SKILL.md` MUST NOT contain per-target phase walkthroughs — procedure that only applies when one specific subroutine is selected. That procedure moves to `subroutines/[partition]/[name].md`. Obligations are *relocated*, never deleted.
- Partitioned skills MUST include a `## Subroutines` catalog with enough metadata for local planning: id, purpose, use when, key inputs/outputs when helpful, and whether the entry can participate in multi-subroutine local plans.
- `SKILL.md` MUST include a `Local Planning` instruction block stating that when `handoff.subroutines` is omitted/empty (regardless of mode or origin), look for the best advertised subroutine or ordered set of advertised subroutines first; use the whole-skill/default path when the broad path is the better fit; HALT with `NEEDS_CLARIFICATION` when no safe plan exists or required inputs are missing.
- `SKILL.md` MUST include a logging requirement: record the chosen plan (the ordered list and rationale) in the execution log.

This section also reproduces the Claude Code reconciliation paragraph: Tamdoma adopts Claude Code's overview-and-navigate `SKILL.md` shape and adds Tamdoma-specific obligations on top (Task envelope, handoff validation, library injection, log verification). The recommended <500-line guideline is a pressure signal owned by issue 04 as a scanner threshold, not a functional limit; obligations are relocated, never deleted to satisfy a line budget.

### Section 3 — `subroutines/[partition]/[name].md` Ownership (`#subroutine-as-execution-procedure`, `#skill-md-as-local-entrypoint`)

- One specific procedure per file for one specific work target.
- Subroutine ID structural rule (NORMATIVE): exactly two segments, `<partition>/<name>`, kebab-case, matching the on-disk path `subroutines/<partition>/<name>.md`. The dispatcher's load instruction depends on this shape.
- Recognized partitions (INFORMATIVE): `phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, `conventions`. Adding a new partition is a `_shared/subroutines/README.md` edit, not a contract amendment.
- Subroutines MAY include shared procedures by reading `_shared/subroutines/[partition]/[name].md`.
- Subroutines MUST NOT inspect `handoff.subroutines` to switch their own behavior. Subroutines never choose; SKILL.md is the only local entrypoint that may.
- Subroutines MUST NOT spawn another agent (the `Agent` tool — referred to as `Task` in this framework's runbooks for historical reasons; the underlying mechanism is the same) against another skill.
- Subroutines MUST NOT dispatch to a sibling subroutine (chooser behavior).

This section carries the **three-layer defense for the leaf-executor rule**:

1. **Platform enforcement (Anthropic).** Skills declaring `context: fork` run as subagents, and the platform itself blocks subagents from spawning other subagents. Quoted: *"This prevents infinite nesting (subagents cannot spawn other subagents)"* (https://code.claude.com/docs/en/sub-agents.md). The `Agent` tool is mechanically unavailable inside a forked skill context regardless of what `allowed-tools` declares.
2. **Framework permission posture.** Every framework skill today omits `Agent` (and `Task`) from its `allowed-tools` and sets `disable-model-invocation: true`. The latter additionally prevents auto-invocation by relevance, suppresses the skill description from session-start context, and prevents the skill from being preloaded into subagents (https://code.claude.com/docs/en/skills.md).
3. **This contract.** Even if a future Anthropic platform change relaxed (1), or a future skill author altered (2), this contract makes the leaf-executor rule durable. The rationale: state/audit visibility, recursion bounds, PROCEED authority gating, blueprint phase governance, and domain-routing all assume single-level delegation.

A short note: `Agent` is the underlying tool name and `Task` is the historical runbook name. Deeper naming alignment is a follow-up issue if the user wants it.

### Section 4 — External-Control Boundary and Dispatch Contract

Encodes all 13 merged decisions, anchored by frozen IDs.

#### Mode-independent dispatch (`#mode-independent-dispatch`, `#explicit-target-execution`, `#omitted-target-local-planning`)

The discriminator for SKILL.md dispatch behavior is the **presence/non-emptiness of `handoff.subroutines`**, not `handoff.mode`.

- **`handoff.subroutines` non-empty (N ≥ 1) → MANDATORY exact ordered execution.** SKILL.md MUST dispatch to each listed `<partition>/<name>` subroutine, in array order, inline within the single skill invocation. No substitution, no reorder, no skip, no whole-skill fallback. The controller (blueprint phase or orchestrator) made the choice; the skill obeys exactly.
- **`handoff.subroutines` omitted or empty → DELEGATED choice.** SKILL.md is authorized to choose: bounded local planning over its own advertised catalog (one or more subroutines, in an order it chooses), fall through to whole-skill/default when no subroutine improves the fit, or HALT for clarification when no safe plan exists.

This rule applies identically across every handoff origin:

- Blueprint Mode, first spawn of a phase that lists `subroutines:` → mandatory exact ordered execution.
- Blueprint Mode, first spawn of a phase that does NOT list `subroutines:` → delegated.
- Blueprint Mode, follow-up orchestrator dispatch inside an active phase → delegated unless the orchestrator explicitly added entries.
- Direct Mode + explicit target → mandatory exact ordered execution.
- Direct Mode + omitted target → delegated.

`handoff.mode` is still a first-class field. It governs orchestrator-side concerns — workspace resolution, deliverable-path selection, log path, downstream verification context, checkpoint policy — and SKILL.md MAY read it for those purposes. What SKILL.md MUST NOT do is branch its dispatch decision (mandatory vs. delegated) on the mode flag.

#### Direct Mode preservation (`#direct-mode-preservation`, `#whole-skill-fallback`)

Direct Mode preservation is a normative user-facing guarantee: a direct user request remains usable without the user knowing subroutine IDs. When `handoff.subroutines` is absent or empty, the skill must either choose a best-fit local plan from its own advertised subroutine catalog (one or more subroutines), run a documented whole-skill/default path when that is the better fit, or halt with `NEEDS_CLARIFICATION`/`INVALID_HANDOFF` when no safe plan exists. Removing the no-subroutine code path with no replacement is a contract violation.

#### Local planning bounding rules (`#local-subroutine-plan-rule`, `#local-plan-inline-execution`, `#one-shot-local-planning`)

- **Input surface.** SKILL.md uses `handoff.objective` plus the resolved `handoff.inputs.*` to drive local planning. The orchestrator MUST include `handoff.objective` whenever it omits `handoff.subroutines`, regardless of mode; without it, the skill HALTs with `NEEDS_CLARIFICATION`.
- **Inline execution.** A multi-subroutine plan — whether mandatory (carried by the handoff) or delegated (chosen locally) — executes inline within the single skill invocation. SKILL.md reads each `subroutines/[partition]/[name].md` file in order and runs it. SKILL.md MUST NOT spawn additional `Task`/`Agent` subagents to chain its own subroutines.
- **One-shot planning.** Local planning happens once at SKILL.md entry, before any subroutine runs. A subroutine that executes during a local plan does NOT trigger another local-planning pass. This prevents recursion loops.

#### Intent vs. execution surface (`#intent-vs-execution-surface`)

Intent comes from a blueprint phase (Blueprint Mode) or a user request (Direct Mode); the handoff JSON encodes that intent into one execution surface; the skill executes against the handoff and never re-decides at runtime when `handoff.subroutines` is non-empty.

#### Blueprint phase target encoding (`#blueprint-phase-target-encoding`)

When a blueprint phase enumerates `subroutines:` (ordered array, 0..N), the orchestrator MUST carry that array verbatim into the spawned handoff. The skill receives the same ordered list; it does not compress, split, or filter. A blueprint phase MAY omit `subroutines:` to delegate selection to SKILL.md.

#### Field-shape relationship table (planning decision 8)

Reproduced verbatim because issues 02, 03, and 04 cite it:

| Surface | Field | Cardinality | Authority |
|---|---|---|---|
| Blueprint phase | `subroutines:` (plural ordered array) | 0..N | Author-time exact target list, ordered. When non-empty, the orchestrator MUST carry the array verbatim into the first spawn handoff for that phase (no substitution, no reorder). When omitted/empty, the phase has not pre-selected subroutines and the first spawn handoff carries no entries. |
| Handoff JSON | `subroutines:` (plural ordered array) | 0..N | Non-empty = mandatory exact ordered execution. Omitted/empty = delegated to SKILL.md (may local-plan one or more subroutines, fall through to whole-skill, or HALT). The same rule applies to first-spawn-of-Blueprint-phase handoffs, follow-up dispatches inside an active Blueprint phase, and Direct Mode handoffs. |
| SKILL.md | `## Subroutines` catalog | 0..N | Full advertised catalog; the local-planning candidate set when the handoff delegates. |

#### Plural-on-handoff field (`#plural-subroutines-field`)

The field name on every surface that carries selected procedures is plural: `subroutines`. Order semantics: array order = execution order; SKILL.md MUST NOT reorder, skip, or substitute. The abstract noun `subroutine` refers to one specific procedure at a `<partition>/<name>` path; the field name is always plural.

### Section 5 — What This Contract Does NOT Govern

Explicit deferrals naming each downstream issue:

- Skill migrations (issues 05–08).
- Hook validation, schema validation, context embedding, shared promotion, and hook tests (issue 03).
- Scanner thresholds and line-count enforcement (issue 04).
- Generator and template changes — `meta-create-skill/SKILL.md`, `_template/SKILL.md`, blueprint generators (issue 02).
- The handoff schema's existing semantics. This contract describes the field shape; the schema definition itself lives in `handoff-schema.md`.

### Section 6 — Citation Anchors (Frozen Registry)

The contract owns 14 frozen anchor IDs. Anchor renames are contract amendments with addendum-log entries. The 14 anchors:

- `#skill-md-allowed-content`
- `#subroutine-as-execution-procedure`
- `#direct-mode-preservation`
- `#whole-skill-fallback`
- `#explicit-target-execution`
- `#omitted-target-local-planning`
- `#blueprint-phase-target-encoding`
- `#intent-vs-execution-surface`
- `#local-subroutine-plan-rule`
- `#skill-md-as-local-entrypoint`
- `#local-plan-inline-execution`
- `#one-shot-local-planning`
- `#mode-independent-dispatch`
- `#plural-subroutines-field`

Final-pass verification: every frozen anchor ID maps to a real heading slug or explicit named anchor in the published doc.

## Compatibility Posture

This issue publishes the contract using plural `handoff.subroutines` vocabulary, but does NOT migrate runtime code or tests. Singular `handoff.subroutine` (scalar) remains the live runtime field until issue 03 deprecates it.

```text
Issue 01 (this issue):
  publish plural `handoff.subroutines` as the canonical contract target
  update schema docs and invoke contract docs to describe plural shape
  add explicit `Compatibility` subsection in each docs surface
  audit blueprints; convert safe single-entry cases; flag-and-leave residuals
  do not touch hook code

Issue 03:
  migrate validate-handoff-schema.ts, library-injection.ts,
    context-embed.ts, shared-promotion.ts, hook tests
  define deprecation policy for singular `handoff.subroutine`:
    accept-with-warning during 03's transition window,
    removed by end of 03
```

The `Compatibility` subsections published in `handoff-schema.md` and `invoke-contract.md` carry exact wording that names `handoff.subroutine` (singular) as a legacy surface bounded by issue 03's deprecation timeline.

## Workstreams

### Pre-flight

- [ ] Confirm both consultant files at `I-synth-01-skill-shape-contract/implementation/{claude.md,codex.md}` carry substantive independent positions plus substantive rebuttal addendums, plus Claude's second rebuttal addendum (rebuttal-of-rebuttal).
- [ ] Inventory existing blueprints with `rg -n "^\s*subroutine:" --type md .claude/workspaces` and `rg -n "subroutine:" --type yaml .claude/workspaces`. Record the file/line list as a pre-condition checklist artifact.
- [ ] Grep `creating-components.md` and `framework-overview.md` for singular-`subroutine` examples; record the result for the Workstream E conditional decision.

### Workstream A — canonical contract document

- [x] Add `/.claude/workflow/skill-shape-contract.md` with the six normative sections defined above.
- [x] Encode all 13 merged planning decisions in section 4, anchored to the 14 frozen IDs.
- [x] Reproduce the field-shape relationship table from planning decision 8 verbatim.
- [x] Include the three-layer defense framing for the leaf-executor rule with citations to `https://code.claude.com/docs/en/sub-agents.md` and `https://code.claude.com/docs/en/skills.md`.
- [x] Include the Claude Code reconciliation paragraph in section 2.
- [x] Note the `Agent` vs `Task` naming gap as a non-blocking observation in section 3.
- [x] Final grep verifying every one of the 14 frozen anchor IDs maps to a real heading slug or explicit named anchor in the doc.

### Workstream B — handoff schema and invoke contract docs (docs-only)

- [x] Update `/.claude/workflow/orchestrator/handoff-schema.md`: describe `subroutines` (plural ordered array, 0..N) as the contract field. Spell out non-empty = mandatory exact ordered execution; omitted/empty = delegated to SKILL.md per `skill-shape-contract.md#mode-independent-dispatch`.
- [x] Add a `Compatibility` subsection in `handoff-schema.md`: explicitly state that the schema continues to accept the legacy singular `subroutine` field until issue 03 deprecates it; reference the issue-03 migration scope.
- [x] Update `/.claude/workflow/orchestrator/invoke-contract.md`: document `--subroutines <partition/name>[,<partition/name>...]` as the canonical resolver flag with the plural-array shape.
- [x] Add a `Compatibility` subsection in `invoke-contract.md`: explicitly state that `--subroutine` (singular) remains accepted until issue 03 migrates the resolver.
- [x] **Do NOT touch:** `library-injection.ts`, `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, hook tests. All deferred to issue 03.

### Workstream C — pointer notes

- [x] Add one row to `/.claude/workflow/orchestrator.md` Reference Files block: `skill-shape-contract.md — durable shape contract for SKILL.md, subroutines, and handoff.subroutines semantics.`
- [x] Add one-line pointer note in `/.claude/workflow/orchestrator/invoke-contract.md` near the `subroutines` parameter: `subroutine-selection rules: see skill-shape-contract.md#explicit-target-execution and #mode-independent-dispatch.`
- [x] Add one-line pointer note in `/.claude/workflow/orchestrator/handoff-schema.md` near the `subroutines` field: `field semantic contract: see skill-shape-contract.md#blueprint-phase-target-encoding (blueprint side) and #explicit-target-execution / #omitted-target-local-planning (handoff side).`

### Workstream D — blueprint audit and safe conversions

- [x] Run `rg -n "^\s*subroutine:" --type md .claude/workspaces`.
- [x] Run `rg -n "subroutine:" --type yaml .claude/workspaces`.
- [x] Inspect each hit individually.
- [x] Convert singular `subroutine: <partition>/<name>` to single-entry plural `subroutines: [<partition>/<name>]` where the substitution is unambiguous and semantics-preserving (single-entry array = old singular value).
- [x] For multi-subroutine phases already using plural arrays, no change.
- [x] For singular usages that interact with other contract violations (skill not yet migrated, partition rename pending, etc.), flag-and-leave; defer to the relevant 05–08 issue. Record each flag-and-leave residual in this issue's verification log so reviewers can confirm it was a deliberate decision.

### Workstream E — informational doc updates (conditional)

- [x] If pre-flight grep found singular-`subroutine` examples in `/.claude/docs/creating-components.md`, replace with plural-array examples.
- [x] If pre-flight grep found singular-`subroutine` examples in `/.claude/docs/framework-overview.md`, replace with plural-array examples.
- [x] Update `/.claude/docs/reference-index.md` to add a row for `skill-shape-contract.md`. (Unconditional — this row is a documented planning deliverable.)

### Workstream F — tracker and follow-on

- [x] Update `/issues/skill-shape-migration/README.md` Global Guardrails rows: every pointer that currently resolves to `I-synth-01-skill-shape-contract/planning/plan.md` (or any prior `I-draft`/`P-synth` form) flips to `/.claude/workflow/skill-shape-contract.md` with the appropriate anchor where the row corresponds to a frozen anchor.
- [x] Update issue 01 row's `state-prefix` and `done-evidence` per the lifecycle (`I-ready` during execution → `C-ready` after execution → `D-merge` after checking).
- [x] Sibling issues 02–08 already received the contract-reversal addendum entries during the planning propagation pass.
- [x] Add a one-line follow-on entry to issue 03's `planning/plan.md` Addendum Log: "After issue 01's contract publishes, this issue inherits the deprecation of singular `handoff.subroutine` (migration of `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests; accept-with-warning during transition; removal by end of 03). The Compatibility subsections published in `handoff-schema.md` and `invoke-contract.md` are the canonical legacy surfaces to migrate."

### Workstream G — verification

- [x] **No-contradictory-active-guidance check:** `rg -n "handoff\.subroutine[^s]" .claude/workflow .claude/docs .claude/workspaces` returns hits ONLY in:
  - the `Compatibility` subsections of `handoff-schema.md` and `invoke-contract.md` (intentional legacy declarations),
  - addendum log entries (intentional historical records),
  - blueprint files explicitly recorded as flag-and-leave per Workstream D's residual policy.
  Singular wording in any other active-prose context is a defect.
- [x] **Anchor-presence check:** for each of the 14 frozen anchor IDs, grep verifies the anchor exists as a heading slug or explicit named anchor in `/.claude/workflow/skill-shape-contract.md`.
- [x] **Workspace blueprint partial-migration check:** `rg -n "^\s*subroutine:" .claude/workspaces` lists only the explicitly recorded flag-and-leave residuals from Workstream D — no unrecorded surprises.
- [x] **Compatibility subsection presence check:** `handoff-schema.md` and `invoke-contract.md` each contain a labeled `Compatibility` subsection that names singular `handoff.subroutine` as a legacy surface bounded by issue 03's deprecation.
- [ ] `bun run hooks:verify` passes (no hook code is changed in this issue, so the verification should be a no-op pass; failure indicates accidental hook touch).
- [x] `bun run contracts:verify` passes (schema-adjacent docs are touched but not the schema itself; failure indicates accidental schema touch).
- [x] Direct Mode smoke walkthrough recorded in execution log: a hypothetical handoff with omitted/empty `subroutines` reaches SKILL.md, which either local-plans from its catalog or runs the whole-skill/default path; the contract text must explain this clearly enough that a reviewer can trace the path.
- [x] Blueprint Mode smoke walkthrough recorded in execution log: a hypothetical phase with non-empty `subroutines: [phases/page-assembly]` produces a handoff carrying that array verbatim; the spawned skill executes that one entry; the contract text must explain this clearly enough that a reviewer can trace the path.

### Out-of-scope verification (must remain untouched)

- [x] `meta-create-skill/SKILL.md` — owned by 02.
- [x] `_template/SKILL.md` — owned by 02.
- [x] Any `.claude/hooks/**` file — owned by 03.
- [x] Any scanner script — owned by 04.
- [x] Any specific skill's `SKILL.md` body or `subroutines/` folder — owned by 05–08.
- [x] `/.claude/skills/_shared/conventions/skill-shape.md` — not in scope, not in acceptance criteria.

## Risks

1. **Stale execution prevented by pre-flight regression.** This brief was the staleness risk. The synthesis pass rewrote the Direct Mode Requirements, Blueprint Mode Requirements, and Contract To Encode sections that previously contradicted the planning synthesis. Risk now resolved at brief level.

2. **Compatibility subsections drift.** If the Compatibility subsections in `handoff-schema.md` and `invoke-contract.md` are written too vaguely, issue 03 won't have a clear deletion target. **Mitigation:** each Compatibility subsection names the exact legacy surface (`handoff.subroutine` singular field, `--subroutine` flag), names issue 03 by ID as the deprecating owner, and links to issue 03's `planning/plan.md`.

3. **Anchor IDs declared but not actually placed in the doc.** Issues 02–08 will cite anchors like `#mode-independent-dispatch` and `#explicit-target-execution`. If those anchors exist in the planning decisions list but the contract doc doesn't actually emit a real heading slug or named anchor, every cross-link rots silently. **Mitigation:** Workstream A's final grep, plus Workstream G's anchor-presence check.

4. **Blueprint audit misses YAML-encoded blueprints.** Some blueprints may live as YAML or as embedded code blocks in markdown. A naive `rg "subroutine:"` may miss them or hit them too liberally. **Mitigation:** Workstream D runs two passes (yaml type and md type with explicit indentation match) and inspects each hit individually.

5. **Issue 03 follow-on entry lost.** The Workstream F follow-on for issue 03's planning brief is the synthesis-level handoff that links 01 and 03 cleanly. If this entry is forgotten, issue 03's next consult-issue pass won't pick up the deprecation obligation automatically. **Mitigation:** Workstream F treats the follow-on entry as a checked deliverable, not a footnote.

6. **Workstream E false negatives.** If `creating-components.md` or `framework-overview.md` use indirect phrasing for singular subroutines (e.g., "the optional subroutine field" without saying `handoff.subroutine` literally), the grep may miss them. **Mitigation:** a manual visual scan of both files is acceptable in addition to grep when the grep returns clean.

## Acceptance Criteria

- [x] `/.claude/workflow/skill-shape-contract.md` exists with all six sections and all 14 frozen anchor IDs present as real heading slugs or named anchors.
- [x] `handoff-schema.md` and `invoke-contract.md` each describe plural `subroutines` (ordered array, 0..N) as the contract field/flag, each with a labeled `Compatibility` subsection naming the singular legacy surface and issue 03 as the deprecating owner.
- [x] `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md` each carry one-line pointer notes to the contract.
- [x] `reference-index.md` carries a row for `skill-shape-contract.md`.
- [x] Workspace blueprints have been audited; safe single-entry conversions applied; residual flag-and-leave items explicitly recorded.
- [x] Conditional informational-doc cleanups completed if pre-flight grep found contradictions; left untouched if not.
- [x] No `.claude/hooks/**` file is touched.
- [x] No `_template/SKILL.md` or `meta-create-skill/SKILL.md` content is touched.
- [x] Tracker README Global Guardrails rows reference the contract path with frozen anchors.
- [x] Issue 03's `planning/plan.md` Addendum Log carries the deprecation follow-on entry.
- [ ] All Workstream G verification checks pass.

## Review Addendum

- Last review date: 2026-04-26
- Checked by agent: Codex
- Checker LLM: Codex
- Addendum authored by: Codex
- Issue state: D-merge-01-skill-shape-contract
- Summary: Codex re-check confirms the C-fix repair landed correctly. The resolver runbooks use the live singular `--subroutine` command, plural resolver CLI/runtime output is deferred to issue 03, and `bun run contracts:verify` passes. The known `bun run hooks:verify` line-ending-only snapshot failure remains untouched and out of scope for issue 01.

### Fix Checklist

- [x] Do not document `--subroutines` as a live resolver CLI input before issue 03 migrates the resolver.
  - [x] Update `/.claude/workflow/orchestrator/invoke-contract.md` Step 2 command (line 42) so the live flag is `--subroutine <partition/name>` (singular) or carry an inline legacy/live annotation directly on the command line; the Compatibility subsection alone is too far from the example for a copy-pasting operator to notice.
  - [x] Update `/.claude/workflow/orchestrator/handoff-drafting.md` Resolver Command (line 11) to match the live resolver and add a Compatibility subsection mirroring `invoke-contract.md`'s framing (this file currently has no compatibility annotation at all).
  - [x] Update `/.claude/workflow/orchestrator/input-resolution.md` Step 2 command (line 52) to match the live resolver and add a Compatibility/legacy annotation; the Subroutine Input Resolution section (lines 230-257) should also note that the live resolver accepts only one selected target today.
  - [x] Record the resolver smoke check evidence in this addendum (singular flag selects target; plural flag is silently ignored). Re-run after the fix to confirm no doc instructs operators to rely on the non-live plural CLI flag.
- [x] Keep the prior implementation QA notes true after the fix.
  - [x] `bun run contracts:verify` passes (re-verified 2026-04-26: `contracts: ok`).
  - [x] The only accepted `handoff.subroutine` / `--subroutine` references in active docs are explicit compatibility/live-legacy statements pending issue 03.
  - [x] The known `bun run hooks:verify` line-ending-only snapshot failure remains documented if still present; do not edit hook tests or fixtures in this issue.

### Resolver Smoke Check Evidence (2026-04-26)

- `bun .claude/hooks/infrastructure/handoff-resolver.ts draft arch-create-ia --mode direct --subroutine prep/extract-unit-specs` → `draft_handoff` contains `"subroutine": "prep/extract-unit-specs"` and `inputs.subroutine` mirror. Live behavior: singular flag works.
- `bun .claude/hooks/infrastructure/handoff-resolver.ts draft arch-create-ia --mode direct --subroutines prep/extract-unit-specs` → `draft_handoff.inputs` is empty `{}`; no `subroutine`/`subroutines` field emitted. Live behavior: plural flag is silently ignored.
- `.claude/hooks/infrastructure/handoff-resolver.ts:525` reads only `values.subroutine` (singular). `.claude/hooks/validation/validate-handoff-schema.ts:80-93` validates only `handoff.subroutine` (singular) with `inputs.subroutine` mirror. Plural surface is not yet wired anywhere in the live runtime; issue 03 owns that migration.

### C-fix Verification Notes (2026-04-26)

- `invoke-contract.md`, `handoff-drafting.md`, and `input-resolution.md` now show `--subroutine <partition/name>` in live resolver command blocks.
- `invoke-contract.md`, `handoff-drafting.md`, and `input-resolution.md` each explicitly state that plural resolver CLI/runtime output is owned by issue 03.
- Re-ran resolver smoke checks after the doc repair:
  - `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-content --mode direct --subroutine batch/batch-writer` emits `draft_handoff.subroutine` plus `inputs.subroutine`.
  - `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-content --mode direct --subroutines batch/batch-writer` is silently ignored and emits no selected target, confirming the plural CLI must remain non-live documentation only.
  - `bun run contracts:verify` passes.

### Final Implementation Notes

- Direct Mode smoke walkthrough: a handoff with omitted or empty `subroutines` reaches `SKILL.md`; `SKILL.md` uses `handoff.objective` plus resolved inputs, chooses the best advertised subroutine plan when helpful, uses the whole-skill/default path when better, or halts with `NEEDS_CLARIFICATION`.
- Blueprint Mode smoke walkthrough: a blueprint phase with `subroutines: [phases/page-assembly]` causes the orchestrator to carry that ordered array verbatim into `handoff.subroutines`; the spawned skill executes that exact entry inline and does not reorder, skip, substitute, or fall back.
- `bun run hooks:verify` remains red because `test-library-injection.ts` snapshot equality fails for `write-content` and `dev-build-astro` on line endings only (`LF` actual vs `CRLF` fixture expectation). A follow-up QA pass confirmed normalized-LF comparison passes for both snapshots. Hook code, hook tests, and hook fixtures are out of scope for issue 01, so no hook files were edited.

## Done Means

The skill-shape contract publishes once, citation-stable, with 14 frozen anchors that issues 02–08 can cite verbatim. The handoff field vocabulary on the doc surface is plural `handoff.subroutines` (ordered array, 0..N) with explicit Compatibility subsections naming singular `handoff.subroutine` as the legacy surface bounded by issue 03's deprecation timeline. No hook code, no skill content, no scanner, no generator, and no template is touched in this issue. The runtime continues to read singular `handoff.subroutine` until issue 03 migrates it. Issue 03's planning brief inherits the deprecation obligation via a Workstream F follow-on entry.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- 2026-04-26: Codex / Codex check-issue re-check. C-fix resolver runbook wording repaired; no implementation findings remain. `bun run contracts:verify` passes. Issue advances to `D-merge` in both the worktree and the main checkout; known `hooks:verify` line-ending snapshot failure remains documented as out of scope.
- 2026-04-26: Claude / Claude Opus 4.7 check-issue re-check after Codex C-fix repair. All four Fix Checklist items independently re-verified: three resolver runbooks now use singular `--subroutine` with inline live-vs-contract annotations; smoke check confirms singular works and plural is ignored; `bun run contracts:verify` passes; the known `hooks:verify` LF/CRLF snapshot failure remains documented and untouched per the issue boundary. No new findings. Issue advances `C-fix → D-merge` in both the worktree and the main checkout, with the tracker README row updated in both.
- 2026-04-26: Claude / Claude Opus 4.7 check-issue re-check pass. Finding: the prior C-fix items remain unaddressed. `invoke-contract.md:42`, `handoff-drafting.md:11`, and `input-resolution.md:52` still advertise `--subroutines <partition/name>[,...]` as the live drafting command. Live resolver smoke check confirmed: singular `--subroutine` selects the target and writes `handoff.subroutine`; plural `--subroutines` is silently dropped (no error, no warning, just no field emitted). `bun run contracts:verify` still passes. State stays at `C-fix`. Repair scope limited to the three resolver runbooks plus a recorded smoke check; the contract document, handoff-schema compatibility section, blueprint sweep, anchor coverage, and tracker rows remain correct from the prior implementation pass.
- 2026-04-26: Codex C-fix implementation pass applied Claude's review. `invoke-contract.md`, `handoff-drafting.md`, and `input-resolution.md` now use the live singular `--subroutine` resolver command and explicitly defer plural resolver CLI/runtime output to issue 03. Resolver smoke checks reconfirm singular works and plural is ignored; `bun run contracts:verify` passes.
- 2026-04-26: Codex / Codex check-issue review. Finding: active resolver runbooks advertise `--subroutines` as a live command even though `.claude/hooks/infrastructure/handoff-resolver.ts` still consumes singular `--subroutine` and ignores `--subroutines`; issue 03 owns resolver migration. Issue moves to `C-fix`.
- 2026-04-25: Codex / GPT-5 Codex QA reviewer pass. Findings: contract field-shape table is not verbatim, `parallel.md` still has singular handoff JSON examples, and `bun run hooks:verify` remains failed in `test-library-injection.ts` snapshot equality while `bun run contracts:verify` passes.
- Created as the foundational contract issue for the skill-shape migration.
- 2026-04-25: Issue 01 planning synthesis reversed the singular-handoff decision and adopted plural-on-handoff. Implementation deliverables now include the additive expansion of the optional handoff field from singular `subroutine` (scalar) to plural `subroutines` (ordered array, 0..N), coordinated with `handoff-schema.md`, the resolver in `invoke-contract.md`, the library-injection rule, and any existing blueprints. The Codex implementation draft (`implementation/codex.md`) predates this reversal and will need re-evaluation in the implementation consult-issue pass. See `planning/plan.md` decision 8.
- 2026-04-25: Implementation synthesis pass merged Claude and Codex independent implementation positions plus one rebuttal round plus Claude's second rebuttal addendum (rebuttal-of-rebuttal at user's explicit request). Zero remaining decision forks. Key convergence: scope narrows to docs-only with explicit Compatibility shim — `library-injection.ts`, `validate-handoff-schema.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests are deferred to issue 03. Workspace blueprint sweep narrows to audit + safe single-entry conversions + flag-and-leave residuals. Verification rule reframed from "zero hits for `handoff.subroutine`" to "no contradictory active guidance" so the Compatibility subsections are recognized as deliverables rather than violations. `_shared/conventions/skill-shape.md` is not in acceptance criteria. The frozen anchor list is the planning brief's normative 13 plus Codex's `#plural-subroutines-field` for 14. Issue 03's planning brief inherits a deprecation follow-on entry as part of Workstream F. Pre-flight regression of stale Direct Mode Requirements, Blueprint Mode Requirements, and Contract To Encode sections has been applied directly in this synthesis rewrite. Issue root advances `I-synth → I-ready` with this synthesis approval.

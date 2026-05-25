# Planning Plan - merge-audit-remediation

## User Intent Snapshot

- Requested change: Rewrite the `tamdoma-merge-issue` variant skill text AND the base `merge-issue` skill text - in BOTH Claude's and Codex's global-skill copies (four files total) - so that the pre-merge reference-index audit and the inline index-maintenance step describe ONE coherent reference-index sync behavior across the merge-issue skill family. The variant-side defect (two contradictory remediation rules in `## Anchor Capture Format` vs `## Documentation and Index Maintenance`) and the base-side defect (`## Documentation and Index Maintenance` temporal-scoped strictly post-merge, unreachable from a variant's pre-merge audit step) are planned as one combined issue per operator decision in the planning grill.
- Outcome sought: A literal top-to-bottom reader of either skill text reaches the same remediation choice on the same drift kind, regardless of which section it processes first. A precedent-following row addition (the live trigger) lands in the inline-repair bucket; a drift requiring new prose, framework-intent decisions, or judgment beyond row pattern-matching lands in the route-back bucket. The boundary between buckets is concrete enough that two independent LLMs (Claude and Codex, reading their respective copies) reach the same remediation choice when given the same synthetic drift scenario.
- Why this matters now: A live merge of `D-merge-section-markdown-piping` (fully reviewed, two-pass-cleared, signed off) began routing back to `C-fix` for a single missing reference-index row with two clear sibling precedents. Operator intervention was required to redirect the skill at the inline-maintenance section. The contradiction is a publish-gate that depends on the wrong reading of literal text - the next merge with any index drift hits the same trap.
- Constraints and exclusions: Do not change the reference-index format, the audit's live matching mechanics, the route-back state name (`C-fix-...`), or the `.claude/docs/reference-index.md` ownership surface. Do not introduce a new lifecycle prefix. Do not weaken "audit is mandatory" - the audit still runs every merge; only the remediation path branches based on drift kind. Do not change the base skill's lifecycle sequence (auto-commit, merge, push, broadcast, worktree cleanup, branch cleanup). Do not add a framework-checkout source-of-truth copy of either skill (the global install IS the source of truth today; whether that pattern should change is a separate decision). Do not edit the in-flight `dev-build-astro/test/markdown-field-fixtures/` row (already added inline during the live merge that surfaced the bug).
- Decision trigger: Planning synthesis picks a JOINT direction covering both the variant side and the base side. **Synthesized: (V-c, B-a)** - see `## Decision` for the chosen direction's canonical text, bucket boundary, and worked examples.

## Scope

In scope (all four files):

- `## Anchor Capture Format` wording in `tamdoma-merge-issue` variant skill text.
- `## Documentation and Index Maintenance` wording in the variant skill text.
- `## Documentation and Index Maintenance` wording in the base `merge-issue` skill text.
- The new precedence sentence in the variant and the new bolded-clause-opening trigger separators in the base section.
- Parity between the Claude copy and the Codex copy of each affected skill at the semantic-equivalence level (same meaning, same boundary definitions, same precedence rule; agent-specific typography drift such as ASCII hyphens vs em-dashes is acceptable; the bucket-boundary paragraphs themselves must be reused **semantically identically** across all four files).

Confirmed file paths (resolved during planning grounding):

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` - Claude's variant copy.
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` - Codex's variant copy.
- `~/.claude/skills/merge-issue/SKILL.md` - Claude's base copy.
- `~/.codex/skills/merge-issue/SKILL.md` - Codex's base copy.

## Non-Goals

- Editing the live `.claude/docs/reference-index.md` format or audit matching logic.
- Adding a framework-checkout source-of-truth copy of either skill (today the global install IS the source of truth; whether that pattern should change is a separate decision and not part of this fix).
- Touching the `consult-issue`, `implement-issue`, `check-issue`, `seed-issue`, or `explain-issue` skills, or their tamdoma variants.
- Changing the issue lifecycle prefix vocabulary or the worktree-cleanup sequence.
- Strict byte-identical parity between Claude and Codex copies (operator chose semantic equivalence in the planning grill).
- Encoding the implicit base-vs-variant inheritance contract under `.claude/docs/`. The base-side seed flagged this as a possible scope expansion; planning explicitly declines it to keep this issue narrow.
- Fixing the latent `## Stale Managed Cleanup` same-temporal-shape observation (no current variant collision; flagged under `## Doc/Code Tensions` as future-issue awareness only).

## Deliverables

- Edited `## Anchor Capture Format` and `## Documentation and Index Maintenance` sections in the variant skill, Claude's copy at `~/.claude/skills/tamdoma-merge-issue/SKILL.md`.
- Equivalent edited sections in the variant skill, Codex's copy at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (semantically equivalent to Claude's copy; the bucket-boundary paragraphs reused semantically identically).
- Edited `## Documentation and Index Maintenance` section in the base skill, Claude's copy at `~/.claude/skills/merge-issue/SKILL.md`.
- Equivalent edited section in the base skill, Codex's copy at `~/.codex/skills/merge-issue/SKILL.md` (semantically equivalent to Claude's copy; the bucket-boundary paragraphs reused semantically identically).
- A dry-simulation verification record showing both Claude and Codex reach the same remediation choice on the same synthetic drift scenarios when run against the new text. The record names the **exact scenario inputs** and the remediation choice **each of the four copies** reached, recorded in the implementation phase report (not as a permanent fixture in the skill folder unless implementation chooses to ship them as documentation examples).
- Parity confirmation note in the implementation phase report stating the four files are semantically equivalent across agents.

## Inputs Reviewed

- `issues/P-draft-merge-audit-remediation.md` (this issue's variant-side seed report).
- `issues/P-draft-merge-maintenance-scope.md` (parallel base-side seed report, absorbed into this combined issue per operator decision).
- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (live variant text - contradiction confirmed: `## Anchor Capture Format` lines 41-43 routes back to `C-fix`; `## Documentation and Index Maintenance` lines 134-136 opens with "After a successful merge and push").
- `~/.claude/skills/merge-issue/SKILL.md` (live base text - identical maintenance section minus the audit section; em-dash typography).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (live Codex variant - same contradiction at the same line numbers: 41-43 and 134-136).
- `~/.codex/skills/merge-issue/SKILL.md` (live Codex base - same "After a successful merge and push" anchor at line 99).
- `.claude/docs/reference-index.md` (the live audit target; the merge-issue family is NOT tracked in this index because the skills are global, not framework-shipped).

## Findings

- The variant's two sections are independently complete-sounding remediation clauses for the same trigger (framework-file change without matching index update). Neither defers to the other.
- The variant SKILL.md is a verbatim text copy of the base SKILL.md with anchor sections prepended. There is no inheritance mechanism in the framework; "variant inherits base" means "variant maintainer copied the text". Any fix lands on copied text in both files.
- Claude's and Codex's copies of the variant SKILL.md carry the exact same contradiction at the exact same line numbers, confirming the planning assumption that both agents' copies need parallel fixes.
- Claude's and Codex's copies of the base SKILL.md both carry the post-merge temporal anchor at the same content position.
- The variant files use ASCII hyphens; the base files use em-dashes (per agent). Operator chose semantic equivalence over byte-identical parity, so this typography drift is acceptable to leave in place; only new wording must align semantically across copies.
- The merge-issue skill family is not listed in `.claude/docs/reference-index.md` because both skills live at global install paths. This is structural context, not a defect to fix in this issue.
- End-to-end base-skill scan: only `## Documentation and Index Maintenance` carries the specific defect this issue addresses. `## Stale Managed Cleanup` shares the same temporal-scoping shape ("After the merged target's own worktree and branch cleanup succeeds:") but has no current variant collision; flagged as latent under `## Doc/Code Tensions`. Other base sections (`## Canonical Input`, `## Execution Context`, `## Required State`, `## Target Resolution`, `## Merge Workflow`, `## Automatic Actions`, `## Preserved Legacy Operations`, `## Failure Rule`, `## Support Files`, `## Output Standard`) are not phase-locked authority claims that would block variant composition.

## Judge Synthesis

Both consultants converged on the variant-side direction **V-c** (keep `## Anchor Capture Format`, add a precedence sentence delegating remediation to `## Documentation and Index Maintenance` below). Both rejected `(V-a, B-a)` as the simplest viable alternative because softening the variant's standalone clause without explicit precedence leaves two authority surfaces in the same skill text. Both rejected V-b on the same host-codebase-fit grounds: collapsing `## Anchor Capture Format` into the maintenance section sacrifices the variant's anchor-section pattern (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Anchor Capture Format`) for ambiguous gain.

The real fork was base-side: **B-a** (per-trigger clauses inside one section, using bolded clause openings) vs **B-b** (named `###` sub-section lanes inside the same section). The fork resolved on host-codebase fit and complexity posture.

Synthesis chose `B-a` for three reasons:

1. **Existing primitive coverage.** The base `merge-issue` skill's live `## Documentation and Index Maintenance` already uses bolded-prose triggers as the structural primitive for trigger-scoped behavior: `Skip documentation changes when`, `Trigger documentation review when`, `When updates are needed`. The audit-vs-enrichment trigger axis is a parallel application of the same primitive (bolded clause openings: `**When a pre-merge audit ...**`, `**After a successful merge and push,**`, `**When the audit-trigger clause above defers to route-back,**`). Per the Standard Review Sequence's "reuse or reshape what the host codebase already provides", introducing a new pattern (named `###` sub-section lanes, unprecedented in any merge-family skill or any tamdoma variant) is permitted only when no existing primitive covers the need. The existing primitive covers the need.

2. **Linear gating delivers the literal-reader protection.** B-a's body shape places the audit-triggered clause as the next paragraph after the workflow-position-agnostic opening, before the post-merge-enrichment clause. A literal top-to-bottom reader hits the audit-triggered clause before they can apply the post-merge enrichment lists. Bolded clause openings provide visible-but-not-heading-anchored trigger separators. Named-lane navigation (B-b) is more durable for human-skim editing, but skill text at execution time is processed linearly by the agent reading it; both shapes deliver the same execution-time behavior.

3. **Complexity posture and surface area.** The brief defaults `Complexity posture` to "Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths." B-a requires the four files to align on (a) the workflow-position-agnostic opening, (b) one section body containing three clauses, (c) the bucket boundary inside the audit-triggered clause. B-b adds two further alignment surfaces: (d) two sub-section heading wordings, (e) the variant's cross-reference text pointing at the named lane. Codex's counter ("stable named cross-reference targets reduce semantic drift over time") is real but does not decisively outweigh the structural-pattern-introduction cost; under B-a, the cross-reference target is still concrete (the section name `## Documentation and Index Maintenance` plus the bolded clause opening).

Codex's strongest argument for B-b - that the framework's lack of a runtime inheritance layer means the cross-reference target must be unmistakable to a literal reader - is preserved in the chosen shape: bolded clause openings ARE visibly unmistakable, just without introducing a new structural pattern. Both consultants converged in round-2 on the requirement that trigger separators must be visible-unmistakable across all four files; only the implementation choice differs (subheading vs bolded prose), and the existing-primitive coverage tips the choice toward bolded prose.

Two tightening adoptions from Codex's framing carry forward into the chosen direction:

- The bucket-boundary text (inline-repair eligibility + route-back-required conditions) is reused **semantically identically** across all four files, not merely semantically equivalent. Implementation treats the bucket-boundary paragraphs as a single canonical wording pasted into the four files, not as four agent-paraphrased copies. Agent-specific typography drift (ASCII hyphens vs em-dashes) remains the only acceptable divergence.
- The dry-simulation verification records the **exact scenario inputs** and the remediation choice **each copy reached**, not just a pass/fail summary.

One residual observation carried forward as synthesis-time residual-risk (not as an implementation-report flag): the base skill's `## Stale Managed Cleanup` opens with "After the merged target's own worktree and branch cleanup succeeds:" - the same temporal-scoping shape as `## Documentation and Index Maintenance` before this fix. No current variant adds a pre-merge cleanup audit that would collide, so there is no live defect. The implementation contract is centered on the four-file documentation/reference-index authority fix only. The latent observation is captured under `## Doc/Code Tensions` for future-issue awareness; not addressed in this issue.

## Decision

Joint direction: **(V-c, B-a)**.

### Variant skill text (V-c)

In both variant copies (`~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md`), rewrite the `## Anchor Capture Format` body to delegate remediation. Canonical wording (semantically identical across both copies; ASCII-hyphen vs em-dash typography acceptable):

> Pre-merge this variant compares the set of framework files added, renamed, or removed in the merge-ready issue against the rows added, renamed, or removed in `.claude/docs/reference-index.md` during the same issue. Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback. The audit is mandatory; no merge proceeds without it. Route-back to `C-fix` is the fallback when the audit-trigger clause's inline repair is insufficient.

The current standalone "halts merge and routes the issue back to `C-fix`" sentence is stripped; the remediation rule is replaced by the precedence sentence plus the fallback clarification.

### Base skill text (B-a)

In all four files (both base copies AND both variant copies, since the variant text carries a verbatim copy of the base section), rewrite the `## Documentation and Index Maintenance` opening line and body. Canonical wording (semantically identical across all four copies):

> Evaluate whether reference-index or documentation changes are needed in the merge-ready issue, applying the trigger-specific clauses below. This step is LLM-evaluated, not scripted.
>
> **When a pre-merge audit (variant-supplied) detects reference-index drift,** evaluate the drift kind. If the change is a precedent-following row addition, removal, or path correction that the audit can derive from the changed-file set plus the existing index alongside sibling precedent rows, repair the index inline in the merge-ready issue and continue the merge workflow. If the change requires new prose, framework-intent decisions about consumers or Related Docs, or any judgment beyond row pattern-matching, route the issue back to `C-fix` for the index repair.
>
> **After a successful merge and push,** evaluate whether the merged changes warrant additional documentation or reference-index enrichment beyond what the pre-merge audit handled.
>
> [Existing `Skip documentation changes when` / `Trigger documentation review when` / `When updates are needed` / `commit ... separately` content moves under this clause unchanged. The reference-index update language ("update the reference index after documentation review by adding new entries, removing deleted entries, and correcting changed file-to-doc mappings") survives intact - the only change is its trigger scoping.]
>
> **When the audit-trigger clause above defers to route-back,** the variant's `## Anchor Capture Format` halts merge and routes the issue back to `C-fix`. The route-back fallback is the explicit out for any drift this section cannot resolve mechanically.

The strict post-merge temporal anchor ("After a successful merge and push") is generalized to the workflow-position-agnostic opening; the existing post-merge enrichment content is preserved under the second bolded clause without modification.

### Bucket boundary

The boundary between **inline-repair** and **route-back** is defined exactly once, inside the audit-trigger clause of `## Documentation and Index Maintenance`. The variant's `## Anchor Capture Format` does not carry a competing definition.

A drift kind is **inline-repair eligible** when ALL of:

- the change is a row addition, row removal, or path correction in `.claude/docs/reference-index.md`,
- the new or corrected row can be derived from the changed-file set plus the existing index, by following at least one clear sibling-precedent row already in the index (same hierarchy level, same column shape, same Related Docs vocabulary),
- the repair adds no new framework-intent decisions about which other skills consume the changed file or which docs cross-reference it,
- the repair requires no new prose beyond what pattern-matching the sibling precedent produces.

A drift kind is **route-back required** when ANY of:

- the change introduces a new abstraction type, library, contract, or schema with no clear sibling precedent in the existing index,
- the Purpose column needs new prose describing the changed file's framework intent,
- the Related Docs column needs cross-references the existing index does not yet establish,
- the change involves removing or renaming a row whose downstream consumers are not unambiguously identified by the changed-file set alone.

### Worked examples (for dry-simulation verification in implementation)

**Inline-repair example.** A merge-ready issue adds `.claude/skills/dev-build-astro/test/markdown-field-fixtures/`. The reference-index already carries parallel rows for `dev-build-astro/test/canonical-data-source-fixtures/` and `dev-build-astro/test/image-prop-wiring/` at the same hierarchy level. The shape of the missing row is fully derivable from the sibling precedents: same column layout, same `Contract fixtures for ...` Purpose-style wording, same Related Docs targeting `validation.md` plus the parent verifier script. Pattern-match the sibling rows; insert one new row; continue the merge. Both Claude and Codex must reach this remediation when reading their respective variant copies.

**Route-back example.** A merge-ready issue adds `.claude/skills/_shared/libraries/foo-pipeline-contract/` as a new shared library exposing a new contract consumed by some unspecified subset of `dev-*`, `test-*`, and `write-*` skills. There is no sibling precedent at this hierarchy level - the closest neighbors describe distinct contract categories, not a template the new row can pattern-match. The Purpose column needs new prose. The Related Docs column needs framework-intent decisions about which consuming skills warrant cross-references. The repair requires judgment beyond row pattern-matching. Route the issue back to `C-fix`. Both Claude and Codex must reach this remediation when reading their respective variant copies.

### Slug rename and absorbed seed preservation

The issue folder slug remains `merge-audit-remediation`. The variant-side framing is the operator-visible anchor; the base-side absorption is structural (the joint direction matrix exists because remediating the variant requires reaching into base text). Renaming is cosmetic and would require touching the issue root in both checkouts per `## Issue State Sync Rule` for no functional gain.

The parallel seed file `issues/P-draft-merge-maintenance-scope.md` is preserved verbatim as input evidence (already cited in `## Inputs Reviewed`). The pre-existing `issues/P-draft-merge-maintenance-scope/` folder was already removed in an earlier reconciliation pass (see `## Addendum Log`).

## Detailed Checklist

Planning phase (complete):

- [x] Confirm Codex global-skill directory location and verify parallel skill copies exist (confirmed at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` during the planning grill).
- [x] Pick a JOINT direction pair: **(V-c, B-a)** chosen in synthesis.
- [x] Define the inline-repair bucket vs route-back bucket explicitly: see `## Decision`, `### Bucket boundary`.
- [x] Both consultants scan the base `merge-issue` skill text end-to-end: `## Stale Managed Cleanup` flagged as latent same-shape observation with no current variant collision; no other phase-locked authority sections found.
- [x] Decide whether the issue folder slug should be renamed: declined.
- [x] Decide whether `issues/P-draft-merge-maintenance-scope.md` is preserved: preserved verbatim as input evidence.

Implementation phase (next):

- [ ] Author the canonical V-c variant `## Anchor Capture Format` paragraph in one form (see `## Decision`, `### Variant skill text`).
- [ ] Author the canonical B-a `## Documentation and Index Maintenance` body in one form (see `## Decision`, `### Base skill text`).
- [ ] Apply the new V-c text to `~/.claude/skills/tamdoma-merge-issue/SKILL.md`.
- [ ] Apply the same V-c text to `~/.codex/skills/tamdoma-merge-issue/SKILL.md`; verify semantic equivalence with Claude's copy.
- [ ] Apply the new B-a text to all four files (both base copies AND both variant copies, since the variant carries a verbatim base-section copy). Verify the variant copies are a verbatim text copy of the base after the edit.
- [ ] Manual literal-top-to-bottom reader check on each of the four files end-to-end. Confirm a literal reader hitting `## Anchor Capture Format` first reaches `## Documentation and Index Maintenance` for remediation. Confirm a literal reader hitting `## Documentation and Index Maintenance` first finds the audit-triggered clause and applies it. Confirm no section carries a competing remediation rule.
- [ ] Dry-simulation verification scenario 1 (inline-repair): present the `dev-build-astro/test/markdown-field-fixtures/` worked example to Claude reading the new variant text; record the **exact scenario inputs** and the remediation choice. Present the same scenario to Codex reading its variant copy; record the exact scenario inputs and the remediation choice. Both must reach "inline-repair, pattern-match the sibling precedent row, continue the merge."
- [ ] Dry-simulation verification scenario 2 (route-back): present the `_shared/libraries/foo-pipeline-contract/` worked example to Claude reading the new variant text; record the exact scenario inputs and the remediation choice. Present the same scenario to Codex reading its variant copy; record the exact scenario inputs and the remediation choice. Both must reach "route-back to `C-fix`."
- [ ] Record both scenarios with exact inputs and the four remediation choices in the implementation phase report. Not a permanent fixture in the skill folder unless implementation chooses to ship them as documentation examples.
- [ ] Parity confirmation note in the implementation phase report: the four files are semantically equivalent across agents per the planning parity standard (semantic equivalence; ASCII-hyphen vs em-dash typography drift acceptable; the bucket-boundary paragraphs themselves reused semantically identically).

## Acceptance Criteria

- `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the variant skill text describe ONE coherent reference-index sync behavior, not two. The base skill's `## Documentation and Index Maintenance` exposes an authority surface the variant's pre-merge audit step can compose against.
- A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. The variant's `## Anchor Capture Format` carries a precedence sentence deferring to `## Documentation and Index Maintenance`; the base section carries three explicit bolded-clause-opening trigger separators (pre-merge audit drift, post-merge enrichment, route-back fallback).
- The skill text is explicit about when route-back to `C-fix` applies and when inline repair applies. The boundary lives exactly once, inside the audit-trigger clause of `## Documentation and Index Maintenance`. The boundary is concrete enough that two independent LLMs (Claude reading its copy, Codex reading its copy) reach the same remediation choice on the same drift scenario.
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket under the new text.
- A drift requiring judgment beyond row pattern-matching explicitly falls in the route-back bucket under the new text.
- All four files (Claude variant, Codex variant, Claude base, Codex base) end up semantically equivalent across agents per the parity standard chosen in planning. The bucket-boundary paragraphs are reused **semantically identically** across the four files. Agent-specific typography drift (ASCII hyphens vs em-dashes) is acceptable; the bucket-boundary meaning, boundary definitions, precedence rule, and trigger conditions must align.
- The audit remains mandatory; no merge proceeds without it. Only the remediation path branches.
- The dry-simulation verification record documents the **exact scenario inputs** and the remediation choice **each of the four copies** (Claude+variant, Codex+variant for each of the two scenarios; optionally Claude+base and Codex+base for the route-back fallback) reached. The record is in the implementation phase report; not a permanent fixture in the skill folder unless implementation chooses to ship them as documentation examples.

## Done Means

Planning synthesis is complete. The chosen joint direction `(V-c, B-a)`, the canonical text skeletons for both sides, the bucket-boundary definitions, and the two worked examples are recorded in `## Decision`. The implementation plan is ready to consume on operator approval; transition `P-synth -> I-draft` occurs once approval is given.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` - Claude's variant copy (carries variant-side contradiction).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` - Codex's variant copy (parallel contradiction confirmed at same line numbers).
- `~/.claude/skills/merge-issue/SKILL.md` - Claude's base copy (carries base-side temporal-scoping defect).
- `~/.codex/skills/merge-issue/SKILL.md` - Codex's base copy (parallel temporal-scoping defect confirmed).

### Documentation

- `.claude/docs/reference-index.md` - the live audit target; the index this audit keeps in sync.
- `.claude/docs/framework-overview.md` - vocabulary anchoring for "framework" usage in this issue.
- `.claude/docs/llm-context.md` - vocabulary anchoring for "skill" usage (specialist execution unit; global skill files are live skill texts, not framework-shipped rows).

### Workflow

- `.claude/workflow/orchestrator.md` - the merge skill's runtime peer; consulted to confirm the orchestrator delegates skill execution through the skill text and does not provide a runtime inheritance layer for global skill text.

### Principles

- None applicable. The defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` - the imported variant-side seed report.
- `issues/P-draft-merge-maintenance-scope.md` - the parallel base-side seed report (absorbed into this combined issue per operator decision in the planning grill).

## Doc/Code Tensions

- The variant skill's `## Anchor Capture Format` and `## Documentation and Index Maintenance` carry mutually exclusive remediation clauses for the same trigger condition, with no precedence rule. **Resolved by V-c in `## Decision`:** the variant's `## Anchor Capture Format` is rewritten to delegate remediation to `## Documentation and Index Maintenance` below; the standalone remediation clause is stripped.
- The base skill's `## Documentation and Index Maintenance` opens with "After a successful merge and push", scoping its authority strictly post-merge. Variants adding pre-merge audit steps cannot reach this authority. **Resolved by B-a in `## Decision`:** the section opens with a workflow-position-agnostic sentence; three bolded-clause-opening trigger separators distinguish pre-merge audit drift, post-merge enrichment, and route-back fallback.
- The variant skill is currently a verbatim text copy of the base skill with anchor sections prepended; there is no inheritance mechanism in the framework. This is structural context the chosen direction operates within (V-c relies on the variant text actually carrying a verbatim copy of the base section; implementation must verify this is true after the four-file edit).
- The merge-issue skill family is not tracked in `.claude/docs/reference-index.md` because both skills live at global install paths, not in the framework checkout's `.claude/skills/`. Structural context; not a defect to fix in this issue.
- The variant files use ASCII hyphens where the base files use em-dashes (per agent and per skill). Operator chose semantic equivalence over byte-identical parity in the planning grill; only new wording must align semantically across agents.
- **Synthesis residual-risk note (carried forward, not in scope):** The base skill's `## Stale Managed Cleanup` opens with "After the merged target's own worktree and branch cleanup succeeds:" - the same temporal-scoping shape as `## Documentation and Index Maintenance` before this fix. No current variant adds a pre-merge cleanup audit that would collide, so there is no live defect today. If a future variant introduces any pre-merge cleanup audit, the same inheritance gap will recur. Not addressed in this issue; flagged here for future-issue awareness, not for the implementation-phase report.

## Addendum Log

- (initial seed import) Imported from `issues/P-draft-merge-audit-remediation.md`. Planning grounding confirmed both Claude global skill files exist; framework-checkout has no in-repo copy of either skill. Parallel base-side seed report on disk at `issues/P-draft-merge-maintenance-scope.md`.
- (planning grill, round 1) Operator confirmed Codex copies live at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`; chose to plan both seeds as one combined issue; chose semantic equivalence as the parity standard; chose dry-simulation pre-merge as the verification approach. Brief absorbed the base-side scope, expanded deliverables to four files, restructured decision framing into a joint variant + base direction matrix, and added the dry-simulation verification step. No new subheadings introduced; only existing content sections were updated.
- (state reconciliation) The pre-existing `issues/P-draft-merge-maintenance-scope/` folder (created in a prior `tamdoma-consult-issue` invocation against the base-side seed, with its own grill-sharpened brief) was removed after absorbing its two remaining substantive elements into the combined plan: the worked-examples requirement on Fork B (bucket boundary), and the end-to-end base-skill scan for OTHER phase-locked authority sections. The flat seed file `issues/P-draft-merge-maintenance-scope.md` is retained as source-of-truth evidence (already cited in `## Inputs Reviewed`).
- (planning synthesis) Both consultants converged on V-c independently. The B-a vs B-b fork resolved on host-codebase fit and complexity posture: synthesis chose B-a because the base skill's existing primitive (bolded-prose triggers inside `##` sections, e.g., `Skip ...` / `Trigger ...` / `When updates are needed`) covers the audit-vs-enrichment trigger axis; B-b's `###` named-lane sub-sections introduce a new structural pattern with no precedent in any merge-family skill or any tamdoma variant. Codex's tightenings adopted: bucket-boundary text reused **semantically identically** (not merely semantically equivalently) across all four files; dry-simulation records exact scenario inputs and the remediation choice each copy reached. The latent `## Stale Managed Cleanup` observation demoted from implementation-report flag to synthesis-time residual-risk note under `## Doc/Code Tensions`. Slug rename declined. Absorbed seed file `issues/P-draft-merge-maintenance-scope.md` preserved verbatim as input evidence. Six matrix cells from the previous `## Decision Framing` evaluated; only `(V-c, B-a)` recorded in `## Decision` as the chosen path. `plan.md` rewritten as one coherent decision brief; previous `## Decision Framing` section folded into this synthesis entry and the resolved `## Decision` body.

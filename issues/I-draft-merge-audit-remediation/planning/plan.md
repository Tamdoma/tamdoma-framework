# Planning Plan - merge-audit-remediation

## User Intent Snapshot

- Requested change: Rewrite the `tamdoma-merge-issue` variant skill text AND the base `merge-issue` skill text - in BOTH Claude's and Codex's global-skill copies (four files total) - so that the pre-merge reference-index audit and the inline index-maintenance step describe ONE coherent reference-index sync behavior across the merge-issue skill family. The variant-side defect (two contradictory remediation rules in `## Anchor Capture Format` vs `## Documentation and Index Maintenance`) and the base-side defect (`## Documentation and Index Maintenance` temporal-scoped strictly post-merge, unreachable from a variant's pre-merge audit step) are planned as one combined issue per operator decision in the planning grill.
- Outcome sought: A literal top-to-bottom reader of either skill text reaches the same remediation choice on the same drift kind, regardless of which section it processes first. A precedent-following row addition (the live trigger) lands in the inline-repair bucket; a drift requiring new prose, framework-intent decisions, or judgment beyond row pattern-matching lands in the route-back bucket. The boundary between buckets is concrete enough that two independent LLMs (Claude and Codex, reading their respective copies) reach the same remediation choice when given the same synthetic drift scenario.
- Why this matters now: A live merge of `D-merge-section-markdown-piping` (fully reviewed, two-pass-cleared, signed off) began routing back to `C-fix` for a single missing reference-index row with two clear sibling precedents. Operator intervention was required to redirect the skill at the inline-maintenance section. The contradiction is a publish-gate that depends on the wrong reading of literal text - the next merge with any index drift hits the same trap.
- Constraints and exclusions: Do not change the reference-index format, the audit's live matching mechanics, the route-back state name (`C-fix-...`), or the `.claude/docs/reference-index.md` ownership surface. Do not introduce a new lifecycle prefix. Do not weaken "audit is mandatory" - the audit still runs every merge; only the remediation path branches based on drift kind. Do not change the base skill's lifecycle sequence (auto-commit, merge, push, broadcast, worktree cleanup, branch cleanup). Do not add a framework-checkout source-of-truth copy of either skill (the global install IS the source of truth today; whether that pattern should change is a separate decision). Do not edit the in-flight `dev-build-astro/test/markdown-field-fixtures/` row (already added inline during the live merge that surfaced the bug).
- Decision trigger: Planning synthesis picks a JOINT direction covering both the variant side and the base side (see `## Decision Framing` for the matrix). The two consultant positions must each commit to a joint pair, not pick one side independently. The chosen pair must produce coherent text when the variant skill is read as a whole (the variant text contains both anchor sections AND the inherited maintenance section in its current copy-of-base form).

## Scope

In scope (all four files):

- `## Anchor Capture Format` wording in `tamdoma-merge-issue` variant skill text.
- `## Documentation and Index Maintenance` wording in the variant skill text.
- `## Documentation and Index Maintenance` wording in the base `merge-issue` skill text.
- Any new precedence rule, cross-reference, or trigger-condition language introduced by the chosen direction pair.
- Parity between the Claude copy and the Codex copy of each affected skill at the semantic-equivalence level (same meaning, same boundary definitions, same precedence rule - agent-specific typography drift such as ASCII hyphens vs em-dashes is acceptable).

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

## Deliverables

- Edited `## Anchor Capture Format` and `## Documentation and Index Maintenance` sections in the variant skill, Claude's copy at `~/.claude/skills/tamdoma-merge-issue/SKILL.md`.
- Equivalent edited sections in the variant skill, Codex's copy at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (semantically equivalent to Claude's copy).
- Edited `## Documentation and Index Maintenance` section in the base skill, Claude's copy at `~/.claude/skills/merge-issue/SKILL.md`.
- Equivalent edited section in the base skill, Codex's copy at `~/.codex/skills/merge-issue/SKILL.md` (semantically equivalent to Claude's copy).
- A dry-simulation verification record showing both Claude and Codex reach the same remediation choice on the same synthetic drift scenario when run against the new text (recorded in the implementation phase's report, not as a permanent fixture - see `## Acceptance Criteria` and the `## Detailed Checklist` for the exact form).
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

## Decision Framing

This issue makes a JOINT direction decision covering both the variant side and the base side. Planning synthesis must pick one cell from the matrix below; consultants must commit to a joint pair in their independent positions (not pick one side independently and leave the other open).

Variant-side direction options (from the seed report's `## Recommended Direction`):

- (V-a) Soften `## Anchor Capture Format`'s remediation clause to inline-first. Replace the strict route-back wording with text that calls for inline repair when the drift is mechanical (precedent-following addition, removal, or path correction the skill can derive from the changed-file set plus the existing index) and route-back only when the repair requires new prose, framework-intent decisions, or judgment beyond pattern-matching.
- (V-b) Move the audit logic into `## Documentation and Index Maintenance`. Rename or absorb `## Anchor Capture Format`; the maintenance step becomes "evaluate drift, repair inline when mechanical, route back when not". One section instead of two.
- (V-c) Keep both sections with explicit cross-reference. Add a precedence rule at the top of `## Anchor Capture Format`: "This audit's remediation path is `## Documentation and Index Maintenance` below. Route-back to `C-fix` is the fallback when that step's inline repair is insufficient." Two sections preserved; contradiction removed.

Base-side direction options (from `P-draft-merge-maintenance-scope`'s `## Recommended Direction`):

- (B-a) Generalize the temporal scoping. Drop "After a successful merge and push" from the base's `## Documentation and Index Maintenance` opening and replace with workflow-position-agnostic language. Add explicit per-trigger clauses inside the step covering (1) pre-merge audit drift, (2) post-merge enrichment, and (3) the route-back fallback.
- (B-b) Split the maintenance step into two named sub-sections with explicit trigger conditions: one audit-triggered (pre-merge, invoked by any audit step the workflow defines) and one post-merge enrichment (unconditionally invoked after the merge commit lands).

Pair-coherence notes:

- (V-c, B-b) is the most explicit pair: variant's cross-reference points at base's audit-triggered sub-section by name. Two sections preserved on the variant side; two sub-sections on the base side. Heaviest section structure; cleanest scoping.
- (V-c, B-a) works but the variant's cross-reference points at an embedded clause inside a single base section rather than a named sub-section. Lighter than (V-c, B-b) but the cross-reference is fuzzier.
- (V-a, B-a) is the lightest joint change: soften variant's halt clause AND generalize base's temporal scoping. No new sections, no new sub-sections, no cross-references. Smallest diff. Risk: the variant still has two sections with potentially overlapping authority clauses, so a literal reader could still find friction unless the softened text is sharp enough.
- (V-a, B-b) keeps variant's two sections AND adds base's two sub-sections, but the variant's softened text gives its own inline-repair clause without explicit cross-reference. Risk: variant authority and base authority coexist with no precedence rule, which is a milder version of the original defect.
- (V-b, B-a) collapses the variant to one section AND generalizes base. Variant's one section absorbs the audit logic and the maintenance logic; base provides the authority surface. Lowest variant section count.
- (V-b, B-b) collapses the variant to one section AND splits the base. Variant's one section invokes base's audit-triggered sub-section. Possible but the variant collapse partially defeats the base split's purpose.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. (V-a, B-a) is the lightest; (V-c, B-b) is the most explicit. Synthesis picks based on whether explicit cross-reference is worth the section-structure cost.

Open questions for synthesis (the operator may decide these at synthesis time or leave them to the consultants):

- Should the issue folder slug be renamed from `merge-audit-remediation` to a more accurate combined name (e.g., `merge-index-sync-fix` or `merge-skill-family-remediation`)? The current slug reflects only the variant-side seed. Mechanically a rename would require updating the issue root folder and any cross-references; semantically it is cosmetic and not on the critical path.

## Detailed Checklist

Planning phase:

- [x] Confirm Codex global-skill directory location and verify parallel skill copies exist (confirmed at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` during the planning grill).
- [ ] Pick a JOINT direction pair (one variant cell + one base cell) in planning synthesis, with both consultants committing to a pair in their independent positions.
- [ ] Define the inline-repair bucket vs route-back bucket explicitly enough that the implementation can write boundary-defining text. Bucket definition is shared between the variant text and the base text. Each consultant's position must include at least one worked example drift kind per side of the boundary (one inline-repair example + one route-back example), grounded in real or plausible reference-index changes.
- [ ] Both consultants scan the base `merge-issue` skill text END-TO-END (not just `## Documentation and Index Maintenance`) for OTHER sections whose authority is similarly scoped to a single workflow phase in a way that could block variant composition. Enumerate any found or explicitly confirm none. This catches latent inheritance gaps adjacent to the one this issue surfaces.
- [ ] Decide whether the issue folder slug should be renamed to reflect the combined scope (cosmetic; can be deferred to synthesis or implementation).
- [ ] Decide whether the parallel seed file at `issues/P-draft-merge-maintenance-scope.md` is preserved verbatim as inputs-reviewed evidence (default: yes), copied into this issue's folder, or removed as redundant after absorption.

Implementation phase (planning input):

- [ ] Edit `~/.claude/skills/tamdoma-merge-issue/SKILL.md` per chosen variant direction.
- [ ] Edit `~/.codex/skills/tamdoma-merge-issue/SKILL.md` per same chosen variant direction; verify semantic equivalence with Claude's copy.
- [ ] Edit `~/.claude/skills/merge-issue/SKILL.md` per chosen base direction.
- [ ] Edit `~/.codex/skills/merge-issue/SKILL.md` per same chosen base direction; verify semantic equivalence with Claude's copy.
- [ ] Confirm the chosen text reads unambiguously to a literal top-to-bottom reader (manual review by implementer).
- [ ] Run the dry-simulation verification: present a synthetic precedent-following row-addition drift to Claude reading its new variant text; present the same scenario to Codex reading its new variant text; confirm both reach the inline-repair remediation. Present a synthetic judgment-required drift scenario; confirm both reach the route-back remediation. Record the two scenarios and their resolutions in the implementation phase report.
- [ ] Confirm parity (semantic equivalence) across all four files.

## Acceptance Criteria

- `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the variant skill text describe ONE coherent reference-index sync behavior, not two. The base skill's `## Documentation and Index Maintenance` exposes an authority surface the variant's pre-merge audit step can compose against.
- A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. Either there is one section, or there is an explicit precedence/cross-reference rule, or the two sections each carry an explicit trigger-condition clause that scopes their authority unambiguously.
- The skill text is explicit about when route-back to `C-fix` applies and when inline repair applies. The boundary is concrete enough that two independent LLMs (Claude reading its copy, Codex reading its copy) reach the same remediation choice on the same drift scenario.
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket under the new text.
- A drift requiring judgment beyond row pattern-matching explicitly falls in the route-back bucket under the new text.
- All four files (Claude variant, Codex variant, Claude base, Codex base) end up semantically equivalent across agents per the parity standard chosen in planning. Agent-specific typography drift (ASCII hyphens vs em-dashes) is acceptable; the meaning, boundary definitions, precedence rule, and trigger conditions must align.
- The audit remains mandatory; no merge proceeds without it. Only the remediation path branches.
- The dry-simulation verification record (two scenarios, four readings: Claude+variant, Codex+variant for each of two scenarios, optionally Claude+base and Codex+base for the route-back fallback) shows both agents reach the same remediation choice on each scenario. The record is documented in the implementation phase report; it is not shipped as a permanent fixture in the skill folder unless implementation chooses to do so.

## Done Means

The two consultant positions plus their owned rebuttal addendums are complete, planning synthesis picks ONE joint direction pair (variant cell + base cell), `plan.md` records the joint choice and bucket definitions, and the implementation plan is ready to consume.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` - Claude's variant copy (carries variant-side contradiction).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` - Codex's variant copy (parallel contradiction confirmed at same line numbers).
- `~/.claude/skills/merge-issue/SKILL.md` - Claude's base copy (carries base-side temporal-scoping defect).
- `~/.codex/skills/merge-issue/SKILL.md` - Codex's base copy (parallel temporal-scoping defect confirmed).

### Documentation

- `.claude/docs/reference-index.md` - the live audit target; the index this audit keeps in sync.
- `.claude/docs/framework-overview.md` - vocabulary anchoring for "framework" usage in this issue.

### Workflow

- `.claude/workflow/orchestrator.md` - the merge skill's runtime peer; consulted to confirm orchestrator does not own merge skill text.

### Principles

- None applicable. The defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` - the imported variant-side seed report.
- `issues/P-draft-merge-maintenance-scope.md` - the parallel base-side seed report (absorbed into this combined issue per operator decision in the planning grill).

## Doc/Code Tensions

- The variant skill's `## Anchor Capture Format` and `## Documentation and Index Maintenance` carry mutually exclusive remediation clauses for the same trigger condition, with no precedence rule. Resolved by the chosen variant-side direction (V-a, V-b, or V-c) under `## Decision Framing`.
- The base skill's `## Documentation and Index Maintenance` opens with "After a successful merge and push", scoping its authority strictly post-merge. Variants adding pre-merge audit steps cannot reach this authority. Resolved by the chosen base-side direction (B-a or B-b) under `## Decision Framing`.
- The variant skill is currently a verbatim text copy of the base skill with anchor sections prepended; there is no inheritance mechanism in the framework. This means a variant-side cross-reference (V-c) depends on the base text actually saying what the variant claims it says, which is why the joint direction matrix in `## Decision Framing` exists.
- The merge-issue skill family is not tracked in `.claude/docs/reference-index.md` because both skills live at global install paths, not in the framework checkout's `.claude/skills/`. This is structural context for the planner; it is not a defect to fix in this issue.
- The variant files use ASCII hyphens where the base files use em-dashes (per agent and per skill). Operator chose semantic equivalence over byte-identical parity in the planning grill, so this typography drift is acceptable; only new wording must align semantically across agents.

## Addendum Log

- (initial seed import) Imported from `issues/P-draft-merge-audit-remediation.md`. Planning grounding confirmed both Claude global skill files exist; framework-checkout has no in-repo copy of either skill. Parallel base-side seed report on disk at `issues/P-draft-merge-maintenance-scope.md`.
- (planning grill, round 1) Operator confirmed Codex copies live at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`; chose to plan both seeds as one combined issue; chose semantic equivalence as the parity standard; chose dry-simulation pre-merge as the verification approach. Brief absorbed the base-side scope, expanded deliverables to four files, restructured decision framing into a joint variant + base direction matrix, and added the dry-simulation verification step. No new subheadings introduced; only existing content sections were updated.
- (state reconciliation) The pre-existing `issues/P-draft-merge-maintenance-scope/` folder (created in a prior `tamdoma-consult-issue` invocation against the base-side seed, with its own grill-sharpened brief) was removed after absorbing its two remaining substantive elements into the combined plan: the worked-examples requirement on Fork B (bucket boundary), and the end-to-end base-skill scan for OTHER phase-locked authority sections. The flat seed file `issues/P-draft-merge-maintenance-scope.md` is retained as source-of-truth evidence (already cited in `## Inputs Reviewed`).

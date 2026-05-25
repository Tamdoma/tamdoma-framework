# Planning Brief

Imported from portable seed report: `issues/P-draft-merge-audit-remediation.md`

## User Intent Snapshot

- Requested change: Resolve the contradictory wording across `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the `tamdoma-merge-issue` global skill family so an LLM running the merge skill cannot misread a precedent-following one-row reference-index addition as grounds to halt and route the issue back to `C-fix`. The fix is scoped to text in both the Claude global-skill copies and the Codex global-skill copies of the `tamdoma-merge-issue` variant and (when carrying the equivalent contradiction) the base `merge-issue` skill.
- Outcome sought: One coherent reference-index sync behavior expressed in the skill text. A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. The skill self-resolves the audit finding when the repair is mechanical (precedent-following row addition, removal, or path correction) and routes back to `C-fix` only when the repair is non-mechanical (new prose, new framework-intent decisions, or judgment beyond pattern-matching).
- Why this matters now: The contradiction triggered live on a fully-reviewed, two-pass-cleared, signed-off issue (`D-merge-section-markdown-piping`) during merge of one missing reference-index row with two clear sibling precedents on adjacent lines. Operator intervention was required to point the merge skill at `## Documentation and Index Maintenance`. The skill is the merge boundary's contract surface; any internally inconsistent contract makes the gate unenforceable.
- Constraints and exclusions: Do not change the reference-index format or the audit mechanics themselves. Do not change the `C-fix-...` lifecycle prefix. Do not introduce a new `M-repair-...` (or similar) lifecycle prefix; mechanical repairs happen inside the existing `D-merge-...` state. Do not change which artifact carries durable reference-index ownership (`.claude/docs/reference-index.md` remains canonical). Do not weaken the audit's "mandatory; no merge proceeds without it" posture. Do not modify `consult-issue`, `implement-issue`, or `check-issue` skills.
- Decision trigger: Both planning consultant files have substantive independent positions plus substantive rebuttal addendums, and the planner has chosen one of three remediation directions (a, b, or c) - or confirmed which is already in force.

## Verified State of the Skill Text (Live Surface)

Read live before consult: the current global skill texts at `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.claude/skills/merge-issue/SKILL.md` (Claude global copies) already implement option (c) from the seed's `## Recommended Direction`:

- `## Anchor Capture Format` (line 41 of `tamdoma-merge-issue/SKILL.md`) explicitly defers remediation: "Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback." Route-back is described as "the fallback when the audit-trigger clause's inline repair is insufficient."
- `## Documentation and Index Maintenance` (line 134 of the same file; line 97 of `merge-issue/SKILL.md`) carries the per-trigger clause: "**When a pre-merge audit (variant-supplied) detects reference-index drift,** evaluate the drift kind... If the change is a precedent-following row addition, removal, or path correction that the audit can derive from the changed-file set plus the existing index alongside sibling precedent rows, repair the index inline in the merge-ready issue and continue the merge workflow. If the change requires new prose, framework-intent decisions about consumers or Related Docs, or any judgment beyond row pattern-matching, route the issue back to `C-fix` for the index repair." Followed by an ALL-of inline-repair-eligibility list and an ANY-of route-back-required list.
- The base `merge-issue/SKILL.md` carries the same `## Documentation and Index Maintenance` per-trigger clauses (lines 97-151). It does NOT carry an `## Anchor Capture Format` section (no audit lives in base), so the contradiction the seed describes does not apply identically to base; only the inline-vs-route-back trigger logic appears.

Implication: the variant-side defect named by this seed is already remediated in Claude's global copies. The remaining live scope is (a) Codex's parallel copies of both files, and (b) any framework-checkout vendored canonical copy. Both are addressed by the grill below before this brief is locked.

## Observed Symptom (from seed)

The `tamdoma-merge-issue` skill text was historically read as carrying two contradictory remediation rules for the same condition. `## Anchor Capture Format` was read as ending with a strict halt-and-route-back clause. `## Documentation and Index Maintenance` independently asserted the merge skill's authority to add, remove, or correct entries inline. A literal top-to-bottom reader processed the strict halt rule first, treated it as authoritative, and never reconciled it against the inline-maintenance authority below. The result during a live merge of `D-merge-section-markdown-piping` was that the merge began routing back to `C-fix` for a single missing reference-index row covering one new `dev-build-astro/test/<fixture>/` directory whose two sibling rows already established the precedent. Operator intervention was required.

## Expected Behavior (from seed)

The skill describes ONE behavior: the pre-merge audit catches reference-index drift, and the merge skill repairs that drift inline during the merge workflow using its own authority over the index. Route-back to `C-fix` is reserved for drift the merge skill cannot reasonably repair itself - drift requiring new docs prose, new framework-intent decisions, or judgment calls about whether a touched file even belongs in the index. A precedent-following row addition is not in that bucket.

## Violated Framework Intent (from seed)

The merge skill's framework intent is "keep the reference index in sync with framework state at every merge boundary." That single intent is correct. The defect is in how it was encoded: two adjacent sections each carrying their own complete-sounding remediation clause, without an explicit cross-reference or precedence rule.

## Broken Systemic Contract (from seed)

The merge skill's "reference-index sync at merge boundary" contract was broken at the language layer: a single trigger condition (a framework-file change lacking a matching index update) had two written remediations (halt + route-back versus inline update), and the skill text did not tell the reader which remediation governed which situation. An LLM running the skill literally could pick either remediation and still claim to have followed the skill.

## Scope

In scope:

- The wording of `## Anchor Capture Format` in the `tamdoma-merge-issue` skill, in BOTH the Claude and Codex global-skill copies.
- The wording of `## Documentation and Index Maintenance` in the same skill, in BOTH copies.
- Equivalent sections in the base `merge-issue` skill (in BOTH copies), to the extent the equivalent contradiction or temporal-scoping defect appears there. The base skill carries `## Documentation and Index Maintenance` but no `## Anchor Capture Format`; the in-scope verification is that the per-trigger clauses match Claude's variant copy.
- Any documentation under `.claude/docs/` that describes the merge workflow's reference-index behavior, if it inherits the same contradiction. (None currently identified during planning grounding; verified at consult-phase grounding.)
- Path resolution for the Codex global-skill directory (a derivable lookup, not a hardcoded path). Captured as a checklist item, not as a runtime decision inside the skill text.

Out of scope:

- The reference-index format itself.
- The `consult-issue`, `implement-issue`, and `check-issue` skills.
- The Tamdoma framework's `.claude/` files themselves (the bug is in the skill that operates on them).
- The specific `dev-build-astro/test/markdown-field-fixtures/` row that surfaced the bug (already added inline during the triggering merge).
- Any agent-runtime differences between Claude and Codex.
- Lifecycle prefix changes; no new `M-repair-...` prefix; route-back retains the `C-fix-...` prefix.

## Non-Goals

- Restructuring the merge skill's lifecycle.
- Adding new check-issue / consult-issue obligations around index audit.
- Adding new schema validation or hook-level enforcement of the contract.

## Deliverables

- A single coherent remediation surface for reference-index drift in `tamdoma-merge-issue/SKILL.md` (Claude global copy).
- The same surface, byte-identical or normalized-equivalent, in the Codex `tamdoma-merge-issue/SKILL.md` copy.
- The matching `## Documentation and Index Maintenance` surface in `merge-issue/SKILL.md` (Claude global copy) and Codex base copy, kept in lockstep with the variant.
- A pass-through verification: after edits, two independent reads of either skill resolve a precedent-following row addition to inline-repair and a Purpose-prose-needed addition to route-back, with no operator intervention. (Verified by walk-through, not by code.)
- Updated parity assertion in the implementation phase: the four edited files end up with the same post-fix wording (variant-Claude == variant-Codex, base-Claude == base-Codex; variant's `## Documentation and Index Maintenance` == base's where the shared text overlaps).

## Inputs Reviewed

- `issues/P-draft-merge-audit-remediation.md` (seed report, this issue's source).
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` (Claude's variant copy, the live skill text the seed names as broken; verified to already carry option (c) cross-reference + per-trigger clauses).
- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` (Claude's base copy; carries `## Documentation and Index Maintenance` per-trigger clauses; no `## Anchor Capture Format` section).
- `.claude/docs/reference-index.md` (the audit's target surface; consulted to ground framework vocabulary).
- Recent framework commits showing the slug `merge-audit-remediation` was previously used and merged (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694`).

## Inherited Agreements

- The variant retains the `Grounding:` footer line and the `## Framework Anchors` / `## Doc/Code Tensions` capture format from the `tamdoma-consult-issue` skill.
- The audit remains mandatory; no merge proceeds without it. What changes (if anything) is the remediation language, not the audit's posture.

## Findings

- The seed's `## Observed Symptom` describes a contradiction whose remediation is already present in both Claude global skill copies, implemented as option (c) from the seed's own `## Recommended Direction`. The live skill text reads coherently top-to-bottom and the two-section structure already carries an explicit cross-reference and per-trigger clauses.
- The seed's `## Recommended Direction` lists three viable directions (a, b, c). Option (c) is the one already applied. The grill batch below resolves whether (a) or (b) is preferred as a further restructure, whether (c) should be locked in across Codex parity, or whether the issue is effectively complete on Claude's side and reduces to Codex parity verification.
- The framework checkout does not carry vendored copies of the affected global skills. The implementation phase's reference-index audit will not apply (no framework files under `.claude/` change). This is recorded under `## Doc/Code Tensions` for visibility.
- The slug `merge-audit-remediation` was used by a previously-merged issue (visible in `git log` on `main`). Reusing the slug is permitted by the duplicate-state guard (no live folder exists), but the historical commit log will contain two issues sharing the prefix; the grill confirms whether that is intentional.

## Decision Framing

The planner picks one of three forks before the issue exits `P-synth`:

- Fork A: Lock in option (c) (status quo on Claude's side). Implementation becomes a Codex-parity sweep plus a parity assertion. Smallest text change.
- Fork B: Promote option (a) - soften `## Anchor Capture Format`'s remediation clause to encode the inline-repair-first posture directly in the section, in addition to the cross-reference. Adds redundancy as defense-in-depth. Medium text change.
- Fork C: Promote option (b) - absorb `## Anchor Capture Format`'s remediation language into `## Documentation and Index Maintenance` and remove the audit's standalone remediation clause. Largest restructure; one section instead of two.

The grill below collects the operator's input on this fork plus the four scope-fuzz axes (live-state verification, Codex path resolution, framework-anchor scope, slug reuse).

## Detailed Checklist

The checklist below is the planning placeholder. It is finalized once the grill closes and synthesis resolves the fork.

### A. Live-state verification (consult phase)

- Re-verify both Claude global skill copies still read as option (c) at consult time. Cite line numbers in `claude.md` and `codex.md`.
- Re-verify the base `merge-issue/SKILL.md` per-trigger clauses match the variant's.
- Resolve the Codex global-skill directory (lookup rule, not hardcoded path). Verify presence of `tamdoma-merge-issue/SKILL.md` and `merge-issue/SKILL.md` under Codex's directory.
- Read Codex's copies and verify whether they carry option (c) or the older two-remediation contradiction.

### B. Direction lock (synthesis phase)

- Resolve fork A vs B vs C against host-codebase fit, framework-vocabulary alignment, and the operator's stated intent.
- Record the chosen direction inline in `plan.md` under `## Decision`.
- If fork A wins (status quo on Claude's side), reduce the implementation phase to a Codex-parity sweep.

### C. Text-fragment authorship (implementation phase prep)

- If fork B or C wins, draft the exact replacement text for `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the planning brief so the implementation skill executes from a locked text fragment, not a paraphrase.
- If fork A wins, draft the parity-normalization text (the single shared paragraph used to assert Claude == Codex).
- Capture the locked text fragments under a planning-phase `## Locked Text Fragments` section before exiting `P-synth`.

### D. Framework-checkout linkage (planning phase prep)

- Decide whether to vendor canonical copies of the four edited skills under `.claude/skills/` in this framework checkout so the framework owns the source of truth and the merge-time reference-index audit applies. Default posture: do not vendor (the global-skill location remains canonical); record the rationale in `plan.md`.

## Acceptance Criteria

- `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the chosen skill files describe ONE coherent reference-index sync behavior, not two.
- A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. Either there is one section, or there is an explicit precedence/cross-reference rule between the two.
- The skill text is explicit about when route-back to `C-fix` applies and when inline repair applies. The boundary between the two cases is concrete enough that two independent LLMs running the skill on the same drift reach the same remediation choice.
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket under the locked text.
- A drift requiring judgment beyond row pattern-matching explicitly falls in the route-back bucket under the locked text.
- The base `merge-issue` skill is inspected during the same fix pass; if it carries the equivalent contradiction or temporal-scoping defect, it gets the matching fix.
- Both Claude's and Codex's copies of every affected file end up with identical post-fix wording. Parity is verified after the implementation phase, not asserted in the skill text.

## Done Means

- Four global skill files (`tamdoma-merge-issue/SKILL.md` and `merge-issue/SKILL.md`, in both Claude's and Codex's global skill directories) carry the chosen remediation surface, in lockstep.
- A precedent-following one-row index addition resolves to inline-repair under both agents reading either skill copy.
- A non-mechanical drift (new abstraction type, prose-needed Purpose, new cross-references) resolves to route-back under both agents reading either skill copy.
- The framework planner has documented the chosen direction (A, B, or C) and the parity assertion method in the post-implementation report or `D-merge` plan.

## Addendum Log

- 2026-05-25 - Issue created from portable seed report `issues/P-draft-merge-audit-remediation.md`. Live-state grounding confirmed Claude global copies already implement option (c) from the seed's recommended direction; the seed's contradiction claim is empirically false for Claude's side at planning time. The remaining scope is fork-direction lock + Codex parity. Planning grill gate fires next to resolve the fork.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's variant copy, live-verified at planning time; carries option (c))
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's base copy, live-verified; carries `## Documentation and Index Maintenance` per-trigger clauses)
- Codex's copies of both files (path resolved as a consult-phase lookup, not hardcoded)

### Documentation

- `.claude/docs/reference-index.md` (the audit's live target; consulted for framework-vocabulary grounding)

### Workflow

- `.claude/workflow/orchestrator.md` (the merge skill's lifecycle peer; not modified by this issue)

### Principles

- None applicable; the defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` (the seed report this issue was imported from)

## Doc/Code Tensions

- The seed claims a current contradiction in `## Anchor Capture Format` versus `## Documentation and Index Maintenance`. The live skill text at `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and 134-188 already carries option (c) from the seed's `## Recommended Direction` (explicit cross-reference + per-trigger clauses). The seed's `## Observed Symptom` describes a historical state that has already been remediated for Claude's global copies. The grill resolves whether the issue's effective scope is (i) parity verification on Codex's copies, (ii) a further restructure to option (a) or (b), or (iii) closure as already-fixed.
- The seed lists "Framework Context Anchors / Skills" as paths under `~/.claude/skills/...`. These are global agent-side files, not files under the framework checkout's `.claude/` tree. The Tamdoma variant's pre-merge reference-index audit operates on `.claude/docs/reference-index.md` against framework-checkout file changes; it does not catch drift in global-skill text. This issue's implementation phase will therefore not trigger the merge-time reference-index audit at all. Recorded for explicit visibility.
- The slug `merge-audit-remediation` was used by a previously-merged framework issue (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694` on `main`). The duplicate-state guard permits reuse because no live folder under that slug exists, but the historical commit log will contain two issues sharing the prefix. The grill confirms whether this is intentional.

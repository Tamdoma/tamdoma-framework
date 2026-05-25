# Planning Brief

Imported from portable seed report: `issues/P-draft-merge-audit-remediation.md`

## User Intent Snapshot

- Requested change: Resolve the contradictory wording across `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the `tamdoma-merge-issue` global skill family so an LLM running the merge skill cannot misread a precedent-following one-row reference-index addition as grounds to halt and route the issue back to `C-fix`. The fix is scoped to text in both the Claude global-skill copies and the Codex global-skill copies of the `tamdoma-merge-issue` variant and (when carrying the equivalent contradiction) the base `merge-issue` skill.
- Outcome sought: One coherent reference-index sync behavior expressed in the skill text. A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. The skill self-resolves the audit finding when the repair is mechanical (precedent-following row addition, removal, or path correction) and routes back to `C-fix` only when the repair is non-mechanical (new prose, new framework-intent decisions, or judgment beyond pattern-matching).
- Why this matters now: The contradiction triggered live on a fully-reviewed, two-pass-cleared, signed-off issue (`D-merge-section-markdown-piping`) during merge of one missing reference-index row with two clear sibling precedents on adjacent lines. Operator intervention was required to point the merge skill at `## Documentation and Index Maintenance`. The skill is the merge boundary's contract surface; any internally inconsistent contract makes the gate unenforceable.
- Constraints and exclusions: Do not change the reference-index format or the audit mechanics themselves. Do not change the `C-fix-...` lifecycle prefix. Do not introduce a new `M-repair-...` (or similar) lifecycle prefix; mechanical repairs happen inside the existing `D-merge-...` state. Do not change which artifact carries durable reference-index ownership (`.claude/docs/reference-index.md` remains canonical). Do not weaken the audit's "mandatory; no merge proceeds without it" posture. Do not modify `consult-issue`, `implement-issue`, or `check-issue` skills.
- Decision trigger: SATISFIED. Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums (Codex carries an operator-requested rebuttal-of-rebuttal; Claude carries an operator-requested round-2 rebuttal). The synthesis below locks Fork A.

## Verified State of the Skill Text (Live Surface)

Read live during consult: the current global skill texts at `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.claude/skills/merge-issue/SKILL.md` (Claude global copies) and at `~/.codex/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` (Codex global copies) all implement option (c) from the seed's `## Recommended Direction`:

- `## Anchor Capture Format` (line 41 of `tamdoma-merge-issue/SKILL.md`) explicitly defers remediation: "Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback." Route-back is described as "the fallback when the audit-trigger clause's inline repair is insufficient."
- `## Documentation and Index Maintenance` (line 134 of the same file; line 97 of `merge-issue/SKILL.md`) carries the per-trigger clause: "**When a pre-merge audit (variant-supplied) detects reference-index drift,** evaluate the drift kind... If the change is a precedent-following row addition, removal, or path correction that the audit can derive from the changed-file set plus the existing index alongside sibling precedent rows, repair the index inline in the merge-ready issue and continue the merge workflow. If the change requires new prose, framework-intent decisions about consumers or Related Docs, or any judgment beyond row pattern-matching, route the issue back to `C-fix` for the index repair." Followed by an ALL-of inline-repair-eligibility list and an ANY-of route-back-required list.
- The base `merge-issue/SKILL.md` carries the same `## Documentation and Index Maintenance` per-trigger clauses (lines 97-151). It does NOT carry an `## Anchor Capture Format` section (no audit lives in base), so the contradiction the seed describes does not apply identically to base; only the inline-vs-route-back trigger logic appears.
- The four global skill files are byte-aligned across the Claude / Codex pair on every section in scope.

Implication: the variant-side defect named by this seed is already remediated across all four files. The implementation phase becomes a bounded verification pass that records the parity evidence and walks the two remediation scenarios; no skill text changes.

## Observed Symptom (from seed)

The `tamdoma-merge-issue` skill text was historically read as carrying two contradictory remediation rules for the same condition. `## Anchor Capture Format` was read as ending with a strict halt-and-route-back clause. `## Documentation and Index Maintenance` independently asserted the merge skill's authority to add, remove, or correct entries inline. A literal top-to-bottom reader processed the strict halt rule first, treated it as authoritative, and never reconciled it against the inline-maintenance authority below. The result during a live merge of `D-merge-section-markdown-piping` was that the merge began routing back to `C-fix` for a single missing reference-index row covering one new `dev-build-astro/test/<fixture>/` directory whose two sibling rows already established the precedent. Operator intervention was required.

## Expected Behavior (from seed)

The skill describes ONE behavior: the pre-merge audit catches reference-index drift, and the merge skill repairs that drift inline during the merge workflow using its own authority over the index. Route-back to `C-fix` is reserved for drift the merge skill cannot reasonably repair itself - drift requiring new docs prose, new framework-intent decisions, or judgment calls about whether a touched file even belongs in the index. A precedent-following row addition is not in that bucket.

## Violated Framework Intent (from seed)

The merge skill's framework intent is "keep the reference index in sync with framework state at every merge boundary." That single intent is correct. The defect, as originally written, was in how it was encoded: two adjacent sections each carrying their own complete-sounding remediation clause, without an explicit cross-reference or precedence rule. Option (c) of the seed's `## Recommended Direction` was the eventual fix, and that fix is now in force across all four global skill files.

## Broken Systemic Contract (from seed)

The merge skill's "reference-index sync at merge boundary" contract was broken at the language layer: a single trigger condition (a framework-file change lacking a matching index update) had two written remediations (halt + route-back versus inline update), and the skill text did not tell the reader which remediation governed which situation. An LLM running the skill literally could pick either remediation and still claim to have followed the skill. The current option (c) text closes this gap by collapsing the remediation surface to one section and replacing the audit section's remediation rule with a delegation pointer.

## Scope

In scope:

- The wording of `## Anchor Capture Format` in the `tamdoma-merge-issue` skill, in BOTH the Claude and Codex global-skill copies.
- The wording of `## Documentation and Index Maintenance` in the same skill, in BOTH copies.
- Equivalent sections in the base `merge-issue` skill (in BOTH copies), to the extent the equivalent contradiction or temporal-scoping defect appears there. The base skill carries `## Documentation and Index Maintenance` but no `## Anchor Capture Format`; the in-scope verification is that the per-trigger clauses match Claude's variant copy.
- Any documentation under `.claude/docs/` that describes the merge workflow's reference-index behavior, if it inherits the same contradiction. (None identified during planning grounding.)
- Path resolution for the Codex global-skill directory (a derivable lookup, not a hardcoded path). Captured as a checklist item, not as a runtime decision inside the skill text.

Out of scope:

- The reference-index format itself.
- The `consult-issue`, `implement-issue`, and `check-issue` skills.
- The Tamdoma framework's `.claude/` files themselves (the defect is in the skill that operates on them).
- The specific `dev-build-astro/test/markdown-field-fixtures/` row that surfaced the bug (already added inline during the triggering merge).
- Any agent-runtime differences between Claude and Codex.
- Lifecycle prefix changes; no new `M-repair-...` prefix; route-back retains the `C-fix-...` prefix.
- The inert base-skill forward reference to `## Anchor Capture Format` at `~/.claude/skills/merge-issue/SKILL.md` line 151 and its Codex mirror. Acknowledged doc-smell, deferred to a future issue if the operator decides it is worth cleaning up.

## Non-Goals

- Restructuring the merge skill's lifecycle.
- Adding new check-issue / consult-issue obligations around index audit.
- Adding new schema validation or hook-level enforcement of the contract.
- Vendoring canonical copies of the four affected global skills into the framework checkout under `.claude/skills/`. (Rejected; trades a four-copy parity surface for a worse five-copy parity surface, with one copy loaded by no agent runtime.)

## Deliverables

- A recorded parity-verification pass for all four global skill files: variant Claude == variant Codex, base Claude == base Codex, variant `## Documentation and Index Maintenance` == base `## Documentation and Index Maintenance` on the shared text.
- A two-scenario behavioral walk-through: (i) a sibling-precedent row addition resolves to inline repair under both the ALL-of inline-repair-eligibility list and the ANY-of route-back-required list, (ii) a new Purpose / Related Docs judgment call resolves to route-back via the same lists.
- An explicit assertion in the implementation report that no framework-checkout files under `.claude/` change during this issue, so the merge-time reference-index audit is not expected to fire.
- No edits to any of the four global skill files unless the implementation-time re-verification surfaces drift from the planning-time text. (The implementation phase is text-only verification; any drift halts and requires a fresh consult round before proceeding.)

## Inputs Reviewed

- `issues/P-draft-merge-audit-remediation.md` (seed report, this issue's source).
- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's variant copy, the live skill text the seed names as broken; verified to carry option (c) cross-reference + per-trigger clauses at lines 41-45 and 134-188).
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's base copy; carries `## Documentation and Index Maintenance` per-trigger clauses at lines 97-151; no `## Anchor Capture Format` section).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (Codex's variant copy; text-identical to Claude variant on the in-scope sections).
- `~/.codex/skills/merge-issue/SKILL.md` (Codex's base copy; text-identical to Claude base on the in-scope sections).
- `.claude/docs/reference-index.md` (the audit's target surface; consulted to ground framework vocabulary).
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` (vocabulary surfaces; ground the global-user-skill vs framework-engine distinction).
- Recent framework commits showing the slug `merge-audit-remediation` was previously used and merged (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694`).

## Inherited Agreements

- The variant retains the `Grounding:` footer line and the `## Framework Anchors` / `## Doc/Code Tensions` capture format from the `tamdoma-consult-issue` skill.
- The audit remains mandatory; no merge proceeds without it. The remediation language is unchanged. Option (c) stays in force.

## Findings

- The seed's `## Observed Symptom` describes a contradiction whose remediation is already present in all four global skill copies, implemented as option (c) from the seed's own `## Recommended Direction`. The live skill text reads coherently top-to-bottom and the two-section structure already carries an explicit cross-reference and per-trigger clauses.
- Both consultant positions converged on Fork A (lock option (c), do not promote a further restructure). Forks B and C were rejected by both positions on the same grounds: Fork B introduces parallel paths the Standard Review Sequence prefers to collapse; Fork C couples the base / variant boundary in an unnatural way (`## Anchor Capture Format` lives only in the variant because only the variant carries the audit, while `## Documentation and Index Maintenance` is shared by base and variant).
- Both positions rejected framework-checkout vendoring on the same grounds: vendoring adds a fifth copy of the skill that no agent runtime loads, worsening the parity surface rather than improving it. The merge-time reference-index audit only operates on framework-checkout files; this issue's deliverables touch no framework-checkout files, so the audit is not expected to fire.
- After the round-1 rebuttals, one material delta remained: whether the durable parity-evidence artifact lives in `planning/plan.md` (Claude's round-1 ranked preference) or in `implementation/plan.md` (Codex's round-1 preference). The operator requested a round-2 rebuttal pass. Claude conceded Codex's central objection: skipping the implementation phase entirely is incompatible with the framework's canonical lifecycle (no skip-implementation lane exists for seeded framework issues), with the check-issue / merge-issue evidence chain (which consumes implementation artifacts as primary input), and with the planning brief's `## Done Means` (which anticipates implementation). The merged position runs a bounded verification-pass implementation phase with the parity evidence and the two-scenario walk-through as the deliverable. No fork remains.
- Three residual topics (vendoring, the inert base-skill forward reference, slug reuse) collapse to addendum-log acknowledgements rather than operator-facing decisions. Both consultants agree on each item.
- The slug `merge-audit-remediation` was used by a previously-merged framework issue (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694` on `main`). The duplicate-state guard permits reuse because no live folder under that slug exists. Acknowledged as historical archaeology; no rename needed.

## Judge Synthesis

The fork resolution is Fork A. Both consultants reached this independently, with mutual agreement on the rejection of Forks B and C and on the no-vendoring posture. The implementation phase runs as a bounded verification pass: it produces an evidence pack and a behavioral walk-through, not skill-text edits. This honors the framework's canonical lifecycle (planning -> implementation -> check -> merge) while respecting the project's lowest-net-complexity posture: the substantive remediation work shipped in prior edits; what this issue records durably is that the remediation holds across the parity surface and produces the right scenario outcomes.

The verification artifacts live in `implementation/plan.md` (not in this planning brief) so the check phase can verify them against the executed implementation pass and the merge phase can inspect them as part of its pre-merge audit. Placing the evidence in `planning/plan.md` would have created a planning-only completion lane the workflow does not encode, which Codex correctly flagged as a parallel path the framework lifecycle prohibits.

The three residual items (vendoring, base forward reference, slug reuse) are addendum-log acknowledgements. Vendoring is rejected as a deliverable. The base forward reference is deferred to a future issue if the operator chooses to clean it up. Slug reuse is noted as historical archaeology so a future `git log --grep` reader is not surprised.

## Decision

Lock Fork A. The implementation phase runs as a bounded verification pass with the following shape:

1. Re-read all four global skill files at implementation time and confirm they still match the planning-time text quoted in `## Verified State of the Skill Text (Live Surface)` above. If any drift is found, halt and surface the drift in `implementation/plan.md` under `## Doc/Code Tensions`; do not proceed without a fresh consult round.
2. Produce a parity evidence pack inside `implementation/plan.md` (or the implementation report): four file-pair comparisons, each citing the file paths and quoted line ranges, with a one-line text-identity assertion per pair.
3. Walk two behavioral scenarios in writing inside the same artifact:
   - **Scenario A (inline repair):** a sibling-precedent row addition for one new directory under `dev-build-astro/test/<fixture>/`. Apply the ALL-of inline-repair-eligibility list at `tamdoma-merge-issue/SKILL.md` lines 140-145 step by step. Conclude with "resolves to inline repair, no operator intervention required."
   - **Scenario B (route-back):** a new file requiring a fresh Purpose or new Related Docs entries that have no sibling precedent. Apply the ANY-of route-back-required list step by step. Conclude with "resolves to route-back to `C-fix`, by the Purpose-prose and Related Docs judgment conditions."
4. State explicitly in `implementation/plan.md` that no framework-checkout files under `.claude/` change during this issue, so the merge-time reference-index audit defined by the variant is not expected to fire and will not produce drift detection during the merge pass.
5. Do not edit any of the four global skill files. Do not vendor any global skill into the framework checkout. Do not modify `.claude/docs/reference-index.md`.

## Detailed Checklist

### A. Implementation-time live-state re-verification

- [ ] Re-read `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and lines 134-188; quote the live text into `implementation/plan.md`.
- [ ] Re-read `~/.codex/skills/tamdoma-merge-issue/SKILL.md` over the same line ranges; quote the live text.
- [ ] Re-read `~/.claude/skills/merge-issue/SKILL.md` lines 97-151; quote the live text.
- [ ] Re-read `~/.codex/skills/merge-issue/SKILL.md` lines 97-151; quote the live text.
- [ ] Halt and surface drift if any of the four reads diverges from the planning-time text above. Otherwise proceed.

### B. Parity evidence pack

- [ ] Assert variant Claude `## Anchor Capture Format` ≡ variant Codex `## Anchor Capture Format` (text-identical except line endings).
- [ ] Assert variant Claude `## Documentation and Index Maintenance` ≡ variant Codex `## Documentation and Index Maintenance`.
- [ ] Assert base Claude `## Documentation and Index Maintenance` ≡ base Codex `## Documentation and Index Maintenance`.
- [ ] Assert variant `## Documentation and Index Maintenance` and base `## Documentation and Index Maintenance` share the same three-trigger clause structure on the lines that are shared between them.

### C. Two-scenario behavioral walk-through

- [ ] Walk Scenario A (sibling-precedent row addition) step-by-step against the ALL-of inline-repair-eligibility list at `tamdoma-merge-issue/SKILL.md` lines 140-145. Conclude with the inline-repair outcome.
- [ ] Walk Scenario B (new Purpose / Related Docs judgment call) step-by-step against the ANY-of route-back-required list. Conclude with the `C-fix` route-back outcome.

### D. Framework-checkout interaction

- [ ] Assert in `implementation/plan.md` that no framework-checkout files under `.claude/` change.
- [ ] Confirm that the merge-time reference-index audit is therefore not expected to fire for this issue.
- [ ] Do not vendor any global skill file into the framework checkout under `.claude/skills/`.

### E. Preservation constraints (regression checklist)

- [ ] Do not alter the existing audit text in `## Anchor Capture Format` of either `tamdoma-merge-issue/SKILL.md` copy.
- [ ] Do not alter the per-trigger clause structure in `## Documentation and Index Maintenance` of any of the four files (the three boldfaced trigger headers and their ALL-of / ANY-of lists must remain).
- [ ] Do not introduce a new lifecycle prefix; the `C-fix-...` route-back prefix stays.
- [ ] Do not change `.claude/docs/reference-index.md` (the audit's target surface) unless an unrelated framework file change triggers a normal index update.
- [ ] Do not edit the inert base-skill forward reference at `~/.claude/skills/merge-issue/SKILL.md` line 151 (acknowledged doc-smell, deferred to a future issue).

## Acceptance Criteria

- `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the four global skill files describe ONE coherent reference-index sync behavior, not two. (Already met by the live text; verified at implementation time.)
- A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. (Met by the explicit cross-reference in `## Anchor Capture Format` line 41 of the variant.)
- The skill text is explicit about when route-back to `C-fix` applies and when inline repair applies. The boundary between the two cases is concrete enough that two independent LLMs running the skill on the same drift reach the same remediation choice. (Met by the ALL-of / ANY-of lists in `## Documentation and Index Maintenance`.)
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket. (Met by Scenario A walk-through in the implementation phase.)
- A drift requiring judgment beyond row pattern-matching explicitly falls in the route-back bucket. (Met by Scenario B walk-through in the implementation phase.)
- The base `merge-issue` skill is inspected during the same fix pass; if it carries the equivalent contradiction or temporal-scoping defect, it gets the matching fix. (Met: base carries no contradiction; the shared per-trigger clauses are text-identical to the variant's, and the absence of `## Anchor Capture Format` in base is structurally correct.)
- Both Claude's and Codex's copies of every affected file end up with identical post-fix wording. (Met by the parity evidence pack in the implementation phase.)

## Done Means

- Four global skill files (`tamdoma-merge-issue/SKILL.md` and `merge-issue/SKILL.md`, in both Claude's and Codex's global skill directories) carry option (c) in lockstep at implementation time. (Live-verified at planning time; re-verified at implementation time.)
- A precedent-following one-row index addition resolves to inline-repair under both agents reading either skill copy. (Recorded as Scenario A in the implementation artifact.)
- A non-mechanical drift (new abstraction type, prose-needed Purpose, new cross-references) resolves to route-back under both agents reading either skill copy. (Recorded as Scenario B in the implementation artifact.)
- The framework planner has documented Fork A as the chosen direction in this brief, and the parity-evidence method plus the no-framework-checkout-change assertion appear in `implementation/plan.md` and the implementation report.

## Addendum Log

- 2026-05-25 - Issue created from portable seed report `issues/P-draft-merge-audit-remediation.md`. Live-state grounding confirmed Claude global copies already implement option (c) from the seed's recommended direction; the seed's contradiction claim is empirically false for Claude's side at planning time. The remaining scope is fork-direction lock + Codex parity. Planning grill gate fires next to resolve the fork.
- 2026-05-25 - Both consultant initial independent positions written. Both rebuttal addendums written. Operator requested a deeper-debate round (Codex's rebuttal-of-rebuttal at `planning/codex.md`; Claude's round-2 rebuttal at `planning/claude.md`). After round 2, both positions converged on a single merged position: lock Fork A, run a bounded verification-pass implementation phase, do not vendor, three residual items collapse to addendum-log acknowledgements rather than operator forks. Phase advanced from `P-draft` to `P-synth`.
- 2026-05-25 - Planning synthesis complete. `plan.md` rewritten to integrate the merged decision. `## Decision` locks Fork A. `## Detailed Checklist` collapsed to the implementation-phase verification workstreams (A through E). `## Decision Framing` removed (resolved). Three residual items recorded under `## Findings` and `## Doc/Code Tensions` as addendum-log notes. No operator-facing fork remains; the brief is ready for approval and advancement to `I-draft`.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's variant copy, live-verified at planning time; carries option (c) at lines 41-45 and 134-188)
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's base copy, live-verified; carries `## Documentation and Index Maintenance` per-trigger clauses at lines 97-151)
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (Codex's variant copy, live-verified; text-identical to Claude variant on in-scope sections)
- `~/.codex/skills/merge-issue/SKILL.md` (Codex's base copy, live-verified; text-identical to Claude base on in-scope sections)

### Documentation

- `.claude/docs/reference-index.md` (the audit's live target; consulted for framework-vocabulary grounding)
- `.claude/docs/llm-context.md` (vocabulary surface; anchors the global-user-skill vs framework-engine distinction)
- `.claude/docs/framework-overview.md` (vocabulary surface; defines the framework-engine boundary that places the four affected files outside the checkout)

### Workflow

- `.claude/workflow/orchestrator.md` (the merge skill's lifecycle peer; not modified by this issue)
- `.claude/workflow/skill-shape-contract.md` (anchored by Codex's rebuttal addendum to justify keeping audit definition and remediation in separate sections)

### Principles

- None applicable; the defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` (the seed report this issue was imported from)

## Doc/Code Tensions

- The seed claims a current contradiction in `## Anchor Capture Format` versus `## Documentation and Index Maintenance`. The live skill text at `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and 134-188 (and its Codex mirror, and the base equivalents) already carries option (c) from the seed's `## Recommended Direction`. The seed's `## Observed Symptom` describes a historical state that has already been remediated. The synthesis resolves this by treating the seed's defect as already-fixed and converting the implementation phase to a bounded verification pass that records parity evidence and walks the two remediation scenarios.
- The seed lists "Framework Context Anchors / Skills" as paths under `~/.claude/skills/...`. These are global user-skill surfaces, not files under the framework checkout's `.claude/` tree. The Tamdoma variant's pre-merge reference-index audit operates on `.claude/docs/reference-index.md` against framework-checkout file changes; it does not catch drift in global-skill text. This issue's implementation phase will therefore not trigger the merge-time reference-index audit at all. The implementation artifact records this explicitly.
- The slug `merge-audit-remediation` was used by a previously-merged framework issue (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694` on `main`). The duplicate-state guard permits reuse because no live folder under that slug exists. Acknowledged as historical archaeology; a future reader running `git log --grep=merge-audit-remediation` will see commits from two issues interleaved.
- The base skill carries an inert forward reference to `## Anchor Capture Format` at `~/.claude/skills/merge-issue/SKILL.md` line 151 (mirrored at the same line in Codex's base copy). The paragraph is semantically inert in base (base has no audit, so the route-back trigger this paragraph qualifies never fires in base), but it is a doc-smell - a base reader sees a forward reference to a section they cannot find. Both consultants agreed to leave this alone in this issue per the project rule against expanding scope; recorded as a candidate for a separate follow-up issue if the operator decides it is worth cleaning up.

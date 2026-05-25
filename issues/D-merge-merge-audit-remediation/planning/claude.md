# Position

The defect the seed describes - two contradictory remediation rules in `tamdoma-merge-issue/SKILL.md` for the same trigger condition - does not exist at planning time. Live verification of all four affected global skill files (Claude variant, Codex variant, Claude base, Codex base) shows option (c) from the seed's `## Recommended Direction` is already in force across the parity surface. The issue's substantive remediation work has already shipped through prior edits; the remaining scope is recording that finding as a durable parity assertion plus a small set of judgment calls the planner still owes (vendoring, base-skill cleanup, slug reuse).

Concretely, at planning time:

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45: `## Anchor Capture Format` carries no rival remediation clause. It defines the audit, declares the audit mandatory, and explicitly delegates remediation to `## Documentation and Index Maintenance` with a polarity-correct one-liner: "Route-back to `C-fix` is the fallback when the audit-trigger clause's inline repair is insufficient." A literal top-to-bottom LLM reader of this section cannot pick a halt-and-route-back remediation, because no remediation is encoded here - only a downward pointer.
- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 134-188: `## Documentation and Index Maintenance` carries three trigger-specific clauses (pre-merge audit, post-merge enrichment, route-back fallback). The pre-merge audit clause carries an ALL-of inline-repair-eligibility list (four conditions) and an ANY-of route-back-required list (four conditions). Two independent LLMs reading the same drift signal would route a precedent-following row addition to inline-repair and a Purpose-prose-needed change to route-back without operator intervention (`.claude/docs/reference-index.md`).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` is text-identical to the Claude variant copy across both sections. The hyphen-versus-em-dash convention also matches (both use ASCII hyphens in the variant). Codex parity on the variant axis is already achieved.
- `~/.claude/skills/merge-issue/SKILL.md` lines 97-151 and `~/.codex/skills/merge-issue/SKILL.md` lines 97-151 carry the same three-trigger `## Documentation and Index Maintenance` clauses, in lockstep. Base has no `## Anchor Capture Format`, which is structurally correct: base has no audit. The trigger clause's explicit "(variant-supplied)" scoping at line 101 keeps the shared text precise about which agent role the trigger fires under.

The acceptance criteria in `planning/plan.md` lines 130-138 are satisfied verbatim by the current live text. The "described one coherent behavior, not two" criterion is met (one remediation surface in `## Documentation and Index Maintenance`, signaled by `## Anchor Capture Format`). The "literal top-to-bottom reader cannot pick one section's remediation and miss the other's" criterion is met by the explicit cross-reference in the audit section. The "boundary between inline-repair and route-back is concrete enough that two LLMs reach the same choice" criterion is met by the ALL-of / ANY-of lists. The "precedent-following row addition falls in inline-repair" criterion is met by the second ALL-of condition. The "Claude and Codex copies are identical post-fix" criterion is met empirically by the four-way file comparison.

# Recommended Direction

Lock Fork A from the plan's `## Decision Framing`: leave the substantive text as-is and reduce implementation to a recorded parity-verification pass plus a small set of operator-decided judgment calls. The position rests on four points:

1. **The seed's failure mode is already neutralized.** The seed describes a literal top-to-bottom reader who processed `## Anchor Capture Format` as carrying a strict halt rule and never reached the inline-maintenance authority below. Under the current option (c) text, `## Anchor Capture Format` carries no remediation rule for that reader to lock in - it carries a delegation pointer. The polarity sentence at line 43 ("Route-back to `C-fix` is the fallback when the audit-trigger clause's inline repair is insufficient") tells the reader inline repair is the default and route-back is the exception, in the same section, before any subsequent section is read. The failure mode the seed describes cannot reproduce against the current text.

2. **Fork B adds duplication without removing a real failure mode.** Promoting option (a) - encoding the inline-repair-first posture directly inside `## Anchor Capture Format` in addition to keeping the cross-reference - would make the polarity slightly louder in section 1, at the cost of placing the inline-vs-route-back boundary in two locations that must stay in sync forever. The Standard Review Sequence rule against parallel paths ("Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations") prefers the single-source-of-truth structure Fork A already has. The marginal clarity gain in section 1 does not justify the perpetual sync burden across the four parity copies.

3. **Fork C collapses a natural separation.** Promoting option (b) - absorbing `## Anchor Capture Format` into `## Documentation and Index Maintenance` - would remove a real structural separation: the audit definition belongs with its own header (because the audit only exists in the variant), and the remediation policy belongs with its own header (because the policy is shared between base and variant via the same trigger clauses). Folding them couples the base/variant boundary in an unnatural way: the merged section would have to either be in both base and variant (and then base would describe an audit it does not perform) or be in variant only (and then base loses the shared remediation policy). Either resolution is worse than the current separation. Fork C is also the largest restructure, which clashes with the project-wide complexity posture ("Prefer the lowest net complexity change that satisfies the issue").

4. **Codex parity is empirically already present.** The implementation phase can verify and assert parity without needing to perform parity edits, because the four files already agree. The implementation phase becomes a written verification (file-pair diff, line-pair quote citations) plus the small set of operator-decided judgment calls in the implementation plan.

The implementation plan should record the verification method explicitly so the implementer does not have to reinvent it. Recommended method: a short prose section that quotes the live text of `## Anchor Capture Format` from both variant copies (Claude and Codex), the live text of the three trigger clauses from `## Documentation and Index Maintenance` from all four copies (Claude variant, Codex variant, Claude base, Codex base), and asserts text-identity in each pair. No code or tooling is needed - the verification is a written walk-through of four file pairs.

# Risks

Severity-ordered, evidence-backed:

1. **High: the seed's empirical premise is false at planning time.** The seed asserts the contradiction is currently live in `tamdoma-merge-issue/SKILL.md`. A reviewer who reads the seed without grounding in the live skill text would conclude the planning brief is mis-scoped. Mitigation already in the brief: `## Findings` and `## Doc/Code Tensions` record the empirical finding explicitly, with file paths and line numbers. The synthesis pass should call this out in plain language so any downstream reviewer immediately sees that "fix the contradiction" has already been done; the issue's remaining work is "record that it has been done." This needs to be the headline in any synthesis walkthrough.

2. **Medium: parity verification needs a documented method.** "Verify Codex matches Claude" is not a verification step on its own - it needs a concrete method so the implementer reproduces the planner's check. The recommended method (written file-pair diff with quoted line ranges) is cheap and auditable, but it has to be written into `implementation/plan.md` as the locked verification step. Without that, the implementation phase risks devolving into a vague "yep, they look the same" claim with no recorded evidence.

3. **Medium: the base-skill carries an inert forward reference to `## Anchor Capture Format` (`~/.claude/skills/merge-issue/SKILL.md` line 151; `~/.codex/skills/merge-issue/SKILL.md` line 151).** That paragraph mentions a section that does not exist in base. The paragraph is semantically inert in base (base has no audit, so the route-back trigger this paragraph qualifies never fires in base), but it is a doc-smell - a base reader sees a forward reference to a section they cannot find. The fix would be to either remove the paragraph from base or add a one-line explanatory note ("this paragraph applies only in variant-anchored mode; see Tamdoma variant"). My recommendation: leave it alone in this issue, per the global rule "do not add features, refactor surrounding code, or make 'improvements' beyond the ask." Record the smell as an explicit out-of-scope item so a future issue can clean it up if the operator decides it is worth doing.

4. **Low: slug reuse.** The slug `merge-audit-remediation` was used by a previously-merged issue (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694` on `main`). The duplicate-state guard permits reuse because no live folder under that slug exists, but the historical commit log now contains two issues sharing the prefix. Implication for archaeology: a future reader running `git log --grep=merge-audit-remediation` will see commits from both issues interleaved. Recommended: confirm the slug reuse is intentional in the synthesis pass; if intentional, record the acknowledgement under `## Doc/Code Tensions`. No fix needed otherwise.

5. **Low: framework-checkout vendoring.** The four affected files live in global skill directories, not under the framework checkout's `.claude/skills/`. The merge-time reference-index audit defined by this variant only operates on framework-checkout files, so this issue's implementation phase will not trigger the audit at all. The plan's default posture (do not vendor) is correct, and the rationale should stay in the synthesized brief: vendoring would create a new copy of the skill that must stay in sync with the global copy, which trades a real parity problem (four copies) for a worse one (five copies, one of which is loaded by no agent runtime).

# Simpler Alternative

The simpler alternative is to close the issue at the end of the planning phase without an implementation phase at all. Justification:

- The substantive remediation the seed asked for is already shipped in all four affected global files.
- The parity verification can be recorded inline in the planning brief as an evidence pack (file paths, line ranges, quoted text) rather than executed as a separate implementation phase.
- The implementation phase as currently scoped is procedural verification, not behavioral change. Procedural verification can live in the planning artifact when the verification is small enough to fit there.

This simpler alternative respects the project's complexity posture more tightly than Fork A. The cost is that the planning brief becomes the durable artifact carrying the parity assertion, instead of an implementation report carrying it. The operator may prefer to keep the implementation phase formality because the issue was imported from a seed report and the seed asked for an implementation phase; if so, Fork A is the right call. If the operator is willing to skip the implementation phase and let `planning/plan.md` carry the parity evidence verbatim, that is the leaner option.

Recommendation: present both Fork A and "skip implementation entirely" at synthesis time; let the operator pick. My ranked preference is "skip implementation" > "Fork A" > "Fork B" > "Fork C."

# Checklist

The checklist below is what Claude expects the synthesis pass and the implementation phase (if one is run) to execute. It is not a re-statement of the brief's checklist; it is the Claude-position-specific delta.

## A. Planning synthesis pass

- [ ] Open the synthesis walkthrough with the empirical correction: the seed's contradiction does not exist in any live skill file at consult time. Cite `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and 134-188 verbatim, and the matching lines from the Codex variant copy and both base copies. (`.claude/docs/reference-index.md`)
- [ ] Resolve the fork between Fork A and the simpler "close without implementation" alternative explicitly. State the operator-facing question in one sentence: "Do we run the implementation phase as a recorded parity-verification pass, or close the issue at planning time with the parity evidence inline?"
- [ ] If the operator picks Fork A, record the verification method in `planning/plan.md` under the existing `## Detailed Checklist` workstream C ("Text-fragment authorship - implementation phase prep") and seed the implementation plan from there.
- [ ] If the operator picks the simpler alternative, append the parity evidence pack (four file pairs, quoted line ranges) directly to `planning/plan.md` under a new sub-section of `## Findings` and skip the implementation phase entirely.
- [ ] Record the operator's call on the inert base-skill forward reference: leave alone (recommended) or schedule a separate follow-up issue.
- [ ] Record the operator's call on slug reuse: acknowledged or rename now (recommended: acknowledged).
- [ ] Record the operator's call on framework-checkout vendoring: not vendoring (recommended default) with the rationale that vendoring would worsen, not improve, the parity surface.

## B. Implementation phase (only if Fork A is chosen)

- [ ] Read all four global skill files at implementation time and re-verify they still match the planning-time text (the operator may have edited them between planning and implementation). Quote any diffs and halt if any are found.
- [ ] Produce the parity evidence pack as the implementation-phase deliverable, not as a code change. The deliverable is a written assertion in the implementation report (or in `implementation/plan.md` under `## Verification`) with the four file pairs, quoted line ranges, and a one-line conclusion per pair: "Claude variant ≡ Codex variant on `## Anchor Capture Format`, lines 41-45, byte-identical except line endings." Repeat for each section in each pair.
- [ ] Do not edit any of the four global skill files unless the implementation-time re-verification surfaces a drift the planning phase did not see.
- [ ] Run the implementation phase's standard QA reviewer-agent pass on the parity evidence pack (verifies the assertions match the actual file contents). This is the same QA pass `tamdoma-implement-issue` already requires.

## C. Preservation constraints (regression checklist)

- [ ] Do not alter the existing audit text in `## Anchor Capture Format` of either `tamdoma-merge-issue/SKILL.md` copy (the audit's mandatoriness statement at line 43 must remain).
- [ ] Do not alter the per-trigger clause structure in `## Documentation and Index Maintenance` of any of the four files (the three boldfaced trigger headers and their ALL-of / ANY-of lists must remain).
- [ ] Do not introduce a new lifecycle prefix; the `C-fix-...` route-back prefix stays.
- [ ] Do not change `.claude/docs/reference-index.md` (the audit's target surface) unless an unrelated framework file change triggers a normal index update (`.claude/docs/reference-index.md`).
- [ ] Do not vendor any of the four global skill files into the framework checkout.

# Verification

- A literal top-to-bottom read of `~/.claude/skills/tamdoma-merge-issue/SKILL.md` from line 41 to line 188 produces one coherent remediation surface for reference-index drift: section 1 says "audit happens, remediation is below"; section 2 says "here is the remediation, with three triggers and two lists." No second remediation rule appears anywhere in the file.
- A literal top-to-bottom read of `~/.codex/skills/tamdoma-merge-issue/SKILL.md` over the same line range produces text-identical content.
- A literal read of `~/.claude/skills/merge-issue/SKILL.md` lines 97-151 produces the same three-trigger `## Documentation and Index Maintenance` content (without the `## Anchor Capture Format` section, which is structurally correct for base). The same lines in `~/.codex/skills/merge-issue/SKILL.md` carry text-identical content.
- A mental walk-through of the live failure that triggered the seed (one missing reference-index row for `dev-build-astro/test/markdown-field-fixtures/` with two adjacent sibling-precedent rows already in the index) against the ALL-of inline-repair-eligibility list at `tamdoma-merge-issue/SKILL.md` lines 140-145 resolves to inline-repair on all four conditions, without operator intervention. The current text passes the live-trigger walk-through.

## Rebuttal Addendum

Codex's independent position lands on the same recommendation Claude's did: lock Fork A, do not vendor, do not edit the four global skill files unless live re-verification surfaces drift, and treat the remaining work as parity verification. Concurrence on the substantive call is complete. The seams worth surfacing at synthesis are below.

### Where Codex's position sharpens Claude's

- **Two-scenario behavioral walk-through.** Codex's implementation checklist adds an explicit pair of scenarios - a sibling-precedent row addition that should resolve to inline repair, and a new Purpose / Related Docs judgment call that should resolve to `C-fix`. Claude's `# Verification` records the first scenario but not the second. Combining the two ("text-identity check + both-direction scenario walk-through") is a stronger evidence pack than either alone, and synthesis should adopt the combined form.
- **Vocabulary anchoring of the global-skill location.** Codex anchors the "global user-skill surfaces are outside the framework engine" distinction to `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`. Claude's `# Risks` #5 records the same fact but anchors only to the audit's framework-checkout scope, not to the vocabulary surfaces that define the engine boundary. Synthesis should adopt Codex's framing for that visibility note.

### Where Claude's position carries something Codex's underweights

- **Slug reuse.** The slug `merge-audit-remediation` was used by a previously-merged issue (commits `4d3ff14c`, `14098762`, `2b9efb3d`, `2ac2e694` on `main`). The duplicate-state guard permits the reuse, but the historical commit log now contains two merged issues sharing the prefix; a future reader running `git log --grep=merge-audit-remediation` will see interleaved commits from two issues. Synthesis should ack this under `## Doc/Code Tensions` so it is not a surprise later. Codex's position did not flag it.
- **Inert forward reference in base skill (`~/.claude/skills/merge-issue/SKILL.md` line 151, mirrored at the same line in Codex's base copy).** Both positions land on "leave alone, out of scope." Codex frames the reason as scope expansion; Claude additionally records it as a doc-smell that a future issue could clean up. Synthesis should keep both readings: out of scope now, candidate for a separate follow-up later if the operator decides it is worth doing.

### Material delta worth resolving at synthesis

Codex's `# Recommended Direction` keeps the implementation phase and rescopes it to a bounded verification pass (with a no-op implementation result if all four files still match). Claude's `# Simpler Alternative` ranks "skip the implementation phase entirely; record the parity evidence pack inline in `planning/plan.md` under a new sub-section of `## Findings`" above Fork A. Codex's own `# Simpler Alternative` lands close to that zone ("evidence-capture checklist with no skill-text edits") but still places that checklist inside the implementation plan rather than the planning brief.

This is a real operator-facing decision: does the durable parity-evidence artifact live in `planning/plan.md` (Claude's leaner option, no implementation phase run), or in `implementation/plan.md` and a check-issue / merge-issue pass-through (Codex's keep-the-lifecycle option)? Tradeoffs:

- Keeping the implementation phase preserves the standard seed-to-merge lifecycle and produces a check-issue-verified record, at the cost of procedural overhead for a no-op-text outcome.
- Skipping the implementation phase records the same evidence in `planning/plan.md`, at the cost of asymmetry against the standard flow and no check-issue verification of the evidence pack.

Both are defensible. Claude's ranked preference is "skip the implementation phase" > "run it as Codex's bounded verification pass"; Codex's preference is the latter. Synthesis should present this as the one user-facing decision and let the operator pick.

### What does not need to move

- Fork A vs B vs C is not contested. Both positions reject Forks B and C on the same grounds (Fork B introduces parallel paths the Standard Review Sequence prefers to collapse; Fork C couples the base / variant boundary in an unnatural way).
- Framework-checkout vendoring is not contested. Both positions reject it on the same grounds (vendoring would trade a four-copy parity surface for a worse five-copy parity surface).
- Preservation constraints (audit mandatoriness, three-trigger structure in `## Documentation and Index Maintenance`, `C-fix-...` prefix, `.claude/docs/reference-index.md` ownership, no new lifecycle prefix) are not contested. Both positions carry them.

### Round 2: rebuttal of Codex's rebuttal addendum

The operator explicitly invoked a deeper-debate pass against Codex's `## Rebuttal Addendum` at `planning/codex.md`. Codex's rebuttal carried one substantive objection and one framing pushback against Claude's round-1 position; both are addressed below.

**Conceded: keep the implementation phase as a bounded verification pass.**

Codex's central objection is that Claude's "skip the implementation phase entirely" ranking is incompatible with the framework's canonical lifecycle. On reflection, the objection is correct on three grounds:

1. **Lifecycle contract.** The framework's issue-state prefixes (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`) define a sequential lifecycle with no skip-implementation lane for a seeded framework issue. Inventing a planning-only completion path would create a special case the workflow does not encode, and would be the kind of parallel path the Standard Review Sequence rule against parallel paths warns against. The canonical lifecycle is the lower-net-complexity move per the project's complexity posture, despite my round-1 instinct that skipping the phase saved work.
2. **Evidence-chain anchoring.** The `tamdoma-check-issue` and `tamdoma-merge-issue` phases both consume the implementation phase's artifacts as their primary input. If the parity evidence lives only in `planning/plan.md`, the check pass has no implementation report to verify against the synthesized decision, and the merge pass's pre-merge audit has no implementation deliverable to inspect. The evidence has to live in `implementation/plan.md` and the implementation report for the downstream phases to inspect it (`.claude/docs/llm-context.md`).
3. **`Done Means` authority.** The planning brief's `## Done Means` section already anticipates an implementation phase running. Rewriting that section in the planning synthesis to remove the implementation phase would shift the goalpost mid-issue, which is the asymmetry Codex flags. Honoring the brief's lifecycle expectation and tightly bounding the implementation work is the cleaner move.

**Clarified: the three residual items are addendum-log acknowledgements, not fresh operator decisions.**

Codex's rebuttal pushes back on framing the three residual topics (vendoring, base-skill forward reference, slug reuse) as items needing fresh operator calls. The pushback is fair: my round-1 phrasing ("synthesis should ack this," "synthesis should keep both readings") was loose enough to read as proposing three operator-facing forks. The intended meaning was narrower:

- **Vendoring** is not contested. Both positions reject it. No operator decision is needed; it is recorded as a rejected option in the synthesis brief.
- **Base-skill forward reference** (`~/.claude/skills/merge-issue/SKILL.md` line 151, mirrored in the Codex base copy) is out of scope for this issue. Both positions agree. The addendum-worthy note is that it remains a candidate for a separate follow-up issue if the operator later decides it is worth a wording cleanup. No decision now.
- **Slug reuse** is a known historical fact. Both positions agree it does not affect live state. The addendum-worthy note is to record the acknowledgement so a future archaeologist running `git log --grep=merge-audit-remediation` is not surprised by interleaved commits from two issues. No decision now.

With that clarification, the three items collapse to addendum-log lines in the planning synthesis, not operator forks. We agree.

**No fresh fork remains.**

With the implementation phase reinstated and the three residual items recategorized as addendum-log notes, the planning phase has no remaining operator-facing decision. The merged position is:

- Lock Fork A.
- Run a bounded verification-pass implementation phase.
- Do not vendor. Do not edit the four global skill files unless implementation-time re-verification surfaces drift.
- Record parity (four file pairs, quoted line ranges) and the two-scenario behavioral walk-through (sibling-precedent row addition resolves to inline repair; new Purpose / Related Docs judgment call resolves to `C-fix`) in `implementation/plan.md` and the implementation report.
- Explicitly assert in the implementation report that no framework-checkout files changed, so the merge-time reference-index audit knows not to fire.

Synthesis can proceed against this merged position without an operator-choice gate.

## Addendum Log

- 2026-05-25 - Claude consultant file scaffolded under `issues/P-draft-merge-audit-remediation/planning/`. Planning grill gate was scheduled to fire in the create flow but the operator advanced directly to the initial independent planning position pass; this file now carries Claude's substantive independent position written against the live `planning/plan.md`, with grounding in `.claude/docs/reference-index.md` and live reads of all four affected global skill files (`~/.claude/skills/tamdoma-merge-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/tamdoma-merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`). Empirical finding: the contradiction the seed describes is not present in any of the four live files; option (c) from the seed's `## Recommended Direction` is already shipped across the parity surface. Recommended direction is Fork A (lock current state, record parity as the implementation deliverable), with a simpler-alternative ranked higher (close at planning time without an implementation phase, with the parity evidence pack inline in `planning/plan.md`).
- 2026-05-25 - Claude rebuttal addendum written against Codex's independent planning position at `planning/codex.md`. Concurrence with Codex on the substantive call (Fork A, no vendoring, no skill-text edits, parity already present in all four global copies). Two sharpenings adopted from Codex (two-scenario behavioral walk-through; vocabulary anchoring of the global-skill location). Two items where Claude's position carries detail Codex's does not (slug reuse acknowledgement under `## Doc/Code Tensions`; base-skill inert forward reference as a doc-smell candidate for a separate follow-up). One material delta flagged for synthesis: whether the parity-evidence artifact lives in `planning/plan.md` (Claude's preferred simpler alternative) or in a bounded verification-pass implementation phase (Codex's preferred path). Phase stays at `P-draft` until Codex writes its rebuttal addendum against `planning/claude.md`.
- 2026-05-25 - Claude round-2 rebuttal written against Codex's `## Rebuttal Addendum` at `planning/codex.md`. Operator explicitly invoked deeper-debate mode. Conceded Codex's central objection: the round-1 "skip the implementation phase entirely" ranking is incompatible with the framework's canonical lifecycle, the check-issue / merge-issue evidence chain, and the planning brief's `## Done Means` expectation; the implementation phase runs as a bounded verification pass with the parity evidence pack (four file pairs, quoted line ranges) plus the two-scenario behavioral walk-through as the deliverable. Clarified the three residual items (vendoring, base-skill forward reference, slug reuse) as addendum-log acknowledgements rather than fresh operator decisions, matching Codex's framing. No remaining operator-facing fork; synthesis can proceed against the merged position without an operator-choice gate.

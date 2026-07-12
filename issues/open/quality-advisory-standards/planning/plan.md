# Planning Brief — quality-advisory-standards

Seed report: `issues/open/quality-advisory-standards.md`

## User Intent Snapshot

- **Requested change:** Add an objective, non-blocking code-quality advisory lens (slop, DRY regression, complexity/elegance, maintainability, execution-speed bottlenecks) to the `implement-issue` and `check-issue` skills, in both global skill mirrors (`~/.claude/skills/` and `~/.codex/skills/`).
- **Outcome sought:** Every implementation and every contract review emits a standardized advisory quality report measured against published, primary-source thresholds, clearly separated from merge-readiness; the operator decides per item whether to order a fix.
- **Why this matters now:** A live review (motion-driver-coverage) shipped a merge-ready implementation containing five measurable quality regressions that the contract review had no mandate to surface; a second live run (payments-stripe-billing, tamdoma-portal) reproduced the same failure class on a fresh ~5,170-line surface.
- **Constraints and exclusions:** Advisory findings never route to `C-fix`, never block `C-ready`, never gate `D-merge`; no mandatory new tooling; the existing blocking review contract is untouched; other lifecycle skills are out of scope.
- **Decision trigger:** Operator wants an objective measurement baseline — numbers and named standards, not reviewer taste — reproducible across Claude and Codex reviewers and across the TypeScript/JavaScript/HTML/CSS/Python surfaces the portfolio spans.

## Scope

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` and `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`
- A new `advisory-quality-standards.md` sidecar inside each of the four skill folders (operator-locked: one sidecar per skill, four copies, no shared folders in the global skill homes); each SKILL.md references only its own sidecar.
- All eight files stay in lockstep, differing only by Claude↔Codex role swaps (the mirror rule `consult-issue` documents; SKILL.md pairs verified role-swap identical at import time); the four sidecar copies must additionally stay content-identical to each other.

## Non-Goals

- No advisory lens for `consult-issue`, `merge-issue`, `seed-issue`, or `explain-issue` in this issue.
- No change to blocking review priorities (missed contract items, regressions, overscope, net complexity growth, weak verification, convention drift stay blocking exactly as today).
- No cleanup of the motion-driver-coverage advisory findings themselves (operator-optional follow-up on that issue).
- No mandatory external analyzers; `jscpd`, ESLint complexity rules, `eslint-plugin-sonarjs`, `knip`/`ts-prune`, `stylelint`, `axe-core`, `ruff`/`radon` are named as optional upgrades only.
- No quality-results schema, no new issue phase, no shared global folder, no analyzer dependency, no cross-issue advisory registry.

## Observed Symptom

A contract review can verify every plan item and full framework verification green, and still hand the operator merge-ready code containing: a constant re-inlined as a string literal beside its own definition (DRY miss), a 62-line file that is a 100% clone of its sibling after an identifier rename, a 151-line function with ~61 decision points, exported contract constants no consumer reads, and a re-parse-per-comparison hot loop. None violated the implementation plan, so no agent had a contract obligation to report them. Confirmed against live surfaces: `check-issue` `## Review Contract` names "unnecessary net complexity growth" with no measurement standard; `implement-issue` Execution Workflow step 7 is a plan-conformance self-check with no quality metric.

## Expected Behavior

Both skills carry a defined, objective, non-blocking quality lens built on a three-state distinction: a **skipped or fabricated quality pass** is a workflow-compliance defect (a normal blocking verification gap under the existing contract); a **measured threshold exceedance** is advisory and structurally invisible to lifecycle composition; an **operator-promoted item** becomes a normal required-fix item under the existing checklist mechanics.

- `implement-issue` runs a quality self-check against the standards before declaring implementation complete and records measured results (or justified exceedances, or honest `not measured` entries) in one active prose `### Quality Self-Check` block in the issue's `implementation/plan.md`, refreshed in place on later passes, so the reviewer inherits the numbers.
- `check-issue` measures the implementation surface against the same standards after blocking findings are decided and emits a `#### Advisory (non-blocking)` block (single spelling everywhere) inside the reviewer's own `## Review Addendum` subsection — prose bullets, never unchecked `- [ ]` items, so the advisory can never flip phase composition to `C-fix` or gate `D-merge` (composition keys off unchecked items in reviewer `#### Fix Checklist` blocks; prose bullets are structurally invisible to it).
- Every advisory item carries a stable artifact-local ID (`AQ-<DIMENSION>-<NN>`), the metric, the measured value, the published threshold, the primary source, and the smallest suggested remedy; the operator opts into fixes explicitly by naming the ID.
- `check-issue`'s terminal-facing response surfaces the advisory result where the operator actually reads it: an easy-to-scan advisory summary table in the response body when advisory items exist, and — when the verdict is merge-ready but advisory items remain — a Next-step sentence that carries the optional quality-fix suggestion (e.g. "…ready for D-merge, but you can also rerun implement-issue to fix the advisory quality items first").
- Evidence rules are severity-independent: a numeric claim at any severity carries its method/command, value, threshold, and source, or it is reported as `not measured` with the reason and the smallest optional analyzer that would produce the number. Dimensions that are qualitative by kind (the hot-loop scan, heading-discipline smells) stay qualitative.

## Deliverables

- `advisory-quality-standards.md` sidecar in each of the four skill folders: a measurement contract (not an essay) carrying a short table of contents, purpose/precedence, applicability rules, the Tier-1 cross-language table (11 dimensions), the Tier-2 language bands (Python, CSS, HTML/accessibility, web performance, plus the agent-markdown band from `.claude/docs/quality-standards.md` Part II), severity calibration, exact per-metric measurement rules, `not measured` honesty rules, stable `AQ-` ID definition, required report fields with prose-only examples, optional analyzers named as accelerators, and the source list with misuse caveats.
- `check-issue` (both mirrors): a new dedicated `## Advisory Quality Pass` section between `## Review Standard` and `## Review Addendum Format`, plus an additive-only update to the `## Review Addendum Format` fenced template showing the advisory block in both reviewer examples, plus a narrow `## Output Standard` extension surfacing advisory results in the terminal response (summary table) and in the Next-step line (defined optional-suggestion exception).
- `implement-issue` (both mirrors): one added bullet in Execution Workflow step 7 delegating to a new dedicated `## Quality Self-Check` section placed immediately before `## Mandatory QA Reviewer Pass` (no step renumbering), plus a narrow QA-pass extension for evidence validation.
- A one-sentence lockstep clause written beside the sidecar reference in each of the four SKILL.md files, making the mirror-and-content-identity contract durable on disk.
- Lockstep parity: all eight files updated in one pass; SKILL.md pairs differ only by role swaps; the four sidecar copies are byte-identical.

## Inputs Reviewed

- `issues/open/quality-advisory-standards.md` (seed; `seed_path` in `state.yaml`)
- `.claude/docs/quality-standards.md` (operator-referenced companion standards document)
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` (live target surfaces; Codex mirrors verified role-swap identical)
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts` (`createIssueState`)
- `.claude/docs/llm-context.md` (vocabulary), `.claude/docs/reference-index.md` (index, partial)
- `planning/claude.md` and `planning/codex.md`: independent positions plus two rebuttal rounds each (operator-requested deeper debate)

## Findings

- `check-issue` phase composition operates on "any present subsection with an open required-fix item" (`## Review Standard` item 6); an advisory delivered as prose bullets inside the reviewer's own subsection cannot affect it. The seed's structural-incapability claim is confirmed.
- `check-issue` `## Review Addendum Format` opens with "Use this active structure in `implementation/plan.md`" — the fenced template is normative, not illustrative. A new section requiring an advisory block while the active structure omits it would ship an internal instruction/example contradiction; the template therefore receives an additive-only advisory-block insertion.
- `check-issue` `## Review Contract` already prioritizes "unnecessary net complexity growth" as blocking; the advisory complements it (blocking = growth without defensible reason; advisory = measured attributes regardless of reason).
- `implement-issue` step 7 self-check and the Mandatory QA Reviewer Pass both check contract compliance only; neither carries a quality metric. The seed's no-self-check claim is confirmed. Step 8 already delegates to a dedicated section (`## Mandatory QA Reviewer Pass`), so a step-7 bullet delegating to a new `## Quality Self-Check` section follows the skill's own established pattern.
- The four files are role-swap identical today (verified by normalized diff at import), so the lockstep acceptance criterion has a clean baseline.
- Skill-size pressure: check-issue is 249 lines, implement-issue 221; `.claude/docs/quality-standards.md` Part II budgets skill bodies under 500 lines and recommends progressive disclosure via detail files, which the sidecar placement honors.

## Judge Synthesis

Both consultants converged on the same architecture — one eight-file change, four byte-identical sidecars, no new lifecycle mechanism, unchanged blocking composition, calibration during check phase — and the two rebuttal rounds resolved every mechanical difference on evidence:

- **Insertion mechanics (Claude's position, adopted by Codex):** dedicated sections (`## Advisory Quality Pass` in check-issue, `## Quality Self-Check` in implement-issue) rather than unpinned edits to existing numbered lists; a one-bullet step-7 delegation avoids renumbering steps 8–11.
- **Canonical template consistency (Codex's correction, conceded by Claude):** the `## Review Addendum Format` fenced template is self-described as the active structure, so it gains the `#### Advisory (non-blocking)` block in both reviewer examples, additively only; byte-freezes re-scope from section granularity to contract granularity.
- **Severity-independent evidence (Codex's correction, conceded by Claude):** severity orders attention; reproducibility governs whether a numeric claim may be asserted. Exact procedure or `not measured` — no proxy values for Sonar cognitive complexity or Visual Studio rebased MI, no cyclomatic-as-cognitive substitution.
- **Proportional QA reproduction (Codex's rule, adopted over Claude's generic sample):** QA reproduces every reported threshold exceedance, inspects every `not measured`/non-applicable basis, and samples below-threshold calculations; cost is bounded by the emitted risk set, not the diff size.
- **Stable IDs with persistence (merged):** `AQ-<DIMENSION>-<NN>` IDs are artifact-local labels, not a registry (Claude's refinement); a persistent item retains its ID across in-place refreshes and only genuinely new items receive new IDs (Codex's round-2 correction — automatic renumbering would let an operator promotion silently point at a different item).
- **Promotion ownership (the one genuine seam, resolved identically by both in round 2):** the settled "any phase" promotion routes through the phase's existing mandatory checklist — during implementation, a promoted item enters the main implementation checklist as a normal plan item; during review, it enters the owning reviewer's `#### Fix Checklist`. This honors both the settled fork and the owner-written-subsection rule without any new mechanism.
- **Durable lockstep (Claude's addition, adopted by Codex):** the one-sentence mirror clause in each SKILL.md complements the one-time hash/diff acceptance checks with an on-disk contract future edits can be reviewed against.

Neither consultant's simpler alternative survives: Claude's half-size sidecar cannot reproduce the five calibration findings deterministically, and Codex's "nothing extra" framing already equals the merged shape. No unresolved fork remains.

## Decision

Adopt the merged plan exactly as synthesized in the Detailed Checklist below: four byte-identical measurement-contract sidecars; check-issue gains a dedicated `## Advisory Quality Pass` section plus an additive-only template update; implement-issue gains a step-7 delegation bullet, a dedicated `## Quality Self-Check` section, and a proportional QA evidence-validation extension; stable artifact-local `AQ-` IDs with persistence across refresh; the three-state distinction and severity-independent evidence rules written into the sidecar and both skills; two-route operator promotion; written lockstep clauses plus mechanical parity proofs; calibration over motion-driver-coverage during this issue's check phase. Planning is complete and awaits operator approval.

## Decision Framing

All seven forks were resolved by the operator during the planning grill (2026-07-12); consultants treated them as settled. Synthesis sharpened one fork's mechanics without reopening it:

1. **Placement of the standards text.** Settled: one `advisory-quality-standards.md` sidecar inside each of the four skill folders — four copies, no shared folders; each SKILL.md references only its own sidecar.
2. **Markdown-only changed surfaces.** Settled: agent-markdown Tier-2 band drawn from `.claude/docs/quality-standards.md` Part II.
3. **Where implement-issue records self-check results.** Settled: a prose `### Quality Self-Check` block in the issue's `implementation/plan.md` plus a one-line Addendum Log entry. Synthesis pinned: exactly one active block, refreshed in place; history lives only in the Addendum Log.
4. **Advisory-to-fix promotion mechanics.** Settled: explicit operator instruction in any phase; no new mechanism. Synthesis pinned the ownership mechanics: promotion during implementation planning/execution enters the main implementation checklist as a normal mandatory plan item; promotion during review enters the owning reviewer's `#### Fix Checklist`. Both routes reuse the phase's existing mandatory checklist and respect owner-written reviewer subsections.
5. **Missing timing budget.** Settled: low-severity "no declared timing budget" bullet plus the always-on qualitative hot-loop scan.
6. **Citation re-verification.** Settled: three-way corroborated NIST/McCabe 10/15 wording accepted; no re-fetch.
7. **Calibration acceptance run.** Settled: actual run over the motion-driver-coverage surface during this issue's check phase.

## Detailed Checklist

### Workstream A — Standards sidecar content

- [ ] Author `advisory-quality-standards.md` once as a single payload in scratch, then copy byte-identically into the four skill folders; verify with a 4-way byte/hash diff before touching any SKILL.md.
- [ ] Sidecar shape: plain markdown, no YAML frontmatter, `# Advisory Quality Standards` title, short table of contents.
- [ ] Section order: purpose and precedence (advisory-only; blocking contract takes precedence when the same evidence proves a regression or unjustified net complexity growth); applicability (opens with the one-step Tier-2 band-selection rule keyed to the changed file's language/type; Tier 1 applies to new/modified surfaces only; unchanged pre-existing debt is context unless the change worsens it or creates a new clone/dependency relationship); Tier-1 table (11 dimensions × measure × threshold × source); Tier-2 bands (Python, CSS, HTML/accessibility, web performance, agent markdown); severity calibration (orders advisory attention only); exact measurement rules; report format; optional analyzers; sources and misuse caveats.
- [ ] State the three-state distinction explicitly: skipped/fabricated pass = workflow-compliance defect; measured exceedance = advisory; operator-promoted item = normal required fix.
- [ ] Exact measurement rules per numeric dimension: cyclomatic complexity states base value, counted branch constructs, boolean-operator and switch/case treatment, and exclusions (comments, strings, type syntax, non-control-flow ternaries); cognitive complexity uses the published Sonar algorithm or reports `not measured` (never cyclomatic or intuition as a substitute); Maintainability Index names the Visual Studio rebased formula and its Halstead inputs or reports `not measured` (a line-count proxy is not an MI value); duplication reports both changed-surface density and every qualifying clone family; execution speed separates measured budget regression from the qualitative hot-loop scan, with the low-severity "no declared timing budget" note when no budget exists.
- [ ] Evidence rules are severity-independent: every numeric item carries method/command, measured value, threshold, and source, or is `not measured` with reason plus the smallest optional analyzer that would produce the number; qualitative-by-kind dimensions stay qualitative.
- [ ] Define stable advisory IDs `AQ-<DIMENSION>-<NN>`: artifact-local labels scoped to the active Quality Self-Check block or review subsection (no cross-issue registry); a persistent item retains its ID across in-place refreshes; only genuinely new items receive new IDs.
- [ ] Report format: severity-ordered one-line prose bullets, one bullet per dimension-and-surface with repeated violations and clone families aggregated; prose-only examples; explicit prohibition on checkbox syntax anywhere in advisory output.
- [ ] Quote every threshold at exact published precision (170 KB total critical-path vs 100 KB JS slice; Visual Studio rebased MI named explicitly; axe best-practice labeled as best-practice, not WCAG conformance; flake8 max-complexity stated as recommended setting, not shipped default; Fowler's Beck-rule ordering noted as the community-standard reordering; NIST/McCabe 10/15 cited on corroboration per settled fork 6).
- [ ] Author the agent-markdown band from `.claude/docs/quality-standards.md` Part II: always-loaded context files under 200 lines / skill bodies under 500 lines, cross-file duplication, heading discipline (MD001/MD025/MD036), cross-file contradiction check, deletion-test smells.
- [ ] Carry the seed's `## Doc/Code Tensions` caveats into the standards text beside the dimensions they guard.
- [ ] Place one byte-identical copy in each of the four skill folders.

### Workstream B — check-issue (both mirrors)

- [ ] Insert a new `## Advisory Quality Pass` section between `## Review Standard` and `## Review Addendum Format`.
- [ ] The section carries, in order: the folder-local sidecar reference with the one-sentence lockstep clause; the four-step ordering (1. decide blocking contract findings under the unchanged `## Review Contract`; 2. measure the diff-bounded quality surface against the sidecar; 3. persist the advisory inside the current reviewer's owned subsection; 4. compose lifecycle state from required-fix checklist items exactly as before); the capture format definition with a small fenced prose-only example under the `#### Advisory (non-blocking)` heading (single spelling everywhere) and the fixed lead sentence "These items have no bearing on merge readiness unless the operator explicitly promotes a named item."; the no-exceedance rule (a prose statement plus any required `not measured` or no-timing-budget note); the checkbox-syntax prohibition; the Addendum Log one-liner rule (reviewer identity, advisory item count, measurement gaps — never the full advisory prose); and the review-phase promotion sentence (on explicit operator instruction naming an `AQ-` ID, copy that item into the same reviewer's `#### Fix Checklist` as a normal unchecked item, record advisory provenance, leave the advisory bullet in place as evidence).
- [ ] Additive-only template update: insert the `#### Advisory (non-blocking)` block (lead sentence plus one example prose bullet, no checkbox syntax) after each reviewer's `#### Fix Checklist` inside the `## Review Addendum Format` fenced example; the section's prose paragraph stays byte-identical.
- [ ] Extend `## Output Standard`'s default output shape: when the advisory pass produced items, the terminal-facing response includes an easy-to-scan advisory summary table (columns: `AQ-` ID, severity, dimension, measured vs threshold, smallest remedy) above the footer block; when the advisory pass produced no items, no table and one prose line stating so.
- [ ] Amend `## Output Standard`'s Next-step rules with one defined advisory exception to "do not add general suggestions or optional ideas": when the review verdict is merge-ready but open advisory items exist, the Next-step sentence appends the optional quality-fix suggestion in a fixed shape — e.g. `Next step: Approve D-merge to finish the issue, or rerun implement-issue first to fix the advisory quality items.` The suggestion names no specific `AQ-` IDs (the table above carries them) and appears only on merge-ready verdicts; blocked verdicts keep today's wording unchanged.
- [ ] Leave `## Review Contract` and `## Review Standard` byte-untouched.

### Workstream C — implement-issue (both mirrors)

- [ ] Add one bullet to Execution Workflow step 7 delegating to `## Quality Self-Check`; no renumbering of steps 8–11.
- [ ] Insert a new `## Quality Self-Check` section immediately before `## Mandatory QA Reviewer Pass`, carrying: the folder-local sidecar reference with the lockstep clause; the scope rule (inventory new/modified surfaces plus directly created clone/dependency relationships; band selection first; "dimension not applicable to this diff" one-liners permitted so small diffs stay proportional); the recording rule (exactly one active prose-only `### Quality Self-Check` block in the issue's `implementation/plan.md`, refreshed in place on later passes, plus a one-line Addendum Log entry per pass); the report fields (same `AQ-` IDs and fields as check-issue, plus assessed changed-file inventory and measurement method/command); honest outcomes (exceedances, justified non-applicability, `not measured` with reason and smallest analyzer); the no-auto-fix rule (an advisory exceedance is fixed only when the implementation plan already requires it or the operator explicitly orders it); and the implementation-phase promotion route (an operator-promoted item enters the main implementation checklist as a normal mandatory plan item).
- [ ] Extend `## Mandatory QA Reviewer Pass` with the proportional evidence-validation rule: confirm the self-check covered the actual changed-file inventory; reproduce every reported threshold exceedance; inspect the basis of every `not measured` or non-applicable result; sample below-threshold calculations where nothing makes them mechanically reproducible; missing or unsupported self-check evidence is a workflow-compliance defect (a normal verification gap), while reproduced exceedances remain advisory.
- [ ] Leave transition/finalization semantics byte-identical apart from these narrow insertions.

### Workstream D — Verification and parity

- [ ] Pairwise normalized diff of both SKILL.md pairs shows role-swap-only differences; the invariant two-reviewer template in check-issue is preserved identically in both mirrors.
- [ ] 4-way byte/hash diff of the four sidecar copies shows identical files.
- [ ] Lockstep clause present beside the sidecar reference in all four SKILL.md files.
- [ ] Grep all new advisory definitions and examples for unchecked `- [ ]` syntax; require zero matches.
- [ ] Contract-granular byte-freezes: `## Review Contract` and `## Review Standard` byte-identical to pre-change; `## Review Addendum Format` and check-issue `## Output Standard` verified additively (every pre-change line still present; only the advisory table rule and the single Next-step exception inserted); implement-issue transition/finalization and both skills' `D-merge` gating text byte-identical to pre-change.
- [ ] Confirm no rows are added to `.claude/docs/reference-index.md` (targets are global files outside indexed scopes).
- [ ] Calibration run: during this issue's check phase, apply the advisory procedure to the motion-driver-coverage surface in this repo and confirm the five known findings reproduce with metric, measured value, threshold, and source; confirm the block-level clone reports despite a passing <3% density gate; record any mismatch as calibration evidence rather than silently adjusting thresholds.

## Acceptance Criteria

- Each of the four skill folders carries a byte-identical `advisory-quality-standards.md` sidecar defining the Tier-1 + Tier-2 standards (dimensions, measures, thresholds, sources), including the agent-markdown band, the exact per-metric measurement rules, the `not measured` honesty rules, the severity-independent evidence rules, the `AQ-` ID definition with persistence-across-refresh, and the three-state distinction.
- Both `check-issue` copies carry the `## Advisory Quality Pass` section with the four-step ordering and reference their own sidecar with the lockstep clause; the `## Review Addendum Format` template shows the advisory block in both reviewer examples via an additive-only edit.
- Both `implement-issue` copies carry the step-7 delegation bullet, the `## Quality Self-Check` section, and the proportional QA evidence-validation extension, and reference their own sidecar with the lockstep clause.
- The advisory lens is structurally incapable of changing phase composition: no unchecked checkbox format anywhere in advisory definitions, examples, or prescribed output; explicit "no bearing on merge readiness" wording; `## Review Contract`, `## Review Standard`, and `D-merge` gating text byte-identical to pre-change.
- The SKILL.md pairs differ pairwise only by Claude↔Codex role swaps; the four sidecar copies are byte-identical to each other.
- An actual calibration run over the motion-driver-coverage surface during this issue's check phase reproduces its five findings with metric, measured value, threshold, and source cited; block-level clones are reported even when duplication density passes the < 3% gate, and dead representable states are reported alongside dead exports.
- Advisory output selects the correct Tier-2 band for the changed file's language (including the agent-markdown band for prose-only surfaces), reports a low-severity note when no timing budget is declared, and does not label axe best-practice rules as WCAG conformance failures.
- Operator promotion works by naming an `AQ-` ID and routes correctly by phase: implementation-phase promotions land in the main implementation checklist; review-phase promotions land in the owning reviewer's `#### Fix Checklist` with provenance recorded.
- A merge-ready check-issue run with open advisory items ends with the advisory summary table in the response body and a Next-step sentence carrying the optional rerun-implement-issue suggestion; a merge-ready run with no advisory items and any blocked verdict keep today's output wording unchanged.

## Constraints And Exclusions

- Advisory findings must never route an issue to `C-fix`, block `C-ready`, or gate `D-merge`; an explicit operator instruction naming the `AQ-` item is the only path from advisory to required fix, routed per phase (implementation → main implementation checklist; review → owning reviewer's `#### Fix Checklist`).
- No mandatory new tooling or dependencies in the measurement procedure; no proxy values — exact procedure or `not measured`.
- No shared folders in the global skill homes; the standards sidecar is duplicated per skill folder, four times (operator-locked).
- Do not relitigate the existing blocking review contract; the advisory complements, never shadows, the blocking complexity-growth priority.
- Do not add the advisory lens to other lifecycle skills in this issue.
- Cite thresholds at exact published precision (see Workstream A); NIST/McCabe 10/15 accepted on three-way corroboration without re-fetch.

## Done Means

All four skill mirror files carry the same advisory quality lens (role swaps aside), a review or implementation pass produces a severity-ordered, source-cited, ID-labeled, non-blocking advisory report with honest `not measured` handling, and phase composition and merge gating behave byte-identically to before the change.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` - live review-contract surface; confirmed `## Review Contract` blocking priority wording, `## Review Standard` phase-composition mechanism, and the `## Review Addendum Format` "Use this active structure" normative lead sentence.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` - live execution-contract surface; confirmed absence of any quality self-check in Execution Workflow and QA pass, and the step-8 delegation pattern the new section follows.
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` - mirror; verified role-swap identical to the Claude copy at import.
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` - mirror; verified role-swap identical to the Claude copy at import.
- `issues/config.yaml` - grounding configuration and lifecycle routing.
- `issues/.scripts/lifecycle.ts` - `createIssueState` signature used for `state.yaml` creation; `phase`/`transition` verbs used for lifecycle state.
- `.claude/docs/llm-context.md` - issue-lifecycle vocabulary source.
- `.claude/docs/quality-standards.md` - operator-referenced companion standards document (Part II skill-size budgets, progressive disclosure, single-source and instruction/example-agreement rules relied on throughout).
- `.claude/docs/reference-index.md` - index entry point (partial read: Skills section only; the issue targets global skill files outside indexed scopes).

## Doc/Code Tensions

- **Mirror lockstep rule is asserted, not written.** The seed and `consult-issue` document the Claude↔Codex mirror rule, but neither `check-issue` nor `implement-issue` SKILL.md states it for its own pair. Resolved by this plan: the one-sentence lockstep clause beside each sidecar reference makes the contract durable on disk; the parity checks remain the mechanical proof.
- **Skill-size budget vs. inline tables.** `.claude/docs/quality-standards.md` Part II budgets skill bodies under 500 lines and prescribes progressive disclosure; resolved by the per-skill sidecar placement (settled fork 1). The residual tension is four duplicated sidecar copies versus the same doc's single-source-of-truth rule; the operator locked the duplication explicitly, so byte-identity checks plus the written lockstep clause are the drift guards.
- **Canonical template is normative.** `## Review Addendum Format` self-describes as "Use this active structure" (confirmed live during rebuttal round 2), so freezing it while requiring an advisory block elsewhere would create an instruction/example contradiction; resolved by the additive-only template edit with contract-granular byte-freezes.
- **Promotion ownership seam in settled fork 4.** "Any phase" promotion collides with owner-written reviewer subsections when promotion happens before any review exists; resolved without reopening the fork by the two-route rule (implementation phase → main implementation checklist; review phase → owning reviewer's `#### Fix Checklist`).
- **Web-cited thresholds not re-fetched this pass.** The seed's primary-source URLs were verified during the 2026-07-12 seeding research pass; the seed's own tension list (MI scale conflation, cognitive-complexity default location, 170 KB precision, axe best-practice labeling, flake8 default, GitClear gated figures, Beck ordering debate, qualitative hot-loop rule, NIST/McCabe PDF corroboration) carries forward into the sidecar's misuse caveats.
- Inherited from seed: the check-issue Review Contract already names "unnecessary net complexity growth" as a blocking priority; the advisory lens complements, not shadows, that blocking judgment (blocking = growth without defensible reason; advisory = measured attributes regardless of reason). Confirmed against the live surface.

## Addendum Log

- 2026-07-12: Issue imported from portable seed `issues/open/quality-advisory-standards.md`; all file anchors re-resolved and confirmed; mirror lockstep verified; seven decision forks queued for the planning grill.
- 2026-07-12: Planning grill round 1 — operator settled all seven forks; answers integrated into scope, deliverables, decision framing, checklist, acceptance criteria, and constraints.
- 2026-07-12: Both independent planning positions and two rebuttal rounds per consultant completed (operator-requested deeper debate in round 2); consultants converged on all mechanics.
- 2026-07-12: Planning synthesis — merged both positions and all four rebuttals into this brief; pinned dedicated-section insertion, additive template update, severity-independent evidence rules, proportional QA reproduction, persistent artifact-local `AQ-` IDs, two-route promotion ownership, and written lockstep clauses; no unresolved forks; awaiting operator approval.
- 2026-07-12: Operator note integrated post-synthesis — check-issue's terminal response must surface advisory results as a scannable summary table, and merge-ready verdicts with open advisory items append the optional rerun-implement-issue suggestion to the Next-step line; Workstream B gains the narrow additive `## Output Standard` extension with a single defined exception to its no-optional-suggestions rule.

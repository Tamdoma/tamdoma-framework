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

## Observed Symptom

A contract review can verify every plan item and full framework verification green, and still hand the operator merge-ready code containing: a constant re-inlined as a string literal beside its own definition (DRY miss), a 62-line file that is a 100% clone of its sibling after an identifier rename, a 151-line function with ~61 decision points, exported contract constants no consumer reads, and a re-parse-per-comparison hot loop. None violated the implementation plan, so no agent had a contract obligation to report them. Confirmed against live surfaces: `check-issue` `## Review Contract` names "unnecessary net complexity growth" with no measurement standard; `implement-issue` Execution Workflow step 7 is a plan-conformance self-check with no quality metric.

## Expected Behavior

Both skills carry a defined, objective, non-blocking quality lens:

- `implement-issue` runs a quality self-check against the standards before declaring implementation complete and records measured results (or justified exceedances) in the implementation artifacts so the reviewer inherits the numbers.
- `check-issue` measures the implementation surface against the same standards and emits an "Advisory (non-blocking)" block inside the reviewer's own `## Review Addendum` subsection — prose bullets, never unchecked `- [ ]` items, so the advisory can never flip phase composition to `C-fix` or gate `D-merge` (composition keys off unchecked items in reviewer `#### Fix Checklist` blocks; prose bullets are structurally invisible to it).
- Advisory findings cite the metric, the measured value, the published threshold, the primary source, and the smallest suggested remedy; the operator opts into fixes explicitly.

## Deliverables

- `advisory-quality-standards.md` sidecar in each of the four skill folders carrying the Tier-1 cross-language table (11 dimensions), the Tier-2 language bands (Python, CSS, HTML/accessibility, web performance, plus an agent-markdown band drawn from `.claude/docs/quality-standards.md` Part II), the severity calibration, and the tool-free measurement procedure with optional analyzers named as upgrades.
- `check-issue` (both mirrors): post-findings advisory pass referencing the skill's own sidecar, "Advisory (non-blocking)" capture format inside the reviewer's own subsection, one-line Addendum Log mention, explicit no-bearing-on-merge-readiness wording, low-severity "no declared timing budget" rule, operator opt-in promotion wording (named advisory items enter the reviewer Fix Checklist as normal unchecked items only on explicit operator instruction).
- `implement-issue` (both mirrors): pre-completion quality self-check step referencing the skill's own sidecar; measured results or justified exceedances recorded as a prose "Quality Self-Check" block in the issue's `implementation/plan.md` plus a one-line Addendum Log entry, so the reviewer inherits the numbers.
- Lockstep parity: all eight files updated in one pass; SKILL.md pairs differ only by role swaps; the four sidecar copies are content-identical.

## Inputs Reviewed

- `issues/open/quality-advisory-standards.md` (seed; `seed_path` in `state.yaml`)
- `.claude/docs/quality-standards.md` (operator-referenced companion standards document)
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` (live target surfaces; Codex mirrors verified role-swap identical)
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts` (`createIssueState`)
- `.claude/docs/llm-context.md` (vocabulary), `.claude/docs/reference-index.md` (index, partial)

## Findings

- `check-issue` phase composition operates on "any present subsection with an open required-fix item" (`## Review Standard` item 6); an advisory delivered as prose bullets inside the reviewer's own subsection cannot affect it. The seed's structural-incapability claim is confirmed.
- `check-issue` `## Review Contract` already prioritizes "unnecessary net complexity growth" as blocking; the advisory must complement it (blocking = growth without defensible reason; advisory = measured attributes regardless of reason).
- `implement-issue` step 7 self-check and the Mandatory QA Reviewer Pass both check contract compliance only; neither carries a quality metric. The seed's no-self-check claim is confirmed.
- Both target skills already carry the same `## Codebase Grounding` / `## Activation And Fallback` prose blocks; a new shared section follows the same insertion pattern.
- The four files are role-swap identical today (verified by normalized diff at import), so the lockstep acceptance criterion has a clean baseline.
- Skill-size pressure: check-issue is 249 lines, implement-issue 221; `.claude/docs/quality-standards.md` Part II budgets skill bodies under 500 lines and recommends progressive disclosure via detail files. Inlining both tier tables (~60 seed lines) in all four files quadruplicates a large table.

## Decision Framing

All seven forks were resolved by the operator during the planning grill (2026-07-12); consultants treat these as settled and do not re-open them:

1. **Placement of the standards text.** Settled: one `advisory-quality-standards.md` sidecar inside each of the four skill folders — four copies, no shared folders in the global skill homes; each SKILL.md references only its own sidecar.
2. **Markdown-only changed surfaces.** Settled: add an agent-markdown Tier-2 band drawn from `.claude/docs/quality-standards.md` Part II (file-length budgets, cross-file duplication, heading discipline, contradiction check), so prose-only issues are measured rather than skipped.
3. **Where implement-issue records self-check results.** Settled: a prose "Quality Self-Check" block written into the issue's `implementation/plan.md` plus a one-line Addendum Log entry.
4. **Advisory-to-fix promotion mechanics.** Settled: explicit operator instruction in any phase; the receiving skill adds the named advisory item(s) to the reviewer Fix Checklist as normal unchecked items, gating like any other finding from then on. No new mechanism.
5. **Missing timing budget.** Settled: report "no declared timing budget" as a low-severity advisory bullet and always run the qualitative hot-loop scan.
6. **Citation re-verification.** Settled: accept the three-way corroborated NIST/McCabe 10/15 wording; no re-fetch required before locking citation prose.
7. **Calibration acceptance run.** Settled: an actual run — during this issue's own check phase, apply the new advisory procedure to the motion-driver-coverage surface in this repo and confirm the five known findings reproduce with metric, measured value, threshold, and source.

## Recommended Direction

Adopt the seed's Tier-1 (11 dimensions) and Tier-2 (Python/CSS/HTML-accessibility/web-performance, plus the operator-added agent-markdown band) standards tables at their published precision, the severity calibration (high/medium/low, advisory-internal, never phase-affecting), the check-issue post-findings advisory pass with the "Advisory (non-blocking)" prose-block capture format, the implement-issue pre-completion self-check recorded in `implementation/plan.md`, per-skill sidecar placement (four content-identical copies), and the eight-file lockstep rule. All Decision Framing forks are operator-settled; consultant positions argue the how, not the whether.

## Detailed Checklist

### Workstream A — Standards sidecar content

- [ ] Author `advisory-quality-standards.md`: Tier-1 table (11 dimensions × measure × threshold × source), Tier-2 bands (Python, CSS, HTML/accessibility, web performance, agent markdown), severity calibration, tool-free measurement procedure, optional-analyzer upgrade list.
- [ ] Author the agent-markdown band from `.claude/docs/quality-standards.md` Part II: always-loaded context files under 200 lines / skill bodies under 500 lines, cross-file duplication, heading discipline (MD001/MD025/MD036), cross-file contradiction check, deletion-test smells.
- [ ] Quote every threshold at exact published precision (170 KB total critical-path vs 100 KB JS slice; Visual Studio rebased MI named explicitly; axe best-practice labeled as best-practice, not WCAG conformance; flake8 max-complexity stated as recommended setting, not shipped default; Fowler's Beck-rule ordering noted as the community-standard reordering; NIST/McCabe 10/15 cited on corroboration per settled fork 6).
- [ ] Include the low-severity "no declared timing budget" rule and the always-on qualitative hot-loop scan in dimension 11.
- [ ] Carry the seed's `## Doc/Code Tensions` caveats into the standards text where they guard against misuse.
- [ ] Place one content-identical copy in each of the four skill folders (`~/.claude/skills/check-issue/`, `~/.codex/skills/check-issue/`, `~/.claude/skills/implement-issue/`, `~/.codex/skills/implement-issue/`).

### Workstream B — check-issue (both mirrors)

- [ ] Add the post-findings advisory pass over the changed surface, referencing the skill's own `advisory-quality-standards.md` sidecar.
- [ ] Define the "Advisory (non-blocking)" capture format: prose bullets inside the reviewer's own `### Review - <Agent>` subsection, severity-ordered, each citing metric / measured value / threshold / source / smallest remedy; explicit "no bearing on merge readiness" wording.
- [ ] Add the one-line Addendum Log mention per advisory pass.
- [ ] Add the opt-in promotion sentence: only an explicit operator instruction moves a named advisory item into the reviewer Fix Checklist as a normal unchecked item.
- [ ] Leave `## Review Contract` blocking priorities and all phase-composition text byte-untouched.

### Workstream C — implement-issue (both mirrors)

- [ ] Add the pre-completion quality self-check against the same sidecar standards.
- [ ] Define the recording rule: a prose "Quality Self-Check" block in the issue's `implementation/plan.md` (measured values or one-line justified exceedances) plus a one-line Addendum Log entry.
- [ ] Wire the self-check into the existing Execution Workflow without renumbering hazards to machine-parsed text.

### Workstream D — Verification and parity

- [ ] Pairwise normalized diff of both SKILL.md pairs shows role-swap-only differences; byte diff of the four sidecar copies shows content-identical files.
- [ ] Confirm no unchecked `- [ ]` syntax exists anywhere in the advisory format definition or examples.
- [ ] Calibration run: during this issue's check phase, apply the advisory procedure to the motion-driver-coverage surface in this repo and confirm the five known findings reproduce with metric, measured value, threshold, and source.
- [ ] Confirm `D-merge` gating text and `transition` semantics in both skills are byte-identical to pre-change.

## Acceptance Criteria

- Each of the four skill folders carries a content-identical `advisory-quality-standards.md` sidecar defining the Tier-1 + Tier-2 standards (dimensions, measures, thresholds, sources), including the agent-markdown band.
- Both `check-issue` copies reference their own sidecar and define the non-blocking capture format inside the reviewer's own subsection plus the operator opt-in promotion rule.
- Both `implement-issue` copies reference their own sidecar and define the pre-completion self-check with results recorded as a "Quality Self-Check" prose block in the issue's `implementation/plan.md` plus an Addendum Log line.
- The advisory lens is structurally incapable of changing phase composition: no unchecked checkbox format, explicit "no bearing on merge readiness" wording, `D-merge` gating text untouched.
- The SKILL.md pairs differ pairwise only by Claude↔Codex role swaps; the four sidecar copies are byte-identical to each other.
- An actual calibration run over the motion-driver-coverage surface during this issue's check phase reproduces its five findings with metric, measured value, threshold, and source cited; block-level clones are reported even when duplication density passes the < 3% gate, and dead representable states are reported alongside dead exports.
- Advisory output selects the correct Tier-2 band for the changed file's language (including the agent-markdown band for prose-only surfaces), reports a low-severity note when no timing budget is declared, and does not label axe best-practice rules as WCAG conformance failures.

## Constraints And Exclusions

- Advisory findings must never route an issue to `C-fix`, block `C-ready`, or gate `D-merge`; an explicit operator instruction naming the item is the only path from advisory to required fix (it then enters the reviewer Fix Checklist as a normal unchecked item).
- No mandatory new tooling or dependencies in the measurement procedure.
- No shared folders in the global skill homes; the standards sidecar is duplicated per skill folder, four times (operator-locked).
- Do not relitigate the existing blocking review contract.
- Do not add the advisory lens to other lifecycle skills in this issue.
- Cite thresholds at exact published precision (see Workstream A); NIST/McCabe 10/15 accepted on three-way corroboration without re-fetch.

## Done Means

All four skill mirror files carry the same advisory quality lens (role swaps aside), a review or implementation pass produces a severity-ordered, source-cited, non-blocking advisory report, and phase composition and merge gating behave byte-identically to before the change.

## Grounding Anchors

- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` - live review-contract surface; confirmed `## Review Contract` blocking priority wording and `## Review Standard` phase-composition mechanism.
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` - live execution-contract surface; confirmed absence of any quality self-check in Execution Workflow and QA pass.
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` - mirror; verified role-swap identical to the Claude copy at import.
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` - mirror; verified role-swap identical to the Claude copy at import.
- `issues/config.yaml` - grounding configuration and lifecycle routing.
- `issues/.scripts/lifecycle.ts` - `createIssueState` signature used for `state.yaml` creation.
- `.claude/docs/llm-context.md` - issue-lifecycle vocabulary source.
- `.claude/docs/quality-standards.md` - operator-referenced companion standards document (Part II skill-size budgets inform Decision Framing 1).
- `.claude/docs/reference-index.md` - index entry point (partial read: Skills section only; the issue targets global skill files outside indexed scopes).

## Doc/Code Tensions

- **Mirror lockstep rule is asserted, not written.** The seed and `consult-issue` document the Claude↔Codex mirror rule, but neither `check-issue` nor `implement-issue` SKILL.md states it for its own pair. The four files are role-swap identical today (verified), so behavior matches the asserted contract; the rule itself lives only in `consult-issue` prose and this seed.
- **Skill-size budget vs. inline tables.** `.claude/docs/quality-standards.md` Part II budgets skill bodies under 500 lines and prescribes progressive disclosure; resolved by the per-skill sidecar placement (settled fork 1), which keeps SKILL.md near current size. The residual tension is four duplicated sidecar copies versus the same doc's single-source-of-truth rule; the operator locked the duplication explicitly (no shared folders in the global skill homes), so Workstream D's byte-identity check is the drift guard.
- **Web-cited thresholds not re-fetched this pass.** The seed's primary-source URLs were verified during the 2026-07-12 seeding research pass; this import pass re-resolved the file anchors (all confirmed) but did not re-fetch the URLs. The seed's own tension list (MI scale conflation, cognitive-complexity default location, 170 KB precision, axe best-practice labeling, flake8 default, GitClear gated figures, Beck ordering debate, qualitative hot-loop rule, NIST/McCabe PDF corroboration) carries forward unchanged.
- Inherited from seed: the check-issue Review Contract already names "unnecessary net complexity growth" as a blocking priority; the advisory lens must complement, not shadow, that blocking judgment (blocking = growth without defensible reason; advisory = measured attributes regardless of reason). Confirmed against the live surface this pass.

## Addendum Log

- 2026-07-12: Issue imported from portable seed `issues/open/quality-advisory-standards.md`; all file anchors re-resolved and confirmed; mirror lockstep verified; seven decision forks queued for the planning grill.
- 2026-07-12: Planning grill round 1 — operator settled all seven forks (per-skill sidecar ×4 with no shared folders, agent-markdown band, Quality Self-Check block in implementation plan.md, operator-instruction opt-in, low-severity no-budget note, corroborated NIST/McCabe citations, actual calibration run over motion-driver-coverage); answers integrated into scope, deliverables, decision framing, checklist, acceptance criteria, and constraints.

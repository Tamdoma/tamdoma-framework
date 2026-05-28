# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/P-draft-03p-pr-skill-contracts/`

## User Intent Snapshot

Requested change: Decide whether the PR blueprint needs new framework skills and define their shape according to the framework skill creation standards.

Outcome sought: A skill plan that uses existing skills where they fit and proposes new skills only when the deliverable class is distinct enough to pass the skill gates.

Why this matters now: The workflow includes prompt orchestration, research QA, PR copy, PDF rendering, article writing, journalist pitching, and browser evidence. Some of these are not covered by existing SEO or writing skills.

Constraints and exclusions: Follow skill naming conventions and skill-shape rules. Do not invent broad multi-mode skills. Do not create skills in this planning leaf.

Decision trigger: The plan is ready when it names which capabilities can reuse existing skills and which should become new `write-*`, `test-*`, or `dev-*` skills/subroutines.

## Scope

- Apply the direct ask, single outcome, and single reason-to-change gates from the framework skill guidance.
- Inspect existing `write-*`, `test-*`, `dev-*`, and `meta-*` skills for fit.
- Propose new skill names only when existing skills do not own the outcome.
- Decide whether prompt templates should be subroutines inside a PR skill or standalone skills.

## Non-Goals

- Do not create new skill folders.
- Do not modify `write-content` or `write-draft-pitch-copy`.
- Do not decide final implementation details for every subroutine.

## Deliverables

- Skill sufficiency assessment.
- Recommended new skills and subroutines.
- Implementation checklist for future skill creation.

## Inputs Reviewed

- `.claude/guides/creating-skills.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-draft-pitch-copy/SKILL.md`
- `.claude/skills/test-audit-deliverable/`
- `.claude/skills/test-verify/`
- `.claude/skills/dev-create-pitch/`

## Findings

- `write-content` writes website copy from IA/wireframes. It is not a natural owner for data-led PR research, press release generation, or journalist outreach copy.
- `write-draft-pitch-copy` is for client pitch presentations, not journalist outreach pitch emails.
- The framework naming guide allows `write`, `test`, and `dev` prefixes; controlled verbs include `draft`, `audit`, `test`, and `build`.
- Skill guidance says each skill should produce one class of deliverable. A single "do all PR" skill would be too wide.

## Recommended Skill Split

Recommended new skills:

1. `write-draft-pr-campaign` - owns angle ideation, approved-angle handoff, research prompt templates, press release markdown, research article markdown, and journalist pitch markdown as a single PR campaign writing deliverable family. This can be one skill if subroutines partition the phases and the deliverable family remains "PR campaign content pack."
2. `test-audit-pr-research` - owns the independent research QA prompt/check and emits approve/revise/blocked research QA status.
3. `dev-build-pr-pdf` - owns converting approved press release markdown into a styled PDF using the design-system gate.

Possible alternative:

- Split `write-draft-pr-campaign` into `write-draft-press-release`, `write-draft-research-article`, and `write-draft-journalist-pitch`. This has cleaner single-outcome boundaries but risks over-fragmenting a workflow where all three consume the same QA-approved research bundle.

Codex's planning bias is to start with `write-draft-pr-campaign` plus explicit subroutines because the blueprint is campaign-pack-oriented, not one-off copy oriented.

## Detailed Checklist

### Skill Gate Checks

- [ ] Confirm each proposed skill can be requested by name.
- [ ] Confirm each proposed skill produces one class of deliverable.
- [ ] Confirm each proposed skill has one reason to change.
- [ ] Confirm subroutine candidates are not independently requestable.
- [ ] Confirm skill names use `[prefix]-<verb>-<object>[-<qualifier>]`.

### Proposed `write-draft-pr-campaign`

- [ ] Include `kit/quickref.md`.
- [ ] Include `kit/contracts.md` for raw markdown block and artifact rules.
- [ ] Include subroutines for `planning/fill-master-prompt`, `planning/generate-angle-options`, `drafting/draft-press-release`, `drafting/draft-research-article`, and `drafting/draft-journalist-pitch`.
- [ ] Require source prompt, business context, selected angle, research bundle, and research QA status as inputs according to phase.
- [ ] Halt on missing research QA approval before final drafting.

### Proposed `test-audit-pr-research`

- [ ] QA-check source access ledger, method, calculations/proxies, substitutions, limitations, and placeholder absence.
- [ ] Emit `approved`, `revise`, or `blocked`.
- [ ] Avoid success-shaped prose when research cannot be verified.
- [ ] Preserve variable PR methods without mandating one formula.

### Proposed `dev-build-pr-pdf`

- [ ] Consume approved press release markdown.
- [ ] Use global shared design system when available.
- [ ] Halt with operator choice when no design system exists.
- [ ] If agent-derived branding is chosen, record logo/color evidence.
- [ ] Emit `{client}-press-release-mm-dd-yyyy.pdf`.

## Acceptance Criteria

- The skill plan follows framework naming and shape contracts.
- The plan explains why existing skills are insufficient.
- The plan avoids a broad all-purpose PR automation skill unless the scope is defended as one campaign content pack.
- Implementation can proceed through `meta-create-skill` or equivalent skill creation without guessing names or ownership.

## Done Means

- Planning records skill recommendations, alternatives, and verification gates.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-draft-pitch-copy/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/guides/creating-skills.md`

## Doc/Code Tensions

- The user asked to "figure out if we need to create new skills." Framework docs make this a skill-shape question, not a convenience question. Resolved term: create a new skill only when the work is requestable, single-outcome, and has one reason to change.

## Addendum Log

- 2026-05-27: Materialized skill-contract leaf.

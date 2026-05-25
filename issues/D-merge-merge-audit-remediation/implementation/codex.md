# Position

Codex's implementation position is to treat this phase as a verification-only implementation pass. The planning synthesis has already locked Fork A: the four global skill files currently express one coherent merge-audit remediation rule, and the remaining implementation work is to prove that state at execution time, record the evidence, and walk the two decision scenarios. The current `implementation/plan.md` is still scaffold text and still says the implementation "edits global skill files"; implementation synthesis must rewrite that before execution because the inherited decision explicitly says no skill text changes unless fresh drift is found.

The live implementation-time scan supports the inherited planning decision. Both `tamdoma-merge-issue` copies place the pre-merge reference-index audit in `## Anchor Capture Format`, then delegate remediation to `## Documentation and Index Maintenance`; that section carries the concrete inline-repair and route-back tests. The `merge-issue` base copies carry the same shared `## Documentation and Index Maintenance` trigger structure but no `## Anchor Capture Format`, which is structurally correct because the mandatory audit is variant-supplied. The Claude and Codex copies compare equal for the variant pair and equal for the base pair when ignoring line endings.

The affected files are global user-skill surfaces under `~/.claude/skills/` and `~/.codex/skills/`, not framework-engine files under this checkout's `.claude/` tree; the framework overview distinguishes the checkout `.claude/` zone as the framework engine, while this issue's live surfaces sit outside that zone (`.claude/docs/framework-overview.md`). Because the merge-time reference-index audit compares framework-checkout changes against `.claude/docs/reference-index.md`, this no-op verification implementation should not touch `.claude/docs/reference-index.md` and should state that the audit is not expected to fire for this issue (`.claude/docs/reference-index.md`). The consult workflow still needs an implementation artifact because issue phases advance through planning, implementation, check, and merge rather than through a planning-only closure lane (`.claude/docs/llm-context.md`).

# Recommended Direction

Rewrite `implementation/plan.md` during implementation synthesis into a bounded evidence-pack contract:

1. Replace the scaffolded inherited-intent block with the planning synthesis decision: Fork A, verification-only, no global skill edits, no framework-checkout edits.
2. Record the current live line anchors for the four global skill files:
   - `~/.claude/skills/tamdoma-merge-issue/SKILL.md`: `## Anchor Capture Format` at line 41, `## Documentation and Index Maintenance` at line 134, inline eligibility at line 140, route-back requirement at line 147.
   - `~/.codex/skills/tamdoma-merge-issue/SKILL.md`: same line anchors.
   - `~/.claude/skills/merge-issue/SKILL.md`: `## Documentation and Index Maintenance` at line 97, inline eligibility at line 103, route-back requirement at line 110.
   - `~/.codex/skills/merge-issue/SKILL.md`: same line anchors.
3. Record the pairwise comparison results: variant Claude equals variant Codex, base Claude equals base Codex, with only Git line-ending warnings observed.
4. Walk Scenario A: sibling-precedent row addition under `dev-build-astro/test/<fixture>/` satisfies every ALL-of inline-repair condition and none of the ANY-of route-back conditions, so it resolves to inline repair.
5. Walk Scenario B: a file requiring new Purpose prose or new Related Docs choices satisfies the ANY-of route-back conditions, so it resolves to `C-fix`.
6. Preserve the base-skill forward-reference note as a deferred doc-smell, not as implementation work.
7. Halt instead of editing if any implementation-time re-read shows content drift from the planning synthesis.

# Risks

- The largest risk is the stale scaffold in `implementation/plan.md`. If execution follows it literally, it may edit global skill files even though planning chose a no-op verification pass.
- The global skill files are outside the framework checkout, so their parity cannot be protected by the framework repo's normal Git diff. The implementation artifact must carry enough quoted line anchors and comparison evidence for check-issue to review.
- Line numbers are useful evidence but not a stable contract by themselves. The implementation plan should identify sections by heading plus line anchors so a harmless preceding edit does not invalidate the reasoning.
- The inert base-skill forward reference is tempting cleanup, but touching it would expand scope beyond the locked planning decision and would require a fresh consult if the operator wants it fixed now.

# Simpler Alternative

The simplest acceptable implementation would be only a pairwise file comparison plus a one-line "no edits needed" result. I do not recommend stopping there. It proves textual parity, but it does not prove the intended behavior boundary: precedent-following index drift must resolve inline, while Purpose or Related Docs judgment must route back to `C-fix`. The two scenario walks are cheap and give the checker a behavioral artifact instead of just a text-diff artifact.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into the inherited Fork A verification contract before execution.
- [ ] Remove or correct the stale statement that this implementation edits global skill files.
- [ ] Re-read all four global skill files immediately before implementation execution.
- [ ] Capture heading-plus-line anchors for the variant audit section, shared documentation maintenance section, inline-repair list, and route-back list.
- [ ] Compare Claude and Codex variant copies with `git --no-pager diff --no-index --ignore-space-at-eol`.
- [ ] Compare Claude and Codex base copies with `git --no-pager diff --no-index --ignore-space-at-eol`.
- [ ] Record that no content diff was observed beyond line-ending warnings, or halt on any drift.
- [ ] Walk Scenario A against the ALL-of inline-repair list and record the inline-repair outcome.
- [ ] Walk Scenario B against the ANY-of route-back list and record the `C-fix` outcome.
- [ ] State that no framework-checkout `.claude/` files change and `.claude/docs/reference-index.md` is not updated by this issue.
- [ ] Keep the base-skill forward-reference cleanup out of scope.

## Rebuttal Addendum

Claude's implementation position is directionally right on the core outcome: the stale scaffold must become a verification-only contract, the evidence should live in the implementation artifact rather than in a separate ad hoc report, the no-skill-edit posture should be explicit, and the QA pass should verify the verification instead of re-litigating the already-locked skill wording. That matches the planning synthesis and preserves the framework's ordered phase model: planning decides, implementation executes, checking reviews (`.claude/docs/llm-context.md`).

My main correction is about phase ownership. Claude frames Step 1 as something the later implementer does inside `I-ready`, but the live implementer is supposed to execute the implementation contract from `implementation/plan.md`, and it stops when the issue is still `I-draft` or `I-synth` instead of inventing that contract itself. The consult synthesis should therefore rewrite `implementation/plan.md` into the executable evidence-pack contract before the issue advances to `I-ready`; implementation execution may then fill checklist state and verification evidence, but it should not be asked to design the main sections it is executing. This keeps `plan.md` in its canonical judge-file role for the phase rather than making implement-issue both judge and executor.

I would also trim Claude's proposed quoting strategy. Full duplicated line ranges from all four global skill files would make `implementation/plan.md` a copied mini-version of the skills and create a stale-text risk. The safer synthesis is a compact evidence pack: record heading-plus-line anchors, pairwise `git --no-pager diff --no-index --ignore-space-at-eol` results, and quote only the decisive clauses or list items needed for the two behavioral walks. That still gives check-issue enough durable evidence while avoiding unnecessary duplication of global skill documentation. The framework overview's boundary still matters here: these four files are global user-skill surfaces outside the checkout `.claude/` engine, so the artifact should prove their state without pretending they are framework files governed by this repo's reference-index row set (`.claude/docs/framework-overview.md`).

The second correction is drift handling. Claude says implementation-time drift might route "back to `P-draft`"; I would not encode that as the default. If the four global files drift before execution, the implementer should halt and record the drift under the active implementation artifact, then require an explicit consult decision in the current implementation lane unless the operator chooses to reopen planning. A drift may invalidate the inherited planning premise, but the workflow should not silently rewind a planning-approved issue to a planning prefix. The skill family already has active-phase state and blocked-reason capture for this kind of stop; use that rather than prescribing a planning reset.

On QA scope, I agree with Claude's instinct but would word the contract more tightly. The mandatory QA reviewer should re-read the four global skill files, confirm the recorded comparisons and scenario outcomes, and confirm no files outside the active issue root changed during execution. The path should be expressed as "the active issue root after the current state transition" rather than a hardcoded `issues/I-ready-merge-audit-remediation/`, because the root name changes as the lifecycle advances. The reference-index audit is still not expected to fire because this issue does not touch framework-checkout `.claude/` files; the plan should say that plainly and leave `.claude/docs/reference-index.md` untouched (`.claude/docs/reference-index.md`).

For synthesis, I recommend merging Claude's useful section layout with Codex's lower-duplication evidence posture: `## Parity Evidence Pack`, `## Behavioral Scenario Walk-Through`, `## Framework-Checkout Interaction`, `## Regression Checklist`, and a bounded QA-review scope. The executable contract should be complete before `I-ready`, should halt on global-skill drift, and should keep the inert base forward-reference cleanup out of scope unless the operator opens a separate issue. The existing split between variant audit language and shared documentation-maintenance remediation remains acceptable; the skill-shape contract supports keeping entrypoint/audit guidance and owned procedure text in the surfaces where they belong instead of forcing a new restructure (`.claude/workflow/skill-shape-contract.md`).

## Addendum Log

- 2026-05-25 - Codex implementation consultant file scaffolded.
- 2026-05-25 - Codex initial independent implementation position written. Live scan confirms the inherited Fork A no-op verification posture: the Claude/Codex variant pair and base pair compare equal aside from line-ending warnings, and the implementation plan needs synthesis from scaffold into an evidence-pack contract before execution.
- 2026-05-25 - Codex implementation rebuttal written. It accepts Claude's no-edit evidence-pack direction, narrows the phase boundary so consult synthesis writes the executable contract before `I-ready`, recommends compact evidence instead of full skill-section duplication, and rejects automatic `P-draft` rewind on implementation-time drift.

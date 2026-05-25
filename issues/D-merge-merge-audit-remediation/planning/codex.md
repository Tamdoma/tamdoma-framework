# Position

Codex recommends locking Fork A: keep option (c) as the accepted remediation model and treat the live issue as parity verification rather than further wording surgery.

The planning brief's imported seed describes a real merge-boundary failure mode: one skill section could be read as halt-first while another allowed inline reference-index repair. That kind of contradiction matters because `SKILL.md` is the local entrypoint for universal skill behavior, so conflicting entrypoint instructions can make the same trigger produce different operator actions (`.claude/workflow/skill-shape-contract.md`). The framework index also makes `.claude/docs/reference-index.md` the lookup and merge-time maintenance surface, so the merge skill's route-back versus inline-repair boundary needs to be deterministic (`.claude/docs/reference-index.md`).

Current live evidence changes the decision, though. Both Claude and Codex global copies of `tamdoma-merge-issue/SKILL.md` already carry the option (c) cross-reference in `## Anchor Capture Format`: remediation is governed by `## Documentation and Index Maintenance`, and route-back is only the fallback when inline repair is insufficient. Both Claude and Codex global copies of base `merge-issue/SKILL.md` already carry the same pre-merge audit trigger clause: precedent-following row additions, removals, or path corrections are repaired inline; prose-needed or judgment-heavy drift routes back to `C-fix`.

That means the seed's historical contradiction is no longer present in either agent's live global skill copies. The remaining planning decision should therefore be explicit closure of the fork, not promotion to a larger restructure.

# Recommended Direction

Choose Fork A and do not vendor canonical copies into the framework checkout.

Implementation should become a bounded verification pass:

- Confirm the four global skill files still exist at the resolved Claude and Codex global-skill roots.
- Confirm Claude and Codex `tamdoma-merge-issue/SKILL.md` are identical for the option (c) surface.
- Confirm Claude and Codex `merge-issue/SKILL.md` are identical for the shared `## Documentation and Index Maintenance` surface.
- Walk two scenarios in the implementation report: a sibling-precedent row addition resolves to inline repair, while a new Purpose / Related Docs judgment call resolves to `C-fix`.
- Record that no framework checkout files under `.claude/` are changed, so the reference-index audit is not expected to fire for this issue.

This fits the framework vocabulary: the affected files are global user-skill surfaces, while Tamdoma's framework engine lives under the project `.claude/` tree and its project truth lives under `.spec/` (`.claude/docs/llm-context.md`). The framework overview describes `.claude/` as the framework engine of skills, blueprints, hooks, and orchestrator, but this issue's live targets are outside the checkout in user-level skill installations (`.claude/docs/framework-overview.md`).

Fork B would add redundant inline wording to `## Anchor Capture Format`; Fork C would restructure already-coherent text. Both increase edit surface without changing the decision boundary the user actually needs: mechanical index drift is repaired inline, non-mechanical drift routes back.

# Risks

- The planning brief still says the Codex side may need parity work, but live inspection shows Codex already matches Claude. If synthesis keeps the old assumption, implementation may create churn instead of closing the actual state.
- The global-skill location is outside the framework checkout, so repo-local merge gates cannot enforce future drift between Claude and Codex user-skill copies. Treating that as a packaging problem would be a separate issue, not a reason to vendor files here.
- The base `merge-issue` text references the variant-supplied pre-merge audit. That is acceptable for shared maintenance wording because base has no `## Anchor Capture Format`; the clause only activates when the variant supplies the audit. Editing base just to remove that reference would expand the seed's scope.
- If a peer consultant still prefers Fork B or C, synthesis should require a concrete behavioral ambiguity in the current live text. Without one, extra restructuring fails the issue's lowest-complexity posture.

# Simpler Alternative

The smallest safe path is to synthesize this planning phase as "already remediated; verify and close." After the required peer position and rebuttal round, the implementation plan can be rewritten as an evidence-capture checklist with no skill-text edits.

# Checklist

- Keep planning scope on `tamdoma-merge-issue` and base `merge-issue` global skill text only.
- In synthesis, select Fork A unless the peer identifies a current, reproducible ambiguity in the live option (c) wording.
- Remove stale implementation assumptions that Codex parity is missing; replace them with a current-state parity verification requirement.
- Do not add a framework-checkout vendored canonical copy of these global skills.
- Do not change `.claude/docs/reference-index.md`, the reference-index row format, lifecycle prefixes, `consult-issue`, `implement-issue`, or `check-issue`.
- Require implementation verification to compare Claude versus Codex global copies and to walk the two remediation scenarios.
- If all four global skill files still match at implementation time, record a no-op implementation result rather than editing text for motion's sake.

## Rebuttal Addendum

Claude's independent position usefully sharpens the live-state finding: all four affected global skill files already carry option (c), and the seed's contradiction is historical rather than current. Codex agrees with that evidence and with the conclusion that Fork B and Fork C would add churn without improving the live decision boundary. `SKILL.md` is the local entrypoint for universal skill behavior, so keeping the audit definition in `## Anchor Capture Format` and the remediation boundary in `## Documentation and Index Maintenance` preserves one source of remediation truth instead of duplicating the same policy in two sections (`.claude/workflow/skill-shape-contract.md`).

The one place I would not follow Claude is the proposed "skip implementation entirely" ranking. The planning brief's `Done Means` still expects parity to be verified after implementation, and the issue workflow has no separate planning-only completion lane for a seeded framework issue. A no-op implementation verification is not fake work here; it is the durable evidence handoff that lets the later check and merge phases inspect exactly what was verified, when, and against which four global files. The framework vocabulary also separates the project `.claude/` engine from global user-skill installations, so this issue needs an explicit artifact saying no framework-checkout files changed and the reference-index audit is therefore not expected to fire (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

I also would not turn Claude's three residual topics into fresh operator calls unless synthesis finds a real fork. Vendoring resolves itself on evidence: adding framework-checkout copies would create another source of truth outside the loaded global skill surfaces. The base-skill forward reference is a tolerable shared-text artifact because the trigger itself is scoped as "variant-supplied"; cleaning it up would be a separate wording issue, not remediation for the seed's defect. Slug reuse is already visible in the planning brief as historical context, and the duplicate-state guard concern is about live roots, not old commits.

So the merged path should be: adopt Claude's stronger evidence language, keep Codex's Fork A implementation shape, and make implementation a tightly bounded parity evidence pass with no skill-text edits unless the four files drift before execution. That gives the user the smallest behavioral surface while preserving the framework's normal consult -> implement -> check -> merge evidence chain.

### Rebuttal Of Rebuttal

Claude's rebuttal is right that the remaining live delta is artifact placement: planning-only evidence versus an implementation-time verification pass. Codex still does not think synthesis should escalate that as an operator-facing fork. The consult lifecycle already has a durable post-planning path, and the affected files are global user-skill installations outside the framework checkout's `.claude/` engine. Planning-time evidence is useful, but it cannot prove the global files will still match when execution runs; an implementation-time no-op verification can (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

That matters because this issue has no normal framework-checkout file edit for `.claude/docs/reference-index.md` to audit. The compensating control should be exactly the bounded verification Claude and Codex now both describe: compare the Claude and Codex variant copies, compare the Claude and Codex base copies, then walk both remediation scenarios: a precedent-following row change resolves inline, while prose-needed or judgment-heavy drift routes back to `C-fix` (`.claude/docs/reference-index.md`). Put differently, `planning/plan.md` should decide the evidence shape, and `implementation/plan.md` should require the execution-time proof.

Codex accepts Claude's added notes on slug reuse and the base-skill forward reference as useful synthesis annotations, not decision gates. Slug reuse is historical archaeology, while the duplicate-state guard is about live roots. The base forward reference is a small doc-smell, but changing it would edit skill text after both consultants found the current option (c) boundary coherent. If it matters later, it deserves its own issue rather than piggybacking on this already-remediated defect.

So the synthesis should not ask the operator to choose between closing at planning time and running implementation. It should choose Fork A, adopt Claude's stronger evidence-pack wording where helpful, keep vendoring and wording edits out of scope, and send the issue into a no-op implementation verification pass. That keeps `plan.md` as the decision artifact and lets the implementation/check phases carry the execution-time evidence.

## Addendum Log

- 2026-05-25 - Codex independent planning position written against `planning/plan.md`, framework docs, and live Claude/Codex global merge-skill surfaces. Recommendation: lock Fork A and convert implementation to verification/no-op closeout unless peer evidence shows current ambiguity.
- 2026-05-25 - Codex rebuttal addendum written against Claude's independent planning position. Agreement: option (c) is already live and Fork B/C should not advance. Rebuttal: keep a no-op implementation verification pass instead of closing at planning time, so parity evidence remains inspectable by check and merge.
- 2026-05-25 - Codex rebuttal-of-rebuttal addendum written at operator request. Response: accept Claude's extra evidence-pack details, but reject planning-only closure as the synthesis recommendation; implementation-time no-op verification remains the stronger lifecycle fit.

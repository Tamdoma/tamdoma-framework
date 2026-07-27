# Seeded Issue

## User Intent Snapshot

Across a long website build, the operator repeatedly made deliberate design and content decisions that deviate from a generic best-practice rule — some of them mandated by the project's own upstream deliverables. Every automated gate that runs afterward re-flags those decisions as defects. The operator expected a decision, once made and recorded, to stay made. Instead each new verification round re-litigates settled ground, and the only working defense is for the orchestrator to hand-write prohibitions into the next handoff from memory.

## Observed Symptom

Verification and audit skills evaluate output against rules they carry internally, with no channel through which a sanctioned deviation can be declared. Consequently a gate can fail a deliverable for satisfying a requirement that an upstream deliverable in the same project explicitly mandates.

The failure mode recurs in distinct shapes:

- A gate applies a generic rule to output whose governing deliverable mandates the opposite, and reports every conforming page as a defect.
- A gate re-flags a class of by-design construct that a previous round already adjudicated, because the adjudication lives in prose (state files, logs, handoff text) that no gate reads.
- A gate flags an artifact deliberately left stale under a recorded operator override, because staleness is detectable and the override is not.
- A deterministic checker's thresholds disagree with the project's authoring conventions, producing large violation counts that are resolved by a blanket operator waiver rather than by reconciliation.

In each case the finding is machine-detectable and the sanction is not, so the sanction loses by default.

## Expected Behavior

A decision that has been made and recorded should be legible to the tooling that would otherwise re-raise it. Concretely, the framework should carry a first-class, machine-readable record of sanctioned deviations — what is exempt, on whose authority, and scoped to what surface — that verification skills consult before reporting, and that lets them distinguish "violates a rule" from "violates a rule we already decided to violate here, for this reason."

Gates should still be able to surface a sanctioned deviation as an informational note. What they should not do is classify it as a defect requiring remediation, or force each downstream handoff to re-state the exemption in prose.

## Violated Intent

The framework's phase structure exists so that decisions accumulate: each phase produces deliverables that bind the phases after it. A gate that cannot see those bindings breaks the accumulation — later phases are judged against generic defaults rather than against the project's own accreted decisions, and the deliverables that were supposed to be authoritative are authoritative over humans only.

The practical cost compounds. Because the only defense is prose in the next handoff, the exemption set must be carried forward by whoever is writing handoffs, from memory or from re-reading state. Every context boundary is an opportunity to drop one. Dropping one produces either a false defect that costs a remediation round, or — far worse — an actual "fix" that destroys a deliberate decision. The framework's own state artifacts have begun carrying hand-written all-caps warnings against specific by-design constructs, which is a symptom of tooling that cannot represent what the project already knows.

## Why This Is Systemic

It is not a bug in any one checker; it is a missing contract that every checker independently needs and none has:

- Upstream planning deliverables routinely mandate variation, exemption, or deliberate divergence, but they are prose-and-table documents with no machine-readable exemption surface.
- Verification skills encode their rules internally and take deliverable paths as inputs to *evaluate*, not as authorities that can *override* their rules.
- Operator decisions and waivers are recorded in workspace state, execution logs, and checkpoint waiver documents — none of which sit on any gate's input path.
- The one mechanism that does work, writing prohibitions into handoff objectives, is manual, unversioned, unenforced, and lost at every context boundary.

The recurrence is the strongest evidence: the same structural gap has now produced separate incidents against distinct rule families and distinct surfaces, resolved each time by a bespoke prose workaround rather than by any shared mechanism.

## Broken Systemic Contract

The deliverable-authority contract: "an upstream deliverable governs the phases downstream of it." The framework honors this for humans and for skills that consume a deliverable as content, and silently drops it for skills that evaluate output against internal rules. There is no defined precedence between a gate's built-in rule and a project deliverable that contradicts it, so the gate wins by construction.

## Scope Of The Problem

- Every verification, audit, and deterministic-checker skill that evaluates project output against rules it carries internally.
- Every planning deliverable that mandates deliberate deviation from a generic default.
- Operator waivers and checkpoint rulings, which currently persist only as prose.
- Orchestrator handoff authoring, which is absorbing the cost as hand-maintained prohibition text.
- Long-running projects most severely, since the exemption set grows monotonically while the mechanism for carrying it does not.

## Recommended Direction

Introduce a per-project sanctioned-deviation register as a first-class artifact: a machine-readable record of exemptions, each carrying the rule or rule-family it exempts, the surface it applies to expressed as a matchable scope rather than a file list, the authority that granted it, and a short rationale. Make it a standard input to verification-class skills, and define precedence explicitly: a matching sanction downgrades a finding to informational rather than suppressing it, so nothing becomes invisible.

Require the register to be *appended by the act that creates the sanction* — the phase that mandates a variation, or the checkpoint that records an operator waiver — rather than by later remembering. An exemption that must be transcribed by hand into the next handoff will be dropped eventually; one written where the decision is made will not.

Keep the register scoped and auditable: entries should be reviewable as a set, so an operator can see everything the project has exempted, and stale entries can be retired when the underlying decision changes.

## Acceptance Criteria

- A verification skill consulting the register reports a sanctioned deviation as informational, never as a defect requiring remediation.
- An exemption created by a planning phase or an operator waiver is machine-readable without any handoff-authoring step.
- A gate with no matching sanction behaves exactly as today (regression-locked).
- The register is inspectable as a whole, and each entry names its granting authority and rationale.
- Suppression is impossible: sanctioned findings remain visible in output, downgraded rather than removed.
- Handoff objectives no longer need hand-written prohibition prose to prevent known false-positive classes.

## Constraints And Exclusions

- Do not allow a sanction to silence a finding entirely; downgrade-with-visibility is the required semantics.
- Do not require every project to maintain a register; absent or empty, gates behave as they do today.
- Do not retrofit the specific exemptions of the project that exposed this; migrating existing prose sanctions is local cleanup and out of scope.
- Reconciling any individual checker's thresholds against authoring conventions is a separate concern from providing the exemption channel, and is excluded here.

## Sanitized Evidence Summary

A verification pass failed a large majority of a site's pages for omitting a keyword from their page titles. The project's own upstream planning deliverable mandates that those titles rotate through a set of phrasing patterns precisely so that no group of pages shares a mechanical template, and a separate subset draws its titles from a different single source entirely. Both classes were confirmed correct against the rendered output; the entire failure was the gate applying a generic rule that the project had already, deliberately, and documentedly overridden. The same project has separately recorded an all-caps warning in its own state file against "fixing" a different by-design construct that a prior gate misreported, has a formal operator waiver absorbing a large deterministic-checker violation count attributed to threshold-versus-convention mismatch, and maintains a deliberately stale artifact under a recorded override that gates continue to see as stale. Four incidents, four bespoke prose workarounds, one missing mechanism.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/validation.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator/verification.md
- .claude/workflow/orchestrator/invoke-contract.md

## Doc/Code Tensions

- The framework documents deliverables as binding on downstream phases, but verification-class skills take deliverable paths only as evaluation inputs, with no documented precedence for the case where a deliverable contradicts a gate's internal rule (diverged).
- Checkpoint waiver artifacts are a documented output of the quality-check flow, yet no gate consumes them, so a formally granted waiver has no effect on any subsequent automated run (diverged).

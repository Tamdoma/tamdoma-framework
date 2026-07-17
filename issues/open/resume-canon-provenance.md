# Seeded Issue

## User Intent Snapshot

The compact-boundary park/resume protocol should carry work forward across context loss without also laundering wrong orchestrator judgment calls into unquestionable canon.

## Observed Symptom

Across a long blueprint run with a dozen compact-boundary parks, an orchestrator-invented decision (scaffolding real workspace artifacts into an invented repo-root folder instead of the canonical workspace artifact folder) entered a park register as recorded fact. Every subsequent resume verified the parked handoff's path and digest byte-exactly — the integrity machinery worked perfectly — and then faithfully re-adopted the wrong decision as settled canon. Six phases inherited it without any re-derivation. The register format gave the orchestrator's convenience invention the same standing as explicit operator directives and framework contracts; nothing on the resume path distinguished them or prompted re-grounding.

## Expected Behavior

Resume-state registers should preserve the provenance of what they carry. Decisions recorded as operator directives or framework contracts resume as canon. Decisions recorded as orchestrator judgment — especially those touching framework-owned boundaries (artifact placement, path ownership, naming, schema shape) — resume as *rebuttable*: the resume gate surfaces them for cheap re-grounding against the framework's own docs before they are re-adopted, instead of silently inheriting them.

## Violated Intent

The park/resume contract exists to make context loss safe: "read resume-state.md before reconstructing phase intent." Its integrity checks (path, digest, timestamp, proceed flag) guarantee the *artifact* is intact — but the protocol's implicit promise is that resuming is as safe as never having compacted. That promise fails for decision quality: an orchestrator with full context might have re-read the ownership model and caught its own error; the resumed orchestrator, by protocol, trusts the register instead. The mechanism designed to preserve correctness across compaction actively entrenches errors made before it.

## Why This Is Systemic

This is a property of the resume contract itself, not of one bad register. Every long-running blueprint workspace compacts repeatedly; every park register mixes operator directives, framework facts, and orchestrator judgment in one undifferentiated list; every resume re-adopts the whole list with equal confidence. Any early-session judgment error in any workspace propagates the same way. The failure mode compounds with the framework's own strength — the better the park/resume fidelity, the more faithfully a wrong decision survives.

## Broken Systemic Contract

The resume-state contract (schema + compact-boundary-resume runbook + the parking skill) records *what* was decided and *that* the parked dispatch is intact, but not *on whose authority* each carried item rests. The resume gate's verification obligations end at artifact integrity; there is no provenance field in the register schema and no re-grounding step in the resume runbook, so orchestrator judgment acquires operator-grade authority merely by being written down before a compact.

## Scope Of The Problem

- The resume-state schema: register/open-items entries carry free prose with no provenance classification.
- The parking skill's authoring contract: no obligation to classify carried decisions when writing the register.
- The resume runbook: verification steps cover path/digest/timestamp/proceed only; no step distinguishes canon from judgment or triggers re-grounding.
- All blueprint workspaces that use compact-boundary parking are exposed.

## Recommended Direction

The elegant fix is a provenance tag plus one resume-gate rule — no new artifacts, no new skills:

1. Extend the resume-state register entry shape with one field, `authority`, with three values: `operator` (explicit operator directive, quote recorded), `framework` (restates a documented contract, doc path recorded), `judgment` (orchestrator convenience/inference).
2. The parking skill classifies each carried item as it writes the register — it is authoring the entries anyway; this is one extra field, not new work.
3. Extend the resume runbook's verification step: `operator` and `framework` entries resume as canon; `judgment` entries that touch framework-owned boundaries (paths, ownership, naming, schema) must be re-checked against the relevant grounding doc before first re-use, and the check recorded. Non-boundary judgment entries resume normally — the gate is scoped to where wrong judgment is expensive.
4. Schema-version the change so existing untagged registers degrade gracefully (untagged = `judgment`, the conservative reading).

This keeps park/resume exactly as cheap for the honest majority of entries while making the dangerous minority self-announcing.

## Acceptance Criteria

- The resume-state schema accepts and validates the `authority` field with the three-value enum; untagged entries are treated as `judgment`.
- The parking skill writes classified registers; its log shows the classification happened.
- On resume, a `judgment`-tagged entry naming an artifact path or ownership boundary is re-grounded against the framework docs before any dependent dispatch, and the re-grounding is recorded.
- A fixture reproduces the seed failure: a register carrying a wrong artifact-placement judgment is caught at resume rather than inherited.
- Operator-authorized decisions resume with zero added friction.

## Constraints And Exclusions

- Out of scope: re-validating operator decisions — operator authority is final.
- Out of scope: any change to parked-handoff digest verification; artifact integrity checking stays byte-exact as is.
- Must not turn resume into a full re-derivation of the session; the re-grounding gate applies only to boundary-touching judgment entries.
- The local placement error that surfaced this is handled separately (see the artifact-root-enforcement seed); this issue is the propagation vector, not the placement rule.

## Sanitized Evidence Summary

A wrong orchestrator judgment about artifact placement, recorded in a compact-boundary park register, survived multiple parks and resumes with byte-exact fidelity and was inherited by six blueprint phases; every integrity check passed while the decision itself was never re-examined, because the resume contract verifies artifacts, not authority.

## Grounding Anchors

- .claude/workflow/orchestrator/compact-boundary-resume.md
- .claude/skills/admin-create-resume-state/ (via reference index)
- .claude/schemas/resume-state.schema.yaml (via reference index)
- .claude/workflow/orchestrator/workspace-activation.md
- .claude/docs/reference-index.md

## Doc/Code Tensions

- compact-boundary-resume.md's resume gate promises safe reconstruction of phase intent, but its verification vocabulary (path, digest, timestamp, proceed) covers artifact integrity only; nothing in the runbook or schema speaks to decision authority (confirmed gap, no divergent claim).

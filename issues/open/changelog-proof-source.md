# Seeded Issue

## User Intent Snapshot

The operator wants to produce a client-facing changelog from **any** trustworthy source of truth — the current conversation/context, an explicit file-list or claim-set passed as a parameter, or a committed git range — not only from an uncommitted working tree. In the triggering session the changes had already been committed, and the operator's stated need was: "I just need to be able to get the changelog from anything, whether this context, or whether something I give the skill as a parameter." The rest of the skill (render, link-check, humanizer validation, atomic-write) is explicitly affirmed as working well and is out of scope.

## Observed Symptom

When `cast-draft-changelog` runs against a repository whose relevant changes are already committed, proof reconciliation halts. Under the working-tree proof model, an operator-supplied file list is rejected file-by-file because each committed (clean) path is absent from the observed change set — surfacing as a `claimedFileUnchanged`-class halt. The only way through is a manual out-of-band workaround (deriving proof from `git log` by hand and running render + validation inline), which bypasses the skill's own proof gate.

## Expected Behavior

The skill should accept proof of change from a source of truth that does not depend on the working tree being dirty. An operator who attests to a set of changed files, points at a committed range, or supplies the change claims directly should be able to generate a validated changelog without the working tree carrying uncommitted edits. Proof should establish that claims are grounded in real changes — regardless of whether those changes are staged, committed, or merely described by an authorized operator.

## Violated Intent

The proof gate exists to guarantee that changelog claims are grounded in real file changes rather than fabricated. That intent is about **evidentiary grounding**, not about **commit state**. The current contract conflates "this file changed" with "this file is uncommitted," so it enforces a much narrower and incidental condition (working-tree dirtiness) than the guarantee it is meant to provide (claims trace to genuine changes).

## Why This Is Systemic

This is a defect in a shared contract, not a one-off local failure. The proof-source contract is the single grounding surface every changelog run must pass through, and it structurally admits only working-tree-anchored evidence. The documented behavior and the implementation agree with each other — the change-proof step is specified to reject listed paths that are not currently changed — so this is not code drifting from docs. The contract *as designed* excludes the most common real-world case: authoring a changelog after work is committed. Any workspace, any project, any operator hits the same wall the moment changes are committed; the triggering repository is incidental evidence.

## Broken Systemic Contract

The change-proof contract defines proof exclusively as membership in the live working-tree change set. Both of its proof modes resolve to the same working-tree observation: one derives the set from working-tree status/diff, and the other narrows an operator-supplied list against that same working-tree set. There is no proof mode that grounds claims in a committed range or in a trusted operator attestation. As a result the operator-supplied-list mode can only ever *narrow* the dirty set — it can never *attest* to committed work — which makes it inert precisely when it is most needed.

## Scope Of The Problem

- The proof-source contract accepted by the changelog skill and its schema, which enumerates the allowed proof modes.
- The reconciliation step that maps each proof mode to a working-tree observation and enforces the dirtiness assertion even on operator-supplied lists.
- The documented change-proof subroutine that specifies "reject listed paths that are not changed" as the contract.

Out of scope: changelog rendering, link checking, humanizer validation, atomic write, and any project-specific content produced in the triggering session.

## Recommended Direction

Broaden the proof-source contract so grounding is decoupled from working-tree dirtiness, while preserving the anti-fabrication guarantee. Candidate directions for triage (not prescriptive):

- Add a **committed-range** proof mode that grounds claims in the diff between two commits (pre/post refs), reusing the established diff-over-range pattern already used elsewhere in the framework for merge/delta scans.
- Add a **trusted operator-attested list** mode that verifies each path exists but drops the working-tree dirtiness assertion, so an authorized operator can attest to committed changes.
- Optionally allow a **context/claim-set** proof mode where the operator supplies the change claims directly and grounding is checked against attestation rather than the working tree.

Whichever modes are chosen, keep the existing working-tree mode as the default so current pre-commit usage is unaffected, and keep the guarantee that every claim's source files trace to the selected proof set.

## Acceptance Criteria

- A changelog can be generated for changes that are fully committed (clean working tree) without a manual out-of-band workaround.
- A changelog can be generated from an operator-supplied source of truth (attested file list, committed range, or supplied claim set) that does not require the working tree to be dirty.
- The anti-fabrication guarantee still holds: every claim's source files must trace to the selected proof set, and unsourced claims still halt.
- The existing working-tree (pre-commit) proof mode continues to work unchanged as the default.
- The documented change-proof contract and the schema describe the expanded proof-source options consistently with the implementation.

## Constraints And Exclusions

- Do not weaken the anti-fabrication guarantee; broadening proof sources must not let unsourced or fabricated claims through.
- Do not modify the render, link-check, humanizer-validation, or atomic-write stages — the operator confirmed these are working well.
- No project-specific or one-off local remediation is part of this issue; the triggering session's changelog is already produced and is evidence only.
- Preserve backward compatibility for existing working-tree-based (pre-commit) runs.

## Sanitized Evidence Summary

While producing a client-facing changelog after the underlying changes were committed, the skill's proof gate treated "changed" as equivalent to "uncommitted" and rejected an operator-supplied file list because the committed paths were no longer in the working-tree change set. The operator could only proceed by reconstructing proof by hand and bypassing the gate, demonstrating that the proof-source contract admits only working-tree-anchored evidence and cannot attest to committed or operator-supplied sources of truth.

## Grounding Anchors

- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`
- `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

None observed. The documented change-proof subroutine specifies that, under git, listed paths not currently changed are rejected, and the reconciliation implementation enforces exactly that. Docs and code agree; the defect is in the contract itself, not a doc/code divergence.

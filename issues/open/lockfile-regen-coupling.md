# Seeded Issue

## User Intent Snapshot

Operator ran a framework update and asked whether the halt it hit is a framework-systemic defect or something they caused, and to seed an issue only if it is genuinely framework-owned and worth reporting. The judgment: framework-systemic. This seed captures the systemic contract that failed so it can be carried into planning without dragging one-off local detail along.

## Observed Symptom

During a framework update, the merge connector completes every merge-correctness step — preflight accepted, content merged with no unresolved paths, all protected root artifacts resolved, and the authoritative lockfile regenerated successfully — and then aborts the entire transaction because a *secondary* lockfile regeneration command exits nonzero. The connector retries that command once, and on a second failure throws a fatal error that unwinds the whole connector and leaves the merge **uncommitted**. A fully correct, fully resolved framework update cannot be committed solely because one secondary lockfile tool failed.

The secondary tool's failure was external and pre-existing: it reproduces identically against the tree as it stood *before* the update, so the update did not cause it. The tool succeeds on the manifest alone and fails only when reconciling against the existing secondary lockfile — an environment/tool-version fault, not a defect in the merged content.

## Expected Behavior

When the authoritative lockfile regenerates successfully, a failure in a secondary, non-authoritative lockfile regeneration must not make the framework update non-completable. The update should be able to finish — for example by degrading the secondary regeneration to a warning while preserving the existing secondary lockfile, or by only attempting the secondary regeneration when that package manager is actually in use — rather than converting an external tool failure into a fatal, transaction-aborting error.

Recovery guidance must also hold: when the connector halts after it has already written manifest files into the working tree, the documented recovery step must be one that actually restores the pre-merge tree from that state.

## Violated Intent

The connector declares more than one lockfile a "protected root artifact" with a `regenerate` treatment, and its apply path treats a second failure of *any* regeneration command as fatal — throwing, aborting the connector, and leaving the merge uncommitted. This unconditionally couples the ability to complete a framework update to the health of *every* declared package manager, with:

- no notion of an authoritative vs. secondary lockfile,
- no degradation path when a secondary regeneration fails but the authoritative one succeeded,
- no detection of whether the secondary package manager is even used by the consumer.

Separately, the connector-owning skill tells the operator that the standard merge-abort restores the pre-merge tree, but after the connector has written manifest files into the working tree the standard merge-abort refuses ("entry not up to date"), so the documented recovery is unreliable on the very halt path that produces it.

## Why This Is Systemic

This is not a property of one repository's dependency graph. Any consumer of the framework whose secondary package manager trips a regeneration failure — an environment/tool-version bug, a registry hiccup, a transient resolver crash — is blocked from pulling framework updates at all, even when the authoritative lockfile and all merge content are correct. The failing surface is shared connector code that runs on every update for every consumer. The coupling, the fatal-on-failure policy, and the recovery guidance are all framework-owned contracts, not local configuration. The consumer here was blameless: clean working tree, ordinary dependencies, and no opt-in to the secondary package manager, which the framework itself mandates.

## Broken Systemic Contract

The framework-update transaction promises that a correct, fully resolved merge can be committed. That promise is silently conditioned on every declared lockfile regenerating successfully, with no authoritative/secondary distinction and no degradation path. A secondary regeneration failure — even one caused entirely outside the framework and outside the update — is elevated to a fatal abort. The paired recovery contract ("the standard merge-abort restores the pre-merge tree") does not hold once the connector has mutated the working tree, so the operator is left in a mid-merge state without a reliable documented exit.

## Scope Of The Problem

In scope (one systemic transaction contract, two coupled facets):

1. **Fatal coupling** — the connector's apply path must not treat a secondary lockfile regeneration failure as fatal when the authoritative lockfile succeeded; it needs an authoritative/secondary distinction and a preserve-and-warn (or usage-gated) degradation path.
2. **Recovery guidance on the halt path** — the connector-owning skill's stated recovery step must actually restore the pre-merge tree from the state the connector leaves behind (manifest files already written to the working tree).

Explicitly out of scope:

- The external secondary-tool crash itself (a package-manager-version regression) is **evidence, not scope**. The framework cannot and should not fix the third-party tool; it should stop letting that tool's failure veto a correct update.
- Any one-off remediation of a single consumer's dependency tree or environment.

If a reviewer prefers, facet 2 (recovery guidance) may split into its own issue; it is kept here because it manifests on the same connector halt path and a fix to that path should address both.

## Recommended Direction

- Introduce an authoritative-vs-secondary lockfile classification in the connector's protected-artifact regeneration set. Treat a regeneration failure as fatal only for the authoritative lockfile.
- For a secondary lockfile, on repeated failure: preserve the existing secondary lockfile bytes, record a structured warning with full command context (argv, status, stdout, stderr), and allow the transaction to reach its single commit. Alternatively, only attempt secondary regeneration when that package manager is detectably in use by the consumer.
- Repair the halt-path recovery guidance so the documented recovery reliably restores the pre-merge tree from a connector-mutated working tree, and reflect that in the connector-owning skill's halt instructions.
- Preserve all existing guarantees for the authoritative lockfile and for merge-content resolution; this direction narrows only the *fatal* blast radius of a secondary regeneration failure.

## Acceptance Criteria

- A framework update in which the authoritative lockfile regenerates successfully but a secondary lockfile regeneration fails can still reach exactly one commit, with the existing secondary lockfile preserved and a structured warning emitted.
- A failure of the authoritative lockfile regeneration still halts the transaction uncommitted, as today.
- The connector never emits a "success" reminder on a degraded path without surfacing the preserved-and-warned secondary lockfile in its per-file result.
- The documented recovery step named on the halt path actually restores the pre-merge tree from the state the connector leaves (manifest files written to the working tree); following it yields a clean tree at the pre-merge ref.
- No regression to protected-artifact ownership, merge-content resolution, or the authoritative lockfile's guarantees.

## Constraints And Exclusions

- Do not attempt to fix or work around the third-party package-manager crash; scope is the framework's response to a secondary regeneration failure, not the failure's root cause.
- Do not weaken guarantees for the authoritative lockfile or for merge-content conflict resolution.
- Do not introduce silent success: a degraded secondary regeneration must be visible in the connector's typed result and warnings.
- Keep the change within the connector transaction and its owning skill's halt guidance; no consumer-repo-specific remediation belongs in this issue.

## Sanitized Evidence Summary

- A framework-update merge resolved all content and regenerated the authoritative lockfile successfully, then aborted uncommitted solely because a secondary lockfile regeneration command failed twice and the connector treats that as fatal.
- The secondary regeneration failure is external and pre-existing: it reproduces identically against the pre-update tree, and the update did not change the dependency set. The secondary tool succeeds on the manifest alone and fails only when reconciling against the existing secondary lockfile.
- After the halt, the recovery step the connector-owning skill documents did not work, because the connector had already written manifest files into the working tree; a harder reset to the pre-merge ref was required to restore a clean tree.
- No commit and no push occurred; the repository head never advanced. The consumer had a clean working tree, ordinary dependencies, and never opted into the secondary package manager that the framework mandates.

## Grounding Anchors

- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `issues/config.yaml`

## Doc/Code Tensions

- `admin-fetchmerge` `SKILL.md` (Step 2.8 and the halt contract) states that `git merge --abort` restores the pre-merge tree after a connector halt. Live behavior diverges: once `run-root-artifact-merge.ts` has written resolved manifest files (e.g. `package.json`) into the working tree, `git merge --abort` refuses with "entry not up to date," and a harder reset to the pre-merge ref is required. The documented recovery contract does not hold on the connector-mutated halt path.

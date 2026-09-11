# Intake: framework-update-recovery

## Scope
A gated framework update never halts on lockfile regeneration or leaves reconciliation unreachable after a skill-family rename.

Territory only.

## Provenance
- Legacy path: issues/open/lockfile-regen-coupling.md
- Legacy path: issues/open/reconciliation-recovery-unreachable.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/lockfile-regen-coupling.md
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

## Source: issues/open/reconciliation-recovery-unreachable.md
# Seeded Issue

## User Intent Snapshot

An operator pulled a framework update that renamed a whole skill family. The
gated update ran end to end: it merged, detected a structural delta, synced
schemas, and reached reconciliation. Reconciliation refused to touch the one
workspace that needed repair, and told the operator how to fix that. The
operator followed the instruction exactly, using the framework's own parking
skill, and re-ran the update. Nothing changed. The instruction cannot be
satisfied, and the retry it asks for is itself refused.

## Observed Symptom

Reconciliation classified the active workspace as live and returned a hard block
naming three stale skill references. Its instruction is to resolve the active
phase — park or complete it — and then re-run the update.

**The prescribed remedy sets a state the classifier reads as live.** Parking is
performed by the framework's own resume-state skill, whose entire documented
purpose is to park workspace runtime state for an operator-authorized resume.
The state it writes is a member of the classifier's live-state set. Following the
instruction moves the workspace from one live state to another live state.

**Two further conditions independently force the same verdict, and neither is
reachable by parking.** Liveness is a disjunction: root selection, pending
handoffs, an active agent, or a live workflow state. The root sentinel names the
active workspace, so any workspace an operator is actually working in is
selected. The pending-handoff signal is satisfied by the presence of any handoff
file in the workspace's handoff directory, with no filter on age, phase, or
whether the handoff was ever dispatched or long since consumed. A workspace that
has completed a single phase has handoff files, and nothing prunes them.

The result is that the repair path is unreachable for any workspace that has
done work. The only workspaces the repairer can mutate are ones that were never
selected and never ran a phase — precisely the workspaces that carry no stale
references to repair. The capability is reachable exactly where it is useless.

**Separately, the retry the instruction requests is refused.** Reconciliation
writes one log per merge range and rejects a second write for that range. The
guard compares range identity with the date deliberately stripped, so waiting
does not clear it. A hard block is a terminal outcome for that merge range: the
run that produced no repair also consumed the only write slot the retry would
need. The instruction to re-run cannot be carried out without moving the prior
log aside, which the skill neither describes nor sanctions.

## Expected Behavior

A recovery instruction a tool prints is an instruction the tool accepts. If
reconciliation declines to mutate a live workspace and tells the operator to
park it, then a parked workspace is one it will mutate.

Liveness means work is genuinely in flight — an agent is dispatched, or a phase
is mid-execution. It is not implied by a workspace being the currently selected
one, nor by the existence of files recording phases that already finished. An
operator who parks reaches a state the repairer will act on.

A run that repairs nothing does not consume the retry it just asked for. Either
the guard distinguishes an outcome that changed state from one that did not, or
the instruction names the step that makes a retry possible.

## Violated Intent

A gate exists to prove a precondition holds and to tell the operator how to make
it hold when it does not. This gate reports a precondition the operator cannot
satisfy, in the imperative voice of one they can. It reads as a workflow step and
behaves as a dead end.

The refusal to mutate live workspaces is correct and worth keeping — concurrent
mutation of in-flight runtime state is a real hazard. The defect is that the
predicate for "in flight" is wide enough to cover every workspace with a history,
and that the escape hatch the skill documents is a member of the set it is meant
to escape. The safety property was implemented; the liveness property it depends
on was not, and the two were never checked against each other.

Compounding it, the log guard converts a recoverable outcome into a permanent
one. A guard whose purpose is to protect an audit record ends up preventing the
work the record was supposed to describe.

## Why This Is Systemic

Reproduction needs an upstream revision that renames a skill, any workspace that
has run at least one phase, and the update command. No consumer content
participates: the stale references are the framework's own former skill names,
written into runtime state by the framework's own orchestrator.

The strongest evidence is internal contradiction rather than misbehavior. One
framework surface publishes a parked state as the way to reach an operator-resume
boundary. Another framework surface enumerates that same state as live. A third
instructs the operator to move between them. All three are framework-owned, and
each is coherent alone. Nothing compares them, so the contradiction is invisible
to every test that exercises one surface at a time.

The pending-handoff signal is systemic for a second reason: it reads a directory
the framework itself writes to on every dispatch and never prunes. The signal is
therefore monotonic — once true, permanently true — while the condition it
purports to detect is transient.

## Broken Systemic Contract

There is no single authority for **when a workspace is in flight**, and no
declared **reconciliation recovery contract**.

Liveness is currently computed from four proxies at one call site. Each proxy is
plausible; none was written against a stated definition; and one of them is a
directory listing that answers a different question than the one asked. Because
the definition is implicit, the parking skill could adopt a state name the
classifier already treated as live without either surface being obviously wrong.

Underneath sits an unnamed recovery contract. The hard block's instruction is
prose inside a diagnostic string, not a contract anything validates. No surface
asserts that following it reaches a repairable state, and no test drives the
documented sequence end to end. The instruction and the classifier can drift
freely because nothing binds them.

The once-per-range log guard belongs to the same gap. Write-once is right for a
record of applied mutations. It is wrong for a run that applied none. The guard
does not distinguish the two because "what a reconciliation run is allowed to
retry" was never stated.

## Scope Of The Problem

- The liveness classifier and its four-proxy disjunction, particularly the
  root-selection and pending-handoff signals.
- The pending-handoff probe, which treats any handoff file as evidence of work in
  flight regardless of age or disposition, over a directory that is never pruned.
- The live-state set, which contains the state the framework's own parking path
  produces.
- The parking skill's declared post-condition, which lands in that set.
- The hard-block instruction text, which prescribes a transition between two
  states the classifier treats identically.
- The once-per-merge-range log guard, which makes a no-mutation outcome terminal
  and blocks the retry the instruction requests.
- The gated update command that composes these, which reports a structural delta
  as reconciled-or-blocked with no path from blocked to reconciled.
- The reconciliation test surface, which exercises classification and repair but
  not the documented park-then-retry sequence.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Define workspace liveness explicitly on one surface, in terms of work
   genuinely in flight, and make the classifier, the parking skill, and the
   hard-block instruction cite that definition rather than restate it. Whether a
   parked workspace is live is the decision to make; that exactly one surface
   decides it is not.
2. Re-scope the pending-handoff signal to detect dispatched-and-unfinished work
   rather than directory non-emptiness. If handoff files are meant to be
   evidence of in-flight work, they need a disposition; if they are an archive,
   they are not a liveness signal.
3. Reconsider whether root selection belongs in liveness at all. Being the
   selected workspace describes operator attention, not execution.
4. State the recovery contract and test it: the sequence the hard block
   prescribes must be driven end to end by a test that asserts the second run
   repairs. A prose instruction that no test exercises will drift again.
5. Separate the log guard's two cases. A run that applied mutations is
   write-once; a run that applied none is retryable. If the guard stays strict,
   the instruction must name the archival step that makes the retry legal.
6. Correct the hard-block diagnostic so it names the condition actually blocking
   repair. An operator told to park, who parks, should not be told to park again.

## Acceptance Criteria

- [ ] Exactly one framework surface defines workspace liveness; the classifier, the parking skill, and the hard-block instruction cite it rather than restating it.
- [ ] A workspace parked through the framework's documented parking path is classified such that reconciliation will repair it, or the instruction no longer names parking as the remedy.
- [ ] The pending-handoff signal distinguishes dispatched-and-unfinished work from historical handoff records; a workspace whose phases all completed is not live on that signal alone.
- [ ] A test drives the full documented sequence — structural merge, hard block, park, re-run — and asserts the second run repairs the stale references.
- [ ] A reconciliation run that applied no mutations does not consume the merge range's only write slot.
- [ ] The hard-block diagnostic names the specific condition producing the block, not a generic remedy that may already have been performed.
- [ ] Reconciliation repairs a workspace that has completed phases and holds stale references, which is the case the capability exists to serve.

## Constraints And Exclusions

- Do not fix this by removing the live-workspace guard. Refusing to mutate
  in-flight runtime state is correct. The defect is the predicate's breadth, not
  the protection.
- Do not fix this by letting the caller assert a workspace is not live. The root
  selector is read as evidence; making it an operator-supplied override converts
  a safety check into a formality and invites forged input.
- Do not resolve the log collision by overwriting in place. The audit record of a
  blocked run is the evidence that the block occurred; a retry must not erase it.
- Do not widen the classifier to treat every non-executing state as dormant. That
  trades one over-broad predicate for another and reintroduces the concurrency
  hazard the guard exists to prevent.
- App-local remediation is out of scope, including any one operator's decision to
  move a log aside, and any hand-edit of workspace runtime state to force a
  classification.

## Sanitized Evidence Summary

- An upstream revision renamed an entire skill family. A workspace that had
  completed many phases carried the former skill names in its runtime state
  narrative, which is exactly the condition the reconciliation capability exists
  to repair.
- Reconciliation classified that workspace as live, repaired nothing, and
  instructed the operator to park or complete the active phase and re-run.
- The operator parked the workspace through the framework's own parking skill,
  which sets the state that skill documents as its parked post-condition.
- The classifier enumerates that same parked state among its live states, so the
  workspace remained live after being parked.
- Two further liveness signals held independently and were unaffected by parking:
  the workspace was named by the root selector, and its handoff directory
  contained handoff files from phases that had long since completed.
- The re-run was refused before reclassification, because a log already existed
  for that merge range; the guard compares range identity with the date stripped,
  so the refusal does not lapse with time.
- The first run had applied no mutations, so the write slot it consumed recorded
  only that the repair did not happen.
- A second workspace in the same set, which had never run a phase, was classified
  clean — it had no stale references to repair.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`
- `.claude/skills/admin-apply-framework-update/SKILL.md`
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/skills/admin-create-resume-state/SKILL.md`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/schemas/resume-state.schema.yaml`
- `.claude/workspaces/seo/satellite-network/runbook.md`

## Doc/Code Tensions

- The parking skill's description states it "parks workspace runtime state in
  `awaiting_operator_resume`", presenting that state as a resting posture. The
  reconciliation core lists the same value in its live-state set. Both surfaces
  are internally consistent and mutually contradictory; nothing compares them,
  so each reads as correct in isolation.
- The hard-block instruction is prose embedded in a diagnostic constant rather
  than a contract any surface validates. It is the only place the recovery
  sequence is written down, and it is the one place nothing can test.
- The pending-handoff probe is documented by its name as detecting pending work.
  Its implementation tests whether any `.json` file exists in the handoff
  directory. Name and behavior diverge on the axis that matters: disposition. The
  framework writes to that directory on every dispatch and prunes nothing, so the
  probe is monotonic while the condition it names is transient.
- The workspace state schema publishes a `workflow_state` enum that the live
  workspace's own state file violated at the time of the merge, holding a value
  outside the enum. Schema and runtime had already drifted before reconciliation
  ran, and no surface reported it.
- Terminology sharpened during grounding: the failure is not "reconciliation
  refuses to run". Two precise terms apply. **Workspace liveness authority** —
  which surface defines whether a workspace is in flight, given that four proxies
  currently vote and none cites a definition. **Reconciliation recovery
  contract** — whether the sequence a hard block prescribes is a validated path
  or unbound prose. The loose framing invites relaxing the guard, which would
  preserve the concurrency hazard the guard correctly prevents while leaving the
  unreachable-remedy root intact.

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.

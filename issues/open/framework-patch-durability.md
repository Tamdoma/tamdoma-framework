# Seeded Framework Issue

## User Intent Snapshot

An operator inherited a consumer project whose framework checkout had gone un-updated for a long period. Catching up required a single large upstream merge. To make progress against the stale framework, local fixes had to be written directly into `.claude/` and committed. The operator then asked the reasonable question: will those fixes survive the next update? The answer is no — and no sanctioned lane exists to make them survive.

## Observed Symptom

Two failures compose into one silent data-loss path.

**1. The documented durable-patch lane rejects writes.**
`admin-pre-update-check` tells operators their patches are safe because they live in `/.spec/learnings/patches/`, and instructs the reader to list files in that directory. The `.spec/` path allowlist authorizes only two literal files under `learnings/` — `corrections.md` and `improvements.md`. A write to `.spec/learnings/patches/<name>.patch` is refused by the PreToolUse guard with "Path doesn't match `.spec/` conventions". The lane the docs designate is unreachable through sanctioned write tools. Consequently that directory is empty in practice — a structural outcome, not operator neglect.

**2. With that lane closed, local fixes land in `.claude/`, where the update guard cannot see them.**
`admin-pre-update-check` detects local `.claude/` changes by inspecting the **working tree** and reports `SAFE` when the tree is clean. The merge, however, resolves `.claude/` **upstream-preferred over committed history**. These are different surfaces. Committing a local framework fix — the disciplined act, and the act the pre-update check itself implicitly rewards by then reporting a clean tree — is precisely what renders that fix invisible to the guard meant to protect it. The next upstream revision touching the same region auto-resolves in upstream's favor with no conflict, no prompt, and a prior `SAFE` verdict on record.

The gated update entrypoint does not close this: it composes the pre-update check as an explicitly **advisory** step that "does not gate the merge."

## Expected Behavior

- The durable-patch lane the framework documents is writable through sanctioned tools, so patches can actually be parked where the docs promise they are safe.
- The pre-update check's detection surface matches the merge's overwrite surface. A local `.claude/` divergence from the upstream merge-base is reported **whether or not it is committed**.
- A `SAFE` verdict means no local framework change is at risk. It must not be reachable while committed local divergence exists.

## Violated Framework Intent

The published architecture draws a clean ownership boundary: `.claude/` is framework-owned; `/.spec/` is root-owned mutable project state. The merge contract mirrors it exactly — `.spec/**` conflicts remain local, ordinary framework files prefer upstream.

That intent is coherent and correct. `/.spec/` is the one zone where local authority survives an update, which is precisely why the durable-patch lane was placed there. The defect is not the design; it is that the `.spec/` allowlist never received the entry its own documentation promises, and the update guard inspects a surface the merge does not act on. The framework blocks writes to the only zone it says local content survives in, for the exact content type its docs designate for that zone.

## Why This Is Framework-Owned

Every surface involved is framework-owned, and the repair needs no consumer-app internals:

- the update-check skill and the detection predicate it runs
- the fetch/merge skill's `.claude/` resolution strategy
- the gated update entrypoint that grades the check as advisory
- the `.spec/` path allowlist hook
- the documentation making the durability promise

Consumer-project context is evidence only. The framework can fix this end to end by changing a detection predicate and adding one allowlist entry.

## Broken Systemic Contract

Two contracts break, and they interlock:

1. **Allowlist–documentation contract.** A skill documents `/.spec/learnings/patches/` as the durable, update-surviving lane; the `.spec/` path allowlist does not authorize it. The promise is unfulfillable through sanctioned lanes.

2. **Detection-surface contract.** The pre-update guard's detection surface (working tree) does not match the merge's overwrite surface (committed history). The guard's `SAFE` verdict is therefore not a statement about the risk the merge actually poses.

The composition is what makes it severe: contract 1 forces local fixes into `.claude/`, which is exactly the surface contract 2 fails to inspect. Closing either one alone leaves a working escape hatch; closing both leaves none. The operator is routed into the failure by following the documentation.

## Scope Of The Framework Problem

- The pre-update-check skill: its detection predicate and its `SAFE` verdict semantics.
- The fetch/merge skill: `.claude/` upstream-preferred resolution over committed history (behavior likely correct; its interaction with the check is not).
- The gated update entrypoint: the advisory, non-gating grade assigned to the check.
- The `.spec/` path-allowlist hook: the missing `learnings/patches/` authorization.
- The documentation asserting patch durability.

Out of scope: the caller-identity defect in the orchestrator-write guard. That is a separate, already-seeded issue concerning *who* may write a path. This issue concerns *whether a local framework patch survives an update*. They touch neighboring hooks and must not be merged.

## Recommended Direction

Three independent repairs; the first two are each individually sufficient to remove the silent-loss path, and both are wanted.

1. **Authorize the documented lane.** Add a narrow `.spec/` allowlist entry for `learnings/patches/*.patch`, so the durability promise becomes executable. This is the smaller fix and restores the intended design rather than inventing one.

2. **Align the detection surface with the overwrite surface.** Have the pre-update check compare committed `.claude/` against the upstream merge-base, not merely the working tree. Report committed local divergence as at-risk. `SAFE` should be unreachable while such divergence exists.

3. **Reconsider the advisory grade.** If the check can report committed at-risk divergence, a non-gating advisory step lets a silent revert proceed unremarked. At minimum, at-risk committed divergence should require explicit operator acknowledgement before the merge.

Note a recursion worth designing around: a patch that authorizes the patches lane cannot itself be parked in that lane until it is applied. Bootstrapping deserves explicit treatment.

## Acceptance Criteria

- [ ] A `.patch` file can be written to the documented durable-patch lane through sanctioned write tools.
- [ ] The pre-update check reports at-risk local `.claude/` changes that are **committed**, not only uncommitted ones.
- [ ] A clean working tree with committed local `.claude/` divergence from the merge-base does **not** yield `SAFE`.
- [ ] Documentation's durability promise and the allowlist agree; a doc-drift fixture covers the pair.
- [ ] The bootstrap case (authorizing the lane that would hold the authorizing patch) has a stated, tested answer.
- [ ] Behavior verified on a consumer whose checkout is many revisions stale, not only on a near-current one.

## Constraints And Exclusions

- Do not fold in the orchestrator-write caller-identity issue; keep the two separately trackable.
- Do not "solve" this by instructing operators to write patches through process-lane or shell redirection. That bypasses the PreToolUse layer that is supposed to govern these writes and reproduces a pathology already recorded against the write guard.
- Do not weaken `.claude/` upstream-preferred resolution. Upstream authority over framework files is intended; the problem is undetected local divergence, not the resolution strategy.
- Do not narrow this to stale checkouts. Staleness raises the odds of hunk overlap; it does not create the defect. A current consumer holding one local hook patch is exposed on the next update that touches it.
- Do not treat the empty patches directory as evidence of operator neglect; it is the allowlist's direct consequence.

## Sanitized Evidence Summary

- A consumer following the documented durability instruction was refused by the `.spec/` path guard when parking a local hook patch into the designated patches lane; the guard's own rejection listed the two-file `learnings/` allowlist that omits it.
- The same consumer had, one revision earlier, been forced to patch a validation hook locally to open a blueprint phase that otherwise had no sanctioned lane. That patch is committed inside `.claude/`, is absent from the patches lane, and is unreachable by the pre-update check's working-tree inspection.
- Upstream actively develops the patched hook — it received two upstream commits the day before the consumer's local patch — and an open issue targeting a sibling hook in the same validation layer is already in planning. The next update touching that layer is therefore probable, and would revert the local patch silently under a prior `SAFE` verdict.
- During a large catch-up merge, several local framework fixes survived only because upstream's change set did not overlap their hunks. Survival was incidental, not contractual.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-pre-update-check/` — detection predicate, `SAFE` verdict text, and the patch-durability promise.
- `.claude/skills/admin-fetchmerge/` — `.claude/` upstream-preferred resolution; `.spec/**` remains local.
- `.claude/skills/admin-factory-update/` — composes the check as an advisory, non-gating step.

### Documentation

- `.claude/docs/architecture.md` — `.claude/` framework-owned vs `/.spec/` root-owned mutable state.
- `.claude/docs/reference-index.md` — required first lookup; merge-contract and allowlist role statements.
- `.claude/docs/validation.md` — the ordered Write/Edit decisions including the `.spec/` path allowlist.
- `.claude/docs/framework-overview.md` — framework-intent grounding.

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker.

### Principles

- None consulted.

### Root Artifacts

- `.claude/hooks/validation/validate-spec-path.ts` — the `.spec/` allowlist; `learnings/` entry authorizes `corrections.md` and `improvements.md` only.

## Doc/Code Tensions

1. **Patch-durability promise vs `.spec/` allowlist.** The pre-update-check skill states patches are safe because they live in `/.spec/learnings/patches/` and instructs listing that directory. The allowlist authorizes only `learnings/(corrections|improvements).md`. The doc claims a contract the live surface refuses. This is the issue's core.

2. **Reference-index summary vs implementation.** The index describes the pre-update check as checking for "local `.claude/` changes." The implementation detects only *uncommitted* changes. "Local" reads broader than the predicate delivers, which is how a committed local fix passes as `SAFE`.

3. **Seed output contract vs live issue layout (three-way).** This authoring skill's output contract specifies `issues/P-draft-<slug>.md` at the issues root. The live lifecycle module's `ISSUE_PHASES` does include a `P-draft` phase, so the prefix is real machinery. But all existing seeds on disk are unprefixed under `issues/open/`, where the lifecycle's own root-name parser resolves them to `null`. Three shapes, no agreement. **Resolved in favor of the live disk convention** (`issues/open/<slug>.md`, unprefixed), because that is what the framework's own most-recent seed does and it keeps this report adjacent to its peers.

4. **Seed report section vocabulary.** This skill's report structure specifies `## Violated Framework Intent` and `## Why This Is Framework-Owned`; the framework's own most-recent seed on disk uses `## Violated Intent` and `## Why This Is Systemic`. **Resolved in favor of this skill's structure**, since the Tamdoma variant's anchor sections presuppose it. Worth reconciling upstream so seeds are uniform.

5. **Terminology precision.** "Skill" here means local framework-native skills under `.claude/skills/`, not global user-skills — except the authoring skill itself, which *is* a global user-skill. That distinction is the likely origin of tension 3: a global skill carrying a generic output contract that predates this repo's local issue-lifecycle machinery.

# Seeded Framework Issue

## User Intent Snapshot

An operator ran the gated framework update (`/admin-factory-update`, which composes `admin-fetchmerge`), then pushed unrelated application commits. Their deployment silently stopped updating. The operator expected a framework update to change framework software only — not to disable their project's release pipeline.

## Observed Symptom

The framework merge rewrote a repo-root manifest that both the framework and the consumer project write to, discarding the consumer's entries in favor of the upstream copy.

Concretely: `package.json` at the repo root carries framework-owned scripts (the `hooks:*` / `test:*` / `validators:*` families) **and** consumer-owned scripts (the project's `build` entry, which the deployment provider invokes). The merge replaced the file with the upstream version, so the consumer's `build` script vanished.

Nothing failed loudly. The merge reported success. The breakage surfaced later and elsewhere: the hosting provider's CI ran the project's declared build command, found no such script, failed the build, and kept serving the last successful deployment. Application commits pushed after the merge appeared to deploy — the deployment URL still returned HTTP 200 — while actually serving stale output. The gap between "merged" and "visibly broken" was wide enough that the missing script was initially misread as a local environment quirk and worked around, rather than recognized as merge damage.

This is not a one-off. The same manifest was clobbered by a *previous* framework update and hand-restored, with a commit whose message names the cause outright ("restore build script dropped by framework merge"); that earlier update also corrupted the lockfile, which needed its own repair commit. The defect recurs on every framework update and is repaired manually each time, so it leaves no durable trace in the framework.

## Expected Behavior

A framework update must not silently discard consumer-owned content from files that both the framework and the consumer legitimately write to. Either the merge preserves the consumer's entries, or it stops and reports the collision. Silent replacement of a co-owned file is the one outcome that must not happen.

## Violated Framework Intent

`framework-overview.md` presents a **three-zone** ownership model:

| Zone | Documented meaning |
|------|--------------------|
| `.claude/` | The framework engine — the factory |
| `.spec/` | Project knowledge and state — the filing cabinet |
| Root folders | **The final shipped product** |

The third zone is the consumer's. The framework's stated reason for protecting `.spec/` — that framework updates must never overwrite or delete consumer-owned content — applies with equal force to the shipped product. The merge honors that intent for zone two and violates it for zone three.

## Why This Is Framework-Owned

The framework can fix this without any knowledge of consumer-app internals. The defect lives entirely in the merge's ownership rule, which is framework code. No app-specific logic is needed to decide that a consumer's script entries should survive a framework update; the framework only has to stop asserting exclusive ownership of files it shares.

The consumer's own repair (restoring its script entry) is separate, local, and explicitly out of scope here — see `## Constraints And Exclusions`.

## Broken Systemic Contract

The merge implements a **binary** ownership rule over a **three-zone** ownership model:

> conflicted paths under `.spec/**` keep the local version, and every other conflict accepts the upstream version

Everything that is not `.spec/**` is therefore treated as framework-owned. That silently reclassifies the entire consumer root — the documented "shipped product" zone — as framework property. The upstream tree carries real root files (the root manifest, lockfiles, tsconfigs, and other repo-root artifacts), so every one of them collides with the consumer's root on merge and is taken from upstream.

There is a second, sharper failure inside the same step. The merge runs with `-X theirs`, which auto-resolves conflicting hunks in upstream's favor **before any conflict is ever reported**. The documented ownership rule in the skill's Step 3 only fires on conflicts that survive the strategy. A co-owned file like the root manifest never reaches Step 3: `-X theirs` settles it silently. So even extending Step 3's ownership rule to cover root files would not fix this — the strategy option resolves the file out from under the rule. The ownership rule and the merge strategy disagree, and the strategy wins.

Two properties make this severe rather than cosmetic:

1. **Silence.** The consumer is never told that co-owned content was discarded. The merge's changed-file report lists the manifest among hundreds of framework files, indistinguishable from legitimate framework churn.
2. **Latency.** The damage detonates at deploy time, in a different system, long after the merge is reported successful — so it is attributed to the deployment, not to the framework update.

## Scope Of The Framework Problem

- The merge's ownership rule recognizes two zones where the documented model has three.
- `-X theirs` pre-empts the ownership rule for every co-owned file, so the rule is unreachable exactly where it is needed.
- The framework ships root artifacts that structurally collide with consumer root artifacts; the collision set is not enumerated anywhere.
- `architecture.md`'s Ownership Model does not assign ownership to co-owned repo-root manifests at all, so there is no contract for the merge to implement even if it wanted to.
- Recurrence is unbounded: every framework update re-inflicts the damage, and every repair is manual and local, so the framework never learns.

## Recommended Direction

Diagnosis-level direction only; planning belongs to `consult-issue`.

1. **Name the third zone in the ownership contract.** Extend `architecture.md`'s Ownership Model to state who owns repo-root artifacts, and specifically who owns files the framework and consumer *co-write*. Without this, the merge has no contract to honor.
2. **Stop `-X theirs` from swallowing co-owned files.** The strategy option must not be allowed to silently resolve files whose ownership is shared. Whatever mechanism is chosen, co-owned files must reach an explicit ownership decision rather than being auto-resolved.
3. **Choose a preservation semantic for co-owned manifests.** A key-level union (framework keys from upstream, consumer keys preserved) is the obvious candidate for the root manifest's `scripts` map, since the two families are disjoint in practice. A hard stop that reports the collision and defers to the operator is the weaker but acceptable alternative. Whole-file upstream replacement is the one option ruled out.
4. **Report co-owned-file resolution explicitly.** The merge's summary should surface "these co-owned files were touched, and here is what happened to your entries" as a distinct signal, not fold them into the bulk changed-file list.

## Acceptance Criteria

- [ ] The framework's ownership model explicitly states who owns repo-root artifacts and how co-owned files are treated on merge.
- [ ] A framework update that changes a co-owned root manifest preserves the consumer's entries, or halts and reports the collision. It never silently replaces them.
- [ ] The merge strategy cannot auto-resolve a co-owned file ahead of the ownership rule.
- [ ] The merge summary distinguishes co-owned-file resolutions from ordinary framework-file churn.
- [ ] A consumer can run the framework update twice in a row with no manual repair of root manifests between runs.
- [ ] Regression coverage exercises a consumer whose root manifest carries entries absent upstream, and asserts they survive the merge.

## Constraints And Exclusions

- **Out of scope:** the consumer's local repair (restoring its own script entry and redeploying). That is app-owned cleanup and must not be described or performed as part of the framework fix.
- **Out of scope:** the consumer's deployment provider, its build configuration, and its CI behavior. They are the *detector* of this defect, not the cause, and the framework issue must not acquire deployment-provider scope.
- **Out of scope:** the framework's own script inventory. Upstream is entitled to its `hooks:*` / `test:*` families; the defect is the eviction of consumer keys, not the presence of framework keys.
- Preserve the pull-only `tamdomasource` remote invariant and upstream-preferred resolution for genuinely framework-owned files (`.claude/**`). This issue narrows that rule; it must not invert it.

## Sanitized Evidence Summary

- A framework update replaced a repo-root manifest co-written by the framework and the consumer, discarding the consumer's entries without reporting a conflict.
- The merge reported success. The consumer's release pipeline failed afterward, in a separate system, and continued serving stale output while returning healthy status codes.
- The same class of damage occurred on the immediately preceding framework update and was repaired by hand, along with a lockfile corrupted in the same merge — establishing recurrence rather than a one-time accident.
- The merge's ownership rule protects the consumer's state zone but not the consumer's shipped-product zone, though the framework's own documentation names all three zones and assigns the third to the consumer.
- The `-X theirs` strategy resolves co-owned files before the documented ownership rule is consulted, so the rule cannot fire where it is most needed.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-fetchmerge/SKILL.md` — Step 2 (`git merge tamdomasource/main --allow-unrelated-histories -X theirs`), Step 3 (ownership-based conflict resolution), and the "Why this ownership rule" rationale naming `.spec/` as the sole consumer-owned exception.
- `.claude/skills/admin-factory-update/SKILL.md` — the gated entrypoint that composes `admin-fetchmerge` unmodified; confirms the merge step is inherited as-is and is not re-implemented behind the gate.

### Documentation

- `.claude/docs/framework-overview.md` — the three-zone ownership table (`.claude/` factory, `.spec/` filing cabinet, root folders = the final shipped product).
- `.claude/docs/architecture.md` — `## Ownership Model`; enumerates `/.claude/`, `/.spec/`, and `<workspace>/`, and is silent on co-owned repo-root artifacts.
- `.claude/docs/reference-index.md` — the `admin-fetchmerge` row, which describes the skill as "preserving conflicted `.spec/**` paths as consumer-owned," restating the two-zone rule at index level.

### Workflow

- None consulted. The defect sits in the merge's ownership rule and the ownership docs, not in orchestrator runbooks or the handoff lane.

### Principles

- None consulted.

### Root Artifacts

- The upstream tree carries repo-root files (root manifest, lockfiles, tsconfigs, and other root artifacts) that structurally collide with a consumer's root of the same names. This collision set is the defect's blast radius and is not enumerated in any framework doc.

## Doc/Code Tensions

- **Three documented zones, two implemented.** `framework-overview.md` assigns root folders to the consumer as "the final shipped product." `admin-fetchmerge` treats every non-`.spec/**` path as framework-owned. The live merge rule contradicts the published ownership model.
- **The ownership model is silent where the collision actually occurs.** `architecture.md`'s `## Ownership Model` assigns ownership to `/.claude/`, `/.spec/`, and `<workspace>/`, but never to co-owned repo-root manifests — the exact files this defect destroys. The doc does not merely disagree with the code; it fails to state a contract the code could honor.
- **The skill's stated rule is unreachable for the files that need it.** Step 3's ownership resolution only runs on conflicts that survive the merge strategy, but Step 2's `-X theirs` silently resolves co-owned files first. The skill documents an ownership rule that its own merge invocation prevents from firing.
- **The reference index propagates the two-zone framing.** The index row for `admin-fetchmerge` describes `.spec/**` preservation as the whole of consumer-ownership, so a reader navigating from the index inherits the same blind spot.

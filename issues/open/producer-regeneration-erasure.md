# Seeded Issue

## User Intent Snapshot

An operator needed to advance a website workspace to its built-site client-review phase. That phase's first step halted because the project's deployment config had been written by an earlier major version of the deploy skill and no longer satisfied the current schema. The skill documents exactly one sanctioned remedy for a stale deployment config: re-run its preparation action, because that action is declared the only permitted writer of the file. The operator expected that re-running the sanctioned producer would migrate the config forward. Instead, inspection showed it would silently destroy the live provisioning state recorded in that same file, orphaning a working deployment pipeline.

## Observed Symptom

The preparation action builds its output as a pure function of the dispatching handoff's inputs. It never reads the file it is about to replace. For the regions of that file which no handoff input can describe — the provider-issued resource identifiers written later by the bring-up action, and the settled durability record written later still — it substitutes hardcoded empty values, then commits the result with a whole-file, non-merging write.

Re-running the producer therefore erases every identifier that the later lifecycle step had recorded. The loss is not cosmetic. The bring-up action is idempotent only because it reads those identifiers back and treats their presence as "already provisioned"; each is consumed through a coalescing expression whose alternate branch creates a brand-new remote resource. Emptied, every one of those branches falls through to creation, re-provisioning the repository connection and both build triggers and detaching the live pipeline from the one the workspace had verified.

The file's own schema is not the obstacle. It declares every one of those identifiers and the full durability record as legal, representable properties. The format can carry the state; the producer simply never populates it.

Nothing warns. There is no confirmation prompt, no diff, no preservation check, and no refusal. The destructive write is indistinguishable, from the operator's side, from an ordinary successful re-run.

## Expected Behavior

A step declared the sole sanctioned writer of a file must be safe to re-run against that file. Where the file carries state the step cannot derive from its own inputs — because a *later* lifecycle step produced it — the producer must either carry that state forward unchanged, or refuse to overwrite and halt with a message naming the state it would destroy.

Silently substituting empty values for state that its inputs cannot express is the failure. Emptiness must mean "this project has none," not "this run could not see it."

Re-running a producer on a project that has advanced past it should be a supported migration path, since that is precisely the situation a schema-version bump creates.

## Violated Intent

The lifecycle's stated division of labour is that one step owns writing a given artifact, so that concurrent or ad-hoc writers cannot cause drift. That exclusivity is what makes the "only sanctioned producer" instruction safe to follow, and it is why the correct response to a stale config is to re-run the producer rather than hand-edit.

But exclusive *authorship* was quietly conflated with exclusive *knowledge*. Later steps enrich the artifact with state only they can obtain, and the producer was never taught that those regions exist. So the instruction that exists to prevent drift routes the operator into data loss, and the more faithfully the operator follows the documented remedy, the more certain the damage.

The failure is also silent and deferred in the worst direction. The producer reports success. The damage becomes visible only at the next bring-up, as duplicate remote resources and a detached pipeline, at which point the record needed to diagnose it has already been overwritten.

## Why This Is Systemic

The assumption that a producer's output is fully determined by its handoff inputs is structural, not a local oversight:

- The producer's construction path takes the handoff as its only argument, so preservation is not merely unimplemented — it is unrepresentable without a signature change.
- The write is a whole-file replacement with no merge, no diff, and no preservation assertion, so nothing downstream can catch the loss.
- The consuming step's idempotence is expressed as "use the recorded identifier, otherwise create one," which converts silent absence directly into duplicate remote provisioning.
- The dependency registry that models producers describes them as producing *inputs for downstream consumers*. It has no vocabulary for an artifact that a producer creates and a later lifecycle step enriches, so no registry-level check can express "this producer must not drop downstream-owned regions."
- The instruction naming a single sanctioned producer appears as prose guidance with no accompanying re-run-safety obligation, so any skill can adopt the pattern and inherit the defect.

The shape generalizes to any multi-step lifecycle where an early step creates a config and a later step writes provider-issued state back into it. Nothing in the framework currently prevents the next such skill from being written the same way.

This install already carries two sibling issues against adjacent contracts: one where a legal state has no representable form, and one where an artifact generated for a named external consumer is never validated against that consumer's contract. This is their write-side counterpart — an artifact regenerated against a producer's contract, never reconciled with the live state it already carries. The three should share vocabulary.

## Broken Systemic Contract

The contract as written: "this step is the only sanctioned producer of this artifact."

The contract as relied upon: "therefore re-running this step is the correct and safe way to bring the artifact up to date."

The gap is that sole-producer status carries no re-run-safety obligation. A producer is permitted to be a first-run-only constructor while still being documented as the only sanctioned writer — so the sanctioned repair path for a stale artifact is also the path that destroys the parts of it the producer never knew about.

## Scope Of The Problem

- Every project that crosses a schema-version boundary on a lifecycle-managed config after the config has been enriched by a later step — the normal consequence of any producer schema bump.
- Every sole-producer step whose artifact is subsequently written to by a downstream action.
- The consuming step's idempotence contract, which silently reinterprets absent state as "not yet provisioned" and creates duplicates rather than refusing.
- The producer-modelling vocabulary, which cannot currently express downstream-owned regions of a produced artifact.
- Documentation that names sole producers without stating a re-run obligation.

## Recommended Direction

Establish re-run safety as an explicit obligation of sole-producer status, rather than an incidental property of a given implementation.

Give producers a defined posture toward regions of their artifact they cannot derive: carry forward by reading the existing artifact before constructing the replacement, or refuse and halt naming the at-risk state. Preservation reads should tolerate an artifact written by an older schema version, since migrating exactly that artifact is the motivating case — validating before preserving would reintroduce the deadlock the migration is meant to resolve.

Make the ownership boundary explicit in the artifact contract, so each region is attributable to the lifecycle step that owns it, and preservation becomes checkable rather than a matter of each author's memory. That is what would let a general guard exist at all.

Harden the consuming side independently. A step whose idempotence rests on reading back provider-issued identifiers should distinguish "recorded absent" from "never provisioned" before creating remote resources, so a future erasure degrades into a halt rather than duplicate infrastructure. Defence on both sides means neither is a single point of failure.

Coordinate vocabulary with the two sibling issues already recorded against adjacent artifact contracts, so representability, consumer-side validation, and producer-side reconciliation do not land three competing sets of terms for one problem family.

## Acceptance Criteria

- Re-running a sole producer against an artifact enriched by a later lifecycle step preserves that step's state, or halts naming what it would destroy.
- A producer re-run on a fresh project still yields genuinely empty state, so preservation does not fabricate provisioning that never happened.
- Preservation succeeds against an artifact written by an earlier schema version, since migration is the motivating case.
- Regression coverage locks both directions: preservation on a provisioned artifact, and emptiness on a fresh one. The preservation test must fail against the unfixed behaviour, or it proves nothing.
- A consuming step reading absent provider-issued identifiers does not silently create duplicate remote resources.
- Sole-producer documentation states the re-run obligation wherever it names an exclusive writer.
- Downstream-owned regions of a produced artifact are declared, not left to author recall.

## Constraints And Exclusions

- Do not relax sole-producer exclusivity. Hand-editing the artifact is not the remedy; the producer becoming re-run-safe is.
- Do not make preservation conditional on the existing artifact validating against the current schema, which would exclude the migration case that motivates the work.
- The specific project's version migration, and the local patch already applied to unblock it, are local remediation and out of scope.
- Three adjacent findings surfaced in the same investigation and are deliberately excluded from this issue's scope, each warranting its own seed rather than bundling: an untyped error escaping the failure-logging path so a halt leaves no log on disk at all; a mismatch between the log file extension skills lead orchestrators to declare and the extension the logging lane admits; and a build-command form requirement that drops an explicit dependency-install step, with the platform's implicit-install behaviour unverified.
- Preservation must not silently repair an artifact that is corrupt as opposed to merely outdated; fail-closed posture for unreadable artifacts is retained.

## Sanitized Evidence Summary

A workspace attempted the first step of its built-site review phase. That step refused immediately, at its first read of the deployment config, because the file carried the schema version of the skill's previous major release and lacked a property the current release requires. The skill's own guidance names its preparation action as the only sanctioned producer of that file.

Inspecting the preparation action showed it constructs its output solely from the dispatching handoff, never reading the file it replaces, hardcoding empty values for the provider-issued identifiers and the durability record that a later lifecycle step had written, and committing with a whole-file non-merging write. Cross-reading the consuming step showed each of those identifiers consumed through a coalescing expression whose alternate branch provisions a new remote resource — so an emptied record would not fail loudly but would re-provision the pipeline and orphan the live one.

The run that exposed this halted before any write, on an unrelated missing precondition that sits earlier in the sequence than both the wrapper installation and the two writes. Had that precondition been satisfied, the destructive write would have executed with no warning. The protection was incidental ordering, not design.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/dev-cf-workers-deploy/SKILL.md
- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts
- .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json
- .claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md
- .claude/workflow/skill-dependencies.yaml
- .claude/workflow/orchestrator/domain-routing.md

## Doc/Code Tensions

- The skill's prose declares its preparation action the only sanctioned producer of the deployment config, which reads as an assurance that re-running it is the correct repair for a stale config; the live construction path is a pure function of handoff inputs that hardcodes empty values for downstream-owned regions and commits with a non-merging whole-file write, so the documented remedy is destructive (diverged).
- The schema declares every provider-issued identifier and the full durability record as legal representable properties, while the producer that writes the file never populates them; the format and the writer disagree about what the artifact can hold (diverged).
- The dependency registry models producers strictly as producing inputs for downstream consumers and has no vocabulary for an artifact a producer creates and a later lifecycle step enriches, so the registry cannot express the ownership boundary this defect violates (diverged).
- The consuming step's idempotence is documented as safe re-entry, but is implemented as "use the recorded identifier, otherwise create," so absent state is silently reinterpreted as un-provisioned rather than treated as a recoverable inconsistency (diverged).
- The routing table lists owners for new skill creation and for subroutine updates within an existing skill, but none for defect repair inside an existing skill's script library; the no-owner fallback governs, so this class of fix has no declared specialist owner (read).

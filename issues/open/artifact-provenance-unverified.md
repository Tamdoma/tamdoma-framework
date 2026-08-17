# Seeded Issue

## User Intent Snapshot

An operator needed a defect repaired at its source rather than in the published output. A shared post-build transform had been shipping broken, and the operator's explicit instruction was to fix the transform, rebuild each site through the framework, and deploy clean output — specifically to avoid another round of hand-editing the deployable artifact.

The rebuild could not proceed. Inspection showed that rebuilding any site from its own recorded source would silently discard a large fraction of the payload the site is currently publishing, because the published artifact carries content that its recorded source cannot produce. No gate anywhere in the lifecycle reports this. The operator expected that a phase's recorded source, run through that phase, reproduces what the phase published.

## Observed Symptom

The published artifact and the source it is nominally derived from have diverged, and every gate in the pipeline reports green.

**The divergence is large and unflagged.** For several sites in one network, the published output carries the network's primary outbound link payload on every page, while the build phase's own recorded source expresses it on only a fraction of them — in one site, on none of them at all. The published artifact additionally carries marker-annotated links that are emitted by zero code anywhere in the framework and appear in neither the recorded source nor the upstream written content. Whatever produced them wrote directly into the published output and left no reproducible trace.

**A second, independent input is missing from source entirely.** The production hostname reaches the build only through an environment variable that is set nowhere in the tracked project. Built without it, the generator silently falls back to a placeholder hostname baked into its config, so a faithful rebuild emits canonical links, social metadata, structured data and the sitemap all pointing at a domain the network does not own. Nothing fails; the build reports success.

**The one gate positioned to catch artifact drift cannot establish provenance.** The deploy preflight compares a hash of the artifact tree against a hash recorded in a manifest that sits beside the artifact. Both are ordinary files under the same directory, writable by whoever last touched the artifact. Re-recording the hash after editing the artifact clears the gate completely and leaves no evidence that the artifact was ever edited. The check is also conditional on the recorded hash being present: when the field is absent or empty the comparison is skipped and preflight proceeds, so the gate is disabled by omission rather than by an explicit opt-out.

The consequence is that the artifact, not the source, has quietly become the only authority — while the lifecycle continues to describe and dispatch the source phase as the thing that produces it.

## Expected Behavior

A phase that declares a source deliverable and a built artifact should make the relationship between them checkable. Rebuilding from the recorded source should either reproduce the published artifact, or fail loudly naming what it cannot reproduce. Silent partial reproduction is the failure.

Every input that materially determines the artifact — including values supplied through the environment — should be captured in the phase's recorded inputs. An input that exists only in an operator's shell is not a build input the lifecycle can honor; a build that substitutes a placeholder for a missing required input should halt rather than emit a plausible-looking artifact addressed to the wrong host.

An integrity gate should not be satisfiable by the party whose mutation it exists to detect. A baseline colocated with, and writable alongside, the thing it certifies proves only internal consistency at the moment of the last write — not provenance. Where a gate cannot establish provenance, it should say so rather than report freshness.

A gate should not become inert because a field is missing. Absent evidence should read as "unproven," not as "nothing to check."

## Violated Intent

The lifecycle's organizing promise is that phases are the unit of work: each declares inputs, produces a deliverable, and hands a verified artifact to the next phase. That promise is what makes a phase re-runnable, and re-runnability is what makes defect repair at the source possible instead of repair at the output.

Here the promise inverted. Because the artifact accumulated state no source expresses, re-running the producing phase became the most destructive action available — and it is destructive in proportion to how much prior work succeeded. The operator following the correct instinct, repairing the shared transform and rebuilding, would have destroyed more payload than the defect ever cost. The safe move became hand-editing the output, which is precisely the practice the source-first instruction was trying to end.

The failure is also self-concealing in the direction that matters most. The published artifact passes a large battery of gates that scan it for shape, coverage, and policy compliance. All of them measure the artifact. None measures whether the artifact could be produced again. So the pipeline's substantial green signal is accurate about the output and silent about its reproducibility, and the drift is discoverable only by attempting the rebuild — an action the drift itself punishes.

## Why This Is Systemic

The gap is structural, not a missed check on one phase:

- The build phase's verification gates are uniformly artifact-scanning: they read the built output and assert properties of it. There is no gate in the registry whose subject is the relationship between the recorded source and the built output, so source-artifact divergence is not merely unchecked — it is outside the vocabulary the gate registry can express.
- The freshness baseline is stored as a sibling file of the artifact it certifies, with no separation of authority between the writer of the artifact and the writer of the baseline. Any process or operator able to produce the artifact is able to certify it, so the check degenerates to self-attestation by construction.
- The freshness comparison is guarded on the presence of the recorded hash, so the absence of provenance is treated as the absence of an obligation. This is fail-open in a gate whose entire purpose is fail-closed.
- Build inputs are modeled as declared handoff fields, but the generator additionally reads process environment at build time and supplies its own fallback when the value is missing. The handoff schema has no way to express "this environment value is a required build input," so a materially load-bearing input is structurally invisible to input verification.
- The pattern generalizes past this artifact class. Any phase whose output is enriched after production, by any actor, inherits the same shape: the enrichment is real, the source cannot express it, and the only mechanism that would detect the divergence is a baseline the enriching actor can rewrite.

## Broken Systemic Contract

Three contracts are broken, and they are separable:

1. **A phase's recorded source reproduces the artifact that phase published.** Currently unverified anywhere, and false in practice for multiple sites.
2. **An artifact-integrity gate derives its baseline from an authority independent of the artifact's writer.** Currently the baseline is a colocated, co-writable file, so the gate certifies consistency rather than provenance, and is cleared by re-recording.
3. **Every input that determines an artifact is expressible in the phase's declared inputs.** Currently a hostname that determines canonical identity across the whole artifact travels only through process environment, with a silent generator-side fallback.

## Scope Of The Problem

Systemic scope covers the build-phase gate vocabulary, the artifact-freshness baseline's authority model and its fail-open guard, and the representability of environment-supplied build inputs in the handoff contract.

The problem surfaces wherever a phase publishes an artifact that later actors enrich, and is not confined to the phase or artifact class that exposed it. The exposing workflow was: repair a shared post-build transform, attempt to rebuild every site from source, discover the rebuild would regress the live payload.

## Recommended Direction

Establish source-artifact reproducibility as a first-class, checkable property rather than an assumption.

The direction has three independent strands, in descending order of leverage:

**Make divergence detectable.** Introduce a verification whose subject is the pair (recorded source, published artifact) rather than the artifact alone. A rebuild-and-compare in a scratch location, with a structured report of what did not reproduce, converts a silent condition into a reviewable one. This is the strand that would have caught every symptom described here, and it should be able to run without publishing anything.

**Separate certification from authorship.** The freshness baseline should not be a file the artifact's writer can rewrite as a side effect of writing the artifact. Options worth weighing during planning include recording the baseline in the phase ledger rather than beside the artifact, deriving it from committed history, or requiring that a re-baseline be an explicit, logged transition rather than an ordinary file write. Independently, remove the fail-open guard: a missing recorded hash should halt as unproven rather than skip the comparison.

**Close the input gap.** Environment-supplied values that determine artifact identity should be declarable as required inputs and verified present before the build runs. A generator fallback that silently substitutes a placeholder identity for a missing required input should be replaced by a halt.

Treat enrichment as a first-class concept rather than an anomaly. If post-production enrichment of an artifact is legitimate — and the evidence suggests some of it is intentional — then the lifecycle needs a sanctioned place to record it, so that reproduction means "source plus recorded enrichment," and so that re-running a producer can be checked against that record instead of silently discarding it.

## Acceptance Criteria

- A verification exists whose subject is the relationship between a phase's recorded source and its published artifact, and it fails with a structured report naming what did not reproduce.
- That verification runs without requiring an outward-facing publish, and is reachable before the deploy gate.
- The artifact-freshness gate halts when its recorded baseline is absent or empty, rather than skipping the comparison.
- Re-baselining the artifact-freshness record is either impossible for the artifact's writer to do implicitly, or is an explicit transition that leaves a durable record distinguishing it from an ordinary build.
- Build inputs that determine artifact identity and arrive through process environment are declarable in the phase's inputs and verified present before the build runs.
- A build missing a required identity-determining input halts rather than emitting an artifact under a fallback identity.
- Artifact enrichment produced outside the build has a sanctioned recording surface, such that reproduction is checkable against source plus that record.

## Constraints And Exclusions

- Excluded: repairing the specific divergent source data for the individual affected sites. That is local content cleanup, not a systemic contract fix, and it should not be bundled into this issue.
- Excluded: the defect in the shared post-build transform that prompted the rebuild attempt. That was a separate undefined-identifier fault, already repaired, and is not part of this contract failure.
- Excluded: identifying which actor performed the historical artifact edits. The contract gap is that the edits are undetectable after the fact; attributing past instances is neither necessary nor sufficient to close it.
- Distinct from the existing seed covering artifact-location disagreement. That issue concerns which of several declared paths holds the artifact and a freshness gate that cannot pass when provenance exists. This issue concerns a gate that passes when provenance is absent, and the total absence of a source-reproducibility check. The two are adjacent at the same gate and should not be merged; resolving location does not make the artifact reproducible.
- Distinct from the existing seed covering producer re-run erasure. That issue concerns a producer performing a whole-file overwrite that destroys downstream-enriched regions of a config artifact it solely owns. This issue concerns the absence of any mechanism to detect that an artifact has diverged from its source at all. The shared theme is real and both may inform a common remedy, but the erasure issue assumes the divergence is known; here it is invisible.
- No change to the anonymization or deploy transforms themselves is implied.

## Sanitized Evidence Summary

During an attempt to repair a defect at its source and rebuild a satellite network, the build phase's recorded source was found to reproduce only part of the payload the network was publishing: the primary outbound link payload appeared on every published page of several sites but on a minority — in one case, none — of the corresponding source records. The published output additionally carried marker-annotated links emitted by no code in the framework and present in neither the recorded source nor the upstream written content.

Separately, the production hostname was found to reach the generator only through a process environment value absent from the tracked project, with a config-level fallback hostname substituted silently when unset, so a faithful rebuild would have re-addressed canonical links, social metadata, structured data and the sitemap to a domain the network does not own.

The deploy preflight's build-freshness check compares the artifact tree against a hash recorded in a manifest colocated with the artifact and writable by the same actor, and skips the comparison entirely when that field is absent. The build phase's own gate registry was found to consist uniformly of artifact-scanning checks, with no gate expressing the source-to-artifact relationship.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `issues/config.yaml`

## Doc/Code Tensions

- The reference index describes the build skill as enforcing an extensive set of blocking development gates, enumerating more than a dozen by name. Every one of them takes the built artifact as its subject. The index's breadth reasonably reads as "the build output is thoroughly verified," and it is — but no listed gate establishes that the output is derivable from the recorded source, so thoroughness about the artifact is silently mistaken for confidence in its provenance.
- The deploy preflight names its failure mode `STALE_BUILD_DETECTED`, which asserts detection of staleness. The live check is conditional on the recorded hash being truthy, so an absent or empty baseline yields no detection and no halt. The error vocabulary claims a guarantee the control flow does not provide, and nothing documents the field as optional.
- The anonymization pipeline's own drift guard halts with an explicit drift error when the artifact matches neither the recorded pre-transform nor post-transform hash, and it quarantines the artifact on halt. The deploy-side freshness gate covering the same artifact has neither behavior. Two surfaces guarding the same artifact class disagree on whether unrecognized artifact state is a halt condition.
- The blueprint registers a build-to-audit barrier described as deterministic deliverable verification. The barrier's effective subject is the built artifact's presence and shape; the phase's declared source deliverable is not verified to correspond to it. "Deliverable verification" names the artifact, not the deliverable pair.

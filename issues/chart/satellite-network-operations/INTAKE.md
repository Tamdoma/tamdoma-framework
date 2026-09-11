# Intake: satellite-network-operations

## Scope
A satellite network that passes its audit reaches deploy and go-live through the blueprint: ledger paths and site states agree with disk, provenance is verified before rebuild, domains handed over by the operator are accepted, deploy liveness is judged correctly, live sites can be changed after go-live, config schema pivots are migrated or gated, and the status-report phase has its operator design system provisioned.

Territory only. Twelve reports from satellite-network and national-brand runs at the deploy and go-live boundary.

## Provenance
- Legacy path: issues/open/artifact-provenance-unverified.md
- Legacy path: issues/open/audit-lighthouse-teardown.md
- Legacy path: issues/open/build-artifact-authority.md
- Legacy path: issues/open/deploy-repo-shape.md
- Legacy path: issues/open/domain-handoff-contract.md
- Legacy path: issues/open/ledger-deliverable-location.md
- Legacy path: issues/open/ledger-site-state-unadvanced.md
- Legacy path: issues/open/liveness-propagation-race.md
- Legacy path: issues/open/live-state-terminal.md
- Legacy path: issues/open/network-config-migration.md
- Legacy path: issues/open/operator-ds-bootstrap.md
- Legacy path: issues/open/phase-contract-coverage.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/artifact-provenance-unverified.md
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

## Source: issues/open/audit-lighthouse-teardown.md
# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the satellite-network audit's Lighthouse render stage complete reliably on Windows, so that a genuinely passing build is not blocked by a Chrome process-teardown race rather than by any measured audit signal.

**Outcome sought:** `check-lighthouse` (and the per-site audit it gates) runs the full live Lighthouse suite against the built `dist`, grades the real metrics, and returns a truthful pass/fail — without the audit halting on a temp-directory cleanup error that has nothing to do with page quality.

**Why this matters now:** A fully built, anonymized site could not clear its correctness gate because the audit deterministically aborted during Chrome teardown, not on any perf/SEO/a11y/best-practices result. The gate was reporting an infrastructure failure as an audit outcome.

## Observed Symptom

On Windows, the satellite audit deterministically halts at `check-lighthouse`. The surfaced code is `LIGHTHOUSE_VERSION_MISMATCH`, but that label is misleading: Lighthouse and Chrome resolve and launch correctly. The real failure is a teardown race. `chrome-launcher`'s `destroyTmp()` calls `rmSync(tempProfile, { recursive, force, maxRetries })` immediately after force-killing the main Chrome process tree, but Chrome's out-of-tree `crashpad_handler` child memory-maps `CrashpadMetrics-active.pma` inside that same temp profile and outlives the kill. `rmSync` then throws `EPERM` on the still-locked file, the Lighthouse child exits non-zero, and the render helper (`lighthouse-render.mjs`) treats any non-zero child exit as fatal — discarding the JSON report it may already have on stdout and propagating the failure up, which halts the whole per-site audit. Dozens of orphaned `Temp\lighthouse.*` profile directories accumulate as evidence, each containing a live `Crashpad/` subtree. The failure reproduced across repeated clean runs and against multiple Chrome builds.

## Expected Behavior

The Lighthouse render transport should grade the page and return the measured result. A Chrome-side cleanup fault that occurs after (or independent of) measurement must not be reported as, or conflated with, an audit failure. On the supported operator platform (Windows), the standard Chrome launch used for automated grading should not spawn the crashpad uploader that locks its own temp profile, and the transport's error handling should distinguish "Lighthouse could not measure the page" from "Chrome could not clean up its temp directory."

## Violated Intent

- The audit gate is meant to reflect page quality; instead it reported a process-lifecycle/filesystem error as a quality verdict.
- A deterministic, environment-specific teardown fault made a passing build undeployable, coupling correctness to an unrelated OS-level race.
- The render transport's non-zero-exit-is-fatal contract assumes the child's exit code is a faithful proxy for "grading failed," which is false when the non-zero exit originates in post-run temp cleanup.

## Why This Is Systemic

The defect lives in shared, framework-authored surfaces used by every satellite network's audit: the `test-audit-satellite-network` Lighthouse render transport and its dependence on `chrome-launcher`'s teardown behavior. The Chrome flags used for automated grading are hardcoded in one framework helper, and the only injection point for launch flags is that single hardcoded string. Any satellite network audited on Windows reproduces the halt by construction, regardless of the site's actual quality. It is not caused by operator input or by any one network's content.

## Broken Systemic Contract

The audit contract promises that `check-lighthouse`'s outcome is a function of the rendered page's measured Lighthouse scores against the declared floors. That promise is broken when the outcome is instead determined by whether Chrome's crashpad handler released a temp-profile lock before `chrome-launcher` tried to delete it. The render transport's exit-code contract ("non-zero child exit = grading failed") is likewise broken because a non-zero exit can originate entirely in post-measurement teardown.

## Scope Of The Problem

In scope (systemic):
- The Chrome launch flags used by the satellite audit's Lighthouse render transport, and where those flags are configurable.
- The render transport's handling of Chrome/`chrome-launcher` teardown faults versus genuine measurement failures.
- The dependence on `chrome-launcher`'s `destroyTmp()` behavior on Windows where an out-of-tree crashpad child outlives the killed main process.

Out of scope (excluded):
- The one-off interim unblock applied to `fredericksburg-hvac-2026-q3` (adding a crash-reporter-disabling launch flag to the render helper so the site-1 re-audit could complete). This is local remediation, not the durable systemic fix.
- The sibling `audit-render-transport` issue (the `file://` asset-resolution transport fix); cross-reference and co-plan since both concern the same Lighthouse render transport.

## Recommended Direction

Pick a coherent, durable contract for launching and tearing down Chrome under the audit, and make the transport honor it. Candidate directions (to be decided in planning):

1. **Make the metric-neutral launch flag canonical, not incidental.** Establish `--disable-crash-reporter` (which stops the crashpad uploader that locks the temp profile, and touches no measured metric) as part of the audit's standard Chrome launch, with a test asserting it is present. The interim edit proves it clears the race; the systemic version makes it intentional and guarded rather than a hardcoded string one contributor happened to change.
2. **Harden the teardown boundary.** Ensure the temp profile is removed only after the crashpad child has exited (kill the full process tree including crashpad, or retry/tolerate the locked-file window), so a cleanup fault cannot surface as a grading failure — via `chrome-launcher` configuration/upgrade or an explicit teardown wrapper.
3. **Separate teardown faults from measurement faults in the transport.** If Lighthouse produced a valid JSON report, do not let a post-run teardown non-zero exit discard it — while still failing loudly on genuine measurement errors (no success-shaped swallowing of real failures).
4. **Combination:** canonical metric-neutral flag + hardened teardown, so the race cannot occur and, if it somehow does, it is not misreported as an audit result.

Co-plan with `audit-render-transport` since both live in the same render-transport helper.

## Acceptance Criteria

- On Windows, the satellite audit's `check-lighthouse` completes the full live suite and returns a pass/fail derived from measured scores, with no `EPERM`/teardown-induced halt across repeated runs.
- A misleading `LIGHTHOUSE_VERSION_MISMATCH` is no longer emitted for what is actually a Chrome temp-profile teardown race.
- A framework test asserts the canonical Chrome launch configuration (including any metric-neutral flag chosen) and/or that a teardown-only fault does not fail a run that produced a valid report.
- No measured metric changes as a result of the fix (perf/SEO/a11y/best-practices scores are unaffected by the crash-reporter/teardown handling).
- No audit check is weakened, skipped, or made to swallow genuine measurement failures.

## Constraints And Exclusions

- Do not weaken, skip, or short-circuit any audit check to make runs pass; fix the launch/teardown contract instead.
- Do not introduce success-shaped error handling that could mask a real Lighthouse measurement failure; only teardown-origin faults may be tolerated, and only when a valid report exists.
- Preserve the meaning of the audit floors; the fix must not alter what "pass" means for any metric.
- Do not fold in the sibling `audit-render-transport` transport fix; cross-reference and co-plan it.

## Sanitized Evidence Summary

A satellite audit's Lighthouse render stage deterministically halted on Windows during Chrome teardown: `chrome-launcher` deleted the temp profile while Chrome's out-of-tree crashpad handler still held a memory-mapped file inside it, producing an `EPERM` that the render transport treated as a fatal non-zero child exit and surfaced (misleadingly) as a version mismatch. The result: a genuinely passing build was blocked by a process-cleanup race rather than by any measured quality signal. The defect is in the shared audit render transport and its hardcoded Chrome launch flags, reproducible on every satellite network audited on the platform.

## Grounding Anchors

- .claude/skills/test-audit-satellite-network/scripts/lighthouse-render.mjs
- .claude/skills/test-audit-satellite-network/scripts/dist-loopback-server.mjs
- issues/open/audit-render-transport.md

## Doc/Code Tensions

- `lighthouse-render.mjs` documents its purpose as serving the dist over loopback so Lighthouse grades a real render, implying the stage's outcome reflects measured page quality; in practice the stage's outcome on Windows was determined by a Chrome temp-profile teardown race, not by any measured score.
- The transport's non-zero-child-exit-is-fatal handling (`if (code !== 0) { ...; process.exit(code) }`) treats the Lighthouse child's exit code as a faithful proxy for grading success, but the exit code can be set by post-measurement `chrome-launcher` teardown, so the code and the contract it stands for diverge.

## Source: issues/open/build-artifact-authority.md
# Seeded Issue

## User Intent Snapshot

An operator ran a satellite network through the blueprint: build each site,
anonymize it, audit the network, approve at the human gate, then deploy. Every
phase reported success through the approval gate. At the deploy phase every site
halted on the built artifact — not on anything the operator had done to the
sites, the domains, or the configuration. The operator expected the artifact one
phase produces to be the artifact the next phase reads.

## Observed Symptom

Three failures, all at the same boundary, all on every site in the network.

**The built artifact is in a place the deploying phase does not look.** The
framework documents two homes for skill output, and both are authoritative in
their own document. The architecture overview states that deliverables — "the
actual files produced by skills during execution" — live under the runtime-state
tree, in a per-workspace deliverables folder. The satellite workspace separately
declares a numbered per-site layout in which the build phase's folder holds the
built site, and registers that path as the declared input of both the audit
phase and the deploy phase. The build lane obeys the first convention. The
deploy lane obeys the second. Nothing reconciles them, and no phase reports the
divergence, because each is individually correct.

The runtime-state tree is consumer-owned and deliberately untracked. So the
deployable artifact, and the only complete copy of its provenance record, come
to rest in a directory whose stated contract is that the framework tracks
nothing under it.

**A third surface disagrees with both.** The network audit skill resolves the
built site at the site root rather than at either declared location, in every
one of more than a dozen call sites. Its own fixture generator constructs
fixtures at that same third path, so the outlier is internally consistent and
its suite cannot detect the disagreement. The audit is the phase that gates the
whole network for approval, so the artifact ends up wherever the audit can see
it — which is neither of the two declared homes.

**The deploy phase's build-freshness gate cannot pass when provenance exists.**
The anonymizer records an output tree hash in its report. The deploy preflight
reads that recorded value and compares it against a hash it computes itself. The
two skills hash a directory tree with different algorithms — different digest
composition, and different exclusion-matching semantics. For an identical tree
they cannot agree. Measured across ten pristine artifacts: the anonymizer's
algorithm reproduces its own recorded hash on all ten; the deploy algorithm
matches none.

The guard reads "if a hash was recorded and it differs, halt." Since it always
differs, the gate halts whenever a real provenance record is present, and passes
only when the recorded hash is absent. It rejects evidence and accepts its
absence. The deploy skill's fixtures hide this because they write the recorded
hash using the deploy skill's own hashing function rather than a real anonymizer
run, so the fixture is comparing a value to itself.

**A required deploy input has no producer anywhere in the framework.** The
satellite preflight requires a headers file in the built output carrying a
site-wide `noindex` robots directive. No skill in the pipeline emits that file.
The build skill has a noindex mechanism, but it stamps individual routes flagged
as non-indexable and records them in its own intent manifest; it never writes a
headers file. The anonymizer never writes one. The only writer of that file
anywhere in the skills tree is the deploy skill's own test helper. The gate is
therefore unsatisfiable by the pipeline that is supposed to feed it.

The demanded content is also inverted for this lane. These satellites exist to
be indexed; a site-wide noindex is the one directive that makes them worthless.
No later phase removes it — not the drip lane, not the cadence writer, not the
status reporter. Satisfying the gate as written ships the network permanently
de-indexed, and nothing downstream would notice.

## Expected Behavior

One location is authoritative for a phase's output artifact, and every phase
that produces, verifies, or consumes it resolves that location from the same
declaration rather than restating it. Where a framework supports more than one
convention for where work product lives, it states which one governs a given
artifact class, and a phase whose declared input path is not where the artifact
was written fails naming that conflict.

A gate that compares a recorded value against a computed one obtains both from
the same definition. Where two skills exchange a hash, the function that
produces it and the function that verifies it are one function, not two
implementations that happen to share a field name.

Every input a phase requires has a producer in the pipeline that feeds it. A
gate whose subject nothing upstream emits is not enforcing a contract; it is
asserting one that was never built.

## Violated Intent

A phase gate exists to prove a precondition holds before irreversible work
begins. Each of these three gates instead reports a disagreement between
framework components, in the vocabulary of a consumer defect. An operator told
that the build is missing, or stale, or lacks a required header, will go looking
at their own build — which is correct, complete, and verified. The diagnostics
point away from the fault.

The freshness gate inverts its own purpose most completely. Its job is to refuse
an artifact whose provenance does not match. As implemented it refuses every
artifact that *has* provenance and admits every artifact that lacks it. A run
with no recorded hash sails through; a run with a genuine, correct, verified
record is rejected. The gate is not weak — it is pointed the wrong way, and a
pass from it is evidence of missing evidence.

The producerless gate violates a quieter promise. A pipeline that declares a
required input implies something produces it. When nothing does, the only ways
past are to hand-forge the artifact or to disable the check — and here the
hand-forged artifact would silently destroy the deliverable's entire value.

## Why This Is Systemic

Reproduction needs the build skill, the anonymizer, the audit skill, the deploy
skill, and the workspace that sequences them. Every conflict is between
framework surfaces: two framework-documented homes for skill output, a third
path hardcoded in a framework skill, two framework hashing implementations, and
a framework gate with no framework producer. No consumer content participates in
any of them. The consumer's network is only where the disagreements met.

The hashing mismatch is the strongest evidence, because it is decidable without
running anything: two functions in the same repository, exchanging a value
through a named field, computing it differently. It fails on a clean
framework-only run with no consumer present. The same holds for the producerless
gate — a required input with no emitter is a gap by construction, invisible to
any amount of consumer care.

The pattern underneath all three is the same: in each case the framework's own
fixtures encode the same belief as the code they exercise, so the suite that
should catch the disagreement is built from one side of it.

## Broken Systemic Contract

There is no single authority for **where a phase's output artifact lives**, and
no requirement that a value exchanged between phases be produced and verified by
one definition.

The location hole is a collision of two real conventions, not an error in
either. A runtime-deliverables convention says skill output lives in the
consumer-owned state tree. A workspace-layout convention says each site's
numbered folders hold that site's phase outputs, and registers those paths as
phase inputs. Both are documented. Both are obeyed. Neither yields, because
nothing says which governs. A third skill resolves a third path, and its
fixtures agree with it, so the framework's tests confirm each surface's belief
rather than comparing them.

The hash hole is narrower and sharper. Two skills exchange a tree hash through a
named field on a schema-validated artifact. The schema constrains the field's
shape — a hex string of fixed length — and shape validation cannot see that the
two sides compute it differently. A value contract that fixes format without
fixing derivation is not a contract between the two parties; it is two
independent contracts that happen to agree on a type.

The producer hole is the same defect in the artifact dimension. A phase declares
a required input; no phase declares itself its producer; nothing checks that the
set of required inputs is covered by the set of produced outputs. The pipeline's
edges are asserted at each end and never joined.

## Scope Of The Problem

- The two documented homes for skill output — a runtime deliverables tree and a
  per-site numbered workspace layout — with no precedence rule between them, and
  the fact that one of them is contractually untracked.
- The phase input map, which declares artifact paths that the phases producing
  those artifacts do not necessarily write to.
- The network audit skill's hardcoded resolution of the built site at a third
  path, and its fixture generator, which encodes the same path.
- The two tree-hash implementations exchanged through one field: differing
  digest composition and differing exclusion-matching semantics.
- The build-freshness gate, which admits artifacts lacking provenance and
  rejects artifacts carrying it.
- The deploy fixtures, which populate the recorded hash using the verifying
  skill's own function, so the mismatch cannot surface in test.
- The satellite noindex-headers gate, whose required artifact no pipeline skill
  produces and whose required content is inverted for the artifact class it
  guards.
- The absence of any check that every required phase input has a declared
  producer.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Settle artifact-location authority first. It is the root; the audit skill's
   third path and the missing provenance record are both downstream of it.
   Decide whether a phase's output artifact lives in the deliverables tree or
   the workspace layout, state the rule for which governs which artifact class,
   and make every producer, verifier, and consumer resolve it from that one
   declaration. If artifacts that must survive into a tracked repository can be
   written to an untracked tree, name that as a supported topology or forbid it.
2. Settle value derivation second, and independently. Where two phases exchange
   a computed value, one definition produces and verifies it. Whether that means
   a shared library, a recorded algorithm identifier, or something else is a
   planning decision; that exactly one definition exists is not.
3. Correct the freshness gate's polarity as part of that work. A missing
   provenance record should be at least as suspicious as a mismatched one; the
   present guard treats absence as success.
4. Decide whether the satellite lane requires a noindex headers artifact at all.
   If it does, name its producer and make that producer emit it, and settle what
   removes it before the network is meant to be indexed. If it does not, the
   gate belongs to the lane that does.
5. Add a coverage check over the pipeline's declared edges: every required phase
   input has a declared producer, and every declared producer writes to the path
   its consumers read.
6. Re-scope the fixtures last. A fixture that constructs its inputs with the
   same function the code under test uses to verify them cannot detect a
   producer-consumer disagreement; these fixtures should be built from the
   producing side.

## Acceptance Criteria

- [ ] Exactly one framework surface declares where a phase's output artifact lives, and producers, verifiers, and consumers all resolve it from that declaration rather than restating a path.
- [ ] The framework states which convention governs when the deliverables tree and a workspace layout both describe a home for the same artifact class.
- [ ] An artifact that must be consumed by a later phase is never written only to a tree the framework contractually does not track, or that topology is explicitly declared and supported.
- [ ] A tree hash exchanged between two phases is produced and verified by one definition; two independent implementations of it cannot coexist behind one field name.
- [ ] The build-freshness gate passes on a genuine anonymizer artifact and fails on a modified one; a missing provenance record does not pass silently.
- [ ] Every input a phase declares as required has a declared producer in the pipeline that feeds it, and this is checked rather than assumed.
- [ ] No gate requires an artifact whose content would defeat the purpose of the artifact class it guards.
- [ ] A producer-consumer path or value disagreement fails at least one test that is not constructed from the consuming side's own assumptions.

## Constraints And Exclusions

- Do not resolve the location conflict by having each consumer probe several
  candidate paths and take the first that exists. That converts a detectable
  disagreement into a silent one and makes the authoritative location a
  function of filesystem accident.
- Do not resolve the hash mismatch by removing the freshness comparison or by
  making it advisory. The gate's subject is real: an artifact that no longer
  matches its provenance record should not deploy. The fault is that the
  comparison is between incomparable values, not that the comparison exists.
- Do not resolve the polarity defect by making the recorded hash optional. The
  present behavior already treats absence as success; formalizing that would
  entrench the inversion.
- Do not satisfy the noindex gate by generating the headers artifact at deploy
  time to clear the check. An artifact synthesized by the phase that verifies it
  proves nothing, and this particular one would silently neutralize the
  deliverable.
- App-local remediation is out of scope: any one consumer's hand-relocation of
  build output, any post-build repairs applied to a built artifact, and any
  local framework patches applied to unblock a single network.
- Distinct from the existing post-build artifact authority issue, which asks
  which artifact is authoritative between a locally post-processed output and a
  remote rebuild from source. That is local-versus-remote. This is where the
  local artifact lives among framework surfaces, plus a gate that cannot pass,
  plus a required input with no producer.

## Sanitized Evidence Summary

- A satellite network passed every phase through the approval gate and halted at
  deploy on all sites, on the built artifact rather than on any content, domain,
  or configuration the operator controlled.
- The framework documents a runtime deliverables tree as the home for files
  skills produce, and separately declares a per-site numbered workspace layout
  whose build folder is registered as the declared input of the audit and deploy
  phases. The build lane wrote to the first; the deploy lane read the second.
- The deliverables tree is contractually untracked by the framework, so the
  deployable artifact and the only complete copy of its provenance record came
  to rest outside version control.
- The network audit skill resolves the built site at a third path in every call
  site, and its fixture generator constructs fixtures at that same third path,
  so its own suite confirms rather than tests the resolution.
- The anonymizer and the deploy preflight hash a directory tree with different
  digest composition and different exclusion semantics, then exchange the result
  through one field. Across ten pristine artifacts the anonymizer's algorithm
  reproduced its recorded hash on all ten and the deploy algorithm on none.
- The freshness guard halts only when a recorded hash is present and differs, so
  it halts on every genuine record and passes when the record is absent.
- The deploy fixtures populate the recorded hash with the verifying skill's own
  hashing function, so the mismatch cannot surface in test.
- The satellite preflight requires a headers artifact carrying a site-wide
  noindex directive; no pipeline skill emits that artifact, the only writer of
  it in the skills tree is the deploy skill's own test helper, and no phase
  after deploy removes the directive.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-anonymize-dom/kit/quickref.md`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/schemas/anonymizer-report.schema.json`
- `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md`
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`

## Doc/Code Tensions

- The architecture overview presents the runtime deliverables tree as where the
  files skills produce live, without qualification. The satellite workspace
  presents its numbered per-site layout as where each phase's outputs live, and
  registers those paths as phase inputs. Read alone each is complete and
  correct; read together they describe two homes for one artifact with no
  precedence rule, and neither document acknowledges the other.
- The same overview states that the runtime tree is consumer-owned and that the
  framework tracks nothing under it. Nothing reconciles that with an artifact
  written there needing to be consumed by a later phase from a tracked path.
- The deploy skill's preflight documentation lists build-hash freshness and the
  noindex headers rule as preflight checks, presenting both as satisfiable
  preconditions. One cannot pass when provenance exists and the other has no
  producer, so the documented check list describes gates that a correct pipeline
  run cannot clear.
- The reference index describes the anonymizer as emitting its summary and
  report on success, and the deploy skill as consuming build artifacts, without
  stating that the two skills locate those artifacts by different rules. The
  index's per-skill summaries are accurate individually and give no signal that
  the pair does not compose.
- The anonymizer report schema constrains the recorded tree hash to a fixed-
  length hex string. Both implementations satisfy that constraint while
  computing different values, so the schema documents a contract it cannot
  enforce, and validation passes on an artifact the consuming gate will reject.
- Terminology sharpened during grounding: the failure is not "the deploy skill
  looks in the wrong folder", and it is not a misconfigured output path — the
  build lane wrote exactly where the architecture doc says deliverables go.
  Three precise terms apply. **Artifact-location authority** — which of two
  documented conventions governs where a phase's output lives.
  **Value-derivation authority** — whether a value exchanged between phases has
  one definition or two implementations behind one field name. **Input-producer
  coverage** — whether every required phase input has something upstream that
  emits it. The loose framing invites correcting one path, which would leave the
  hash inversion and the producerless gate untouched.

## Source: issues/open/deploy-repo-shape.md
# Seeded Issue

## User Intent Snapshot

The operator finished a full national-brand-website blueprint run with the site living at `root/website` of the consumer monorepo — exactly where the framework's project-init placed it — and expects the deployment phases to publish that site to Cloudflare Workers from that location, the same way earlier framework deploys shipped sites that lived in a `website/` subfolder. The operator explicitly does not want the site moved into a dedicated repo.

## Observed Symptom

At deployment-prep (Phase 27 of ~31), the git-connected deploy skill cannot express "build the `website/` subfolder of the connected repo":

- The handoff validator's `workspace-artifact-root` path class pins `project_root` to the workspace artifact folder (`website/` or below) and rejects the consumer repo root outright.
- Prep's build-root resolution computes the local build root as `project_root + root_directory`, so any non-`/` value (e.g. `root_directory: website`) resolves to a nonexistent doubled path (`website/website/`) and halts with `INVALID_CONFIG`. The only surviving value, `/`, writes a config that tells Cloudflare Workers Builds to build the **connected repo's root** — the framework monorepo, not the site.
- The `build_command` parser accepts only bare `bun run <script>` / `npm run <script>`, so a `cd website && …` workaround is also rejected.

The blueprint therefore hard-blocks at its deployment phase group with what looks like an operator input error.

## Expected Behavior

The git-connected Workers deploy lane emits a valid config for the framework's own canonical consumer layout: connected repo = the consumer monorepo, Cloudflare build root = the `website/` subfolder, assets served from that subfolder's `dist/`. Cloudflare Workers Builds natively supports a subfolder root-directory setting, so the platform imposes no such restriction — only the skill's config emitter does. Alternatively, if the lane's design intentionally requires a dedicated site-at-repo-root deploy repo, that contract must be surfaced at project init (Phase 0), when the layout and repo decisions are made — not 27 phases later.

## Violated Intent

The framework's overview doc canonizes the consumer layout with `website/` as a root subfolder described as the final deliverable, "ready to deploy." An operator who follows that layout to the letter is then refused by the framework's own deploy skill. Two framework-owned surfaces contradict each other, and the contradiction is discovered at the most expensive possible moment — after design, build, content, and validation phases have all completed against the canonical layout.

## Why This Is Systemic

- Both colliding surfaces are framework-owned: the layout contract (docs + project-init) and the deploy enforcement (handoff validator path class + deploy-core build-root math). No operator input can reconcile them.
- It recurs for every consumer monorepo that reaches the git-connected deployment phases with the canonical layout — not just the current project.
- The operator expectation is framework-taught: the direct-upload deploy lane (`dev-cf-pages-deploy`, Wrangler upload, no git integration) happily ships sites from any on-disk folder, so past subfolder deploys succeeded and set the precedent the git-connected lane silently breaks.
- The failure is masked as a handoff validation error, hiding that it is a design-shape gap, and it surfaces ~27 phases after the decision that triggered it.

## Broken Systemic Contract

The deployment lane must be able to deploy the layout the framework itself mandates — or must reject that layout at the moment the layout is chosen. Concretely, the broken contract is the conflation of three distinct concepts into one input pair:

1. the local project root used for validation and wrangler config emission (`project_root`, pinned to the workspace artifact root),
2. the local build-closure root where `package.json` and the sitemap-finalizer pair are proven (currently `project_root + root_directory`),
3. the Cloudflare Workers Builds root-directory descriptor for the connected repo (currently the same `root_directory` string, forced to `/`).

Because (2) and (3) share one field anchored to (1), "repo = monorepo, build root = subfolder" is inexpressible.

## Scope Of The Problem

- Git-connected Workers deploy skill: prep input contract, build-root resolution, wrangler config emission location, assets-directory resolution, build-command parsing, and bring-up builds wiring that consumes the emitted config.
- Handoff validation: the `workspace-artifact-root` path class as applied to the deploy skill's `project_root`.
- Project deploy config schema (`deploy.yaml`) that carries the repo/build-root fields to later phases.
- Framework docs / project-init: the layout promise ("ready to deploy") and the absence of any early surfaced repo-shape requirement.
- Not in scope: the direct-upload lane (`dev-cf-pages-deploy`), which already handles arbitrary folder locations correctly.

## Recommended Direction

Primary (recommended — matches the layout the framework mandates and the operator expectation it taught): teach the git-connected lane subfolder builds.

- Introduce a distinct repo-subdirectory concept (e.g. `repo_subdirectory`) separating the Cloudflare root-directory descriptor from local build-root math, so the connected repo may be the consumer monorepo while validation, build-closure proof, wrangler emission, and assets resolution all anchor to the subfolder.
- Keep `project_root` anchored to the workspace artifact root (validator unchanged in spirit); derive the Cloudflare descriptor from the repo-relative position of that root instead of a `project_root` suffix.
- Emit `wrangler.jsonc` and resolve `assets.directory` relative to the subfolder Cloudflare will build in; carry the subdirectory through `deploy.yaml` so bring-up wires the Workers Builds trigger with the correct root-directory setting.
- Keep the bare-`<pkg> run <script>` build-command contract; the subdirectory field, not a `cd`-prefixed command, is the supported mechanism.

Secondary (fallback if the dedicated-repo shape is deliberately retained): surface the site-must-be-its-own-repo-root contract at Phase 0/project-init and in the layout docs, failing fast with an explicit repo-shape decision instead of a Phase-27 validation error. Even under the primary direction, the docs tension below should be repaired so the layout promise and the deploy contract state the same thing.

## Acceptance Criteria

- A prep handoff can declare: connected repo = consumer monorepo, site subfolder = the workspace artifact root, and produce a valid `deploy.yaml` + `wrangler.jsonc` pair whose Cloudflare Workers Builds root-directory points at the subfolder and whose assets directory resolves to that subfolder's build output.
- The build-closure proof (package script invoking the site build, sitemap-finalizer pair) runs against the subfolder and passes for the canonical layout.
- Bring-up consumes the emitted config and creates build triggers that build the subfolder on push, without manual Cloudflare dashboard correction.
- The site-at-repo-root case (dedicated deploy repo) continues to work unchanged.
- Whichever direction is taken, the layout docs and the deploy skill state one consistent repo-shape contract, and any remaining restriction is surfaced no later than project init.

## Constraints And Exclusions

- Do not weaken handoff path-security or the workspace-artifact-root validation for other skills; any change is scoped to expressing the repo-subdirectory concept.
- Do not modify the direct-upload lane.
- The provisioning primitive's greenfield dedicated-repo path must remain supported; subfolder deploys extend, not replace, the existing shape.
- Excluded local scope: the currently blocked consumer project's specific unblock (its repo, org, tokens, zone, and this one site's deployment) — that is operator work on top of the systemic fix, not part of it.
- Secrets handling contracts (env-var-name indirection, token redaction) are untouched.

## Sanitized Evidence Summary

A consumer project completed all design/build/validation phases with the site at the framework-canonical `root/website` location. At deployment-prep, the git-connected deploy lane rejected every expressible input combination: the repo root as `project_root` (validator path-class rejection), a subfolder `root_directory` (doubled-path build-root halt), and a `cd`-prefixed build command (parser rejection) — leaving only a config that would instruct Cloudflare to build the monorepo root, where no site exists. The same site would deploy without issue through the framework's direct-upload lane, and Cloudflare's own build system supports subfolder roots natively, isolating the defect to the git-connected lane's config emitter and its input contract.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/workflow/orchestrator/input-manifest.md`

## Doc/Code Tensions

- `framework-overview.md` (consumer layout: `website/` at consumer root, "The actual built website, ready to deploy") diverges from `dev-cf-workers-deploy` enforcement (`validate-handoff-schema.ts` workspace-artifact-root path class; `deploy-core.ts` build-root resolution), which requires the connected repo's root to be the site. The docs promise a deployable layout the deploy lane refuses.
- Term collision: Cloudflare's "root directory" (a native subfolder-build setting on the connected repo) vs. the skill input `root_directory` (a suffix of the already-pinned `project_root`, effectively only `/`). Same words, opposite direction of resolution; the seed adopts "repo subdirectory" for the missing concept to avoid the collision.

## Source: issues/open/domain-handoff-contract.md
# Seeded Issue

## User Intent Snapshot

An operator ran a satellite network through the blueprint to the approval gate,
then acquired every site domain personally rather than through the framework's
registrar connector, and pointed each zone at the hosting account already
assigned to that site. The operator expected the remaining phases — domain, then
deploy — to accept domains that are already owned and verified, and to hand off
to each other cleanly. Neither happened.

## Observed Symptom

Two failures surfaced in sequence at the same phase boundary.

**The domain phase has no route for a domain that already exists.** Its core
path is candidate generation, availability check, operator approval, spend gate,
registration, zone resolution, activation. Availability is resolved through the
registrar `domain-check` endpoint, which reports an already-owned name as not
registrable. Every site therefore fails prefiltering before reaching any step
that could recognize the domain as already satisfied. The read-only and
dry-run routes report inventory and availability; neither advances a site. There
is no advertised subroutine that adopts an existing zone, and no configuration
value selects that topology.

**The two data contracts on either side of the phase already model the case the
routes cannot reach.** The purchase-log schema admits `slug_type:
"operator-supplied"`. The ledger schema admits `domain.mode: "existing"`
alongside `"new"` and `"deferred"`. Both values are well-formed, both validate,
and no advertised route emits either one. The vocabulary for operator-supplied
domains is fully specified and entirely unreachable.

**Separately, three framework surfaces disagree about the site state between
audit and deploy.** The workspace runbook's state machine moves a site
`audited -> awaiting_approval -> approved -> deploying`. The domain phase's
post-purchase validation confirms ledger advancement to `domain_ready`. The
deploy phase's preflight halts unless the site reads exactly `built`, emitting a
`LEDGER_STATE_NOT_BUILT` diagnostic, and every deploy fixture pairs a `built`
site with an `approved` network. `domain_ready` is a valid state in the ledger
schema and is read by nothing. A site that completes the domain phase exactly as
that phase specifies lands in a state the next phase rejects.

## Expected Behavior

Domain acquisition is a topology the framework distinguishes, not an assumption
it hardcodes. Where the registrar is the framework's own connector, the existing
purchase path applies. Where the domain already exists in the assigned account,
the framework verifies that it is present, active, and correctly delegated, then
produces the same downstream artifacts the purchase path produces, having
performed no registration and claimed none.

The state a phase writes on success is the state the next phase accepts. One
surface defines that value; the runbook, the phase validations, and the fixtures
cite it rather than restating it.

## Violated Intent

A phase gate exists to prove a precondition holds. The domain phase's real
precondition is that each site has a domain it controls, delegated to the
account that will serve it. The phase instead asserts a much narrower claim —
that the framework itself performed a registration — and treats every other way
of satisfying the precondition as failure. A site whose domain is present,
active, and correctly delegated is indistinguishable, at the gate, from a site
with no domain at all.

The state desync inverts a gate's purpose more directly. `LEDGER_STATE_NOT_BUILT`
fires on a site that completed its prior phase correctly. The gate is not
catching a real defect; it is reporting that two framework components hold
different beliefs, in the vocabulary of a consumer error. An operator reading
that diagnostic is told their site was never built, which is false.

## Why This Is Systemic

Reproduction needs the blueprint, the domain phase, the deploy phase, and any
already-registered domain. The conflict is entirely between framework surfaces:
a phase's routes versus its own data schema, and three framework components'
beliefs about one state value. No consumer internals participate. The consumer's
network is only where the disagreement became visible.

The unreachable enum values are the strongest evidence. Someone specified
operator-supplied acquisition in both schemas on either side of the boundary.
The routes were never built to match. That gap is framework-owned by
construction — a consumer cannot reach a value no advertised route emits.

## Broken Systemic Contract

There is no single authority for **what the domain phase produces and the deploy
phase consumes**, and no declared **domain-acquisition topology**.

The phase coupling is declared. The blueprint registers a domain-to-deploy
coupling validated by a handoff-schema hook against the site-domain and ledger
schemas. That validation checks artifact *shape*. The disagreement is in a
*value* — which member of a state enum means "ready" — and shape validation
cannot see it. A coupling that is declared, hooked, and green while the two
phases hold incompatible beliefs is worse than an undeclared one: it reports
agreement it never checked.

Underneath sits the same undeclared-topology hole. The framework supports
exactly one path to a domain and treats it as the definition of the phase rather
than one implementation of it. Because the topology is never named, the phase
cannot express "this precondition is already satisfied", and the schemas that
*do* name it have no route to reach them.

The registration path is not wrong. It is unnamed, so it cannot be one option
among several.

## Scope Of The Problem

- The domain phase's route catalog, which offers no adoption path for an
  existing domain.
- The availability prefilter, which treats already-owned as unavailable with no
  branch for already-owned-by-the-assigned-account.
- The purchase-log and ledger schema values for operator-supplied acquisition
  and existing-domain mode, which no route emits.
- The site-state value written by the domain phase versus the value required by
  the deploy phase, and the runbook state machine that matches neither.
- The `LEDGER_STATE_NOT_BUILT` diagnostic, which reports a framework-internal
  disagreement as a consumer build failure.
- The declared domain-to-deploy phase coupling, whose schema-shape validation
  cannot detect state-value disagreement.
- The deploy fixtures, which encode the deploy phase's belief about site state
  and so cannot detect divergence from the domain phase's belief.

## Recommended Direction

Settle during planning; do not treat as decided.

1. Name the domain-acquisition topology first. It is the root; the missing route
   is downstream. Decide which acquisition paths the framework supports and how
   a network declares which one it uses.
2. Settle state authority second, and independently. Decide which single surface
   defines the state a site holds between audit and deploy, and make the
   runbook, phase validations, and fixtures cite it. Whether that value is
   `built`, `domain_ready`, or a new one is a planning decision; that exactly
   one surface defines it is not.
3. Only then add the adoption route, and make it verify rather than assume:
   confirm the zone exists in the assigned account, is active, and resolves to
   its delegated nameservers, then emit the same downstream artifacts the
   registration path emits using the already-specified operator-supplied and
   existing-mode values.
4. Correct the state diagnostic so a phase-contract disagreement is not reported
   as a missing build.
5. Re-scope the phase-coupling check so a declared coupling validates the values
   the phases exchange, not only the shape of the artifact carrying them.

## Acceptance Criteria

- [ ] A network can declare its domain-acquisition topology, and the framework selects the matching route rather than assuming registration.
- [ ] A site whose domain already exists in its assigned account advances through the domain phase without any registration call and without any spend gate.
- [ ] The adoption route emits the same downstream artifacts as the registration route, using the operator-supplied and existing-mode values already present in the schemas.
- [ ] Adoption verifies zone presence, active status, correct account, and nameserver delegation; a domain that fails any of these halts loudly rather than being adopted.
- [ ] Exactly one framework surface defines the site state between the domain phase and the deploy phase; the runbook, phase validations, and fixtures cite it rather than restating it.
- [ ] A site that completes the domain phase is accepted by the deploy phase with no operator intervention.
- [ ] A state-contract disagreement between phases produces a diagnostic naming that disagreement, not a build failure.
- [ ] The domain-to-deploy coupling check fails when the two phases disagree on the state value, not only when artifact shape is malformed.

## Constraints And Exclusions

- Do not fix this by relaxing the availability prefilter to treat unavailable as
  passable. That would let a domain owned by an unrelated third party through
  the same gate. Adoption must prove ownership by the assigned account, not
  infer it from a failed availability check.
- Do not resolve the state desync by widening the deploy precondition to accept
  several states. That preserves the disagreement and hides it. The point is one
  authority, not a more permissive gate.
- Do not make adoption skip verification because the operator asserts ownership.
  Operator assertion is the trigger for verification, not a substitute.
- Do not introduce a spend gate, cost disclosure, or billable-boundary prompt on
  the adoption path. No registration occurs there, and a spend confirmation for
  a purchase that will not happen trains operators to click through the one that
  will.
- App-local remediation is out of scope, including any one operator's choice of
  registrar and any hand-written artifacts used to unblock a single network.

## Sanitized Evidence Summary

- A satellite network reached the approval gate with every site domain already
  registered and delegated by the operator to that site's assigned hosting
  account, each zone active with correct nameservers.
- The domain phase halted for every site: availability resolution reports an
  already-owned name as not registrable, and no advertised route recognizes an
  existing domain as satisfying the phase precondition.
- The purchase-log schema admits an operator-supplied acquisition value and the
  ledger schema admits an existing-domain mode; no advertised route emits
  either, so both validate and neither is reachable.
- The workspace runbook, the domain phase's post-purchase validation, and the
  deploy phase's preflight state three different site states for the same point
  in the lifecycle; the deploy fixtures encode the third.
- The state the domain phase is specified to write is read by no consumer, and
  the state the deploy phase requires is written by no phase after audit.
- The domain-to-deploy phase coupling is declared and hook-validated against
  artifact schemas; the disagreement is in an enum value the shape check does
  not compare, so the coupling reports green.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/config.yaml`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/schemas/site-domains.schema.json`
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/check-availability.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-zone-resolve.md`
- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/post-purchase.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

## Doc/Code Tensions

- The domain phase's own data schema specifies an acquisition mode its route
  catalog cannot produce. The schema and the routes were written against
  different beliefs about how many acquisition paths exist, and nothing compares
  them, so the schema documents a capability the skill does not have.
- The workspace runbook publishes a site-state machine for the satellite
  blueprint that neither adjacent phase implements. The runbook is the operator's
  reference for what state a site is in; it is accurate for no phase at this
  boundary.
- The reference index describes the deploy skill as advancing ledgers to `live`
  and does not surface its entry precondition. The precondition is the stricter
  contract and the one that fails first, so the index's summary omits the part an
  operator needs before the phase will run at all.
- The declared domain-to-deploy phase coupling is validated by a handoff-schema
  hook. The coupling's documented purpose is that the two phases agree; the
  implemented check compares artifact shape only. Documented intent and enforced
  guarantee cover different properties, and the gap is invisible because the
  check reports green.
- Terminology sharpened during grounding: the failure is not "the skill cannot
  buy an already-owned domain". Two precise terms apply. **Domain-acquisition
  topology** — whether registration is the definition of the phase or one
  implementation of it. **Phase-handoff state authority** — which surface owns
  the state value two phases exchange. The loose framing invites adding one
  bypass flag, which would leave both roots intact and the schemas still
  unreachable.

## Source: issues/open/ledger-deliverable-location.md
# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the `satellite-network` ledger's per-site `artifact_root` — and every consumer that reads deliverables through it (status report, Cloudflare deploy, status-and-drip) — agree with the location where the blueprint's producer phases actually write deliverables, so the network can be observed and deployed without manual file copying or throwaway ledger patches.

**Outcome sought:** For every satellite site, the path recorded in `ledger.artifact_root` resolves to the same on-disk directory that `per-site-build`/`per-site-dom-anonymize`/`per-site-audit` populated. A consumer that reads `<artifact_root>/07-build/dist` or `<artifact_root>/08-audit/...` finds the real artifact.

**Why this matters now:** A fully built, anonymized, and audited network (10/10 audit `pass`) cannot reach its go-live phases. The pre-approval status report can only render after files are hand-copied into an empty scaffold, and the deploy phase would publish nothing because the build output is not where the ledger says it is.

## Observed Symptom

The blueprint's producer phases write deliverables to the framework-documented **workspace-deliverables root** — `.spec/workspaces/<ws>/deliverables/seo/satellite-network/<network_id>/site-N/` (framework-overview.md: "Workspace Deliverables — `.spec/workspaces/<name>/deliverables/`"; llm-context.md same). That is where the real `07-build/dist`, `08-audit`, and `06-images` live.

The consumer contract points at a different, repo-root location that the producers never populate:

- `ledger.schema.json` pins per-site `artifact_root` to `^seo/satellite-network/[a-z0-9][a-z0-9-]*/site-[1-9][0-9]*$` — a **repo-root-relative** string that structurally forbids the `.spec/workspaces/<ws>/deliverables/` prefix. The correct location cannot even be recorded in the ledger.
- The ledger's stored values are therefore `seo/satellite-network/<id>/site-N`, and that repo-root directory is an empty scaffold with zero `dist`/`index.html`.
- `cast-satellite-status-report` reads audit via `join(site.artifact_root, '08-audit', 'deploy-readiness.json')` — **raw**, not through the shared `resolveRepoPathField` resolver — so it reads straight from the empty repo-root path and finds nothing.
- `dev-cf-pages-deploy` (satellite mode) treats `07-build/dist/` under its `path_class: workspace-artifact-root` input as immutable input; at the canonical repo-root location that directory is empty, so a deploy would publish nothing.
- `network-status-and-drip` reads the same ledger and reproduces the same miss.

Concrete trace (one site's audit record): audit writes `deploy-readiness.json` (`pass`) under `.spec/.../deliverables/seo/satellite-network/<id>/site-4/08-audit/`; the ledger says `artifact_root: "seo/satellite-network/<id>/site-4"`; the status renderer joins that with `08-audit/deploy-readiness.json` and looks under repo-root `seo/.../site-4/08-audit/` — an empty July scaffold. That is the exact failure point.

## Expected Behavior

`ledger.artifact_root` must denote a path that resolves to the directory the producers actually wrote. Either the schema pattern and the consumers accept the workspace-deliverables form, or a single shared resolution rule expands the stored `artifact_root` through the active workspace's deliverable base before any consumer joins onto it — but the recorded pointer and the real deliverable must coincide. Producing a status report or a deploy must not require copying files or patching a throwaway ledger.

## Violated Intent

- The ledger is the single source of truth for where each site's artifacts live; instead its `artifact_root` names a location the framework's own producer convention never writes to.
- A network that passes every per-site audit and the network comparison is meant to be deployable; here "audit-green" and "deployable" are disconnected because the deploy consumer reads a different location than the audit producer wrote.
- Consumers are meant to resolve deliverable paths through one shared vocabulary; `gather-network-state` bypasses the shared resolver entirely and joins `artifact_root` raw, so even a resolver-level fix would not reach it.

## Why This Is Systemic

The defect lives in shared, framework-authored contracts — the satellite-network `ledger.schema.json`, the ledger-writing producer path, and the consumer skills' read paths — not in any one network. Every satellite network built under the documented workspace-deliverables convention reproduces it by construction: the schema forbids recording the real location, and `cast-satellite-status-report` / `dev-cf-pages-deploy` / `network-status-and-drip` all read `artifact_root` as their deliverable base. Because the schema pin and the producer output location were authored to different roots, the mismatch surfaces only at the observability/deploy phases, long after the artifacts were correctly produced. No operator input sets these paths.

This is a distinct facet from the already-seeded `anonymize-artifact-root-path-contract` issue. That issue concerns the `path_class: workspace-artifact-root` **handoff-input** vocabulary disagreement between `validate-handoff-schema` and the runtime `resolveRepoPathField`. This issue concerns the **ledger-stored** `artifact_root` pattern and consumers that read it **raw** (outside `resolveRepoPathField`). A resolver fix for the sibling issue would not repair `gather-network-state`'s raw `join`, nor relax the ledger schema pattern. The two are siblings under one root cause — the framework lacks a single coherent location contract for satellite deliverables (repo-root `seo/…` vs `.spec/workspaces/<ws>/deliverables/seo/…`) — and should be planned in lockstep.

## Broken Systemic Contract

The ledger `artifact_root` contract promises that the recorded path locates a site's real, on-disk deliverables for every downstream consumer. That promise is broken: the schema admits only a repo-root form that the producers never populate, so the recorded pointer is guaranteed to miss the actual deliverable, and consumers reading it raw inherit the miss with no shared expansion rule to rescue them.

## Scope Of The Problem

In scope (systemic):
- The `artifact_root` pattern in the satellite-network `ledger.schema.json`.
- The ledger-writing step that stamps `artifact_root` at network foundation.
- The deliverable-base read paths in `cast-satellite-status-report` (raw `join` on `artifact_root`), `dev-cf-pages-deploy` (satellite `07-build/dist` input), and `network-status-and-drip`.
- The relationship of all of the above to the framework's documented workspace-deliverables root.

Out of scope (excluded, see Constraints):
- One-off local remediation performed on network `fredericksburg-hvac-2026-q3` (hand-copying audit files to the repo-root scaffold; the ledger `site_type` reconciliation; any throwaway patched-ledger render).
- The sibling `path_class: workspace-artifact-root` validator/resolver disagreement already captured in `anonymize-artifact-root-path-contract`.
- The separate operator-design-system provisioning gap (see Constraints).

## Recommended Direction

Pick one coherent location contract and make schema, producer, and all consumers honor it. Candidate directions (to be decided in planning, not here):

1. **Adopt the workspace-deliverables root as canonical:** relax the `ledger.schema.json` `artifact_root` pattern to the `.spec/workspaces/<ws>/deliverables/seo/satellite-network/<id>/site-N` form, update the ledger writer, and update every consumer's deliverable-base read to match.
2. **Keep a portable `artifact_root` string + one shared expansion rule:** store a root-relative `seo/satellite-network/<id>/site-N` and require *every* consumer (including `gather-network-state`) to expand it through the active workspace's deliverable base via one shared helper, eliminating raw `join` on the stored value.
3. **Materialize/mirror producer output at the canonical repo-root location** so the recorded `artifact_root` is literally correct end-to-end (note: repo-root `seo/` is not git-ignored, which reintroduces a deliverables-tracking decision).

Plan this in lockstep with `anonymize-artifact-root-path-contract` since both derive from the same root-cause location split.

## Acceptance Criteria

- For any satellite network, `ledger.artifact_root` for each site resolves (by whatever single rule is chosen) to the directory the producers wrote.
- `cast-satellite-status-report` renders STATUS.html reading real audit artifacts with no manual file copy and no patched/throwaway ledger.
- `dev-cf-pages-deploy` (satellite mode) locates a non-empty `07-build/dist` for every site from the ledger alone.
- `network-status-and-drip` reads the same real artifacts.
- No consumer reads `artifact_root` through a vocabulary the schema/producer cannot guarantee (no raw `join` on an unexpanded pointer unless the stored value is already concrete).
- A framework test asserts producer-write location and consumer-read location coincide for a fixture network.

## Constraints And Exclusions

- Do not weaken any audit/deploy gate to make paths "work"; fix the location contract, not the checks.
- Do not fold in the sibling `path_class: workspace-artifact-root` validator/resolver issue; cross-reference and co-plan it instead.
- **Adjacent, separately-seedable gap (excluded here):** `cast-satellite-status-report` defaults its operator design-system root to `.claude/shared/design-systems/_operator/`, which the framework does not ship or auto-seed, so a worker had to bootstrap a minimal DS there. This is a provisioning gap, not a deliverable-location gap; seed it on its own if desired.
- Preserve the documented meaning of "Workspace Deliverables" (`.spec/workspaces/<name>/deliverables/`); any repo-root materialization must not silently contradict that convention or the operator's deliverables-tracking choice.

## Sanitized Evidence Summary

A satellite network's producer phases wrote deliverables to the framework's documented workspace-deliverables root, but the ledger schema admits only a repo-root `artifact_root` string the producers never populate, and the status/deploy/drip consumers read that stored pointer (one of them raw, outside the shared resolver) as their deliverable base — so audit-green artifacts are invisible to observability and deploy until files are hand-copied. The failure is in the shared location contract between ledger schema, producer, and consumers, reproducible on every satellite network.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json
- .claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts
- .claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts
- .claude/skills/dev-cf-pages-deploy/SKILL.md
- .claude/workspaces/seo/blueprints/satellite-network.md
- .claude/docs/framework-overview.md
- .claude/docs/llm-context.md
- issues/open/anonymize-artifact-root-path-contract.md

## Doc/Code Tensions

- `framework-overview.md`/`llm-context.md` document workspace deliverables at `.spec/workspaces/<name>/deliverables/`, but `ledger.schema.json`'s `artifact_root` pattern (`^seo/satellite-network/…/site-N`) forbids that prefix — the documented deliverable location and the ledger's recordable location are mutually exclusive.
- `dev-cf-pages-deploy` input `path_class: workspace-artifact-root` and `cast-satellite-status-report`'s raw `join(site.artifact_root, …)` assume the repo-root form; neither reconciles with the workspace-deliverables convention the producers follow.

## Source: issues/open/ledger-site-state-unadvanced.md
# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the satellite-network blueprint's per-site producer phases advance each site's ledger `current_state` through the declared `site_state` lifecycle as the work actually completes, so that a built-and-audited site is recorded as such and the downstream deploy consumer can gate on the ledger without an out-of-band manual state edit.

**Outcome sought:** For every satellite site, `ledger.sites[].current_state` reflects the furthest producer stage genuinely completed on disk (at least `built` once dist + a passing `08-audit/deploy-readiness.json` exist), and the deploy phase's preflight finds the state it requires without human remediation.

**Why this matters now:** A fully built, anonymized, and audited network (10/10 audit `pass`, network-level `current_state: approved`) could not reach deploy because every site's `current_state` was still `planned`, and the deploy preflight hard-requires `built`.

## Observed Symptom

On network `fredericksburg-hvac-2026-q3` — dist present for every site, `08-audit/deploy-readiness.json` = `pass` for every site, network `current_state: approved` — every site's per-site `current_state` was `planned` in BOTH the workspace-deliverables ledger and the approve-created control-root ledger. The producer phases (`per-site-build`, `per-site-dom-anonymize`, `per-site-audit`) had completed and left durable evidence on disk, yet none had advanced `sites[].current_state` past `planned`.

The deploy consumer then cannot proceed: its preflight reads the ledger, finds `current_state !== "built"`, and halts `LEDGER_STATE_NOT_BUILT` for every site. A network that passed every gate is undeployable until an operator manually advances the state — the same disconnect between "evidence on disk" and "ledger says so" that the sibling `ledger-deliverable-location` issue describes for artifact paths.

## Expected Behavior

Each producer phase advances the per-site `current_state` to the stage it completes (`building`/`built` at build, `audited` at audit, and so on through the declared enum), so the ledger is a faithful record of producer progress. The pre-deploy state the deploy consumer requires is reached by the pipeline itself, not by a manual edit. The state model the producers write and the state the deploy consumer reads must agree.

## Violated Intent

- The ledger is meant to be the single source of truth for each site's lifecycle stage; instead its `current_state` stayed at the initial `planned` regardless of completed build/anonymize/audit work.
- A network that passes every per-site audit and the network comparison is meant to be deployable; here "audit-green" and "deployable" are disconnected because no phase records the state the deploy gate reads.
- The declared `site_state` lifecycle enum implies a progression the producers are expected to drive; the producers never drive it.

## Why This Is Systemic

The defect lives in shared, framework-authored contracts — the satellite producer phases, the satellite ledger helper, and the ledger schema's `site_state` lifecycle — not in any one network. Every satellite network built under these phases reproduces it by construction: the producers never advance `current_state`, so it is guaranteed to be `planned` at deploy time regardless of completed work. The mismatch surfaces only at the deploy phase, long after the artifacts were correctly produced. No operator input sets these states.

There is also a state-model mismatch: the satellite `site_state` enum progresses `planned → building → built → audited → awaiting_approval → approved → domain_ready → deploying → live`, so a correctly advanced site would be at `audited`/`approved`/`domain_ready` by deploy time, yet the generic deploy consumer's preflight requires exactly `built`. Even if the producers advanced state, the deploy gate's single-value `=== "built"` requirement would reject the later legitimate states.

## Broken Systemic Contract

The ledger `current_state` contract promises that the recorded per-site state locates each site in its lifecycle for every downstream consumer. That promise is broken twice: the producers never write the progression, and the deploy consumer reads a single value (`built`) that does not correspond to where a correctly advanced satellite site would be at deploy time.

## Scope Of The Problem

In scope (systemic):
- The per-site `current_state` advancement (or absence thereof) in the satellite producer phases (`per-site-build`, `per-site-dom-anonymize`, `per-site-audit`) and the satellite ledger helper that writes state.
- The satellite `site_state` lifecycle enum in the ledger schema and its intended progression.
- The generic deploy consumer's preflight requirement of exactly `current_state === "built"` versus the satellite lifecycle that legitimately advances past `built` before deploy.

Out of scope (excluded):
- The one-off local remediation on `fredericksburg-hvac-2026-q3` (manually advancing the 8 verified-built, audit-passed sites from `planned` to `built`).
- The sibling `ledger-deliverable-location` artifact-path contract (cross-reference and co-plan).

## Recommended Direction

Pick one coherent lifecycle contract and make producers, schema, and the deploy consumer honor it. Candidate directions (to be decided in planning):

1. **Producers advance state at each phase**: `per-site-build` sets `built`, `per-site-audit` sets `audited`, etc., via the sanctioned ledger helper, so the ledger tracks real progress; then reconcile the deploy gate to accept the correct pre-deploy state.
2. **Reconcile the deploy gate to the satellite lifecycle**: have the deploy preflight accept the range of states that mean "built and past" (e.g. `built`, `audited`, `approved`, `domain_ready`) rather than a single literal, so a correctly advanced site is deployable.
3. **Both**: advance state in producers AND widen/normalize the deploy gate so the writer's states and the reader's expectation coincide.

Co-plan with `ledger-deliverable-location` since both derive from the satellite ledger failing to reflect real producer state.

## Acceptance Criteria

- For any satellite network, completing `per-site-build` leaves `sites[].current_state` at a value the deploy preflight accepts, with no manual edit.
- The producer-written state and the deploy-consumer-read state agree for a fixture network.
- `08-audit` pass + present dist coincide with a ledger state that means "deployable".
- No deploy/audit gate is weakened to make states "work"; the state-advancement contract is fixed instead.
- A framework test asserts producer-write state and deploy-read expectation coincide.

## Constraints And Exclusions

- Do not weaken any audit/deploy gate to make states pass; fix the state-advancement contract.
- Do not fold in the sibling `ledger-deliverable-location` artifact-path issue; cross-reference and co-plan it.
- Preserve the meaning of the declared `site_state` lifecycle; any reconciliation must keep producer states and consumer expectations coherent.

## Sanitized Evidence Summary

A satellite network's producer phases completed build, anonymize, and audit with durable on-disk evidence (dist + passing audit readiness) and the network was approved, yet every site's ledger `current_state` remained `planned` because no producer phase advances it, and the deploy preflight reads a single required value (`built`) — so an audit-green network is undeployable until an operator manually edits state. The failure is in the shared lifecycle contract between the satellite producers, the ledger schema, and the deploy consumer, reproducible on every satellite network.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/ledger.schema.json
- .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
- .claude/workspaces/seo/blueprints/satellite-network.md
- .claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts
- .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts
- issues/open/ledger-deliverable-location.md

## Doc/Code Tensions

- The satellite `site_state` enum (`$defs.site_state`) declares a progression through `built → audited → ... → domain_ready → deploying → live`, implying producers advance state; the producer phases never write past `planned`.
- `dev-cf-pages-deploy` preflight requires per-site `current_state === "built"` (single literal), which contradicts the satellite lifecycle where a correctly advanced site would be at `audited`/`approved`/`domain_ready` before deploy — the writer's model and the reader's expectation are mutually inconsistent even when both are honored.

## Source: issues/open/liveness-propagation-race.md
# Seeded Issue

## User Intent Snapshot

An operator ran a satellite network through the deploy phase. Every site
published successfully — assets uploaded, custom domain bound, page serving
publicly — and the framework then declared the deploy failed, rolled the ledger
back, and renamed the deliverable directory to a failure name. The operator
expected the phase that verifies a publish to agree with the publish that
actually happened.

## Observed Symptom

The deploy phase admits a site on one guarantee and then verifies a different,
stronger one that cannot yet be true.

**The precondition gate and the verification gate measure different properties.**
The domain phase emits a propagation record whose only evidence is a nameserver
delegation probe against public resolvers. Deploy preflight reads that record's
`all_resolved` flag as its domain-readiness gate and proceeds. Verification then
requires the apex name to resolve to an address record — a record that does not
exist until the deploy step immediately preceding it creates the custom domain
binding. The gate attests delegation; the check needs resolution. Nothing in
the pipeline waits for the gap between them to close.

**The verification retry ceiling is hardcoded and an order of magnitude too
small.** The liveness subroutine reads its per-attempt timeout and its inter-
attempt backoff from infrastructure configuration, but fixes the attempt count
as a literal in the function body. No configuration key for the attempt count
exists anywhere in the framework. The resulting maximum window is roughly one
hundred fifty seconds. The negative-caching TTL published by the hosting
provider's own SOA record is eighteen hundred seconds.

**The verification probe degrades the state it is verifying.** Querying an apex
that has no address record yet yields a negative answer, and negative answers
are cacheable for the zone's SOA minimum under long-standing DNS semantics. The
probe therefore installs the exact cache entry that guarantees its own remaining
retries observe the same negative answer. The retries are not merely unlucky;
they are structurally incapable of succeeding, because the resolver will not
re-ask upstream within the window the subroutine can span. This is the only gate
in the pipeline that makes the world worse by running.

**A configuration key that would relieve the failure is declared but never
read.** A boolean governing whether the liveness check is required appears in
the deploy skill's own type contract, in the network configuration schema, in
both shipped example configurations, and in the test fixture. No runtime code
reads it. An operator who sets it to disable the check gets a file that
validates cleanly and behaves identically.

## Expected Behavior

A phase gate attests the property the next phase actually depends on. Where
deploy verification requires apex resolution, the precondition that admits a
site to deploy either attests apex resolution or is not treated as evidence of
it. Delegation and resolution are distinct claims and the artifacts name which
one they carry.

A verification window is sized against the slowest legitimate case its
environment can produce, and is operator-adjustable across the whole of that
range. Where a provider publishes a negative-caching TTL, that TTL is the floor
for the window, not a value the window silently falls beneath.

A verification probe is free of side effects on the property under test.
Where a probe cannot avoid installing a negative cache entry, it either waits
for the property to hold before probing at all, or it queries through a path
that does not poison the retries that follow.

A configuration key that is declared, schema-validated, and shipped in examples
is read by the runtime. A key no code consults is removed or wired up; it is not
left as advertised vocabulary that silently does nothing.

## Violated Intent

A gate exists to prove a precondition holds. When the property a gate measures
is weaker than the property the protected step requires, the gate does not
prove the precondition — it launders a weaker claim into a stronger one, and
every downstream failure is attributed to the step rather than to the gate.

A verification step exists to report whether an action succeeded. When the
verification's own ceiling is shorter than the action's legitimate settling
time, a failing verdict no longer distinguishes "the action failed" from "the
verification gave up first." Both outcomes produce the same rollback, the same
renamed directory, and the same ledger state, so the artifacts can no longer be
read as evidence of what happened.

The rollback compounds this. A site that is genuinely serving to the public is
recorded as not deployed. The ledger stops being a truthful description of what
exists in the world, and an operator reading it will understate what is live —
including in the direction that matters, since the recorded state invites a
redeploy that is actually a reconciliation.

## Why This Is Systemic

None of the three defects depends on how the phase was run.

The precondition/verification mismatch is expressed in the schema and the
subroutine code. The hardcoded ceiling is a literal in a shared subroutine that
every site in every network traverses. The self-poisoning probe follows from
standard resolver behavior that applies to any workstation, any resolver, and
any provider that publishes a negative TTL. The inert configuration key is
present in the shipped schema and the shipped examples.

The failure is a race, and races are systemic by construction: within a single
sequential batch under identical conditions, one site passed verification
immediately and the rest exhausted the ceiling. A defect whose outcome varies
with timing rather than with input is a property of the design, not of the
invocation.

The negative-caching amplifier does not require any prior query by an operator.
The subroutine's own first probe is sufficient to install the cache entry that
defeats its own retries.

## Broken Systemic Contract

Three contracts, at one boundary.

1. **Gate-attests-what-the-next-step-requires.** The property a precondition
   record certifies is the property the protected step depends on, or the record
   names the narrower property it actually carries and is not consumed as
   evidence of the broader one.

2. **Verification-window-covers-the-environment's-worst-case.** A verification
   window is bounded below by the slowest legitimate settling time the
   environment can produce, and every dimension of that window is
   operator-adjustable through configuration.

3. **Verification-is-side-effect-free-on-the-property-under-test.** A probe does
   not install state that causes its own subsequent probes, or a later retry of
   the same phase, to observe a stale answer.

A fourth, weaker contract is also broken and is properly a consequence of the
others: a declared and schema-validated configuration key has a runtime reader.

## Scope Of The Problem

The deploy phase's preflight and liveness validation subroutines, the domain
phase's propagation record and the schema that defines it, and the network
configuration schema's liveness keys.

Any network deployed through this lane is affected. The failure is invisible
whenever propagation happens to land inside the ceiling, which makes it a
latent defect that surfaces as intermittent and environment-dependent — the
shape most likely to be misattributed to the hosting provider or to the
operator's network.

## Recommended Direction

Separate the three defects; they have independent fixes and independent risk.

**Close the gate/check mismatch.** Either extend the domain phase's propagation
record to carry an apex-resolution claim distinct from its delegation claim, or —
preferably, since the apex record cannot exist before the deploy step creates
it — introduce an explicit settle step between the publish and the verification
that waits for apex resolution before any verification probe fires. The second
shape is truthful about causality: the property genuinely does not exist at
gate time, so the gate should not pretend to attest it.

**Size and expose the window.** Promote the attempt count to a configuration key
alongside the existing timeout and backoff keys, and default the total window to
at least the provider's published negative TTL rather than a value beneath it.
The defaults should make the common case pass without operator tuning.

**Make the probe non-poisoning.** Have the settle step confirm resolution before
the liveness probe runs, so the first probe the subroutine issues is one that
can succeed. This also removes the need for a long retry ceiling in the ordinary
case, since the ceiling stops being the mechanism that absorbs propagation.

**Resolve the inert key.** Either wire the liveness-required boolean to the
runtime or remove it from the contract, the schema, and the examples. Leaving
declared-but-unread vocabulary in the shipped surface is what makes the
workaround path fail silently.

**Preserve the gate.** None of this argues for weakening or removing liveness
verification. The check is correct and catching real failures is its purpose.
The defect is that its window is too small, unconfigurable in the dimension that
matters, and self-defeating.

## Acceptance Criteria

- [ ] A site whose apex resolution lags the publish by any interval up to the
      provider's published negative-caching TTL completes the deploy phase
      without operator intervention.
- [ ] The precondition record consumed by deploy preflight either carries an
      apex-resolution claim or is documented and consumed strictly as a
      delegation claim.
- [ ] Every dimension of the verification window — attempts, per-attempt
      timeout, inter-attempt backoff — is readable from configuration, with no
      dimension fixed as a literal.
- [ ] The default total verification window is greater than or equal to the
      provider's published negative-caching TTL.
- [ ] The first liveness probe of a run is issued only after apex resolution has
      been observed, so no probe installs a negative cache entry that defeats a
      later probe in the same run.
- [ ] The liveness-required configuration key has a runtime reader, or is absent
      from the type contract, the schema, and the shipped examples.
- [ ] A verification failure is distinguishable in the artifacts from a publish
      failure, so a rolled-back ledger row cannot be confused with a site that
      was never published.

## Constraints And Exclusions

- Do not remove or weaken the liveness verification gate. The failure is the
  window and the side effect, not the existence of the check.
- Do not resolve this by making the deploy phase trust the publish step's own
  success report in place of independent verification.
- Do not resolve this by defaulting the liveness check to skipped.
- Excluded: the operator-side workflow habit of confirming resolution before
  dispatching a deploy. That is a sound practice and it is what made the
  affected network recoverable, but it is a manual compensation for the defect,
  not part of the systemic fix.
- Excluded: the separate deploy-preflight defect in which the account
  fingerprint assertion invokes a command-line flag the vendor CLI does not
  provide. Same phase, unrelated contract; it needs its own seed.
- Excluded: reconciling the ledger rows of any specific already-deployed
  network. That is local remediation.
- Out of scope for this issue, but noted: the existing seed covering the
  domain-to-deploy handoff addresses routing and state vocabulary at the same
  phase boundary. The two issues touch adjacent surfaces and should be
  sequenced deliberately, but neither subsumes the other.

## Sanitized Evidence Summary

During a satellite-network deploy, every site was published successfully and
then recorded as failed. The phase admitted each site on a propagation record
that attested only nameserver delegation, published the site, and immediately
required the apex name to resolve to an address record created moments earlier.

Within one sequential batch under identical conditions, one site's verification
succeeded on its first attempt while five exhausted their retry ceiling — the
signature of a timing race rather than a deterministic fault. Public resolvers
confirmed correct address records for every site that had been marked failed,
and every affected domain served successfully once re-verified.

The verification subroutine's retry ceiling is roughly one hundred fifty
seconds. One affected site required nearly twelve hundred seconds to become
resolvable from the workstation — a value consistent with the hosting provider's
published negative-caching TTL of eighteen hundred seconds, and eight times the
ceiling. The subroutine's own first probe is what installed the negative cache
entry that its remaining retries then observed.

On failure the framework rolled each ledger row back to its pre-deploy state and
renamed the deploy deliverable directory to a failure name, while the
corresponding sites were serving live traffic to the public internet.

## Grounding Anchors

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json`
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- The network configuration schema declares a liveness-required boolean, and
  both shipped example configurations set it. The deploy skill's type contract
  declares it as an optional field. No runtime code reads it. The schema and the
  examples advertise a control that does not exist, which is the same
  declared-but-unreachable pattern the existing domain-to-deploy handoff seed
  documents for its own operator-supplied and existing-domain vocabulary.
- The liveness subroutine reads two of its three window dimensions from
  configuration and fixes the third as a literal. The configuration schema
  therefore presents a partially adjustable window as if it were adjustable,
  with no surface indicating which dimension is fixed.
- The term "liveness" names two unrelated properties in this framework: the
  deploy phase's HTTP reachability check, and the workspace-classification
  predicate that reconciliation consults before mutating runtime state. A
  keyword search across issue artifacts returns false coverage matches between
  the two. Resolved for this report in favor of the deploy-phase meaning; the
  reconciliation predicate is referred to as workspace classification.

## Source: issues/open/live-state-terminal.md
# Seeded Issue

## User Intent Snapshot

An operator ran a satellite network through the blueprint to `live`, then needed
to change what those live sites serve — first to correct defects found after
publication, and on an ongoing basis because the blueprint's own final phase
schedules quarterly content changes against live sites. They expected to publish
those changes through the same path that published the sites originally. There
is no such path. Updating an already-published site is unreachable through the
framework's own surfaces, and the only way through is for the operator to edit
lifecycle state by hand.

## Observed Symptom

The satellite lifecycle treats `live` as terminal for content, while the
blueprint that defines it schedules ongoing content work against live sites.

**The blueprint's final phase manufactures work its predecessor cannot execute.**
The publish-cadence phase runs quarterly drip ideation over a network's eligible
sites, where eligibility is keyed on live state, and emits per-site content
suggestions in five capped classes. That is the blueprint's own declaration that
live sites are expected to receive continuing content changes. The phase that
would publish those changes cannot accept a live site. The last phase of the
pipeline generates a backlog the pipeline has no lane to ship. This holds on a
network with zero defects where every gate passed.

**The recovery tool's own allowlist says re-running deploy was intended.** The
force-reset helper accepts a phase argument checked against an explicit
allowlist, and that allowlist includes both the build phase and the deploy
phase. But the same function refuses outright when the site's state is `live` or
`handed_off`. A site can only reach deploy-phase completion by becoming `live`.
The two guards therefore contradict: the deploy-phase entry in the allowlist is
unreachable by construction, and the build-phase entry is unreachable for any
site that has ever shipped. The intent to support a re-run is recorded in the
allowlist; the liveness guard is what over-broadened past it.

**The deploy phase admits only one state, and nothing can return a site to it.**
Deploy preflight halts with a dedicated code unless the site's current state is
exactly `built`. The state machine governing those transitions is a hardcoded
three-edge allow-set — `built -> deploying`, `deploying -> live`, and the
rollback `deploying -> built`. It is declared inline inside a private helper of
the deploy phase itself, not in the workspace schema, the blueprint runbook, or
any shared contract. No edge leaves `live` except tear-down. So the one state
deploy accepts is a state no live site can re-enter.

**The concept is absent, not merely unimplemented.** A search across the skills
tree, the satellite workspace, and the framework docs finds no redeploy,
republish, or update mode anywhere — no flag, no handoff field, no state, no
halt code. The deploy phase requires an explicit mode on every handoff and
offers exactly two, neither of which is an update. The site-state enum carries
fourteen values covering planning, building, approval, deployment, hand-off,
halting, and three tear-down states, and none expresses "live and being
updated."

**The one lane that does contemplate publishing to a live site is unwired.** The
decommission phase's stage 1 deploys a surgical link-removal build to every
deployed site, and its connector contract names live and prior-deployed sites as
its precondition — the only place in the framework that contemplates writing to
an already-live site. But that connector takes its deployer as an input
described as a peer script or fixture mock; that input name appears in no
script; and nothing under the decommission skill references the satellite deploy
phase at all. The capability is documented in a contract and absent from the
runtime.

**The audit channel exists but has no word for the operation.** Phase-log
entries are closed to additional properties, so a free-text explanation of an
override is rejected outright. The schema does carry an `event_type` field with
an enumerated vocabulary — `force_reset`, `status_refresh`,
`teardown_transition`, `handoff_marked` — but no term for an authorized
republish, and the deploy phase's own log-append helper does not accept the
field at all. An override therefore lands in the ledger as an ordinary build
completion, indistinguishable from a real one.

## Expected Behavior

A network that is live should be able to publish a corrected or updated artifact
for one or more of its sites through a framework-owned path, without the
operator editing lifecycle state by hand. Whatever that path is, the resulting
ledger should record that a republish occurred and that it was operator-
authorized, distinguishably from a first deploy.

## Violated Intent

The lifecycle ledger is supposed to be the trustworthy record of what state each
site is in and how it got there. Two promises break at once.

The ledger stops being a record and becomes an obstacle: to do legitimate,
authorized work the operator must first assert a site is `built` when it is in
fact serving traffic. Every subsequent gate that reads the ledger is then
reading an operator-authored claim rather than an observed fact.

And the ledger stops being able to describe its own history. The one event the
operator most needs recorded — that a live site was rewound by hand — is the one
event the schema has no vocabulary for. The audit trail survives only outside
the ledger, in workspace notes that no gate reads.

There is a second, narrower intent violation worth stating separately, because
it holds regardless of how the first is resolved. The framework declares a
guard — force-reset refuses live sites — over a file it does not own. The ledger
lives under the consumer-owned, untracked runtime-state tree. Either that guard
expresses a real invariant, in which case the framework must supply a sanctioned
route through it; or it does not, in which case it is a guard the operator is
expected to route around by editing the file directly, and it protects nothing
while still costing every operator the time to discover that. Both readings are
defects. The seed argues the first, but does not depend on it.

## Why This Is Systemic

Nothing about this depends on which network, which sites, or which defect
prompted the discovery. The blocking surfaces are the deploy phase's state
allow-set, its preflight state gate, the recovery helper's liveness guard, and
the phase-log event vocabulary — all framework-owned, all shared by every
satellite network the blueprint will ever produce, all in the pull-only
framework tree that consumers cannot amend without incurring a merge conflict on
every subsequent update.

It recurs by construction rather than by accident. Any content change to a live
site hits it, and the blueprint's own final phase is designed to produce such
changes on a quarterly cadence. The framework schedules its own collisions.

Operator conduct affects the frequency of the collision, not its existence. A
network that ships defects will hit the wall sooner and more often than one that
does not, and defect-driven corrections are the reason the observed network hit
it twice inside a single day on overlapping site sets. But a network with zero
defects, where every audit gate passed and no artifact was ever hand-edited,
still walks into the same wall on its first drip cycle — because the framework
itself generates the work. The gap is not reachable only through operator error;
it is on the blueprint's own happy path.

The workaround is worse than a missing feature, because it is silent. Rewinding
`live -> built` by hand leaves no signal, and the phase-log rows it produces are
shaped exactly like ordinary build completions. A reader of the ledger cannot
tell an overridden network from a clean one.

## Broken Systemic Contract

The satellite lifecycle state machine does not model the update case, and the
one phase that owns it declares it privately.

Three sub-contracts fail together:

1. **Terminal-state contract.** `live` has no edge back toward publishable
   state, so the lifecycle can express reaching production but not maintaining
   it — while a later phase in the same blueprint assumes maintenance happens.
2. **Single-authority contract.** The transition allow-set lives inline in the
   deploy phase's private helper. The recovery helper enforces a separate,
   contradictory liveness rule. Neither the ledger schema nor the blueprint
   runbook declares the machine, so the two guards drifted apart with nothing
   able to detect it. The unreachable allowlist entry is the visible residue of
   that drift.
3. **Audit-vocabulary contract.** The phase log is closed to additional
   properties and its `event_type` enum has no term for an authorized
   republish — so an override is unrecordable in the artifact whose purpose is
   to record state changes.

## Scope Of The Problem

Framework-owned surfaces implicated:

- the satellite deploy phase's ledger transition helper and preflight state gate
- the satellite deploy phase's required mode discriminator, which offers no
  update mode
- the satellite resume/force-reset helper's liveness refusal and phase allowlist
- the satellite ledger schema's site-state enum and phase-log event vocabulary
- the satellite blueprint runbook, which documents no republish route
- the publish-cadence phase, which generates work with no lane to ship it
- the decommission phase's link-removal connector, whose live-site deploy
  contract has no wired runtime

Every satellite network reaching `live` is affected, on every subsequent content
change.

## Recommended Direction

Declare the lifecycle state machine once, in a surface both the deploy phase and
the recovery helper read, rather than inline in the deploy phase. The present
contradiction between the transition allow-set and the force-reset allowlist is
the direct consequence of there being two private copies of one rule.

Then give the machine a republish route. The narrow version is a single
operator-gated edge from `live` back to a publishable state; the wider version
is a distinct update mode on the deploy phase, alongside the two modes it
already discriminates, that accepts a live site and carries its own preflight.
Prefer whichever leaves first-deploy behavior untouched, since first deploy is
the path carrying the most existing guarantees. Either way the route should be
reachable only through explicit operator confirmation, because it publishes to a
live public site.

Settle the guard question explicitly rather than by omission. If the liveness
refusal encodes a real invariant, the sanctioned route must satisfy it rather
than bypass it. If it does not, the guard should be removed rather than left as
an obstacle the operator is silently expected to route around by editing an
untracked file.

Reconcile the force-reset allowlist with whatever is decided. Its deploy-phase
entry is currently unreachable, and a dead allowlist entry is itself a defect
regardless of how the republish route is designed.

Wire or withdraw the decommission link-removal connector's deployer. A contract
that names live sites as its precondition and has no runtime behind it will
either mislead the next implementer or silently fail at tear-down time. If it is
wired to the satellite deploy phase, it needs the same republish route this
issue asks for — which suggests designing the route once and letting tear-down
consume it.

Extend the phase-log `event_type` vocabulary with a term for an authorized
republish, and let the deploy phase's log-append helper write the field. This is
separable from the lane itself and worth closing even if the lane design takes
longer: without it, any republish — sanctioned or not — is indistinguishable
from a first deploy.

Checked against the existing seeds before writing this one.
`build-artifact-authority` concerns where the built artifact lives and which
hash the freshness gate compares; it assumes a site being deployed for the first
time and does not touch lifecycle state. `liveness-propagation-race` concerns
the gap between DNS delegation and address resolution inside a single deploy.
`artifact-provenance-unverified` concerns whether the deployed artifact matches
its recorded source. None of the three addresses whether a live site can be
published to again, and this issue does not restate them.

## Acceptance Criteria

- The satellite lifecycle transition machine is declared in exactly one place
  that both the deploy phase and the recovery helper consume.
- A live site can be republished through a framework-owned, operator-gated path,
  with no hand edit to ledger state at any point.
- First-deploy behavior and its existing gates are unchanged by the new route.
- The force-reset phase allowlist contains no entry unreachable by construction.
- The force-reset liveness guard either has a sanctioned route through it or is
  removed; it does not remain as an obstacle with neither.
- The decommission link-removal connector either has a wired deployer or its
  live-site precondition is withdrawn from the contract.
- A republish is recorded in the phase log as distinguishable from a first
  deploy, through a schema-valid field rather than free text.
- The blueprint runbook documents the republish route alongside the deploy
  phase.

## Constraints And Exclusions

Out of scope: the per-site content repairs that prompted the discovery. Those
were local defects in one network's sites — a missing client link, a font
pairing collision, an anonymizer rewrite gap — and they are already fixed and
published. They are the evidence, not the work.

Out of scope: the artifact-location and freshness-hash disagreements covered by
`build-artifact-authority`, and the DNS propagation race covered by
`liveness-propagation-race`. This issue assumes both are resolved or unchanged.

Out of scope: tear-down itself. The `live -> tearing_down` route exists and is
governed by its own two-stage contract with a cooldown; nothing here should
alter it. Only the link-removal connector's unwired deployer is in scope, and
only because it is the same missing capability seen from another lane.

Not a licence to weaken the deploy preflight. The state gate exists to stop an
unbuilt or stale artifact from shipping, and a republish route must satisfy an
equivalent freshness guarantee rather than bypass it.

## Sanitized Evidence Summary

A satellite network reached `live`, and the operator then needed to change what
the live sites serve. The deploy phase would not accept the rebuilt sites:
preflight admits only sites in `built` state, and the lifecycle offers no
transition from `live` back to it. The framework's own recovery helper refuses
to reset any live site, even though its phase allowlist names the build and
deploy phases as resettable — entries therefore unreachable by construction.
Publishing the corrections required rewinding lifecycle state by hand, twice in
one day across overlapping site sets. The ledger's phase log is closed to
additional properties and its event vocabulary has no term for an authorized
republish, so the overrides were recorded as ordinary build completions and the
real audit trail survived only in workspace notes outside the ledger.

The blueprint's final phase independently schedules quarterly content work
against sites whose eligibility is keyed on live state, so the missing lane sits
on the happy path rather than behind operator error. The only lane that
contemplates writing to a live site is the tear-down link-removal connector,
whose deployer input has no runtime behind it. And the guard that blocks the
route stands over a file in the consumer-owned untracked runtime tree, which the
operator can edit directly — making the guard either an invariant with no
sanctioned route or an obstacle protecting nothing.

## Grounding Anchors

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`
- `.claude/skills/admin-satellite-network-decommission/SKILL.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md`
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts`
- `.claude/skills/write-satellite-publish-cadence/SKILL.md`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/docs/reference-index.md`
- `issues/open/build-artifact-authority.md`
- `issues/open/liveness-propagation-race.md`

## Doc/Code Tensions

**The runbook documents a linear pipeline the ledger schema does not constrain
to be linear.** The phase reference presents eighteen phases as a single ordered
pass ending at the publish-cadence phase, with recovery described per-phase in
the failure-mode table. Nothing in that document states that reaching `live`
closes the build and deploy phases permanently. The terminal-state behavior is
visible only in the deploy phase's inline transition allow-set. A reader of the
blueprint documentation would reasonably conclude that re-running a phase is
supported, because the runbook's own recovery guidance is phrased that way.

**The force-reset allowlist and the liveness guard state contradictory intents
in the same function.** The allowlist names the build and deploy phases as
resettable. The guard immediately above it refuses any site in `live` or
`handed_off` state. Both cannot be honored: reaching either phase's completion
implies the state the guard rejects. The allowlist reads as the older and
broader intent.

**The decommission connector contract names a precondition its runtime does not
implement.** The link-removal connector declares live and prior-deployed sites
as its precondition and takes a deployer entrypoint as a required input. That
input name appears in no script under the skill, the teardown runtime records
only a build-mode marker and timestamps, and nothing under the skill references
the satellite deploy phase. The documented capability and the wired runtime
disagree, and the disagreement is invisible because the contract is prose.

**A guard is declared over a file the framework does not own.** The ledger sits
in the consumer-owned runtime-state tree, which is untracked by design. The
framework's refusal to rewind a live site is therefore advisory in practice: the
operator can edit the file directly, which is what happened. Nothing in the docs
states whether that edit is sanctioned, forbidden, or simply unanticipated, and
no gate detects it afterward.

**Vocabulary divergence: the framework has no term for this operation.** The
codebase vocabulary offers `deploy`, `force_reset`, `handoff_marked`,
`teardown_transition`, and `drip`. The operation actually performed — publishing
a corrected artifact to a site that is already live — matches none of them. This
report uses **republish** for it, and flags that the term is introduced here
rather than adopted from the codebase, because no existing term fits. If the
framework later names the concept, this issue's language should follow it.

## Source: issues/open/network-config-migration.md
# Seeded Issue

## User Intent Snapshot

**Requested change:** When a satellite-network foundation config schema advances its `_schema_version` const (here: the model pivot that removed the `fake_business` site type and introduced `partner_business` with a mandatory, operator-supplied `entity_intake` block), the framework must either migrate the live workspace network-config consumers forward or detect the version/body mismatch at the boundary where the schema changed — not leave it latent until an arbitrary downstream phase happens to validate.

**Outcome sought:** A running network whose config was authored against an older model is never carried silently across a schema pivot. Either a migration brings it forward, or a deterministic gate flags the non-conformance at the moment the schema advances, so the operator learns about it as a migration decision rather than as a late-phase HALT.

**Why this matters now:** A completed 10-site network (built and audited green end to end) reached its pre-approval observability phase and the status-report preflight HALTed on `INVALID_NETWORK_CONFIG`. The config carries `_schema_version: "0.5.0"` (matching the schema const) while its body still uses the retired `fake_business` taxonomy the network was actually built on. The schema had pivoted the site-type model days after the network's foundation-init, and nothing reconciled the live config in between.

## Observed Symptom

The pre-approval status-report preflight validated the live network config against the current foundation schema and failed hard: `strategy.site_type_distribution` must have required property `partner_business` and must not have additional properties (it has `fake_business`); and multiple `sites[].site_type` values (`fake_business`) are not in the schema's enum (`partner_business | info_or_blog | review_or_comparison | local_qa`). The config's own `_schema_version` equals the schema's `const`, asserting conformance the body does not have. The failure appeared for the first time at a late, read-only observability phase — every prior producing/consuming phase had proceeded without surfacing it.

## Expected Behavior

A config whose `_schema_version` matches the schema `const` should structurally conform to that schema, and the framework should guarantee that invariant at the boundary where the schema version advances. When a foundation schema bumps its version const in a way that renames or removes enum values or adds required sub-objects, the update flow should either (a) run a migration that brings every live workspace network-config forward and re-stamps it, or (b) block with an explicit reconciliation instruction naming each non-conforming live config. A stamped-but-non-conforming config should be impossible to carry silently.

## Violated Intent

- `_schema_version` is meant to signal "this config conforms to that schema version, or it needs migration." Here it equals the const while the body violates the schema, so the field asserts a conformance that is false and no check contradicts it.
- The framework's update-reconciliation contract is meant to keep live runtime state consistent with structural framework changes (renamed skills, renumbered phases, changed schemas). A foundation config-schema model pivot is exactly such a structural change, yet the live network-config consumer was not in the reconciliation surface.
- The mismatch is meant to be a migration decision surfaced when the schema changes; instead it became a latent defect that surfaced arbitrarily far downstream, at an observability phase unrelated to the taxonomy.

## Why This Is Systemic

The defect is in a shared contract, not one config. Any workspace whose network config predates a foundation-schema version bump reproduces it by construction: the config keeps whatever `_schema_version` it was last stamped with, the schema const moves, and there is no migration or boundary gate that couples the two. Because the config is git-ignored runtime state, version control cannot surface the drift either. The blast radius is every phase that reads the config after the pivot; the first one that validates against the current schema HALTs, and which phase that is depends on incidental validation coverage rather than on the change itself. The recurrence comes from the missing migration/detection coupling, not from operator action.

## Broken Systemic Contract

Two coupled promises are broken. First, `_schema_version` promises "matches const ⇒ conforms," but the system permits a stamped-conforming version over a non-conforming body with no detection. Second, the framework-update reconciliation promises that a structural framework change reconciles live runtime state or blocks with an explicit instruction; a foundation config-schema model pivot changed required keys and enum membership without migrating or flagging the live network-config consumers, so a completed network silently fell out of conformance and only a downstream HALT revealed it.

## Scope Of The Problem

In scope (systemic): the coupling between a foundation config-schema version bump and the live network-config consumers — a migration path and/or a deterministic boundary gate that guarantees `_schema_version == const ⇒ structural conformance`, and that a schema pivot either migrates existing live configs or blocks with a per-config reconciliation instruction.

Out of scope: authoring real `entity_intake` identity data for any specific network (an operator data decision, never framework-fabricated); the specific `fake_business → partner_business` semantic redesign itself (a product decision); the downstream operator-design-system bootstrap gap the same run also hit (tracked separately); any change to how the status-report skill renders once its inputs are valid.

## Recommended Direction

- Add a migration step to the framework-update flow that, on a foundation config-schema version bump, walks every live workspace network-config, applies the declared field/enum migration (or halts on a field that cannot be mechanically migrated, such as newly-required operator-supplied data), and re-stamps `_schema_version` only after the body conforms.
- Where a bump introduces a required operator-supplied object (for example `entity_intake`) that the framework must not fabricate, the migration halts that config with an explicit instruction that names the missing operator data, rather than leaving a stamped-but-invalid config.
- Add a cheap boundary assertion: whenever a config is loaded, if `_schema_version` equals the current const, it must validate against the current schema; a stamped-but-invalid config is a hard, early error naming the version/body divergence — not a late per-phase surprise.

## Acceptance Criteria

- A foundation config-schema version bump that renames/removes an enum value or adds a required sub-object cannot leave an existing live network-config both stamped at the new version and structurally invalid.
- The framework-update flow either migrates each live network-config forward (re-stamping only after conformance) or halts with an instruction that names each non-conforming config and the specific fields at issue.
- Loading a config whose `_schema_version` equals the current const but whose body fails validation produces a hard, early error identifying the divergence, at the config-load boundary rather than at an incidental downstream phase.
- A required operator-supplied field introduced by a bump is never auto-populated by the framework; the migration halts and requests it.

## Constraints And Exclusions

- Do not fabricate operator-supplied identity data to force a migration through; halt and request it.
- Do not weaken the downstream schema validation to accept legacy bodies; the fix is migration/detection at the version boundary, not permissiveness at the consumer.
- Do not couple this to the specific `fake_business`/`partner_business` product decision beyond using it as the triggering example.

## Sanitized Evidence Summary

A completed satellite network's pre-approval observability phase HALTed because the live network config carried a `_schema_version` equal to the current schema const while its body used a site-type taxonomy the schema had since removed. The schema pivoted the site-type model days after the network's foundation-init, and no migration or boundary gate reconciled the git-ignored live config in between, so a stamped-but-non-conforming config was carried across every intervening phase and only surfaced at the first phase that happened to validate config against the current schema.

## Grounding Anchors

- .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json
- .claude/skills/cast-satellite-status-report/scripts/preflight.ts
- .claude/skills/admin-factory-update/SKILL.md

## Doc/Code Tensions

- The schema's `_schema_version` description states "A value other than this schema's const means the config needs migration," implying that a value equal to the const means no migration is needed. The observed config equals the const yet needs migration, so the field's stated contract is not enforced anywhere.
- `admin-factory-update` documents reconciliation of live workspace runtime `state.md` (skills renamed, phases renumbered, schemas synced) but does not enumerate live workspace network-config artifacts as a reconciliation surface, so a foundation config-schema model pivot has no documented consumer-migration step.

## Source: issues/open/operator-ds-bootstrap.md
# Seeded Issue

## User Intent Snapshot

**Requested change:** The satellite-network status-report phase must have its required operator design-system tooling provisioned by a declared step (a bootstrap phase, a default shipped asset, or an explicit produced dependency) rather than hard-requiring a directory that nothing in the pipeline creates.

**Outcome sought:** Reaching the pre-approval status-report phase on a network never fails on missing operator-design-system files that no prior phase, skill, or install step was ever responsible for producing. Either the files ship as a framework default, or a named upstream step produces them, or the requirement is declared as an input the operator must supply before the phase can run.

**Why this matters now:** A completed network reached its status-report phase and the preflight resolves the operator design system from a default path (`.claude/shared/design-systems/_operator/{design-system.md,tokens.yaml}`) that does not exist — the parent `design-systems/` directory is absent from the install entirely. The phase cannot render, and no prior phase, command, or documented setup step is responsible for creating that directory.

## Observed Symptom

The status-report preflight resolves the operator design-system root to a fixed default location and hard-fails (`OPERATOR_DS_MISSING`) when the `design-system` and `tokens` files are not present there. On this install the entire `design-systems/` tree under the shared framework directory is absent. The handoff provides no override, so the default is the only path tried, and it is empty. Nothing upstream in the network pipeline emits those files, so a correctly-built, fully-audited network still cannot reach a rendered status report.

## Expected Behavior

The status-report phase's operator design-system dependency should be satisfiable by a declared mechanism: either the framework ships a default operator design system at the resolved path, or a named bootstrap/setup step (run once per install or workspace) produces it, or the phase declares it as a required operator-supplied input verified before dispatch. In every case, an operator following the documented flow reaches a renderable status report without discovering, only at HALT time, that a required asset directory was never created by anyone.

## Violated Intent

- A phase's required inputs are meant to be produced by a declared upstream owner (a prior phase, a shipped default, or an explicit operator-supplied input). This required design-system dependency has no declared owner in the pipeline.
- The default-path resolution is meant to be a convenience that points at an asset the framework provides. Here it points at an asset the framework never provides, so the "default" is a guaranteed failure on a clean install.
- The phase is a read-only observability surface meant to run whenever the underlying network state is ready; instead it is gated on unrelated tooling that the network build never establishes.

## Why This Is Systemic

The requirement lives in the shared status-report skill's preflight and applies to every network on every install. It is not scoped to one workspace: any install that has not separately, and undocumentedly, populated the operator design-system directory reproduces the failure the first time any network reaches the status-report phase. Because no phase declares or produces the dependency, the gap is structural — the pipeline can be followed correctly from foundation-init through audit and still arrive at a phase whose inputs were never anyone's responsibility to create.

## Broken Systemic Contract

A phase promises that following the pipeline to its boundary leaves its required inputs satisfied by declared owners. The status-report phase breaks that promise: it requires operator design-system files at a resolved default path, but no shipped default, no upstream phase, and no verified operator-supplied-input declaration is responsible for placing them there. The dependency is required by the consumer and produced by no one.

## Scope Of The Problem

In scope (systemic): giving the status-report phase's operator design-system dependency a declared owner — a shipped framework default at the resolved path, a named bootstrap step that produces it, or a verified operator-supplied input contract — so the phase is reachable by following the documented flow.

Out of scope: the visual/token content of any particular operator design system (a design decision); the network-config schema-migration gap the same run also hit (tracked separately); the status-report renderer's behavior once its inputs are present.

## Recommended Direction

- Give the dependency one declared owner: ship a default operator design system at the resolved path as part of the framework, OR add a named bootstrap step (install- or workspace-scoped) that produces it and document it as a prerequisite of the status-report phase.
- If the design system is intended to be operator-specific, declare it as a required operator-supplied input on the status-report handoff and verify its presence at dispatch (the same way other path-backed inputs are verified before spawn), so a missing design system is caught as an input-resolution gap before dispatch rather than as a preflight HALT.
- Document the dependency and its owner on the status-report skill surface so a consumer learns the requirement without hitting the HALT.

## Acceptance Criteria

- On a clean install with no manual out-of-band setup, reaching the status-report phase does not fail on a missing operator design system: the dependency is provided by a shipped default, produced by a named step, or declared and verified as a required input before dispatch.
- If the design system is a required operator-supplied input, its absence is reported at input-resolution/dispatch time with a clear instruction, not as a late preflight HALT.
- The status-report skill surface documents the design-system dependency and names its owner.

## Constraints And Exclusions

- Do not remove or weaken the styling requirement itself; the fix gives the dependency an owner, it does not make the report style-less.
- Do not silently auto-generate an operator-specific design system to paper over the gap; if the asset is operator-specific, request it explicitly.
- Do not couple this to the network-config migration issue beyond noting the shared originating run.

## Sanitized Evidence Summary

A fully-built, fully-audited network reached its read-only status-report phase and could not render because the phase's preflight hard-requires operator design-system files at a fixed default path that nothing in the framework ships or produces — the shared design-systems directory was absent from the install. The dependency is required by the consumer phase but has no declared producer, shipped default, or verified operator-supplied-input contract, so following the documented pipeline still lands on an unsatisfiable requirement.

## Grounding Anchors

- .claude/skills/cast-satellite-status-report/scripts/preflight.ts
- .claude/skills/cast-satellite-status-report/SKILL.md
- .claude/shared

## Doc/Code Tensions

- `cast-satellite-status-report` SKILL.md lists `operator_ds_root` as an optional input and `ds_root_override` as test-only, implying a working default exists when the option is omitted; the preflight instead hard-fails on the default path when the files are absent, and no doc names what produces them.
- The skill is described as a read-only observability surface that turns existing ledger/artifact JSON into a report, yet it depends on an operator design-system asset that is neither part of that network state nor produced by any network phase, and this coupling is undocumented.

## Source: issues/open/phase-contract-coverage.md
# Seeded Issue

## User Intent Snapshot

Run a satellite network through its blueprint to the deploy phase. The operator expected the
final phase to execute once its declared upstream gates were satisfied. Instead the deploy
phase was unrunnable for reasons that had nothing to do with the network's own content, and
each reason only became visible by reading the deploy skill's source.

## Observed Symptom

The terminal phase of the satellite-network blueprint halts before performing any mutation,
on three independent preconditions, none of which any upstream phase is responsible for
satisfying:

1. Deploy preflight requires a noindex header artifact inside the immutable build output and
   halts `MISSING_HEADERS_NOINDEX_RULE` when it is absent. No phase in the satellite chain
   emits that artifact. The only producer of it anywhere in the deploy skill is its own test
   fixture and its unrelated pitch lane.
2. Deploy preflight re-derives the build-output tree hash and compares it to the value the
   anonymizer recorded, halting `STALE_BUILD_DETECTED` on mismatch. The two skills implement
   different hashing algorithms over the same tree — different digest composition, different
   exclusion-matching semantics, different traversal ordering. The comparison therefore cannot
   succeed on any input, for any network.
3. Deploy holds a private state-transition allowlist admitting only `built -> deploying`,
   `deploying -> live`, and `deploying -> built`. The shared ledger schema's site-state machine
   places `audited`, `awaiting_approval`, `approved`, and `domain_ready` between `built` and
   deploy. A network that progressed normally through its own audit and gate phases therefore
   arrives at deploy in a state deploy refuses.

Each halt is reached before any network-specific data is examined, so all three reproduce on a
first run of any satellite network.

## Expected Behavior

A phase whose declared upstream gates are satisfied is runnable. Where a phase consumes an
artifact or a value produced by an earlier phase, some declared, enforced contract makes the
producer responsible for emitting it in the shape the consumer requires — and that contract is
checked by the framework rather than discovered when the last phase halts.

## Violated Intent

The framework states that every cross-phase promise in a blueprint must be declared in the
blueprint's `## Phase Contracts` section and owned by an existing enforcement layer. The
satellite-network blueprint does declare such a section, with contracts carrying stable
`PCC-SAT-NNN` failure codes and named enforcement layers. The intent is that declaring the
contract graph is sufficient to guarantee the phases compose.

That guarantee does not hold, because the declared graph does not cover the producer/consumer
pairs that actually broke.

## Why This Is Systemic

The blueprint's declared contract graph pairs phases that are **adjacent in the phase list**.
The anonymize phase's declared consumer is the audit phase that immediately follows it. The
deploy phase's declared producers are the audit phase and the domain-purchase phase.

But the deploy phase consumes the **anonymize** phase's output directly: the immutable build
tree it uploads, and the tree-hash attestation it re-derives to prove freshness. Those two
phases sit four phases apart in the chain, and no declared contract pairs them. Consequently:

- No contract declares who produces the noindex header artifact that deploy requires, so nobody
  does.
- No contract binds deploy's re-derivation of the tree hash to the anonymizer's definition of
  it, so the two implementations drifted independently and silently.
- No contract binds deploy's private transition allowlist to the shared ledger schema's state
  enum, so the consumer narrowed a shared vocabulary without any check against its source.

All three blockers are the same defect seen three times: **a consumer depends on a producer it
has no declared contract with, and independently re-implements or re-narrows the producer's
contract with nothing verifying the two still agree.** The adjacency assumption in the contract
graph is what allows the gap.

The blast radius is not one network. Because every halt precedes network-specific evaluation,
the terminal phase of this blueprint has never been runnable end-to-end, and any blueprint whose
contract graph is likewise adjacency-shaped carries the same latent exposure. The enforcement
layer named on these contracts validates handoff envelope shape, required inputs, and path
security — it does not compare artifact values across skills, so it could not have caught any of
the three.

## Broken Systemic Contract

Declaring a blueprint's `## Phase Contracts` graph is treated as sufficient proof that the
phases compose. It is not, on two counts:

- **Coverage.** The graph models adjacent handoffs, but real artifact dependencies skip phases.
  A producer/consumer pair separated by intervening phases has no declared contract and
  therefore no owner and no enforcement.
- **Depth.** Declared contracts name an enforcement layer that checks envelope and path shape,
  not artifact semantics. A contract can be declared, present, and passing while the value it
  governs is computed incompatibly on the two sides.

## Scope Of The Problem

- The blueprint-level `## Phase Contracts` declaration format and the assumption that its rows
  describe the complete dependency graph.
- Producer/consumer pairs in the satellite chain that skip intervening phases, specifically the
  build-anonymization phase's outputs as consumed by the deploy phase.
- Values duplicated across skill boundaries: the build-tree hash definition, and the site-state
  vocabulary shared between the ledger schema and consuming skills' private allowlists.
- Terminal phases generally, which have no downstream consumer to exercise them and so
  accumulate unverified preconditions.

## Recommended Direction

1. **Close the coverage gap in the contract model.** Require contract rows to be justified by
   actual artifact dependency rather than phase adjacency. A consumer that reads a path or value
   written by a non-adjacent phase needs a declared row naming that producer. Deriving the
   dependency graph from what skills actually read and write, and diffing it against the declared
   rows, would surface missing rows mechanically instead of relying on authoring discipline.

2. **Give shared values one owner.** Where two skills must agree on a computed value, the
   consumer should import the producer's implementation rather than restate it. A tree-hash
   definition consumed as an attestation belongs in one shared library that both the producer and
   every verifier call. The same applies to state vocabularies: a consumer's transition allowlist
   should be derived from, or checked against, the shared schema enum rather than hand-maintained.

3. **Make required artifacts producible.** Every artifact a preflight halts on needs a declared
   producer somewhere upstream. Auditing preflight halt conditions against the set of artifacts
   the chain actually emits would identify requirements no phase satisfies.

4. **Exercise terminal phases.** A contract test that runs a producer and its non-adjacent
   consumer against the same fixture would have caught all three blockers. Terminal phases need
   this most precisely because nothing downstream exercises them.

## Acceptance Criteria

- A producer/consumer pair separated by intervening phases either has a declared contract row or
  is reported as an undeclared dependency; adjacency alone no longer implies coverage.
- No value that one skill records as an attestation and another re-derives is implemented twice.
  A single owner exists and consumers call it.
- No consumer hand-maintains a subset of a shared schema enum without a check binding it to that
  enum.
- Every artifact a preflight can halt on has an identifiable upstream producer, or the halt is
  removed.
- The satellite chain's terminal phase runs against fixtures without source inspection being
  required to discover its preconditions.
- The three named halts no longer reproduce on a freshly built network.

## Constraints And Exclusions

- **Excluded: the local network remediation.** The network that surfaced this has already been
  repaired in place — build outputs rebuilt, the missing header artifact added to the build's
  static input directory, and the consumer-side hash implementation aligned to the producer's.
  That work is one-off and is not part of this issue's scope. The in-tree hash alignment was
  applied as an immediate unblock, not as the systemic fix; recommendation 2 supersedes it, since
  aligning two copies by hand leaves the duplication that caused the drift.
- **Excluded: the audit skill's semantic-similarity metric**, which is a separate known defect
  already filed.
- **Excluded: layout and structural variance concerns**, already tracked separately.
- This issue is diagnosis and direction only. It does not prescribe which enforcement layer owns
  the new checks, nor whether the contract graph should be authored or derived — those are
  planning decisions.
- The three blockers should be treated as one issue. Fixing them individually reproduces the
  original defect, since the next skipped-phase dependency will fail the same way.

## Sanitized Evidence Summary

- A blueprint declared a complete-looking cross-phase contract graph with stable failure codes
  and named enforcement layers, yet its terminal phase could not run on any input.
- The phase that uploads the immutable build artifact consumes it from a phase four positions
  earlier in the chain, and no declared contract pairs those two phases.
- A freshness attestation written by one skill and verified by another was computed by two
  independently-authored algorithms that could never agree, and no test compared them.
- A consumer's private state-transition allowlist admitted a strictly narrower vocabulary than
  the shared ledger schema it draws from, excluding the exact states a normally-progressed
  network passes through.
- All three failures halt before any network-specific evaluation, establishing that they are
  properties of the chain rather than of any network's data.

## Grounding Anchors

- `.claude/docs/llm-context.md`
- `.claude/docs/reference-index.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/dist-tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- **Cross-phase promise declaration — diverged.** `.claude/docs/llm-context.md` states every
  cross-phase promise must be declared in `## Phase Contracts` and owned by an enforcement layer.
  The satellite blueprint's declared rows pair only adjacent phases; the anonymize-to-deploy
  artifact dependency is real, load-bearing, and undeclared. The doc's rule is satisfied in form
  while the promise it exists to guarantee is unmet.

- **Enforcement-layer depth — diverged.** Contract rows name `handoff-schema` /
  `validate-handoff-schema` as the enforcing layer. That hook validates handoff envelope fields,
  required-input manifests, and path security. It does not compare artifact values across skill
  boundaries, so naming it as the enforcer of a value-level promise overstates what is enforced.

- **Ledger state vocabulary — diverged.** The shared ledger schema defines the site-state machine
  including `audited`, `awaiting_approval`, `approved`, and `domain_ready`. The deploy skill's
  transition allowlist recognizes only `built`, `deploying`, and `live`. Both surfaces are live
  and mutually inconsistent, with no check binding them.

- **Tree-hash attestation — diverged at time of filing, since aligned in-tree.** The producer and
  consumer implementations of the build-tree hash differed in digest composition, exclusion
  matching, and traversal order. The consumer has since been aligned to the producer as an
  immediate unblock, so the two now agree; the duplication that permitted the drift remains and is
  what this issue targets.

- **Hosting-platform configuration — confirmed inert, no defect.** Network configuration carried
  Pages-era hosting values while the deploy skill unconditionally emits Workers evidence.
  Verified against the live deploy source: those configuration keys are never read. Documented
  here to record that it was checked and is not part of this issue.

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.

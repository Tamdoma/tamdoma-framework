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

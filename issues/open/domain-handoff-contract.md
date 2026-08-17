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

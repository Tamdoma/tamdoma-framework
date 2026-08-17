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

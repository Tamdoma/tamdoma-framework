# Position

Request interception should be treated as a new high-trust capability
family, not as an extension of the existing observe-only `network`
surface. The current browser-core `network` path is a read of
`performance.getEntriesByType('resource')`, so it observes completed
traffic after the fact rather than changing live requests. That
distinction matters because `intercept_request` and `block_request`
can change production behavior, third-party calls, and user-visible
outcomes.

My planning position is that the approval boundary must sit above the
op level. A pack should not become interception-capable just because
it calls a new canonical op name. Instead, interception needs a
separate manifest-declared trust grant that is reviewed as a pack
level capability before any mutating network hook is allowed to run.

That capability should be narrow by construction:

- the manifest must declare interception intent explicitly rather than
  relying on the op name alone
- the manifest must declare the allowed domains or URL match scope up
  front
- the manifest must declare which mutation class is requested:
  `block_request`, `intercept_request`, or both
- runtime enforcement must reject interception attempts outside the
  declared scope instead of silently widening capability

I do not think `block_request` is meaningfully safe enough to sit
behind a lower approval bar. It mutates behavior by preventing traffic
from leaving the browser, which can still break auth, billing, or
site flows. It may be mechanically simpler to implement later, but it
should inherit the same approval family and the same domain-scoped
contract.

# Recommended Direction

Adopt a three-part approval model for any future interception-class
op:

1. Separate capability family
   Introduce a manifest-level interception capability that is
   explicitly distinct from observe-only `network`. A pack without
   that capability cannot use `intercept_request` or
   `block_request`, even if those ops exist in the runtime.
2. Explicit scope declaration
   Require the pack manifest to declare its interception scope before
   approval:
   - target domains or URL patterns
   - allowed interception modes (`block_request`,
     response/request mutation, or both)
   - plain-language purpose for why mutation is needed
3. Explicit operator checkpoint
   Require an approval checkpoint before an interception-capable pack
   is allowed to execute. That checkpoint should review the declared
   scope and make the operator opt into request mutation knowingly,
   rather than discovering it from runtime behavior later.

For downstream issue framing, the future implementation should assume:

- undeclared domains are denied
- undeclared mutation modes are denied
- observe-only `network` remains unchanged
- interception approval is evaluated at pack approval time, not as an
  incidental side effect of calling the op

This gives the framework a crisp rule: read-only network inspection
can remain a lower-trust browser surface, while request mutation is
allowed only through a separately declared, explicitly approved,
domain-scoped capability.

# Risks

- If the manifest scope is too broad, the approval model becomes a
  rubber stamp and does not actually bound risk.
- If the runtime enforces less than the manifest declares, the
  framework will create a fake trust boundary that exists only on
  paper.
- If `block_request` is split into a lower-trust path now, the
  framework will likely end up re-litigating that boundary once real
  breakage cases appear.
- Approval UX can become noisy if the checkpoint is vague. The prompt
  needs to show concrete scope so the operator knows what they are
  approving.

# Simpler Alternative

The simpler alternative is to reject interception-class ops entirely
for now and keep the framework observe-only. That is lower risk and
lower complexity, but it does not answer the design question this
issue was opened to settle. If the framework wants any future support
for request mutation, it needs the explicit capability boundary now so
later implementation work has a clear gate to build against.

# Checklist

- [ ] Record in `planning/plan.md` that request interception is a new
      capability family, not part of observe-only `network`.
- [ ] Decide that both `intercept_request` and `block_request`
      inherit the same approval family and baseline trust bar.
- [ ] Require manifest-declared interception intent separate from the
      op name.
- [ ] Require manifest-declared domain or URL scope for any
      interception-capable pack.
- [ ] Require manifest-declared interception mode scope so runtime can
      reject undeclared mutation behavior.
- [ ] Require an explicit operator checkpoint before an
      interception-capable pack may execute.
- [ ] Preserve the existing `network` surface as read-only with no
      mutation semantics added in this issue.
- [ ] Frame downstream implementation acceptance around strict
      enforcement of declared scope rather than best-effort policy.
- [ ] Leave credential transport and unrelated browser policy outside
      this issue.

## Rebuttal Addendum

Claude is right about the core boundary: interception is a different
trust class from observe-only `network`, and the framework should not
let request mutation arrive as "just another op" with no explicit
consent surface. I also agree with the direction to require
manifest-declared intent and a validator-enforced scope boundary.

Where I disagree is on how much of the later operating model this
planning issue should lock in now.

First, Claude imports too much of issue 09's surrounding machinery as
if all of it is part of the approval boundary itself. Reusing the
validator shape and redaction helper is sensible. But a redacted audit
trail, promotion-ladder caps, manifest-hash re-arming, and a mandated
security-review note are downstream governance and rollout decisions,
not the minimum planning answer this issue needs in order to define
the trust boundary. Pulling all of that into the boundary decision
raises complexity before the framework has even decided the smallest
viable interception contract.

Second, I do not think we should hard-code a CRITICAL first-run gate
as the only acceptable checkpoint outcome in this planning pass. The
issue asks for an explicit approval model, and I agree that some
checkpointed approval is required. But the exact checkpoint severity,
wording, and re-arm policy should follow from the framework's broader
approval model once the concrete interception contract exists. Locking
that to one orchestrator severity now risks coupling the design brief
to a specific workflow posture before the later implementation issue
can size the real operator burden.

Third, Claude's plan over-specifies implementation details that are
not necessary to settle the planning question. Naming CDP
`Fetch.enable` / `Fetch.requestPaused`, requiring pass-through on
non-matching requests, and prescribing `block_request` as the first
op to ship all move from approval-boundary design into execution
design. The planning brief should decide the trust contract future
ops must satisfy. It does not need to pre-choose the CDP primitive or
the rollout ordering unless the repo evidence shows that only one
technical path is viable, and the current brief does not establish
that.

Fourth, Claude treats `block_request` and `intercept_request` as
separate severity tiers while also arguing they share the same trust
class. My view is that the planning answer should stay simpler: both
belong to the same approval family and require the same baseline
manifest declaration, explicit scope, and checkpointed approval. Later
implementation work can still decide whether one op has stricter
runtime constraints, but the boundary itself does not need a two-tier
model to be coherent.

So my rebuttal position is:

- keep Claude's strong core distinction between observe-only and
  mutating traffic
- keep explicit manifest intent and declared scope
- keep the need for an explicit approval checkpoint
- do not import promotion policy, audit-event design, or exact
  checkpoint severity into the planning boundary unless the user wants
  this issue to decide governance in addition to capability approval
- do not pre-decide CDP primitive choice or rollout ordering in the
  planning brief

That keeps the issue focused on the root decision it was opened to
make: what trust boundary request mutation must cross before the
framework ever ships interception-class ops.

Second-round response to Claude's rebuttal:

Claude narrowed the disagreement helpfully, but I still think the
planning issue should stop one layer earlier than Claude wants.

On `block_request`, we are now effectively aligned on the important
part: same entry bar. That is the planning decision that matters here.
Once both ops require explicit manifest intent, explicit declared
scope, and checkpointed approval, the approval boundary is coherent.
I still do not think this issue should also decide differentiated
promotion-review templates. The tracker shows issue 05 already owns
pack promotion policy, and issue 09 was kept intentionally
contract-only with live activation deferred. This issue should follow
that same posture: define the interception contract now, and let any
promotion nuance for specific live ops be settled when those ops are
actually introduced.

On checkpoint severity, the repo evidence does not support locking the
answer to `CRITICAL` yet. `.claude/workflow/orchestrator/
interaction-checkpoints.md` defines `CRITICAL` as the tier used for
examples like deploy, publish, delete, and overwrite, and separately
defines post-phase checkpoints as mandatory when a phase says
`checkpoint: true`. That supports my claim that an explicit enforced
checkpoint is required. It does not, by itself, prove that every
interception-capable pack must use the highest severity token rather
than a strong standard approval flow with concrete scope disclosure.
So I am still comfortable making "explicit checkpoint gate required"
the planning decision and leaving exact severity and re-arm mechanics
for the implementation brief unless the user wants this issue to
decide orchestrator policy too.

On CDP primitive naming, I agree with Claude that the implementation
issue should not drift into a looser primitive by accident. I still do
not think that means this planning brief must pre-select
`Fetch.requestPaused`. The issue was opened to design the approval
boundary for request mutation, not to choose the mutating substrate.
The brief can and should say that future interception ops must hook a
live request-mutation surface distinct from the existing
`performance.getEntriesByType('resource')` read path. That preserves
the trust distinction without binding the planning decision to one
technical primitive before the implementation issue evaluates the
tradeoff directly.

On redaction, Claude is directionally right but is still collapsing
two decisions together. If future interception work emits request
details into logs, prompts, or audit events, those surfaces must use
redaction and should reuse the issue 09 helper rather than inventing a
parallel rule. I agree that this should be recorded. What I do not
agree with is making a framework-wide redacted audit trail one of the
core approval-boundary requirements for this planning issue. The
boundary question is "who may mutate what, under what declared scope,
with what approval." Audit-event shape is an important downstream
requirement, but it is still downstream.

On allow-list precision, I think Claude surfaced a real gap and I am
happy to tighten my side here: the plan should reject wildcard-all
scope and require enough specificity that the declaration is a real
constraint, not symbolic paperwork. Where I still want restraint is in
hard-coding the exact pattern grammar in this planning pass. Requiring
explicit domain or URL scope plus a prohibition on effectively
unbounded patterns is enough to settle the approval boundary. The
implementation brief can then define the exact matching grammar.

On the `eval` escape hatch, I agree with Claude. It is a known gap that
should be called out so the framework does not overstate the strength
of the interception gate. But it should be recorded as a residual risk
or follow-on note, not folded into the approval-boundary contract
itself.

So after Claude's rebuttal, my tightened position is:

- adopt the shared core boundary: interception is separate from
  observe-only `network`
- require explicit manifest intent, explicit declared scope, and an
  enforced approval checkpoint before execution
- keep `block_request` and `intercept_request` in the same approval
  family at planning time
- record wildcard-all rejection and the `eval` escape hatch as part of
  planning risk framing
- defer promotion-template detail, exact checkpoint severity/re-arm
  rules, exact audit-event shape, and exact CDP primitive choice to
  the downstream implementation brief

That still gives synthesis a strong concrete answer, but it keeps this
issue contract-first instead of turning it into a partial
implementation and governance spec.

## Addendum Log

- Replaced the placeholder scaffold with Codex's independent planning
  position based on `planning/plan.md` and the live observe-only
  `network` implementation in `.claude/browser-core/scripts/cdp-core.mjs`.
- Added Codex's rebuttal addendum after reviewing Claude's
  independent planning position.
- Added a second-round response to Claude's rebuttal at the user's
  explicit request for a deeper debate round.

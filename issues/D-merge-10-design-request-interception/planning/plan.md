# Design Request Interception Planning Brief

## User Intent Snapshot

- Requested change: design the approval boundary for packs that
  mutate network traffic before shipping `intercept_request` or
  `block_request`.
- Outcome sought: one explicit approval model for request mutation so
  interception-class ops are either tightly bounded or rejected.
- Why this matters now: issue 07 confirmed that `network` is
  observe-only today, so request interception is a new capability
  family rather than a small extension.
- Constraints and exclusions: do not re-litigate the observe-only
  `network` op. Do not implement interception in this issue. Do not
  blur approval-boundary design with credential-surface design. Do not
  turn this planning brief into a full implementation or promotion
  policy spec.
- Decision trigger: future canonical interception work needs a trust
  contract that is specific enough to prevent accidental under-gating,
  while still leaving implementation-only mechanics to the later brief.

## Scope

- Define the approval boundary for request mutation in packs.
- Decide what manifest-declared intent and declared scope are required.
- Decide how first-run operator approval must gate interception-capable
  packs.
- Record what safety rules are part of the planning boundary versus
  what is deferred to implementation.
- Frame the downstream decision space for `intercept_request` and
  `block_request`.

## Non-Goals

- Do not change the existing `network` op.
- Do not ship `intercept_request` or `block_request` in this issue.
- Do not choose the final runtime registration shape.
- Do not fully design the audit-event schema, promotion templates, or
  exact scope-matching grammar.
- Do not decide credential transport beyond reusing existing redaction
  patterns where request data is emitted.

## Deliverables

- A single approval-boundary decision for request mutation.
- A merged list of safeguards required before future interception ops
  can ship.
- A clear split between planning-level contract decisions and
  implementation-level mechanics.
- Downstream implementation handoff notes for the future interception
  issue.

## Inputs Reviewed

- `issues/P-synth-10-design-request-interception/planning/codex.md`
- `issues/P-synth-10-design-request-interception/planning/claude.md`
- `.claude/browser-core/scripts/cdp-core.mjs`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `issues/00-browser-platform-tracker.md`

## Findings

- `.claude/browser-core/scripts/cdp-core.mjs` currently exposes
  `network` as an observe-only read of
  `performance.getEntriesByType('resource')`. That is post-hoc
  inspection, not live request mutation.
- Both consultant positions agree that request mutation is a new trust
  class and must not arrive as a silent extension of `network`.
- Both consultant positions agree that manifests must declare
  interception intent and that declared scope must be enforced at
  runtime.
- The live orchestrator already distinguishes STANDARD vs CRITICAL
  checkpoints. The debate was not whether a checkpoint exists, but
  whether interception should commit now to the strongest gate.
- Issue 05 already established a promotion ladder, and issue 09
  already established a contract-only pattern plus shared redaction
  helper for sensitive surfaces. Those existing framework surfaces
  matter here, but they should be reused selectively rather than copied
  wholesale into this brief.
- The strongest remaining risks were not about whether to gate
  interception, but about how much specificity belongs in planning:
  checkpoint severity, promotion policy, audit expectations, scope
  precision, and CDP primitive naming.

## Judge Synthesis

- Adopt the shared core conclusion: request mutation is a separate
  high-trust capability family from observe-only `network`.
- Adopt Codex's scope discipline: this planning issue should define the
  contract and the minimum safety bar, not become a partial
  implementation plan.
- Adopt Claude's stronger safety requirements where omission would make
  the boundary too weak in practice:
  - reject effectively unbounded scope declarations
  - require the strongest explicit first-run operator confirmation gate
    available in the current framework
  - record the `eval` escape hatch as a real residual gap
  - require redaction reuse for any emitted intercepted-request data
- Merge the CDP-primitive disagreement by anchoring the boundary to a
  live pause-capable interception surface distinct from
  `performance.getEntriesByType('resource')`, while leaving exact
  implementation binding details to the follow-on issue.
- Merge the promotion disagreement by requiring additional explicit
  review before interception-capable packs can autonomously advance
  through the existing promotion flow, while deferring exact stage caps
  and review templates.

## Decision

The framework will treat request mutation as a separate
interception-capable trust family. No pack may use
`block_request` or `intercept_request` merely because a future
canonical op exists in the runtime. Interception requires a separate
manifest-declared capability, declared request-scope constraints, and a
first-run operator approval gate before execution.

Both `block_request` and `intercept_request` share the same baseline
entry bar:

- explicit manifest declaration that the pack wants request mutation
- explicit declaration of the requested mutation modes
- explicit domain or URL scope that is bounded enough to be a real
  constraint
- runtime enforcement that rejects undeclared modes and out-of-scope
  mutation attempts
- explicit operator approval before the pack executes interception

The entry bar is the same for both ops because both mutate live
behavior. This brief does not create a lower-trust lane for
`block_request`. Future implementation work may still constrain the
action surface differently per op, but that does not change the shared
approval family.

The operator gate must use the strongest explicit confirmation path the
current framework provides for consequential actions. In the current
orchestrator that means a CRITICAL-style confirmation gate rather than
a lightweight approval click-through. The planning brief locks the
strength of the gate, not the final re-arm implementation. The
implementation brief must bind approval to approval-relevant manifest
drift so widened interception power re-opens the gate.

Scope declarations must reject effectively unbounded authorization.
Wildcard-all patterns, empty-means-any semantics, or other declarations
that fail to narrow real traffic are not acceptable. This brief does
not lock the final matching grammar, but it does require the
implementation brief to define a precision rule that makes the scope
enforceable in practice.

If intercepted request data is emitted to logs, prompts, audit events,
or other framework-visible surfaces, that emission must reuse the
issue 09 redaction helper or an equivalent shared redaction path. This
brief does not require a full audit-trail design yet. It does require
that interception not reopen plaintext leakage on surfaces the
framework already knows are sensitive.

Interception-capable packs must not autonomously glide through the
existing promotion ladder without additional explicit review. This
brief does not fix the exact review template or promotion ceiling, but
it does require the implementation brief to make promotion of
interception-capable packs non-automatic.

The downstream implementation must target a live pause-capable request
mutation surface, not the existing post-hoc resource-timing read path.
Today that likely lowers to the CDP Fetch interception family rather
than the observe-only `network` mechanism, but the implementation brief
owns the exact runtime binding as long as it preserves the same trust
boundary.

## Dependencies

- Issue 07 established that `intercept_request` was scope-risk and
  needed dedicated planning.
- Issue 05 already owns the pack-promotion ladder that interception
  must integrate with.
- Issue 09 already introduced a contract-only pattern and shared
  redaction helper that interception should reuse where sensitive
  request data is emitted.

## Detailed Checklist

### Workstream 1 - Boundary Contract

- [ ] Record in the future implementation brief that interception is a
      new trust family separate from observe-only `network`.
- [ ] Require a manifest-level interception capability declaration
      rather than implicit permission through op presence alone.
- [ ] Require manifests to declare requested mutation modes so the
      runtime can deny undeclared behavior.
- [ ] State explicitly that `block_request` and `intercept_request`
      share the same baseline approval family and first-run entry bar.

### Workstream 2 - Scope And Enforcement

- [ ] Require manifests to declare bounded domain or URL scope for
      interception-capable packs.
- [ ] Reject effectively unbounded scope declarations such as
      wildcard-all or empty-means-any semantics.
- [ ] Require runtime enforcement to deny out-of-scope mutation
      attempts rather than silently widening capability.
- [ ] Require the implementation brief to define the exact scope
      grammar and matching precision rules.
- [ ] Record that the current observe-only `network` path remains
      unchanged and does not satisfy interception requirements.

### Workstream 3 - Approval And Safety Surfaces

- [ ] Require first execution of an interception-capable pack to pass
      through the strongest explicit operator confirmation gate the
      framework currently provides.
- [ ] Require the implementation brief to define how approval re-arms
      when approval-relevant manifest power changes.
- [ ] Require any emitted intercepted-request data to route through the
      issue 09 redaction helper or an equivalent shared redaction path.
- [ ] Require additional explicit review before interception-capable
      packs can advance autonomously through the existing promotion
      ladder.
- [ ] Record the existing `eval` path as a residual gap and follow-on
      risk so the framework does not overstate the strength of the
      canonical-op boundary.

### Workstream 4 - Implementation Handoff

- [ ] Require the implementation brief to bind interception to a live
      pause-capable request-mutation surface distinct from
      `performance.getEntriesByType('resource')`.
- [ ] Require the implementation brief to describe per-op action-surface
      differences without weakening the shared entry bar.
- [ ] Require regression checks proving the existing observe-only
      `network` op remains read-only.
- [ ] Keep credential transport, full audit-event schema, and exact
      promotion-template wording out of this planning brief unless the
      user explicitly expands scope later.

## Acceptance Criteria

- [ ] The plan selects one approval-boundary model for request
      mutation.
- [ ] The plan distinguishes clearly between observe-only `network`
      inspection and live request mutation.
- [ ] The plan requires manifest-declared intent, bounded declared
      scope, runtime enforcement, and first-run operator approval.
- [ ] The plan keeps `block_request` and `intercept_request` in the
      same baseline approval family.
- [ ] The plan rejects effectively unbounded scope declarations.
- [ ] The plan requires redaction reuse for any framework-visible
      intercepted-request emission without overcommitting to a full
      audit schema now.
- [ ] The plan records that interception-capable packs need explicit
      promotion review rather than silent autonomous promotion.
- [ ] The plan records the `eval` escape hatch as a residual gap.
- [ ] The plan leaves implementation-only mechanics for the follow-on
      issue instead of relitigating the boundary there.

## Done Means

Planning is done when the framework has one approved trust contract for
request mutation and the later interception implementation issue can
execute against that contract without reopening the main approval
boundary debate.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning after
  interception-class ops were deferred in Fork D.
- Rewritten through planning synthesis after reviewing both consultant
  positions and both rebuttal rounds. Merged result keeps the shared
  high-trust boundary, explicit manifest intent, bounded scope, strong
  first-run approval, redaction reuse for emitted request data, and
  explicit promotion review; it defers exact re-arm mechanics, exact
  scope grammar, audit-event schema, promotion templates, and exact
  rollout ordering to the implementation brief.

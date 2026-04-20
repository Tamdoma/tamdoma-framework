# Formalise Override Cleanup Registry Planning Brief

## User Intent Snapshot

- Requested change: Refactor the per-daemon override-cleanup
  mechanism in `.claude/browser-core/scripts/cdp-core.mjs` into a
  generalised registry, then ship the stateful and
  subscription-class canonical ops deferred from issue 07 against
  that registry.
- Decision outcome sought: agree the lifecycle contract for
  registering, draining, and error-handling per-tab cleanup work so
  future browser overrides do not each invent their own teardown
  path.
- Why this matters now: issue 07 deliberately shipped only
  stateless ops and left `shutdown()` plus
  `clearGeolocationOverride()` untouched. The next canonical-op
  tranche is blocked until cleanup has one durable seam.
- Constraints and exclusions: do not ship `auth_basic`,
  `inject_script`, `inject_css`, `intercept_request`, or
  `block_request` here. Do not couple `get_console_logs`
  subscription lifecycle to the override registry without explicit
  design approval. Do not broaden into unrelated daemon-architecture
  refactors.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.

## Scope

- Design the cleanup-registry contract inside `runDaemon()`.
- Decide how override setters register cleanup work and how daemon
  shutdown drains it.
- Decide which deferred stateful and subscription-class ops should
  ship once the registry exists.
- Record verification expectations for teardown correctness.

## Non-Goals

- Do not revisit the seven stateless ops from
  `ISSUES/D-merge-07-expand-canonical-ops/implementation/plan.md`.
- Do not decide the credential surface for `auth_basic`.
- Do not decide the approval boundary for request interception.
- Do not silently fold `get_console_logs` buffer design into the
  registry without a separate decision.

## Findings

- `ISSUES/D-merge-07-expand-canonical-ops/implementation/plan.md`
  explicitly deferred override-class and subscription-class ops to a
  follow-up once cleanup was formalised.
- `.claude/browser-core/scripts/cdp-core.mjs` currently has one
  cleanup precedent only: `clearGeolocationOverride()` and the
  inline `shutdown()` call path around lines 799-817.
- That single precedent is enough for `set_geolocation`, but it does
  not scale cleanly to multiple overrides with different teardown
  calls and failure modes.
- The likely secondary op set for this issue is:
  `set_viewport`, `emulate_device`, `set_user_agent`,
  `set_cookie`, `clear_cookies`, `get_console_logs`,
  `get_performance_metrics`, and `get_accessibility_audit`.

## Deliverables

- A planning decision for a general cleanup-registry model in
  `runDaemon()`.
- A scoped op tranche that can ship safely once the registry lands.
- Acceptance criteria for override registration, teardown ordering,
  and failure reporting.
- An implementation brief skeleton for the registry work and its
  first dependent ops.

## Open Questions

- Does `get_console_logs` need a lifecycle model separate from the
  override registry even if both live in the daemon?
- What are the buffer-capacity, eviction-policy, and drain-semantics
  expectations for `get_console_logs`?
- Should cleanup run in registration order or reverse-registration
  order when multiple overrides stack on the same tab?
- What error contract should the daemon expose if one cleanup action
  fails during shutdown?

## Acceptance Criteria

- [ ] One explicit registry model is chosen for per-daemon cleanup.
- [ ] The chosen model explains how override setters register and how
      daemon shutdown drains cleanup work.
- [ ] The issue defines which deferred override and
      subscription-class ops are in-scope after the registry exists.
- [ ] `get_console_logs` lifecycle questions are either resolved or
      explicitly left open, not hand-waved.

## Done Means

Planning is done when the cleanup-registry contract is explicit
enough for implementation, the dependent op tranche is scoped, and
the remaining design risks are named instead of hidden inside
runtime work.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning. Inherits
  the deferral boundary recorded in
  `ISSUES/D-merge-07-expand-canonical-ops/implementation/plan.md`.

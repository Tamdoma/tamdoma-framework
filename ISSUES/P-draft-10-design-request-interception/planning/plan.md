# Design Request Interception Planning Brief

## User Intent Snapshot

- Requested change: design the approval boundary for packs that
  mutate network traffic before shipping `intercept_request` or
  `block_request`.
- Decision outcome sought: an explicit trust and approval model for
  request mutation so interception-class ops are either safely
  bounded or explicitly rejected.
- Why this matters now: issue 07 confirmed that `network` is
  observe-only today, so request interception is a new capability
  family rather than a small extension.
- Constraints and exclusions: do not re-litigate the observe-only
  `network` op. Do not implement interception in this issue. Do not
  blur approval-boundary design with credential-surface design.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.

## Scope

- Define the approval boundary for request mutation in packs.
- Decide what manifest-declared intent, checkpointing, or domain
  allow-lists would be required.
- Record the downstream decision space for `intercept_request` and
  `block_request`.
- Clarify how interception differs from existing observe-only network
  inspection.

## Non-Goals

- Do not change the `network` op.
- Do not ship `intercept_request` or `block_request` in this issue.
- Do not decide credential transport.
- Do not broaden into general browser policy unrelated to request
  mutation.

## Findings

- `ISSUES/D-merge-07-expand-canonical-ops/planning/plan.md`
  records the issue 07 Fork D disposition that deferred
  interception-class ops into a dedicated follow-up.
- `.claude/browser-core/scripts/cdp-core.mjs` currently exposes
  `network` as an observe-only read of
  `performance.getEntriesByType('resource')`, not a mutating network
  hook.
- Request mutation changes trust posture materially: it can alter
  production traffic, third-party calls, and downstream user-visible
  behaviour.
- Any interception design needs a clearer approval boundary than the
  current read-only browser pack contract.

## Deliverables

- A planning decision on the approval boundary for request mutation.
- A list of required safeguards for any future interception-class op.
- Acceptance criteria for downstream interception implementation.
- An implementation brief skeleton only after the boundary is
  approved.

## Open Questions

- Does request mutation require an explicit checkpoint gate on every
  interception-capable pack?
- Should the framework require a domain allow-list before request
  mutation is permitted?
- Must manifests declare interception intent separately from the op
  itself?
- Is `block_request` meaningfully safer than general
  `intercept_request`, or should both inherit the same approval bar?

## Acceptance Criteria

- [ ] One approval-boundary model is selected for request mutation.
- [ ] The issue distinguishes clearly between observe-only network
      inspection and mutating interception.
- [ ] Required safeguards for future interception ops are explicit.
- [ ] Downstream implementation questions for `intercept_request`
      and `block_request` are framed, not deferred vaguely.

## Done Means

Planning is done when the framework has an explicit approval model
for request mutation and future interception ops can be evaluated
against that boundary.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning after
  interception-class ops were deferred in Fork D.

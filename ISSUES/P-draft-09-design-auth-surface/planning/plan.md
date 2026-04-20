# Design Auth Surface Planning Brief

## User Intent Snapshot

- Requested change: decide how the framework handles
  credential-bearing pack inputs before any canonical op that
  consumes credentials ships.
- Decision outcome sought: a durable credential-transport and
  approval model for browser packs so `auth_basic` can be judged on
  a real trust boundary instead of informal convention.
- Why this matters now: issue 07 explicitly deferred `auth_basic`
  because credential handling is broader than an enum addition.
- Constraints and exclusions: do not pick or implement a secret-store
  backend in this issue. Do not ship `auth_basic` until the
  credential surface is approved. Do not broaden into request
  interception or general browser override policy.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.

## Scope

- Define the acceptable sources for credential-bearing values in
  pack invocation.
- Decide whether credentials can travel through existing pack input
  bindings or need a separate mechanism.
- Define the approval and review posture for credential-consuming ops.
- Record the downstream implications for `auth_basic`.

## Non-Goals

- Do not implement `auth_basic` in this issue.
- Do not choose a concrete secret-store product or service.
- Do not redesign general pack inputs that are not credential-bearing.
- Do not decide request interception or network mutation policy.

## Findings

- `ISSUES/D-merge-07-expand-canonical-ops/planning/plan.md`
  records the issue 07 Fork D disposition that deferred `auth_basic`
  into a dedicated follow-up instead of widening issue 07.
- The current pack contract transports caller values through the
  literal `{ input: "<name>" }` binding form documented in
  `.claude/docs/browser-pack-authoring.md` and
  `.claude/skills/_shared/subroutines/invoke/browser-pack.md`.
- That binding form is sufficient for ordinary business inputs, but
  it does not itself define whether secrets may live in manifests,
  overrides, logs, docs, or workspace files.
- Any future credential op needs a threat model that is explicit
  about storage, review, and operator approval.

## Deliverables

- A planning decision on the credential surface for browser packs.
- A documented set of allowed and disallowed credential sources.
- Acceptance criteria for downstream credential-consuming ops.
- An implementation brief skeleton only after the auth surface is
  approved.

## Open Questions

- Should credential-bearing values be allowed through ordinary pack
  inputs at all?
- If not pack inputs, should the framework use workspace-only files,
  environment variables, a dedicated secret store, or some narrower
  hybrid?
- What reviewer evidence is required before a verified pack may
  consume credentials?
- How should logs and pack docs avoid accidental secret exposure?

## Acceptance Criteria

- [ ] One credential-surface model is selected or a clearly-scoped
      shortlist is reduced to a final fork.
- [ ] The issue states whether ordinary pack inputs may carry
      credentials.
- [ ] Logging, review, and approval expectations are explicit.
- [ ] `auth_basic` has a clear downstream path instead of remaining a
      vague future placeholder.

## Done Means

Planning is done when the framework has an explicit credential model
for packs, the allowed transport boundary is clear, and downstream
credential-consuming ops can be judged against that contract.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning after
  `auth_basic` was deferred in Fork D.

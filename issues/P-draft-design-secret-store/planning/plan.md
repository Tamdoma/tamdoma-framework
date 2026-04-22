# Design Secret Store Planning Brief

## User Intent Snapshot

- Requested change: design the follow-on secret-store layer that can
  supersede raw env-var binding once issue 09's credential surface is
  live.
- Decision outcome sought: a backend-agnostic credential-handle model
  that preserves issue 09 compatibility while allowing future ops to
  resolve secrets without embedding credentials in framework files.
- Why this matters now: issue 09 deliberately stopped at the reserved
  `{ secret_env }` contract and left backend choice unresolved.
- Constraints and exclusions: do not implement a backend in this issue;
  do not reopen the issue 09 validator contract unless additive
  compatibility truly fails; do not bundle the first credentialed op
  into this design issue.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse or reshape the issue 09 contract instead
  of creating competing credential lanes.

## Scope

- Decide what secret-store abstraction, if any, the framework should own.
- Define how a future store coexists with or migrates from
  `{ secret_env }`.
- Clarify operator setup, failure surfaces, and portability
  expectations.
- Record downstream implementation criteria without selecting a
  concrete backend prematurely.

## Non-Goals

- Do not implement a secret-store backend.
- Do not implement `auth_basic` or any other credentialed op.
- Do not broaden into screenshot redaction or request interception.
- Do not redesign ordinary pack inputs.

## Deliverables

- A planning decision on the framework-owned secret-store posture.
- A migration story that is additive-compatible with issue 09's
  credential surface.
- Acceptance criteria for the later implementation issue.
- An implementation brief skeleton only after planning approval.

## Open Questions

- Should the framework own a pluggable store contract, or keep
  credentials outside the framework entirely?
- If a store lands later, does it add a new binding form or lower to the
  same pack-level contract shape?
- What setup and failure model is acceptable for workspace operators?
- How does a future store stay portable across local, CI, and hosted
  environments?

## Acceptance Criteria

- [ ] One secret-store direction is selected or explicitly rejected.
- [ ] The chosen direction preserves additive compatibility with issue
      09's reserved `{ secret_env }` contract.
- [ ] Operator setup and failure posture are explicit.
- [ ] Downstream implementation work is scoped clearly enough for an
      implementation brief.

## Done Means

Planning is done when the framework has an explicit answer for the
secret-store question and future credentialed-op work can build on it
without reopening issue 09.

## Addendum Log

- Seeded during issue 09 implementation as the required secret-store
  follow-on.

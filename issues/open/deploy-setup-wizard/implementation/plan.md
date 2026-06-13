# Implementation Brief — deploy-setup-wizard

Seed: `issues/open/deploy-setup-wizard.md`
Phase: `implementation`
Status: Pending planning approval. Do not begin until `planning/plan.md` is synthesized and approved (planning advances `P-synth → I-draft`).

## Inherited Intent Snapshot

- **Requested change**: Implement an automation-first Cloudflare Workers deploy-account setup wizard so a beginner reaches a guarded disposable deploy smoke with the agent doing every safe step and asking narrowly, doc-grounded, only when forced.
- **Execution outcome sought**: A working, tested, registered `dev-cf-workers-setup` skill that inspects/derives/writes/validates/probes account prerequisites, classifies each item by automation boundary, generates a smoke handoff for `dev-cf-workers-deploy`, and halts with exact next actions.
- **Why this implementation matters now**: Account setup is the blocking prerequisite below every future Workers deploy blueprint; until it is a framework workflow, credentialed smoke validation keeps stalling.
- **Constraints and exclusions**: No secrets in tracked files/logs/handoffs/evidence; never ask the operator to paste secrets; never ask for derivable values; no production DNS cutover; no public-DNS/App-access/repo-content mutation without explicit operator approval; private repos supported; one-time account setup must not live in project deploy config.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Reuse `dev-cf-workers-deploy` libraries and the `dev-cf-domain-purchase` operator-readiness pattern rather than forking new Cloudflare/secret infrastructure.
- **Execution trigger**: Begins after `I-ready`, once the implementation plan below is synthesized and execution-approved.

## Implementation Scope

Pending planning approval. Will translate the approved planning decision (skill placement, classifier schema, persisted-state boundary, doc-anchor strategy, smoke guard, library-sharing seam) into ordered execution steps.

## Non-Goals

- Production cutover / `go_live` during setup.
- Mandatory client repo creation or first push.
- A framework secret store.
- Re-implementing Cloudflare REST, env resolution, halt codes, or atomic writes already present in `dev-cf-workers-deploy/scripts/libraries/`.

## Deliverables

Pending planning approval (will mirror `planning/plan.md` Deliverables: skill scaffold, readiness/classifier schema, doc-anchor data, smoke handoff generator, guarded smoke entrypoint, typed halts, tests/fixtures, docs cross-links + reference-index row).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval (carry forward `planning/claude.md` Risks: library-sharing seam, stale seed symptoms, provider UI/permission drift, partial token-scope verification, browser-automation availability, scope sprawl).

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending implementation review.

## Regression Checklist

- [ ] `dev-cf-workers-deploy` behavior and library contracts unchanged.
- [ ] `deploy-accounts.schema.json` shape preserved unless a justified account-scoped field is added.
- [ ] No secret values in any tracked file, log, handoff, or evidence artifact.
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, and `framework:verify` pass.

## Rollout Notes

Pending planning approval (doc-anchor freshness and browser-automation availability are the main runtime-environment dependencies).

## Done Means

A tested, registered `dev-cf-workers-setup` skill lets a beginner reach a guarded disposable deploy smoke with automation-first behavior and narrow doc-grounded asks, with no secret in any tracked file.

## Addendum Log

- Implementation scaffold created during seed import of `issues/open/deploy-setup-wizard.md`. Awaiting planning synthesis/approval before drafting consultant positions.

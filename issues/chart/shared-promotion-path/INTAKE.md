# Intake: shared-promotion-path

## Scope

A targeted edit whose output path names an already-promoted shared deliverable finishes its handoff progression. One destination: the framework repo.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1086
- Operator: door message 2026-12-18 (switch-on)

## Source: Tamdoma/tamdoma-framework#1086

# Targeted edits to a promoted shared deliverable are blocked as non-canonical

Source: Tamdoma/tamdoma-framework#1086
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1086

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

A targeted documentation edit to the already-promoted shared design system completed its deliverable verification, but the handoff progression ended blocked with `shared-promotion-failed: Non-canonical shared deliverable path`. The handoff's output path is `.spec/shared/deliverables/design/design-system/`, and the local deliverable contains a `promoted-to.txt` marker pointing to that shared directory.

## Location

Direct-mode targeted `design-create-design-system` handoff; shared deliverable promotion in `.claude/hooks/infrastructure/shared-promotion.ts` and progression handling in `.claude/hooks/posttool/posttool-core.ts`.

## Reproduction

Run a targeted edit whose primary deliverable is an already-promoted shared directory, with `outputs.deliverable_dir` and `inputs.output_path` set to `.spec/shared/deliverables/design/design-system/`. In handoff `244cef17-6411-4be7-913d-8bec1a8dace8`, the design-system documentation change was recorded as complete in the run log, but post-tool progression returned `shared-promotion-failed: Non-canonical shared deliverable path`. Observed in `.spec/workspaces/website/logs/design/design-create-design-system/2026-12-17-244cef17-6411-4be7-913d-8bec1a8dace8.md`.

## Expected behavior

A targeted edit to an existing promoted shared deliverable can complete its handoff without being rejected as a non-canonical path solely because its output path names the shared location.

## Urgency

The documentation change and verification complete, but the handoff is reported blocked and does not finish progression. Frequency beyond this run: Not provided. Workaround: Not provided.

## Suspected cause

Supported hypothesis: `promoteSharedDeliverableForHandoff` obtains the primary deliverable path and passes it to `deriveSharedDeliverableRoots`; that function accepts paths only under the active workspace's `.spec/workspaces/<workspace>/deliverables/` prefix. The observed handoff instead names `.spec/shared/deliverables/design/design-system/`, so derivation returns `null` and promotion reports `Non-canonical shared deliverable path`, despite the local deliverable's promotion marker pointing to the same shared root.

Whose view: reporter and agent.
Files read: consumer run log `.spec/workspaces/website/logs/design/design-create-design-system/2026-12-17-244cef17-6411-4be7-913d-8bec1a8dace8.md`; consumer handoff `.spec/workspaces/website/orchestrator/handoffs/244cef17-6411-4be7-913d-8bec1a8dace8.json`; consumer promotion record `.spec/shared/deliverables/design/design-system/promotion.yaml` and local marker `.spec/workspaces/website/deliverables/design/design-system/promoted-to.txt`; installed consumer copies `.claude/hooks/infrastructure/shared-promotion.ts` (`deriveSharedDeliverableRoots`, `promoteSharedDeliverableForHandoff`) and `.claude/hooks/posttool/posttool-core.ts` (progression handling), not destination source.
Not inspected or would disprove: upstream framework source/current implementation and whether another supported direct-mode handoff form lets a targeted edit name an already-promoted shared directory without invoking this canonical-local-path check; evidence that the actual progression did not take this path would disprove the suspected mechanism.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `shared-promotion targeted`, limit 8. The only keyword result (#187) is unrelated; no covering report found.

## Source: operator door message 2026-12-18 (switch-on)

Pull the latest issues and chart them. Full autopilot mode. slot b: pi gpt 6.3 astra high effort. When done with each chart, run akrogon next

## Agent findings

pending map

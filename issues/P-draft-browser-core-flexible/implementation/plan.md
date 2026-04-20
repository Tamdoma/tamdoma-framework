# Browser-Core Runtime-Dir Coupling Implementation Brief

## Inherited Intent Snapshot

- Requested change: Inherit from
  `planning/plan.md`. Introduce `BROWSER_CORE_RUNTIME_DIR` as an
  env-var override for the runtime-state directory in
  `.claude/browser-core/scripts/cdp-core.mjs`.
- Execution outcome sought: a minimal, single-source change that
  resolves every runtime artifact under the override path when the
  env var is set and under
  `~/.tamdoma/browser-core/runtime/` when it is not, plus one
  SKILL.md doc line and one unit test.
- Why this implementation matters now: pending planning
  agreement on resolver timing, normalization, and test shape.
  Placeholder until `planning/plan.md` reaches `P-synth`.
- Constraints and exclusions: no default-path change, no installer
  changes, no new env var beyond `BROWSER_CORE_RUNTIME_DIR`, no
  cross-capability generalization, no npm-publish workstream.
- Complexity posture: Prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code
  when safe instead of layering parallel paths.
- Execution trigger: Planning phase must reach `I-ready` before
  this brief is finalized.

## Implementation Scope

Placeholder — will be filled after planning synthesis. Expected to
include:

- Replace the `RUNTIME_DIR` declaration at
  `.claude/browser-core/scripts/cdp-core.mjs:54` with an
  env-aware resolver.
- Append one line to the `Environment knobs` section of
  `.claude/browser-core/SKILL.md`.
- Add one unit test under `.claude/browser-core/tests/unit/`.

## Non-Goals

Placeholder — will inherit non-goals from `planning/plan.md`.

## Deliverables

Placeholder — will be filled after planning synthesis.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue.
Reuse, reshape, or remove existing code when safe instead of
layering parallel paths.

## Risks

Placeholder — will be filled after planning synthesis.

## Ordered Execution Structure

Placeholder — will be filled after planning synthesis.

## Review Addendum

None yet.

## Regression Checklist

Placeholder — will be filled after planning synthesis.

## Rollout Notes

Placeholder — will be filled after planning synthesis.

## Done Means

Implementation is done when the single-source change lands, the
SKILL.md doc line is in place, the unit test passes, and no
existing test regresses.

## Addendum Log

- Skeleton created alongside the planning brief for issue
  `P-draft-browser-core-runtime-dir-coupling`.

# Lesson: bare blueprint names in root state need an active workspace

Date: 2026-09-29
Leaf: inserted-phase-context

## Case

Plan D7b specified a spec-root fixture with no-workspace root `orchestrator/state.md`
(`mode: blueprint`, `blueprint: local-business-website`, no `selected_extension_ids`).
That state cannot resolve: `resolveBlueprint` returns null for a bare package-less
blueprint name when no `workspace:` is active, so `readEffectivePhaseSnapshot`
surfaced `unreadable-blueprint` on the exact fixture shape. The implementation had
to qualify the name to `website/local-business-website` in both state and handoff,
deviating from the criterion's literal wording.

## Evidence

- `resolveBlueprint` (`hooks/infrastructure/blueprint-resolution.ts`) resolves bare
  names only inside the active workspace; `global/<name>` or `<workspace>/<name>`
  qualify explicitly.
- Reproduced on the planned fixture shape: status `unavailable`, reason
  `unreadable-blueprint`, before any phase matching ran.

## Learning

A spec-root fixture that writes root state without `workspace:` must name the
blueprint qualified (`<workspace>/<name>` or `global/<name>`). Bare names resolve
only when root state itself activates a workspace. Fixture authors and plans should
use the qualified form or add `workspace:` plus a workspace state file.

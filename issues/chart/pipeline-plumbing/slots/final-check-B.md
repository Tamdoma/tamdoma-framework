# Final check defects

Checked tagged corrections against HEAD `708d934771de4c3ecf67003891ab6d65d2d59f6d`, 2026-10-28.

## F1 · context-page-cut/design.md:23

The correction says no recorded context-delivery fixtures exist. HEAD contains committed recordings and a dedicated replay suite. Some other delivery tests generate pages, but that does not describe all delivery coverage.

Evidence: `.claude/hooks/tests/context-delivery-recordings.test.ts`, `loadIndex` and its per-recording replay tests; `.claude/hooks/tests/fixtures/context-delivery/recordings/recordings.json`; `.claude/hooks/tests/context-delivery.test.ts`, `recordedPromptEntry`. Inspected 2026-10-28.

Exact replacement:

> - Committed host-delivery recordings exist under `.claude/hooks/tests/fixtures/context-delivery/recordings/` and are replayed through the unchanged delivery checker. Keep those artifacts unchanged. Other coverage generates pages through the real `paginate`; use that coverage for the new cutter behavior. Changing the cutter does not require rewriting historical delivered transcripts.

## F2 · blueprint-identity-progression/design.md:29

The added resolution-order description omits the reserved-global-name branch, which runs before active-workspace lookup. This is a factual correction only. The existing helper remains the chosen identity rule.

Evidence: `.claude/hooks/infrastructure/blueprint-resolution.ts`, `resolveBlueprint`, which handles `isReservedGlobalBlueprint(reference.blueprintName)` before consulting `activeWorkspace`. Inspected 2026-10-28.

Exact replacement for the final two sentences:

> Qualified package/name refs resolve that package directly. Reserved global blueprint names resolve in the global package before workspace lookup. Other bare names resolve in the active workspace, then the global package, then a unique cross-package match; cross-package lookup requires an active workspace. Reuse the existing helper with the caller's or fixture's established workspace.

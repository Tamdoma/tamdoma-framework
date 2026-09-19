# Entry points

## Question
Q6 · Do the four helper skills disappear completely, with the divergence check exposed as a flag on the one skill?

### Carries
- Lock: one public skill.
- Enumerations that must move in the same leaf: package.json:57-62,88; contracts-verify.ts:259-267; engine.test.ts:124; scan-skill-shape.test.ts:466-480; write-lane-reachability.test.ts:451-464; orchestrator.md:128; commands.md, getting-started.md, llm-context.md, architecture.md (lesson 2026-09-13 satellite-skill-enumeration-drift).

## Findings
- (A) Nothing programmatic invokes the helper skills as skills. `/admin-pre-update-check` with no arguments lists local divergence and reports NOT_DETERMINED (SKILL.md:20-24); that is the only standalone use worth keeping, as `admin-factory-update --check`.
- (B P2) Keep verification of an existing `tamdomasource` fetch URL against the canonical identity; report a mismatch rather than fetching an arbitrary remote under a trusted name. (B P3) Unrelated histories stay NOT_DETERMINED (run-risk-scan.ts:270-278); onboarding is not added here.
- (B) `run-producer-gate.ts:93-105` is a package.json test script (`test:schema-version-bumps`) checking local main versus HEAD; it stays as a script under the one skill with its caller updated.
- (both) No disagreement.

## Taken
2026-09-18 operator: `6a`. All four helper skill folders deleted; divergence check exposed as `admin-factory-update --check`; producer gate stays a package script under the one skill. Foreclosed: keeping any helper as a skill.

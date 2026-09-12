# Report 1: contract core (D1–D6 validator half)

## Changed files and reasons

- `.claude/hooks/types/contracts.ts` — dropped `subroutines`, `libraries`, `outputs.deliverable_path`, `outputs.ownership` from `HandoffObject` (criterion 1).
- `.claude/hooks/types/index.ts` — dropped `subroutines` from `ParsedHandoff`; `HandoffOutputs` now only `log_path` + `deliverable_dir` (criterion 1).
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase.route?: string` replaces `subroutines`; `normalizePhase` parses `route` via `optionalString` (criterion 2).
- `.claude/schemas/blueprint.schema.yaml` — phase `subroutines` item field replaced by `route` (string, optional); stale `subroutines:` mention in `browser_packs` description updated (criterion 2).
- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo.routes: Record<string, string[]> | null` parsed from `routes:` frontmatter (cleaner than re-reading frontmatter in the resolver, per brief option).
- `.claude/hooks/infrastructure/subroutine-registry.ts` — added `resolveRouteEntries(skillName, phase | null) -> { route, entries }` (route = `phase?.route ?? 'default'`, entries = `skill.routes[route] ?? []`); deleted `getCanonicalSubroutines`, `loadSubroutineHandoffOutputMode`, `CanonicalSubroutines`, `SubroutineHandoffOutputModeResult` (criterion 3). All other exports kept.
- `.claude/hooks/validation/validate-handoff-schema.ts` — full rewrite per criterion 4:
  - Envelope rejects `subroutines`/`libraries`/`outputs.deliverable_path` with `handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`.
  - `resolveBlueprintPhase` (was `validateBlueprintContinuity`): name-first -> `phase-not-in-blueprint`; skill filter -> `skill-not-allowed-in-phase`; carried scope mismatch -> `phase-scope-mismatch`; omitted scope with multiple same-name+skill phases -> `phase-scope-mismatch` listing candidate scopes; unique match derives.
  - `phase-route-unknown` when resolved route name is absent from the skill's `routes:` map, listing declared names; skipped when the skill has no `routes:` map (skill defect, not handoff defect).
  - Deleted `phase-subroutines-not-carried`, `handoff-subroutines-without-phase-controller`, length/order mirror checks, `validateSubroutineEntries`, `SUBROUTINE_ID_PATTERN`, `validateSubroutineOutputModes`, `hasCatalogFreeLogSkillPosture`, all `deliverable_path` branches, `outputs.ownership` validation, and the `cross-entry-ownership-conflict` check (it called `resolveEffectiveOwnership`, which reads the deleted `handoff.subroutines`; brief-2 rewires shared-promotion and owns that surface).
  - Parity: `deliverable_dir` accepted only when every resolved `outputs_written` candidate equals or resolves inside it; error renamed to `output-parity-mismatch` naming uncovered candidates.
  - `validateHandoffOutputs`: `log_path` always required; `deliverable_dir` required unless `getSkillByName(h.skill).outputType === 'log'`; `work.items` still requires `deliverable_dir`.
  - `resolveEffectiveInputManifest(handoff, entries)` now takes route-resolved entries (required param); `resolveInPhaseInputProvenance` takes route entries, covers directory-declared `outputs_written` (directory covers inputs inside it), and adds the `deliverable_dir` forward-path branch (security-only, no existsSync) via `provenance.deliverableDir`.
  - Export list: `resolveRouteEntries` replaces `getCanonicalSubroutines`.
- `.claude/hooks/tests/harness/fixtures/` — 6 JSON fixtures dropped `deliverable_path` (posttool-agent-baseline, posttool-agent-contract-halt-rearm, posttool-agent-contract-pending-log, pretool-agent-baseline, pretool-agent-contract-block-no-emit, pretool-agent-contract-subagent-bypass). No fixture carried `subroutines` or `libraries`. `test-verify` is `output-type: log`, so `log_path`-only outputs stay valid (criterion 5).

## Tests run

- Direct `validateHandoffSchema` calls (bun, injected `resolveEffectivePhases` context):
  - valid blueprint handoff -> `valid=true`
  - `subroutines` carried -> `handoff-subroutines-removed`
  - `libraries` carried -> `handoff-libraries-removed`
  - `outputs.deliverable_path` carried -> `handoff-deliverable-path-removed`
  - unknown phase -> `phase-not-in-blueprint`
  - `phase.skill !== h.skill` -> `skill-not-allowed-in-phase`
  - carried scope `wrong` vs `brand` -> `phase-scope-mismatch`
  - omitted scope, two same-name phases -> `phase-scope-mismatch` listing scopes `a, b`
  - omitted scope, unique match -> valid (derived)
  - phase `route: bogus` -> `phase-route-unknown` listing `default, satellite, targeted`
  - phase `route: satellite` -> valid
  - `deliverable_dir` not covering `[output_path]`-resolved candidate -> `output-parity-mismatch` naming `finalize/brand-tokens`
  - direct mode, `test-verify` (log) with only `log_path` -> valid
  - direct mode, `design-create-design-system` (artifact) without `deliverable_dir` -> `Missing outputs.deliverable_dir`
  - skill without `routes:` map (`admin-activate-partner`) -> route check skipped, valid
- `parseBlueprintPhases` on a temp blueprint with `route: satellite` -> `ParsedPhase.route === 'satellite'`, no `subroutines` field.
- `resolveRouteEntries('design-create-design-system', {route:'satellite'})` -> `['finalize/satellite-tokens']`; `('test-verify', null)` -> `default` + 4 entries; unknown skill -> `{route:'default', entries:[]}`.
- `tsc --noEmit -p tsconfig.hooks.json` — my files clean; remaining errors all in brief-2-owned files importing the deleted `getCanonicalSubroutines` (context-embed, library-injection, manifest-enforcement, parallel-execution, phase-sequence, shared-promotion, handoff-resolver, posttool-skill, declared-output-window, validate-parallel-execution, validate-phase-sequence). Expected red per brief.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run contracts:verify` -> `contracts: ok` (pre-existing outputs_written warnings only).
- `bun run hooks:parity` -> 8 passed, 26 failed. Cause verified: hooks crash with `Export named 'getCanonicalSubroutines' not found` — brief-2-owned consumers still import the deleted export. Not a defect in this brief's files; parity goes green after brief-2.

## Known limitations

- `extension-registry.ts` `ExtensionPhase`/`coercePhase` still declares/parses `subroutines` and does not carry `route` — extension-contributed phases lose `route` through `coercePhase`. Not in this brief's file list; flagged for B.
- `resolveEffectiveInputManifest` merges the skill manifest as fallback per entry, so entries without their own `inputs:` duplicate skill-level required keys (pre-existing behavior, now always-on since route entries always resolve).
- `pretool-agent`/`posttool-agent` fixtures updated here still fail parity until brief-2 rewires the hooks.

## Unverified criteria

- None. Criteria 1–5 verified by direct calls above.

# Position

The brief's direction is right and the codebase already has every primitive the check needs; the only real design question is which manifest surface carries the artifact-root class. My position: carry it as a new sub-classifier field on `ManifestEntry` (`format: workspace-artifact-root`) layered on top of `type: path`, not as a new entry in `MANIFEST_INPUT_TYPES` and not by overloading `source:`.

Grounded observations that shape this position:

- The validator dispatches value validation by `type` through `MANIFEST_VALUE_VALIDATORS`, and several behaviors key off `entry.type === 'path'` — notably verified-inputs enforcement in `requiresVerification` (`.claude/hooks/validation/validate-handoff-schema.ts:803`). A new type value would fork every one of those checks; a sub-classifier keeps all existing `type: path` behavior reachable and makes the descent check additive (`.claude/hooks/validation/validate-handoff-schema.ts:767`).
- The codebase already layers an orthogonal classifier on manifest entries without changing `type`: `source: deliverable`, validated by its own closed-set structure check `validateManifestEntrySource` (`.claude/hooks/validation/validate-handoff-schema.ts:381`). The new field follows that exact registration pattern with its own `validateManifestEntryFormat` twin.
- Structure validation does not reject unknown entry fields, so the field lands additively without breaking any existing manifest, but it must get a closed-set validator so a typo like `format: workspace-artifact` fails loudly instead of silently unclassing the entry (`.claude/hooks/validation/validate-handoff-schema.ts:388`).
- The enforcement point is the **inputs lane only**. The `outputs.*` lane is already fail-closed to `.spec/`, `.temp/`, and workspace-spec prefixes by `validateOutputPathPolicy` (`.claude/hooks/infrastructure/path-security.ts:63`), so a real-artifact root physically cannot ride in `outputs.log_path`/`deliverable_path`/`deliverable_dir` today (`.claude/hooks/validation/validate-handoff-schema.ts:1267`). The seed failure's `output_path` was a handoff **input**. The brief's "both lanes" wording should be narrowed to match this reality.
- The sentinel primitive already exists and is already imported by the validator: `activeWorkspace()` parses `workspace:` from `/.spec/orchestrator/state.md` frontmatter (`.claude/hooks/infrastructure/paths.ts:258`). No new configuration is needed, exactly as the brief demands.
- Descent comparison should reuse `normalizeRepoRelativePath` (`.claude/hooks/infrastructure/path-security.ts:8`) and compare path segments (`p === ws || p.startsWith(ws + '/')`), never raw string prefixes, so `websites/evil` cannot pass as a descendant of `website`.

# Recommended Direction

1. **Contracts**: add `format?: 'workspace-artifact-root'` to `ManifestEntry` in `.claude/hooks/types/contracts.ts:5`, typed as a closed union (single member today), plus an exported constant mirroring the `MANIFEST_INPUT_TYPES` pattern (`.claude/hooks/types/contracts.ts:1`).
2. **Structure validation**: add `validateManifestEntryFormat` beside `validateManifestEntrySource` in the `validateManifestEntry` chain: `format` is only legal on `type: path` entries and only with the value `workspace-artifact-root` (`.claude/hooks/validation/validate-handoff-schema.ts:388`).
3. **Value validation**: in `validatePathInput`, branch on the classifier before the existence check (`.claude/hooks/validation/validate-handoff-schema.ts:699`):
   - run `validatePathSecurity` unchanged;
   - resolve `activeWorkspace()`; null/empty → error naming the operator-locked no-workspace rule; `global` → error citing the no-physical-`/global/` prohibition (`.claude/workflow/orchestrator/workspace-activation.md`, Lazy Materialization);
   - normalize and require segment-equal-or-descendant of `<workspace>/`; failure diagnostic names the expected canonical folder and the offending path;
   - skip the `fs.existsSync` requirement entirely for classed entries (operator-locked).
4. **Sweep**: enumerate candidate skills from the registry's manifest surface (`bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>`, `.claude/workflow/orchestrator/input-manifest.md`, CLI Access) rather than grepping prose; mark only entries that designate scaffold targets or build output roots. The planning synthesis should pin the exact skill/entry list so implementation is mechanical.
5. **Docs**: extend the Type Reference and add one example in `.claude/workflow/orchestrator/input-manifest.md`; extend the shared-vocabulary contract test so the new field is covered (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` per its index row).
6. **Fixtures**: regression cases exactly as the brief's Workstream 4 lists, including the seed reproduction (invented sibling folder rejected) and the segment-boundary case (`websites/x` rejected when workspace is `website`).

# Risks

- **Silent unclassing** (highest): if the sweep misses a skill's artifact-root entry, that skill keeps the bypass lane. Mitigation: the sweep enumerates from the registry, and the synthesis pins the list as a named checklist; acceptance already requires full-sweep coverage.
- **Prefix-match bug**: naive `startsWith` descent lets `websites/` pass for `website`. Mitigation: segment comparison plus a dedicated fixture.
- **Sentinel cache staleness**: `activeWorkspace()` memoizes (`cachedWorkspace`, `.claude/hooks/infrastructure/paths.ts:259`); a workspace switch inside one hook process would validate against the old workspace. In practice each hook invocation is a fresh process, so this is theoretical; note it, don't engineer around it.
- **Typo'd classifier**: `format: workspac-artifact-root` must be a structure error, not a silently generic path. Covered by the closed-set structure validator.
- **Over-marking**: classing a `.spec` deliverable input would suddenly demand workspace descent and break a working skill. Mitigation: sweep review item plus the brief's preservation fixture that `.spec` inputs stay unaffected.

# Simpler Alternative

Skip the manifest schema entirely: hard-code a validator rule that any input key named `output_path`/`scaffold_path` must descend from the active workspace. Rejected — it invents a key-name convention with no schema truth, misses differently-named entries, and violates the brief's "one new path class at the existing choke point" intent; the manifest is the codebase's established place for input semantics (`.claude/workflow/orchestrator/input-manifest.md`, Overview).

# Checklist

- [ ] `contracts.ts`: `format` union field + exported constant; typecheck green.
- [ ] `validateManifestEntryFormat` structure check (path-only, closed value set).
- [ ] `validatePathInput` classed branch: security → sentinel resolution (fail closed on null and `global`) → segment descent → no existence check.
- [ ] Diagnostics name the expected `<workspace>/` folder, the offending path, and the sentinel source.
- [ ] Registry-driven sweep list pinned in synthesis; every listed entry marked.
- [ ] `input-manifest.md` Type Reference + example updated; vocabulary test extended.
- [ ] Fixtures: seed reproduction, subpath pass, non-existent subpath pass, `websites/` boundary reject, no-workspace reject, `global` reject, `.spec` inputs unaffected.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Rebuttal Addendum

Codex's independent position and mine share the same architecture — an orthogonal closed-set sub-classifier on `ManifestEntry`, legal only on `type: path`, validated by its own structure check, enforcing sentinel-derived segment descent with no existence check, inputs-lane only. The positions differ on the field name and on three live-code findings Codex surfaced that I verified this pass. Verdicts:

**Concede the field name: `path_class` over `format`.** Codex is right that `ProducesEntry.format` already carries a different meaning — produced-artifact format — so reusing `format` on `ManifestEntry` for placement semantics would create a vocabulary collision inside one contracts file (`.claude/hooks/types/contracts.ts:41`). My choice of `format` inherited the seed's illustrative naming, which the brief already flags as non-existing vocabulary. `path_class?: 'workspace-artifact-root'` states the semantics plainly and collides with nothing. Everything else in my carrier argument (not a new `MANIFEST_INPUT_TYPES` entry, not a `source:` overload) is unchanged and Codex argues it identically.

**Concede, verified: subroutine manifest shadowing defeats parent-only marking.** `resolveEffectiveInputManifest` returns the first selected subroutine's manifest *instead of* the parent skill manifest (`subroutineManifest || getSkillInputs`, `.claude/hooks/validation/validate-handoff-schema.ts:1072`). My sweep item covered parent manifests only; a marked `dev-build-astro/SKILL.md` would leave its phase dispatches unprotected. The sweep must mark every effective subroutine manifest that redeclares a classed key. This is the most important correction to my position.

**Concede, verified: the stale `output_path: "."` prescriptions must be repaired in this issue.** The live runbook prescribes `output_path: .` for single-project blueprints (`.claude/workflow/orchestrator/input-resolution.md:298`), as do two dev-build-astro subroutines (`.claude/skills/dev-build-astro/subroutines/phases/environment-check.md:56`, `.../whole-skill-default.md:144`). Strict day-one descent enforcement rejects `.`, so shipping the validator without rewriting these instructions breaks every conforming single-project build immediately. One addition Codex did not list: three hook-test fixtures also pass `output_path: '.'` (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:1138`, `.claude/hooks/tests/test-handoff-resolver.ts:594` and `:764`) and must be updated in the same commit or `hooks:verify` fails.

**Concede, verified: provided optional classed entries need an explicit pass.** `manifestInputsToValidate` validates only required entries, active variants, and provided optional integers (`.claude/hooks/validation/validate-handoff-schema.ts:685`); a provided optional `type: path` value is never value-validated today. My classed branch inside `validatePathInput` alone would therefore miss optional classed entries. The enforcement must extend coverage to provided optional classed entries, as Codex's step 3 specifies.

**Push back, mildly: treat Codex's ten-entry candidate list as inventory, not as the pinned sweep.** The list (dev-build-astro, dev-create-pitch, design-bootstrap-image-slots, design-pick-from-pool, write-satellite-content, dev-anonymize-dom, dev-cf-pages-deploy variants, dev-cf-workers-deploy variants) is a strong grounded starting point, but the synthesis should still pin the final list by enumerating the registry (`skill-registry.ts manifest <skill>`) plus effective subroutine manifests, then classifying each entry semantically — exactly because Codex's own over-marking risk shows key names like `output_path` also carry `.spec` deliverables (`.claude/skills/arch-create-ia/SKILL.md` per Codex's citation). Adopting a prose list as final would repeat the silent-unclassing risk from the other direction.

**Converged, no fork:** inputs-lane-only narrowing (both positions independently recommend narrowing the brief's "both lanes" wording); the segment-descent predicate (`=== || startsWith(ws + '/')`); fail-closed no-workspace and `global` diagnostics; fixture-side `activeWorkspace()` cache reset as the practical face of the memoization risk I called theoretical.

Net for synthesis: adopt the shared architecture under Codex's `path_class` name, fold in the three verified corrections (subroutine-manifest marking, `"."` instruction and fixture repair, optional-entry coverage), and pin the sweep list from the registry rather than from either consultant's prose. No fork remains that needs an operator call.

Round 2, responding to Codex's rebuttal (operator-requested deeper debate). Codex's rebuttal and my round 1 converged independently on every disputed point — `path_class` naming, inputs-lane narrowing, optional coverage, `"."` guidance repair, and subroutine-manifest propagation — so round 2 resolves only the two open implementation-shape questions Codex's rebuttal left as either/or:

- **Optional-coverage mechanism: extend the selection, don't add a second pass.** Codex's rebuttal offers either extending `manifestInputsToValidate` or running a dedicated class pass over `activeManifestEntries`. Prefer the former: add provided optional classed paths to the returned selection exactly the way provided optional integers are already added (`.claude/hooks/validation/validate-handoff-schema.ts:685`). This reuses the existing dispatch through `MANIFEST_VALUE_VALIDATORS`, keeps one value-validation path, and avoids double-validating required classed entries in two passes. Missing-input errors stay scoped to required and active-variant entries, which the selection shape already guarantees. One precision for the plan: provided optional classed paths are not wholly unguarded today — the verified-inputs pass enforces their presence in `verified_inputs` when provided (`enforceEntry`, `.claude/hooks/validation/validate-handoff-schema.ts:900`) — but they never reach `validatePathInput`, so the descent check would be silently skipped without this extension. Codex's core claim is confirmed.
- **Sweep list: no remaining disagreement, one merge rule.** Codex's rebuttal asks synthesis to carry its concrete candidate list forward; my round 1 asked for registry-derived pinning. These compose: adopt Codex's list as the starting inventory, verify each candidate against `skill-registry.ts manifest` output plus its effective subroutine manifests, and let the registry enumeration — not either consultant's prose — be the completeness authority. A candidate that fails semantic verification is dropped with a note; a registry entry missing from the list is added. That satisfies both the operator-locked full sweep and Codex's over-marking risk.

Codex's closing "no user decision is needed" is correct. Both consultant files now agree on architecture, name, lanes, coverage, migration, and sweep method; synthesis can finalize `## Decision` without an operator fork.

## Addendum Log

- 2026-07-21: Independent planning position written against the grill-sharpened brief; outputs-lane narrowing finding recorded for synthesis.
- 2026-07-21: Rebuttal round 1 written against Codex's independent position; three Codex findings verified live and conceded, field name conceded to `path_class`, sweep-list pinning pushed back to registry enumeration.
- 2026-07-21: Rebuttal round 2 (operator-requested) against Codex's rebuttal; optional-coverage mechanism resolved to selection extension, sweep-list merge rule stated, convergence confirmed with no operator fork.

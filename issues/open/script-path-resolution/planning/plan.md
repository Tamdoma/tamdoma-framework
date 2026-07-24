# Planning Brief

Seed: `issues/open/script-path-resolution.md`

## User Intent Snapshot

- Requested change: Give framework scripts (skill scripts and shared-library scripts) the same canonical resolution of leading-slash repo-relative handoff path fields (`/.spec/...`) that the hook layer already has, by sharing one implementation.
- Outcome sought: A handoff path field in canonical `/.spec/...` form resolves to `<repo-root>/.spec/...` in every consumer on every platform; no script re-derives path semantics locally.
- Why this matters now: On a Windows host, the shared image-slot coverage library fed canonical handoff paths to bare `node:path.resolve()`, which treated the leading slash as drive-root-absolute (`D:\.spec\...`). The runner halted and a deterministic verification gate degraded into manual checking.
- Constraints and exclusions: The handoff path convention stays as-is (leading slash = repo-relative). Hook-side enforcement behavior stays as-is; hooks merely share the implementation. The render-verification phase that surfaced the failure is out of scope.
- Decision trigger: Planning is decided when the primitive's home, the sweep breadth, the bare-relative-path semantics, and the enforcement mechanism are settled and both consultants have converged through synthesis.

## Observed Symptom

The shared image-slot coverage library's handoff loader (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`) resolves every handoff path field — `phase_handoff_path`, `previous_phase_handoff_path`, `log_path`, `project_path`, `dist_path`, `component_library_path`, `composition_maps_path`, `render_coverage_report_path`, `image_slots_path` — through bare `node:path.resolve()` (`readCoverageContext` and its helpers `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, `firstPresentPath`). On win32, `resolve('/.spec/...')` yields `<drive>:\.spec\...`, so canonical handoff inputs point at the drive root and the runner fails. The hook layer's `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts`) processes the very same fields correctly.

## Expected Behavior

Canonical leading-slash repo-relative path fields resolve under the detected repo root in every consumer — hooks, skill scripts, shared-library scripts — on POSIX and win32 alike, via one shared resolution implementation.

## Violated Intent / Broken Systemic Contract

The framework's single path vocabulary (leading slash = repo-relative project truth) is enforced canonically only inside hook infrastructure. The contract stops at the hook boundary: there is no script-consumable resolution primitive, no rule requiring scripts to use one, and no cross-platform fixture asserting canonical-form resolution under win32 semantics. Each script that re-derives resolution ad hoc can silently substitute platform-native semantics.

## Scope

- Extract the canonical repo-path resolution core (leading-slash normalization plus repo-root detection) into a new shared library under `.claude/skills/_shared/libraries/`, the established home for multi-consumer script code; `.claude/hooks/infrastructure/paths.ts` re-exports/delegates so hook-observed behavior is unchanged. Scripts never import from hook internals (operator-locked).
- Route the image-slot coverage library's handoff loader through the shared primitive as the first consumer.
- Sweep breadth (operator-locked): all scripts under `.claude/skills/_shared/libraries/` that resolve handoff path fields. Individual skills' own `scripts/` surfaces are covered by the documented rule; hits found there spawn a follow-up issue rather than expanding this one.
- Migrated scripts adopt full canonical parity (operator-locked): bare relative path fields resolve under the repo root exactly as `resolveRepoPathField` already treats them in hooks, not against the process working directory.
- Add a platform-semantics fixture: canonical `/.spec/...` input resolves under the detected repo root under both POSIX and win32 semantics (`path.posix`/`path.win32`), failing against pre-fix bare-`resolve()` behavior.
- Record the rule in the skill-shape/script contract: handoff path fields are resolved only through the canonical primitive. Enforcement is the documented rule plus a one-time implementation sweep (operator-locked); no recurring lint gate is built.

## Non-Goals

- No change to the handoff path convention itself.
- No change to hook-side enforcement behavior or semantics.
- No rework of the render-verification phase that surfaced the failure.

## Deliverables

- A shared, script-consumable path-resolution primitive (home to be settled in Decision Framing).
- The image-slot coverage handoff loader migrated to the primitive.
- Sweep results and migrations for in-scope script surfaces.
- Platform-semantics fixtures for the primitive, wired into the framework verification lane.
- A documented rule in the skill-shape/script contract.

## Inputs Reviewed

- `issues/open/script-path-resolution.md` (imported seed; lifecycle `seed_path`).
- `.claude/hooks/infrastructure/paths.ts` — canonical resolver (`resolveRepoPathField`, `repoRelativePath`, `detectRepoRoot`, `REPO_ROOT_MARKERS`, `TAMDOMA_TEST_SPEC_ROOT` redirection).
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — the failing loader.
- `.claude/docs/reference-index.md` — Skills and Shared sections (partial read).
- `.claude/workflow/skill-shape-contract.md` — handoff/dispatch contract (targeted read).
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` — lifecycle mechanics.

## Findings

- `resolveRepoPathField` (`paths.ts:139`) passes through Windows drive and UNC paths; for leading-slash inputs it maps the first segment against `REPO_ROOT_MARKERS` (`.spec`, `.claude`, `.temp`) — `.spec` additionally redirects through `specBaseDir()` (honoring `TAMDOMA_TEST_SPEC_ROOT`), other markers resolve under the repo root, and unknown first segments fall back to platform `path.resolve`. Bare relative inputs resolve under the repo root (or the `.spec` redirect).
- `handoff.ts` in the image-slot coverage library applies bare `resolve()` to all nine handoff/producer path fields; several helpers also probe candidates with `existsSync(resolve(candidate))`, so on win32 a canonical `/.spec/...` candidate silently fails the existence probe and falls through candidate chains — misresolution can be silent, not just a hard halt.
- `resolveRepoPathField`'s dependency closure is modest: `normalizePath`, `repoRelativePath`, `detectRepoRoot`/`resolveInRepo`, `specBaseDir` (env override). It does not depend on the hook-only frontmatter/workspace machinery (`activeWorkspace`, `extractFrontmatter`, `emitFrontmatterParseWarning`), so extraction or re-export is feasible without dragging hook logging into scripts.
- Shared script-consumable code already has an established home and precedent: `.claude/skills/_shared/libraries/` hosts multi-consumer TypeScript libraries (`annotation-fingerprint/index.ts`, `meta-slice/`, `atomic-write/`, `secret-env/`), per `.claude/docs/reference-index.md` (Shared section).
- Hooks are TypeScript run by Bun with their own verification lane (`hooks:typecheck`, `hooks:verify` per `CLAUDE.md`); import direction between `.claude/hooks/` and `.claude/skills/_shared/` is a real design fork.
- `paths.ts` caches repo root in module state; the primitive's API shape (cached module state vs pure functions) is an implementation-phase concern but the contract must preserve hook behavior unchanged.

## Decision Framing

All four planning forks were resolved by the operator during the grill pass and are settled; consultants must not re-open them:

1. Primitive home and import direction — settled: new shared library under `.claude/skills/_shared/libraries/`; hooks' `paths.ts` re-exports/delegates; scripts never import hook internals.
2. Sweep breadth — settled: all `.claude/skills/_shared/libraries/` scripts resolving handoff path fields; skill-local `scripts/` surfaces are rule-covered only, with any found hits deferred to a follow-up issue.
3. Bare relative path field semantics — settled: full canonical parity (repo-root-relative, matching `resolveRepoPathField`), replacing cwd-relative resolution in migrated scripts.
4. Enforcement — settled: documented contract rule plus one-time sweep; no recurring lint gate.

Remaining open questions for consultants are execution-shaping, not fork-level: the extracted library's name and file layout, its API surface (exact re-export set), how the hook delegation is verified byte-behavior-identical, and the fixture harness shape.

## Detailed Checklist

- [ ] Create the shared primitive library under `.claude/skills/_shared/libraries/` by extracting `resolveRepoPathField` and its dependency closure (`normalizePath`, `repoRelativePath`, repo-root detection, `specBaseDir` env redirection) without changing hook-observed behavior.
- [ ] Rewire `.claude/hooks/infrastructure/paths.ts` to re-export/delegate to the shared library; `hooks:typecheck` and `hooks:verify` stay clean.
- [ ] Migrate `image-slot-coverage/scripts/lib/handoff.ts` (all nine path fields plus candidate probes) to the primitive with full canonical parity, including repo-root-relative bare-relative semantics.
- [ ] Sweep all `.claude/skills/_shared/libraries/` scripts for direct `node:path` resolution of handoff path fields; migrate hits and record every migrated call site. Log any skill-local `scripts/` hits observed in passing as follow-up-issue candidates without migrating them here.
- [ ] Add platform-semantics fixtures (`path.posix`/`path.win32`) proving canonical `/.spec/...` resolves under the repo root; prove the fixture fails against bare `resolve()`.
- [ ] Wire fixtures into the framework verification lane following the existing `test/run-fixtures.ts` + `framework:verify` pattern.
- [ ] Record the resolution rule in the skill-shape/script contract surface.
- [ ] Regression: hook consumers of `paths.ts` behave byte-identically (existing hook tests pass; `hooks:typecheck` and `hooks:verify` clean).
- [ ] Regression: image-slot coverage runner completes against a canonical-form handoff on win32 semantics.

## Acceptance Criteria

- One shared resolution primitive is importable from both hook code and skill/library scripts, and both consume it.
- The image-slot coverage runner completes on a Windows host against a handoff using canonical `/.spec/...` inputs.
- A fixture proves canonical-form paths resolve under the repo root under win32 semantics and fails against pre-fix bare-`resolve()` behavior.
- A sweep finds no remaining direct `node:path` resolution of handoff path fields in `.claude/skills/_shared/libraries/` scripts.
- Hook behavior is unchanged after the delegation rewire: existing hook verification lanes (`hooks:typecheck`, `hooks:verify`) pass without modification to their expectations.

## Constraints And Exclusions

- Leading-slash repo-relative form stays canonical; the convention does not change.
- Hooks keep their current semantics and merely share the implementation.
- Out of scope: the render-verification phase whose manual workaround already completed.

## Done Means

Any script or hook that receives a canonical `/.spec/...` handoff path field resolves it under the repo root on every platform through one shared implementation, with a fixture standing guard.

## Grounding Anchors

- `.claude/hooks/infrastructure/paths.ts` - live canonical resolver; `resolveRepoPathField` contract confirmed.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` - live failing loader; bare `resolve()` on handoff fields confirmed.
- `.claude/docs/reference-index.md` - vocabulary and placement truth for shared libraries (Skills/Shared sections, partial read).
- `.claude/workflow/skill-shape-contract.md` - handoff contract surface where the resolution rule would be recorded (targeted read).
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md` - dispatch surface for the shared library (existence confirmed via reference index row).
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` - lifecycle grounding surfaces.

## Doc/Code Tensions

- Confirmed (seed claim re-verified live): `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts`) treats normalized leading-slash paths as repo-relative via `REPO_ROOT_MARKERS`, while `readCoverageContext` (`handoff.ts`) treats the same strings as platform-absolute via bare `node:path.resolve` — diverged readings of one path vocabulary.
- Refinement beyond the seed: the hook resolver's leading-slash handling is marker-gated — a leading-slash path whose first segment is not in `REPO_ROOT_MARKERS` falls back to platform `path.resolve`. "Leading slash = repo-relative" is therefore only exactly true for `.spec`/`.claude`/`.temp` roots; the shared primitive inherits this nuance and the brief's vocabulary should say "canonical marker-rooted leading-slash paths".
- All five seed grounding anchors re-resolved to existing live surfaces; none dangling.

## Addendum Log

- 2026-07-24: Issue imported from portable seed `issues/open/script-path-resolution.md`; planning brief seeded; grill pass requested by operator.
- 2026-07-24: Grill round 1 resolved four forks (primitive home, sweep breadth, bare-relative semantics, enforcement) with operator-locked answers integrated into Scope, Decision Framing, Checklist, and Acceptance Criteria.

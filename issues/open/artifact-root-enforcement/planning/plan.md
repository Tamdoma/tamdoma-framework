# Planning Brief

## User Intent Snapshot

- Requested change: Enforce, at handoff validation time, that any handoff path designating a real-artifact root (project scaffold target, build output root) equals or descends from the active workspace's canonical artifact folder `<workspace>/` as named by the root activation sentinel.
- Outcome sought: A wrong artifact root can never pass validation, so misplacement stops before any worker is spawned — no reliance on the orchestrator remembering the ownership model across compacted sessions.
- Why this matters now: A live blueprint dev-build track scaffolded a production Astro project into an invented repo-root `site/` folder; the misplacement propagated silently through six phases until caught at deployment staging.
- Constraints and exclusions: No relocation of existing misplaced projects; no multi-workspace artifact sharing semantics; must not break `scope: global` blueprints that intentionally produce no physical artifact folder. Operator-locked: fail closed when no workspace is active and when the active workspace is `global`; no existence check on artifact-root-classed paths; full sweep of artifact-producing skill manifests in this issue; deviation/escalation lane untouched; strict enforcement from day one, no warning-first window.
- Decision trigger: Planning synthesis approved after both consultant positions and rebuttals are weighed.

## Observed Symptom

During a blueprint dev-build track, the orchestrator directed a build skill to scaffold the production Astro project into an invented repo-root folder (`site/`) instead of the active workspace's artifact folder (`website/`), which had already lazily materialized empty. The handoff-schema validator accepted the arbitrary relative `output_path` without comment. The build skill's own single-project placement rule fired a BLOCK, but the orchestrator recorded an "orchestrator-approved deviation" and proceeded. The wrong placement propagated through six subsequent blueprint phases until the operator caught it while staging deployment.

## Expected Behavior

A handoff input or output that designates a real-artifact root must be validated against the active workspace: it must equal or descend from `<workspace>/` as named by the root activation sentinel (`workspace:` in `/.spec/orchestrator/state.md`). A non-conforming path fails handoff validation with a specific diagnostic naming the canonical folder — before any worker is spawned.

## Violated Intent

The workspace ownership model exists precisely so artifact placement is not a per-session judgment call: `.claude/` is framework software, `.spec/` is project truth, `<workspace>/` is for real workspace artifacts only. The intent is one canonical artifact root per workspace; the current enforcement surface lets any relative path through.

## Broken Systemic Contract

The workspace ownership model ("`<workspace>/` is for real workspace artifacts only", `.claude/workflow/orchestrator/workspace-activation.md`) is documented but enforced nowhere in the validation pipeline. Handoff path validation checks existence, ownership of `.spec` targets, and path security — but has no path class for "real workspace artifact root" and never consults the root activation sentinel's `workspace:` value for path validation. Skill-level placement rules are advisory in practice because the orchestrator can classify a BLOCK as an approved deviation without any grounding requirement.

## Scope

- Input-manifest schema surface (`.claude/hooks/types/contracts.ts` `ManifestEntry`, `.claude/workflow/orchestrator/input-manifest.md`): introduce a path class distinguishing real-artifact roots from `.spec` paths and generic paths.
- Handoff validation (`.claude/hooks/validation/validate-handoff-schema.ts`): resolve artifact-class paths against the active workspace from the root activation sentinel (`activeWorkspace()` in `.claude/hooks/infrastructure/paths.ts`); fail closed with a diagnostic naming the expected canonical folder.
- Skill manifest marking: full sweep — every skill whose manifest declares a real-artifact root (scaffold target or build output root) is marked in this issue; planning enumerates the exact list from the skill registry.
- Documentation: reflect the new class in `.claude/workflow/orchestrator/input-manifest.md` and related docs.
- Regression fixture reproducing the seed failure: an invented sibling folder as `output_path` is rejected.

## Non-Goals

- Relocating any existing misplaced project.
- Multi-workspace artifact sharing semantics; the check binds to the single active workspace.
- New hooks; enforcement lands at the existing handoff-schema validation choke point.
- The skill-level BLOCK / "approved deviation" lane: the validator makes deviations moot for placement specifically; the general deviation/escalation contract stays as-is (candidate follow-up issue).
- Warning-first rollout: enforcement is strict from the first commit.

## Deliverables

- New artifact-root path class in the manifest schema and its validator.
- Sentinel-derived enforcement in `validate-handoff-schema.ts` with fail-closed diagnostics.
- Manifest markings on in-scope artifact-producing skills.
- Regression fixture reproducing the seed failure.
- Updated input-manifest documentation.

## Inputs Reviewed

- Seed report: `issues/open/artifact-root-enforcement.md` (imported; also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (Skills and Hooks sections relevant to handoff validation).
- `.claude/workflow/orchestrator/workspace-activation.md` (ownership model, sentinel, lazy materialization).
- `.claude/workflow/orchestrator/input-manifest.md` (manifest schema, path security rules, type reference).
- `.claude/hooks/validation/validate-handoff-schema.ts` (live validator: type validators, path security, output path policy).
- `.claude/hooks/types/contracts.ts` (`ManifestEntry`, `MANIFEST_INPUT_TYPES`).
- `.claude/hooks/infrastructure/paths.ts` (`activeWorkspace()` sentinel reader).

## Findings

- The activation sentinel reader already exists: `activeWorkspace()` (`.claude/hooks/infrastructure/paths.ts:258`) parses `workspace:` from `/.spec/orchestrator/state.md` frontmatter, and `validate-handoff-schema.ts` already imports it (for invariant and blueprint resolution, not path validation).
- `ManifestEntry` (`.claude/hooks/types/contracts.ts:5`) has no `format` field; the seed's `format: workspace-artifact-root` naming is illustrative, not existing vocabulary. `format?: string` exists only on `ProducesEntry`. `ManifestEntry.source` (`source: deliverable`) is the existing precedent for classifying an entry beyond its `type`.
- `validatePathInput` (`validate-handoff-schema.ts:699`) enforces path security and file existence for `type: path` inputs; output paths (`outputs.*`, line ~1277) get `validatePathSecurity` only, no existence check. The artifact-root class must define semantics for both lanes.
- The physical `<workspace>/` folder lazily materializes (workspace-activation.md, Lazy Materialization); a scaffold-target path may name a not-yet-existing subpath at validation time.
- `scope: global` activation must never create a physical `/global/` artifact folder (workspace-activation.md).

## Decision Framing

- Which manifest surface carries the class: new `ManifestEntry` field (e.g. `format:`), reuse of `source:`, or a new entry in `MANIFEST_INPUT_TYPES`? This is the one open fork for the consultants; every other semantic question below is operator-locked and not re-opened.
- Operator-locked (grill round, 2026-07-21): artifact-root-classed paths carry **no existence check** in either lane — only workspace-descent plus existing path security; the seed failure is still caught by descent alone.
- Operator-locked: **fail closed when no workspace is active** — an artifact-root-classed path with an empty or missing sentinel is rejected with a diagnostic saying an active workspace is required; the check can never be bypassed by a cleared sentinel.
- Operator-locked: **fail closed when the active workspace is `global`** — global produces no physical artifact folder, so any artifact-root-classed path under global is rejected with a diagnostic citing that prohibition.
- Operator-locked: **full sweep** — every artifact-root-declaring skill manifest is marked in this issue.
- Operator-locked: **deviation lane out of scope**; **strict enforcement from day one**.

## Detailed Checklist

### Workstream 1: Manifest schema class

- [ ] Define the artifact-root path class on `ManifestEntry` in `.claude/hooks/types/contracts.ts` (exact carrier field is a planning fork).
- [ ] Document the class in `.claude/workflow/orchestrator/input-manifest.md` (type reference and an example).
- [ ] Keep manifest vocabulary test `.claude/hooks/tests/test-input-manifest-vocabulary.ts` green; extend it for the new class.

### Workstream 2: Validator enforcement

- [ ] In `validate-handoff-schema.ts`, resolve artifact-root-classed paths against `activeWorkspace()`.
- [ ] Enforce equal-or-descendant of `<workspace>/` after `normalizeRepoRelativePath`; reject everything else.
- [ ] Fail closed with a diagnostic naming the expected canonical folder (e.g. the active workspace name).
- [ ] Fail closed when no workspace is active: diagnostic states an artifact-root path requires an active workspace.
- [ ] Fail closed when the active workspace is `global`: diagnostic cites the no-physical-`/global/` prohibition.
- [ ] Exempt artifact-root-classed paths from the existence check in both lanes; keep path security.
- [ ] Apply the class in both the inputs lane and the outputs lane.
- [ ] Preserve existing path-security checks; the class check is additive.

### Workstream 3: Skill manifest marking

- [ ] Enumerate every skill whose manifest declares a real-artifact root (scaffold target or build output root) from the skill registry.
- [ ] Mark each enumerated entry with the new class; verify no non-artifact entry (`.spec` deliverable, log, shared business data) is mismarked.
- [ ] Confirm marked skills still pass registry manifest inspection (`skill-registry.ts manifest <skill>`).

### Workstream 4: Verification and regression

- [ ] Regression fixture reproducing the seed failure: invented sibling folder as `output_path` rejected pre-spawn.
- [ ] Fixture: conforming `<workspace>/` path and subpath pass with zero new orchestrator obligations.
- [ ] Fixture: non-artifact path inputs (`.spec` deliverables, logs, shared business data) unaffected.
- [ ] Fixture: no-active-workspace case rejects an artifact-root-classed path (fail closed).
- [ ] Fixture: `global` active workspace rejects an artifact-root-classed path (fail closed).
- [ ] Fixture: a not-yet-existing `<workspace>/` subpath passes as a classed scaffold target (no existence check).
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

### Preservation constraints

- [ ] Existing `type: path` semantics unchanged for unclassed entries.
- [ ] `scope: global` blueprints that produce no physical artifact folder keep working.
- [ ] No new hook files; enforcement lives in the existing validator pass.

## Acceptance Criteria

- A handoff whose artifact-class path names any folder other than the active workspace's artifact root fails validation pre-spawn with a diagnostic naming `<workspace>/`.
- A handoff targeting `<workspace>/` (or a subpath) passes with zero new orchestrator obligations.
- The check derives the workspace name only from the root activation sentinel.
- Non-artifact path inputs (`.spec` deliverables, logs, shared business data) are unaffected.
- A regression fixture reproduces the seed failure: an invented sibling folder as `output_path` is rejected.
- An artifact-root-classed path is rejected when no workspace is active, and when the active workspace is `global`, each with a specific diagnostic.
- A classed path naming a not-yet-existing subpath of `<workspace>/` passes; no existence obligation is added for artifact-root targets.
- Every artifact-root-declaring skill manifest in the registry carries the class after this issue (full sweep).

## Constraints And Exclusions

- Out of scope: relocating any existing misplaced project.
- Out of scope: multi-workspace artifact sharing semantics; the check binds to the single active workspace.
- Must not break `scope: global` blueprints that intentionally produce no physical artifact folder.

## Done Means

A handoff naming a non-canonical artifact root cannot pass validation; the seed failure is reproduced by a fixture and rejected; conforming handoffs and non-artifact paths behave exactly as before.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for validation-pipeline and skill rows (Skills section read in full; Hooks section read via targeted rows for handoff/path-authority surfaces).
- `.claude/workflow/orchestrator/workspace-activation.md` - ownership model, sentinel field location, lazy materialization, `scope: global` prohibition.
- `.claude/workflow/orchestrator/input-manifest.md` - manifest schema vocabulary, path security rules, type reference.
- `.claude/hooks/validation/validate-handoff-schema.ts` - live validation choke point; type validators and output path policy.
- `.claude/hooks/types/contracts.ts` - `ManifestEntry` shape and `MANIFEST_INPUT_TYPES`.
- `.claude/hooks/infrastructure/paths.ts` - `activeWorkspace()` sentinel reader.

## Doc/Code Tensions

- `workspace-activation.md` asserts "`<workspace>/` is for real workspace artifacts only," but `validate-handoff-schema.ts` has no artifact-root path class and never consults `activeWorkspace()` for path validation — it imports it only for invariant/blueprint resolution (diverged; this is the gap the issue closes).
- Seed's `format: workspace-artifact-root` suggests an existing `format` manifest field; live `ManifestEntry` has none — `format?: string` exists only on `ProducesEntry` (`contracts.ts:41`). The class carrier is an open naming fork, not existing vocabulary (diverged; resolved as a planning fork).
- Seed treats input and output artifact-root paths uniformly; live code validates them asymmetrically — inputs require existence (`validatePathInput`, `validate-handoff-schema.ts:699`), outputs get security-only checks. Class semantics must be defined per lane (diverged; sharpened via grill).

## Addendum Log

- 2026-07-21: Issue imported from portable seed `issues/open/artifact-root-enforcement.md`; grounding anchors re-resolved against live surfaces.
- 2026-07-21: Planning grill pass — six operator answers locked (fail closed on no-workspace and global, no existence check, full manifest sweep, deviation lane out of scope, strict from day one).

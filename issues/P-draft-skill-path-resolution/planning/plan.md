# Planning Brief

Imported seed: `issues/P-draft-skill-path-resolution.md` (portable framework seed report)
Issue root: `issues/P-draft-skill-path-resolution/`

## User Intent Snapshot

**Requested change**
Make skill-owned worker scripts resolve handoff and repo-relative path fields the same way the rest of the framework does — normalizing the canonical leading-slash repo-relative form (`/.spec/...`, `/.claude/...`) to a real on-disk location before touching the filesystem — instead of each script re-implementing raw `existsSync`/`join`/`resolve` resolution.

**Outcome sought**
A skill worker runs to completion when its handoff carries the documented leading-slash repo-relative path form, on both POSIX and Windows. Repo-relative resolution is honored in one shared surface rather than drifting per skill, and an end-to-end fixture proves a canonical orchestrator-emitted handoff is consumable.

**Why this matters now**
A blueprint verification phase (`test-content-quality`) crashed at content-root resolution because `content-quality-core.ts` (`resolveContentRoot` via `readHandoff`) passed the orchestrator's canonical `/.spec/workspaces/<name>/deliverables/...` value straight to `existsSync`/`statSync`. The leading slash is never stripped, so it resolves to a drive root on Windows and the filesystem root on POSIX — `MISSING_INPUT`, every time, against a correctly-formed handoff. The skill's own fixtures pass `content_root` without a leading slash, so the real blueprint path was never exercised end-to-end. The same raw-resolution pattern recurs across the skill-script layer, so any sibling worker handed a canonical path is exposed to the identical crash.

**Constraints and exclusions**
- Synthetic canonical artifacts only — no consumer-project specifics (business names, page slugs, app paths) in the fix or fixtures.
- This is a path-resolution correction, not a behavioral change: preserve each affected skill's existing behavior aside from resolution.
- Do not fold in the content-rule calibration defects (proper-noun evidence, extractor robustness, designed-block exception, conventional-title strictness) — those are a separate seeded report.
- Do not treat the consumer-side local normalization patch and its regression fixture as the framework fix; they are local mitigations only.

**Decision trigger**
Approve once the planning phase resolves where the shared normalizer lives, how skill scripts reach it, the exact normalization semantics (canonical-form vs genuine-absolute), and the audit/fixture scope — then advance to implementation.

## Scope

In scope (framework-owned):
- Path resolution in `test-content-quality` worker scripts (`scripts/content-quality-core.ts`, `resolveContentRoot` reached via `readHandoff`), which surfaced the defect.
- The cross-skill discipline question: skill-owned scripts under `.claude/skills/*/scripts/` resolving repo-relative path *fields* without the shared `resolveInRepo` / leading-slash normalization. Requires an audit of sibling skill scripts for the same mishandling.
- Whether and how the shared repo-relative resolver should be exposed in a form skill scripts (standalone Bun entry points) can import directly.
- Gate-level integration coverage: a fixture that drives a skill worker from a canonical leading-slash handoff end-to-end.

## Non-Goals

- Content-quality content-rule calibration defects (seeded separately).
- Consumer-project remediation (the local patch and its regression fixture).
- Refactoring filesystem calls that operate on an already-resolved root (e.g. `join(contentRoot, ...)` after the root is resolved) — those are not repo-relative-field resolution and are not offenders.
- Changing the documented leading-slash convention itself; the convention is correct, the skill layer simply opts out of it.

## Deliverables

1. A single shared repo-relative input resolver surface that normalizes the canonical leading-slash form to an on-disk path and is importable by both the hook layer and the skill-script layer.
2. `content-quality-core.ts` converted to route handoff path-field resolution through that shared surface.
3. An audit artifact enumerating skill scripts that resolved repo-relative path fields without the shared surface, with offenders converted.
4. An end-to-end fixture that drives a skill worker from a canonical orchestrator-emitted (leading-slash) handoff and would have caught the original crash, added to the existing harness.

## Inputs Reviewed

- `issues/P-draft-skill-path-resolution.md` — the imported portable seed report (symptom, expected behavior, violated intent, broken contract, recommended direction, acceptance criteria).
- `.claude/hooks/infrastructure/paths.ts` — the shared resolution surface: `resolveInRepo()` joins repo root with segments; the leading-slash strip (`.replace(/^\/+/, '')`) lives in `repoRelativePath()` and `matchesContentPath()`. `resolveInRepo()` itself does **not** strip the leading slash — the caller normalizes first.
- `.claude/hooks/validation/validate-handoff-schema.ts` — the de-facto consumer contract: resolves input paths as `resolveInRepo(value.replace(/^\//, ''))` (strips one leading slash, then re-roots).
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `resolveContentRoot` (line 51-56) passes `root` directly to `existsSync`/`statSync` with zero normalization.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — every fixture passes `content_root` as an absolute temp path (`join(fixtureRoot, name, 'content')`, `join(tempRoot, ...)`), never the canonical leading-slash form.
- `.claude/docs/architecture.md` — documents the leading-slash repo-relative convention for deliverable, handoff, and hook placement (`/.spec/...`, `/.claude/...`).
- Cross-skill survey: `.claude/skills/**/scripts/**/*.ts` shows 236 raw filesystem-resolution occurrences across 50 files; **zero** import `infrastructure/paths`. The only skill file importing it is a `.js` Discord sender (unrelated to path resolution).

## Findings

1. **The shared resolver does not normalize on its own.** `resolveInRepo(...segments)` (`paths.ts`) only joins `repoRoot()` with the given segments. The leading-slash normalization that makes the convention work is applied at the call site — either inline (`value.replace(/^\//, '')` in `validate-handoff-schema.ts`) or via `repoRelativePath()`/`matchesContentPath()`. So "route through the shared resolver" is not a one-call fix; it requires a normalization step the skill layer currently lacks entirely.

2. **The canonical leading-slash form is ambiguous with a genuine POSIX absolute path.** `/.spec/...` is both the framework's documented repo-relative form and a syntactically-absolute POSIX path. The hook layer gets away with an unconditional `.replace(/^\//, '')` + re-root because `validatePathSecurity` already guarantees handoff path inputs are repo-relative (genuine absolute paths are rejected at the boundary). The skill-worker layer does **not** run that gate on `content_root`, and the existing fixtures deliberately pass genuine absolute temp paths. A blind strip-and-re-root would therefore fix the crash but **break every existing fixture on POSIX**, violating the "preserve existing behavior" constraint.

3. **The cross-skill claim is real but the offender set is narrower than the raw count.** 50 files / 236 raw resolution calls is the upper bound, not the offender list. Most calls join paths under an already-resolved root and are correct. The true offenders are scripts that take a repo-relative *path field from a handoff* (or equivalent external input) and feed it to the filesystem without normalization. The audit must be scoped by that predicate or it produces ~50 false positives.

4. **Skill scripts can reach a shared module today.** Fixtures invoke workers as standalone Bun entry points (`Bun.spawnSync([process.execPath, '.claude/skills/.../run-*.ts', handoffPath])`), and worker scripts already import via relative paths (`../../_shared/libraries/...`). A relative import of a shared resolver is technically feasible. The open question is architectural: import directly from `hooks/infrastructure/paths.ts` (crossing the currently-clean hook↔skill layer boundary) versus relocating/exposing the normalizer in a neutral shared home both layers depend on.

5. **The framework intent the defect violates is "single normalization surface."** Re-implementing the strip in a second location — even a tidy `_shared` copy — reproduces the exact DRY/centralization failure the seed condemns. Whatever the placement decision, the normalization logic must end up with **one** home, consumed by both layers.

## Decision Framing

Four forks the planning phase must resolve before implementation:

- **Fork A — Where the shared normalizer lives and how skill scripts reach it.** Import `resolveInRepo` + strip from `hooks/infrastructure/paths.ts` directly (A1); extract a neutral shared module both layers import (A2); or add a canonical-form-aware entry function to `paths.ts` (e.g. `resolveRepoRelativeInput`) and import that (A3). Tension: "single normalization surface" intent vs the currently-clean hook↔skill layer separation.
- **Fork B — Normalization semantics.** Scoped normalization keyed on canonical repo-root markers (`/.spec/`, `/.claude/`) that passes genuine absolute paths through unchanged, versus the hook layer's unconditional strip-and-re-root. Driven by the absolute-temp-path fixture reality (Finding 2).
- **Fork C — Audit scope.** Bound the audit to "consumes a repo-relative path field and feeds it to the filesystem without normalization," not all 236 raw calls (Finding 3).
- **Fork D — Where the end-to-end fixture lives.** Extend the existing `test/run-fixtures.ts` harness (which already spawns the worker) versus a new parallel test surface.

## Detailed Checklist

### Workstream 1 — Shared normalization surface (Fork A + B)
- [ ] Decide the home for the canonical repo-relative input resolver (resolve Fork A).
- [ ] Define exact semantics (resolve Fork B): input forms to accept — (a) canonical leading-slash repo-relative (`/.spec/...`, `/.claude/...`), (b) bare repo-relative (`.spec/...`), (c) genuine absolute (must pass through), (d) test-fixture absolute temp path (must pass through).
- [ ] Implement/extend the resolver so the normalization logic has exactly one home (honor "single normalization surface").
- [ ] Ensure cross-platform correctness: Windows backslash handling and the POSIX leading-slash ambiguity (Finding 2) both covered.
- [ ] Add unit coverage for each input form, on both path separators.

### Workstream 2 — Convert the surfaced offender
- [ ] Route `resolveContentRoot` (`content-quality-core.ts`) through the shared surface before `existsSync`/`statSync`.
- [ ] Confirm `runContentQuality`, `resolveReportDir`, `quarantineRunDirectory`, and `walkMarkdown` continue to operate on the resolved absolute root unchanged.
- [ ] Run the existing `test/run-fixtures.ts` suite — all current cases (absolute temp paths) must still pass.

### Workstream 3 — Cross-skill audit (Fork C)
- [ ] Define the offender predicate (repo-relative path-field resolution without normalization).
- [ ] Enumerate skill scripts matching the predicate; record the audit result as an artifact.
- [ ] Convert each confirmed offender onto the shared surface.
- [ ] Explicitly record scripts inspected and cleared (resolve an already-absolute root) so the audit is auditable, not silent.

### Workstream 4 — End-to-end canonical-handoff fixture (Fork D)
- [ ] Add a fixture that writes a handoff with a canonical leading-slash `content_root` (synthetic `/.spec/workspaces/<name>/deliverables/writing/pages/<project>`) and drives the worker end-to-end.
- [ ] Assert the worker runs to completion (no `MISSING_INPUT`) — i.e. the fixture would have failed before the fix.
- [ ] Place it in the existing harness surface decided in Fork D.

### Verification & preservation
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` clean.
- [ ] Existing `test-content-quality` fixtures unchanged in behavior.
- [ ] No consumer-project specifics in any new fixture.
- [ ] No second copy of the normalization logic introduced.

## Acceptance Criteria

- A skill worker runs to completion when its handoff carries the canonical leading-slash repo-relative path form, on both POSIX and Windows.
- Skill-script path resolution for repo-relative fields routes through the framework's shared resolver (or its single shared home), not per-script raw `existsSync`/`join`/`resolve`.
- An audit result exists enumerating skill scripts that resolved repo-relative path fields without the shared surface, scoped by the offender predicate, with offenders converted and cleared scripts recorded.
- An end-to-end fixture exercises a canonical orchestrator-emitted handoff and would have caught the original crash.
- The normalization logic lives in exactly one place; no parallel copy is introduced.
- All existing `test-content-quality` fixtures continue to pass unchanged.

## Done Means

The canonical leading-slash handoff form resolves through one shared surface in `content-quality-core.ts` and every audited offender, a scoped audit artifact records the sweep, an end-to-end fixture proves the original crash is now caught, existing fixtures still pass, and typecheck/verify are clean — with no behavioral change beyond path resolution and no duplicated normalization logic.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — surfaced the defect (`resolveContentRoot` raw resolution).
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — fixtures pass `content_root` as absolute temp paths, never the canonical form.
- `.claude/skills/**/scripts/**/*.ts` — the skill-script layer surveyed for the same pattern (236 raw resolution calls / 50 files; 0 import the shared resolver).

### Documentation
- `.claude/docs/reference-index.md` — required first lookup; rows for `test-content-quality`, its scripts, and fixtures.
- `.claude/docs/architecture.md` — leading-slash repo-relative convention for deliverable, handoff, and hook placement.

### Workflow
- `.claude/workflow/skill-shape-contract.md` — SKILL.md as the skill's local entrypoint; no contract forbids script-level shared imports.

### Principles
- None consulted for this issue.

### Root Artifacts
- `.claude/hooks/infrastructure/paths.ts` — `resolveInRepo` + the `.replace(/^\/+/, '')` normalization (`repoRelativePath`, `matchesContentPath`); the shared surface the skill layer bypasses.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveInRepo(value.replace(/^\//, ''))`, the de-facto consumer normalization pattern.

## Doc/Code Tensions

- **Canonical path normalization, honored by hooks, bypassed by skills.** `architecture.md` documents the leading-slash repo-relative convention and the hook layer normalizes it through `paths.ts`, but skill-owned scripts under `.claude/skills/*/scripts/` resolve the same path fields with raw filesystem calls. Documented and enforced in one layer; silently un-enforced in another.
- **Fixture coverage vs real handoff form.** `test/run-fixtures.ts` passes `content_root` as absolute temp paths, while the orchestrator emits the leading-slash form per the documented convention. The test surface and the documented runtime convention disagree, which is why the crash stayed invisible until a real phase run.
- **"Route through the shared resolver" understates the work.** `resolveInRepo()` does not normalize on its own; normalization is a call-site step the skill layer lacks. The shared surface that skill scripts should reach must expose the *normalization*, not just the join.

## Addendum Log

- Imported from portable seed `issues/P-draft-skill-path-resolution.md`; translated into this canonical planning brief.
- Claude independent planning position written; `planning/codex.md` pending. Issue held at `P-draft`.

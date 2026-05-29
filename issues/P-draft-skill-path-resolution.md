# Seeded Framework Issue

## User Intent Snapshot

While running a blueprint verification phase (`content-quality-check` / `test-content-quality`), the skill's worker script crashed at input resolution because it could not resolve a handoff path written in the framework's canonical leading-slash repo-relative form. The operator asked for a critical, honest diagnosis of whether this is a genuine framework defect worth seeding. It is — and it generalizes beyond the one skill that surfaced it: skill-owned scripts re-implement path resolution instead of routing through the framework's shared repo-relative resolver, so none of them inherit the leading-slash normalization the framework's own hooks already perform. This report captures that cross-skill discipline failure. The local patch applied to keep the run moving is explicitly out of scope.

## Observed Symptom

The orchestrator emitted a handoff whose `inputs.content_root` was written in the framework's canonical form, `/.spec/workspaces/<name>/deliverables/...` (leading-slash repo-relative, as documented for handoff and deliverable placement). The worker script (`test-content-quality` / `scripts/content-quality-core.ts`, `resolveContentRoot` reached via `readHandoff`) passed that value straight to `existsSync`/`statSync` with no normalization. Because the leading slash is never stripped, resolution fails on every platform:

- On Windows, `/.spec/...` resolves against the current drive root (e.g. `E:\.spec\...`), which does not exist.
- On POSIX, `/.spec/...` is an absolute path from the filesystem root, which also does not exist.

The phase aborted with `MISSING_INPUT` and could not run at all against a canonically-formed handoff.

Critically, the skill's own test fixtures pass `content_root` **without** a leading slash, so they never reproduced the canonical handoff form an orchestrator actually emits. The skill's real blueprint path was therefore never exercised end-to-end before this run.

A grep of the live checkout shows this is not isolated to one skill. The shared resolver `resolveInRepo` and the leading-slash normalization (`.replace(/^\/+/, '')`) live in `.claude/hooks/infrastructure/paths.ts` and are used across the hook layer, but the skill-script layer under `.claude/skills/*/scripts/` performs its own filesystem resolution (`existsSync` / `path.join` / `path.resolve` / `process.cwd`) in dozens of scripts without importing that shared helper. Any of those scripts that receives a canonically-formed repo-relative path is exposed to the same failure.

## Expected Behavior

A skill-owned script that consumes a handoff path field should resolve it the same way every other framework consumer does: normalize the canonical leading-slash repo-relative form to a real on-disk location before touching the filesystem, on both POSIX and Windows. Reading a path the orchestrator legitimately wrote in the documented convention must not crash the worker.

## Violated Framework Intent

- **Canonical path convention.** The architecture documents handoff and deliverable placement in leading-slash repo-relative form (`/.spec/...`, `/.claude/...`). That form is the framework's authored convention, and every consumer is expected to normalize it before resolving. The hook layer already does this through a single shared helper. A skill script that resolves the same field with raw `existsSync` silently opts out of the convention.
- **Single normalization surface.** The framework deliberately centralizes repo-relative resolution (`resolveInRepo` plus leading-slash stripping in `paths.ts`) so the convention is honored in one place. Skill scripts re-implementing resolution per-script defeat that centralization and let the convention drift per skill.
- **Verification phases must run on the framework's own output.** A verification skill exists to check upstream deliverables. If it cannot consume the orchestrator's own canonically-formed handoff, the verification contract is unenforceable for that phase.

## Why This Is Framework-Owned

Every affected script is framework-owned (`.claude/skills/*/scripts/`), and the shared resolver that should be used is framework-owned (`.claude/hooks/infrastructure/paths.ts`). The framework can fix the defect — route skill-script path resolution through the shared repo-relative resolver, and audit sibling scripts for the same gap — without any knowledge of consumer-app internals. No consumer-app contract participates in the defect.

## Broken Systemic Contract

Skill-owned scripts must resolve handoff and repo-relative path fields through the framework's shared repo-relative resolver — the one surface that normalizes the canonical leading-slash form — rather than re-implementing raw filesystem resolution per script. When a skill script bypasses that surface, it does not inherit the framework's own path convention and crashes on paths the orchestrator legitimately emits. The contract must be guarded by at least one end-to-end exercise that drives a skill worker from a canonical orchestrator-emitted handoff, so leading-slash regressions are caught before a real phase run.

## Scope Of The Framework Problem

In scope (framework-owned):
- Path resolution in `test-content-quality` worker scripts (`scripts/content-quality-core.ts`), which surfaced the defect.
- The general discipline question: skill-owned scripts under `.claude/skills/*/scripts/` resolving repo-relative path fields without the shared `resolveInRepo` / leading-slash normalization. This warrants an audit of sibling skill scripts for the same mishandling.
- Whether the shared repo-relative resolver should be exposed in a form skill scripts can import directly (skill scripts are standalone Bun entry points and do not currently share the hook infrastructure's resolution layer).
- Gate-level integration coverage: a fixture that drives a skill worker from a canonical leading-slash handoff end-to-end.

Out of scope:
- The content-quality gate's content-rule calibration (proper-noun evidence-format coverage, extractor robustness, designed-block exception, conventional-title strictness). Those are validator-calibration defects in the same skill and are seeded separately; they are not path-resolution failures.
- Any consumer-project remediation applied to keep the run moving (the local normalization patch and its regression fixture are local mitigations only).

## Recommended Direction

- Normalize the canonical leading-slash repo-relative form at every skill-script handoff-load boundary, and prefer routing that resolution through the framework's shared repo-relative resolver so the convention is honored in one place rather than re-implemented per script.
- Decide how skill scripts (standalone Bun entry points) should reach the shared resolver — e.g. a small importable path-resolution module the skill layer and hook layer both depend on — so the normalization is not copy-pasted.
- Audit the skill-script layer for the same raw-resolution pattern and bring offenders onto the shared surface.
- Add an integration fixture that drives a skill worker from a canonical orchestrator-emitted handoff (leading-slash paths) end-to-end, so this exact crash is caught before a real phase run.

## Acceptance Criteria

- A skill worker runs to completion when its handoff carries the canonical leading-slash repo-relative path form, on both POSIX and Windows.
- Skill-script path resolution for repo-relative fields routes through the framework's shared resolver (or a shared module), not per-script raw `existsSync`/`join`/`resolve`.
- An audit result exists enumerating skill scripts that resolved repo-relative paths without the shared surface, with offenders converted.
- An end-to-end fixture exercises a canonical orchestrator-emitted handoff and would have caught the original crash.

## Constraints And Exclusions

- Do not encode consumer-project specifics (business names, page slugs, app file paths) into the fix or its fixtures; use synthetic canonical artifacts.
- Do not fold the content-rule calibration defects into this issue; they are a separate seeded report.
- Do not treat the consumer-side local patch and its regression fixture as the framework fix; they are local mitigations only.
- Preserve each affected skill's existing behavior aside from path resolution; this is a resolution correction, not a behavioral change.

## Sanitized Evidence Summary

During a verification phase dispatched through the canonical spawn lane, the worker halted at content-root resolution because it did not normalize the canonical leading-slash handoff path the orchestrator emitted; the raw path resolved to a nonexistent location (drive root on Windows, filesystem root on POSIX) and produced `MISSING_INPUT`. The skill's own fixtures pass the path without a leading slash, so its real blueprint path had never been exercised. Inspection of the live checkout showed the framework centralizes leading-slash normalization in a shared hook-layer resolver, while the skill-script layer re-implements filesystem resolution per script without it — making the failure a cross-skill discipline gap, not a single-skill bug.

## Framework Context Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (surfaced the defect: raw resolution of the handoff `content_root`)
- `.claude/skills/test-content-quality/scripts/preflight.ts`
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts`
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (fixtures pass `content_root` without a leading slash)

### Documentation
- `.claude/docs/architecture.md` (Handoff Placement, Deliverable Placement, Hooks — establishes the canonical leading-slash repo-relative path convention)
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`

### Workflow
- `.claude/hooks/infrastructure/paths.ts` (`resolveInRepo` + leading-slash normalization `.replace(/^\/+/, '')` — the shared resolution surface skill scripts bypass)
- `.claude/hooks/validation/validate-handoff-schema.ts` (normalizes the leading-slash handoff path as the de-facto consumer contract)

### Principles
- None consulted for this issue.

### Root Artifacts
- `.claude/skills/*/scripts/*.ts` (the skill-script layer — multiple scripts resolve repo-relative paths with raw `existsSync`/`join`/`resolve` rather than the shared resolver)

## Doc/Code Tensions

- **Canonical path normalization, honored by hooks, bypassed by skills.** `architecture.md` documents the leading-slash repo-relative path convention and the hook layer normalizes it through `paths.ts` (`resolveInRepo` + `.replace(/^\/+/, '')`), but skill-owned scripts under `.claude/skills/*/scripts/` resolve the same path fields with raw filesystem calls. The convention is documented and enforced in one layer and silently un-enforced in another.
- **Fixture coverage vs real handoff form.** The skill's fixtures resolve `content_root` without a leading slash, while the orchestrator emits it with one (per the documented convention). The test surface and the documented runtime convention disagree, which is why the crash was invisible until a real phase run.

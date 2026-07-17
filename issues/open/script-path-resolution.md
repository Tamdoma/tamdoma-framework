# Seeded Issue

## User Intent Snapshot

Framework scripts that consume handoff path fields must resolve the framework's POSIX-absolute repo-relative path convention (`/.spec/...`) correctly on every host platform, the same way the hook layer does.

## Observed Symptom

During a render-verification phase on a Windows host, the shared image-slot coverage library's runner failed outright: it fed handoff inputs written in the framework's canonical `/.spec/...` form to bare `node:path.resolve()`, which on win32 interprets a leading slash as drive-root-absolute (`D:\.spec\...`) instead of repo-root-relative. The verifying agent had to abandon the shared library and re-implement the coverage cross-reference manually to complete the phase.

## Expected Behavior

A handoff path field in canonical `/.spec/...` (or other leading-slash repo-relative) form resolves to `<repo-root>/.spec/...` in every consumer — hooks, skill scripts, and shared library scripts alike — on every platform. Scripts share one resolution implementation with the hook layer rather than re-deriving path semantics locally.

## Violated Intent

The framework defines one path vocabulary for handoffs: leading-slash paths are repo-relative project truth, and the hook infrastructure owns a canonical resolver that honors this (leading-slash normalization routed through repo-root detection). The intent is that a handoff means the same files to every consumer. A shared library — explicitly built for reuse across skills — silently substituting platform-native absolute-path semantics breaks that single-vocabulary promise.

## Why This Is Systemic

The defect is not one bad line; it is the absence of a boundary contract. The canonical resolver lives in hook infrastructure, but skill and shared-library scripts have no blessed way to consume it, so each script re-implements resolution ad hoc — and bare `resolve()` is the natural wrong choice that works on POSIX developer machines and fails on Windows operator machines. Any script consuming handoff path fields can repeat the mistake; the shared-library location of this instance means every skill that dispatches the library inherits the failure. Platform-dependent behavior in verification tooling is especially costly: it degrades hard gates into manual judgment exactly where determinism is the point.

## Broken Systemic Contract

The handoff path convention ("leading slash = repo-relative") is enforced and resolved canonically in hook infrastructure, but the contract stops at the hook boundary. There is no shared, script-consumable path-resolution primitive, no rule requiring scripts to use one, and no cross-platform fixture asserting that canonical-form handoff paths resolve under the repo root regardless of host OS.

## Scope Of The Problem

- The shared image-slot coverage library's handoff loader (the observed failure: bare `resolve()` on handoff, producer-handoff, project, dist, and log path fields).
- Any other skill/library script that resolves handoff path fields with `node:path` primitives directly — the same latent bug pattern.
- The absence of a canonical resolver exposed for script consumption (the hook-side helper exists but is hook-internal).
- Test coverage: fixture suites run on POSIX assumptions and never exercise win32 resolution semantics.

## Recommended Direction

The elegant fix is to promote the resolver that already exists, not to write a new one:

1. Expose the hook infrastructure's canonical repo-path resolution (leading-slash normalization + repo-root detection) as a shared primitive consumable by skill and library scripts — a single exported helper in a shared library location, with the hook layer and scripts importing the same implementation.
2. Sweep script surfaces that apply `node:path.resolve`/`join` directly to handoff path fields and route them through the shared primitive; the observed shared-library loader is the first consumer.
3. Add a platform-semantics fixture to the shared primitive's tests: canonical `/.spec/...` input resolves under the detected repo root with both POSIX and win32 path semantics (exercisable via `path.posix`/`path.win32` without needing a Windows CI host).
4. Record the rule in the skill-shape/script contract: handoff path fields are resolved only through the canonical primitive.

## Acceptance Criteria

- One shared resolution primitive is importable from both hook code and skill/library scripts, and both consume it.
- The image-slot coverage runner completes on a Windows host against a handoff using canonical `/.spec/...` inputs.
- A fixture proves canonical-form paths resolve under the repo root under win32 semantics; it fails against the pre-fix bare-`resolve()` behavior.
- A sweep finds no remaining direct `node:path` resolution of handoff path fields in shared-library scripts.

## Constraints And Exclusions

- Do not change the handoff path convention itself; leading-slash repo-relative form stays canonical.
- Do not alter hook-side enforcement behavior; hooks keep their current semantics and merely share the implementation.
- Out of scope: the render-verification phase that surfaced the failure (its manual workaround already completed locally).

## Sanitized Evidence Summary

A shared verification library resolved canonical repo-relative handoff paths with platform-native absolute-path semantics; on a Windows host the paths resolved to the drive root, the library halted, and a blueprint verification phase had to substitute manual checking for the framework's deterministic gate — while the hook layer, which owns a correct resolver, processed the very same handoff without error.

## Grounding Anchors

- .claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts
- .claude/hooks/infrastructure/paths.ts
- .claude/skills/test-verify/subroutines/verify/image-coverage.md (via reference index)
- .claude/workflow/skill-shape-contract.md (via reference index)
- .claude/docs/reference-index.md

## Doc/Code Tensions

- The hook infrastructure's `resolveRepoPathField` treats normalized leading-slash paths as repo-relative, while the shared library's handoff loader treats the same strings as platform-absolute via bare `node:path.resolve` (diverged) — two incompatible readings of one path vocabulary inside one framework.

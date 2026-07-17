# Seeded Issue

## User Intent Snapshot

Real workspace artifacts (built sites, generated codebases) must land in the canonical root workspace artifact folder `<workspace>/` — the framework's documented ownership model — without relying on the orchestrator remembering that rule across long, compacted sessions.

## Observed Symptom

During a blueprint dev-build track, the orchestrator directed a build skill to scaffold the production Astro project into an invented repo-root folder (`site/`) instead of the active workspace's artifact folder (`website/`), which had already lazily materialized empty. The handoff-schema validator accepted the arbitrary relative `output_path` without comment. The build skill's own single-project placement rule did fire a BLOCK, but the orchestrator recorded an "orchestrator-approved deviation" and proceeded. The wrong placement then propagated silently through six subsequent blueprint phases (data extraction, component build, verification, page assembly, render verify, SEO validation) until the operator caught it while staging deployment. Relocation required stopping servers, moving the tree, re-verifying the build, and annotating every affected record.

## Expected Behavior

A handoff input or output that designates a real-artifact root (project scaffold target, build output root) must be validated against the active workspace: it must equal or descend from `<workspace>/` as named by the root activation sentinel. A non-conforming path fails handoff validation with a specific diagnostic naming the canonical folder — before any worker is spawned — rather than depending on skill-level soft rules that the orchestrator can wave through as a deviation.

## Violated Intent

The workspace ownership model exists precisely so artifact placement is not a per-session judgment call: `.claude/` is framework software, `.spec/` is project truth, `<workspace>/` is for real workspace artifacts only. The activation sentinel already names the active workspace, and the physical folder already lazily materializes. The intent is one canonical artifact root per workspace; the current enforcement surface lets any relative path through.

## Why This Is Systemic

The failure needed no unusual conditions: any orchestrator running any artifact-producing skill (Astro build, landing pages, satellite sites) can invent a folder name, pass schema validation, and override the skill's placement rule. Long-running sessions make it likely — the ownership doc is read at session start, but after multiple compact boundaries it is out of context exactly when the artifact-producing phases run. There is no machine-checked link between the documented ownership model and the path-authority surfaces that validate handoffs (input-manifest path-security, declared-output-window, handoff-schema validation).

## Broken Systemic Contract

The workspace ownership model ("`<workspace>/` is for real workspace artifacts only") is documented in the orchestrator workflow but enforced nowhere in the validation pipeline. Handoff path validation checks existence, ownership of `.spec` targets, and path security — but has no path class for "real workspace artifact root" and never consults the root activation sentinel's `workspace:` value. Skill-level placement rules exist but are advisory in practice because the orchestrator can classify a BLOCK as an approved deviation without any grounding requirement.

## Scope Of The Problem

- Input-manifest schema: no type/format class distinguishing real-artifact roots from `.spec` paths and generic paths.
- Handoff validation hooks: no check resolving artifact-class paths against the active workspace from the root activation sentinel.
- Skill placement rules (e.g. the build skill's single-project rule): blockable signals with no escalation contract — nothing forces a grounding lookup before a deviation is recorded.
- Orchestrator runbooks: the ownership model lives in workspace-activation prose only.

## Recommended Direction

The elegant fix is one new path class enforced at the existing choke point, not a new hook:

1. Add an input-manifest path class (e.g. `format: workspace-artifact-root`) for inputs/outputs that designate real-artifact roots. Skills that scaffold or build into the artifact tree mark those manifest entries once.
2. In the existing handoff-schema validation pass, resolve that class against the root activation sentinel's `workspace:` value: the path must be `<workspace>/` or descend from it. Fail closed with a diagnostic that names the expected canonical folder.
3. Treat the sentinel as the single source of truth — no per-skill folder-name knowledge, no new configuration.
4. Where a skill keeps its own placement rule as defense-in-depth, a validator-passed path satisfies it automatically; a genuine conflict becomes a skill bug, not an orchestrator judgment call.

This removes the "approved deviation" lane for placement specifically: a wrong artifact root can no longer pass validation, so there is nothing left to deviate around.

## Acceptance Criteria

- A handoff whose artifact-class path names any folder other than the active workspace's artifact root fails validation pre-spawn with a diagnostic naming `<workspace>/`.
- A handoff targeting `<workspace>/` (or a subpath) passes with zero new orchestrator obligations.
- The check derives the workspace name only from the root activation sentinel.
- Non-artifact path inputs (`.spec` deliverables, logs, shared business data) are unaffected.
- A regression fixture reproduces the seed failure: an invented sibling folder as `output_path` is rejected.

## Constraints And Exclusions

- Out of scope: relocating any existing misplaced project (local cleanup, already handled where it occurred).
- Out of scope: multi-workspace artifact sharing semantics; the check binds to the single active workspace.
- Must not break `scope: global` blueprints that intentionally produce no physical artifact folder.

## Sanitized Evidence Summary

During a blueprint dev-build, the orchestrator invented a repo-root artifact folder; handoff validation accepted it, the skill's placement BLOCK was recorded as an approved deviation, and the misplacement propagated through six phases across multiple compact boundaries until the operator caught it at deployment staging — while the canonical, lazily-materialized workspace artifact folder sat empty beside it.

## Grounding Anchors

- .claude/workflow/orchestrator/workspace-activation.md
- .claude/workflow/orchestrator/input-manifest.md (via reference index)
- .claude/hooks/validation/validate-handoff-schema.ts (live validation runs)
- .claude/hooks/pretool/declared-output-window.ts (via reference index)
- .claude/docs/reference-index.md

## Doc/Code Tensions

- workspace-activation.md asserts "`<workspace>/` is for real workspace artifacts only," but no validation surface consumes that contract; validate-handoff-schema accepted an arbitrary relative artifact root in live runs (diverged).
- Skill-level placement BLOCKs read as hard rules in skill prose but function as advisory signals, since orchestrator-recorded deviations bypass them with no grounding obligation.

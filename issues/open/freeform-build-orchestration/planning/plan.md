# Planning Brief

Issue root: `issues/open/freeform-build-orchestration/`
Seed: `issues/open/freeform-build-orchestration.md`

> Note on the slug: the seed filename `freeform-build-orchestration` predates the operator grill that re-founded this issue. The work no longer touches any orchestration mechanism. The slug is retained only for traceability to the seed; the real deliverable is "register an `apps` workspace built through the issues lifecycle." See `## Doc/Code Tensions`.

## User Intent Snapshot

- **Requested change**: Register a new framework-level named workspace, `apps`, so a client project can hold completely custom, free-form applications at `apps/<app-name>/`. The workspace exists to make those apps a first-class part of the client project and to let their builds consume shared/promoted deliverables. The apps are built entirely through the existing root `issues/` lifecycle (`consult-issue` → `implement-issue` → `check-issue` → `merge-issue`), not through the framework's blueprint/orchestration mechanism.
- **Outcome sought**: `apps` is a recognized, activatable workspace package. Custom apps land at `apps/<app-name>/`, are planned/built/checked/merged through the issues mechanism, and can read brand/design/content assets that other workspaces promoted into `.spec/shared/deliverables/` so each app stays consistent with the rest of the client project.
- **Why this matters now**: The operator's own `tamdoma.ai` site and a future subdomain client portal are the first consumers. Today a custom app has no home as a workspace and no clean way to pick up shared deliverables while being built with the issues discipline the operator already relies on.
- **Constraints and exclusions**: No new orchestration mode. No change to the mini-blueprint walk. No new skills, no skill-delegation, and no skill-gap recommendation behavior. Apps consume shared deliverables but do not promote their own. The apps workspace carries no blueprints. `tamdoma.ai` and the subdomain portal are validating consumers, not deliverables of this issue.
- **Decision trigger**: Approve this brief to advance into implementation planning; the operator wants the issue created and this brief authored after a relentless grill, which has been completed.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Grounding confirmed the framework already recognizes any workspace package by its `manifest.yaml` alone, so the core deliverable is one manifest plus the documentation/registration that makes it legible — not new machinery.

## Scope

In scope:

1. A new framework-owned workspace package `.claude/workspaces/apps/` whose only required artifact is `manifest.yaml` (`name: apps`, `scope: named`, `default_artifact_root: apps/`, `default_planning_root: .spec/workspaces/apps/`), matching the existing `website`/`strategy` named-workspace pattern.
2. The workspace must be **activatable by package name** through `admin-activate-workspace apps`, creating `.spec/workspaces/apps/` runtime state and setting the root sentinel `workspace: apps`, with **no blueprint** required.
3. Documentation/registration that establishes the convention: apps are built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`, and app builds **consume** `.spec/shared/deliverables/` for brand consistency.
4. Whatever index/registration surfaces the framework requires so the new package passes `bun run framework:verify` (e.g. a `reference-index.md` row if the index must enumerate every workspace package).

## Non-Goals

- No free-form orchestrated build lane; no extension of the mini-blueprint walk; no new orchestration mode, schema field, gate, or state machine change.
- No new skills. No skill-delegation when a build step maps to an existing skill. No skill-gap recommendation behavior. (This reverses the seed's centerpiece — see `## Doc/Code Tensions`.)
- No promotion of app outputs into `.spec/shared/deliverables/` (consume-only).
- No blueprints inside `.claude/workspaces/apps/`.
- No coupling work to "keep apps decoupled from the issues lifecycle" — the issues lifecycle is now the intended build engine, which inverts the seed's exclusion.
- Not building `tamdoma.ai` or the subdomain client portal; not changing `dev-build-astro` or the `website` workspace gates.

## Deliverables

1. `.claude/workspaces/apps/manifest.yaml` — the workspace package manifest.
2. Documentation establishing the apps-via-issues build convention and the consume-only shared-deliverable relationship. Candidate surfaces (to be finalized during the consultant passes against `framework:verify`):
   - `.claude/docs/reference-index.md` — a workspace-package row if the grounding index must list it.
   - `.claude/docs/framework-overview.md` and/or `.claude/docs/concepts.md` — a short apps-workspace mention alongside the other workspaces, if those docs enumerate workspaces.
   - A concise dedicated note (only if a concept cannot be expressed by editing an existing doc) defining "apps are built via the issues mechanism; deliverables at `apps/<app-name>/`; consume `.spec/shared/deliverables/`."
3. Green `bun run framework:verify` with the blueprint-less `apps` workspace present.

## Inputs Reviewed

- Seed report: `issues/open/freeform-build-orchestration.md` (treated as pre-planning material; its recommended direction is superseded by the operator grill).
- Operator grill answers (this invocation), recorded in `## Decision Framing` as operator-locked decisions.
- Live framework surfaces listed in `## Grounding Anchors`.

## Findings

- **F1 — A workspace is recognized by its manifest alone.** `listWorkspacePackages()` in `.claude/hooks/infrastructure/blueprint-resolution.ts` (lines 264–282) enumerates `.claude/workspaces/` and keeps any directory with a readable `manifest.yaml`. No blueprint is required for a package to be a first-class, listed workspace. A blueprint-less `apps` workspace is therefore legitimate.
- **F2 — The manifest shape is fixed and minimal.** `readWorkspaceManifest()` (lines 128–148) reads only `name`, `scope`, `default_artifact_root`, `default_planning_root`. For `scope: named`, `validatePlacement()` (lines 193–197) requires `default_artifact_root` to equal `<name>/` — so `apps/` is mandatory and correct. The manifest mirrors `.claude/workspaces/website/manifest.yaml` and `.claude/workspaces/strategy/manifest.yaml` exactly, with `apps` substituted.
- **F3 — Activation works by package name without a blueprint.** `admin-activate-workspace` resolves the target through `blueprint-resolution.ts` **or** "locate[s] the package manifest directly when the input is already a workspace/package name" (`.claude/skills/admin-activate-workspace/SKILL.md` Process step 1; placement read from "the resolved blueprint or package manifest", step 2). Activation sets `workspace: apps` in the root sentinel and creates `.spec/workspaces/apps/` runtime state (`.claude/workflow/orchestrator/workspace-activation.md`). Lazy materialization means the physical `apps/` folder appears only when real artifacts are written.
- **F4 — Consume-only pickup needs no new plumbing.** `.spec/shared/deliverables/` is "the canonical home for shared deliverable truth" and is readable by any workspace (`workspace-activation.md` line 16; `framework-overview.md` "Shared Deliverables"). An app build that targets `apps/<app-name>/` reads that path directly; nothing new is built to enable consumption.
- **F5 — The issues mechanism already builds free-form, stack-agnostic deliverables.** The root `issues/` lifecycle is repo-level and skill-agnostic; `implement-issue` writes wherever the implementation plan targets. Building an app at `apps/<app-name>/` requires no orchestration change — it sidesteps the skill-registry coupling the seed targeted (`.claude/workflow/orchestrator/mini-blueprint-plan.md`) by not using orchestration at all.
- **F6 — Building via issues respects the framework verify boundary.** `framework-overview.md` (lines 520–522) explicitly keeps `framework:verify` from sourcing canonical issue data from `issues/open/`, treating the issues lifecycle as a separate mutable surface. The new `apps` package lives under `.claude/` (framework code that `framework:verify` does cover); the apps themselves live at `apps/<app-name>/` (deliverables). This keeps the verify boundary intact.

## Decision Framing

All major forks were resolved by the operator during the grill and are **locked**; consultants should not reopen them:

1. **Build engine** — LOCKED: the root `issues/` lifecycle drives apps. No mini-blueprint extension, no new orchestration mode.
2. **Issues home** — LOCKED: the existing root `issues/` folder (shared with framework dev issues). No workspace-local or per-app issues lifecycle.
3. **Orchestration facilities** — LOCKED: the issues-lifecycle discipline (planning consult, implement, check, operator approval before merge) is sufficient. No handoff-v1, workspace execution logs, or deterministic orchestrator verification requirements.
4. **Skill delegation / skill-gap recommendation** — LOCKED: dropped entirely. No new skills, no delegation, no recommendation.
5. **Workspace posture** — LOCKED: an activatable, blueprint-less named workspace.
6. **Deliverable direction** — LOCKED: consume `.spec/shared/deliverables/` only; no promotion from apps.
7. **Issue shape** — LOCKED: a single focused issue, not a series.

Residual open questions for the consultant passes (small, implementation-shaped — not operator forks):

- **OQ1**: Does `bun run framework:verify` tolerate a workspace package that has only `manifest.yaml` and no `blueprints/` directory? If a verify gate requires ≥1 blueprint or a `blueprints/` folder, decide the smallest accommodation (empty `blueprints/` with `.gitkeep`, or a verify allowance). This brief asserts the *resolver* tolerates zero blueprints (F1); the *verifier* has not yet been read.
- **OQ2**: Does `framework:verify` (or the grounding index contract) require every workspace package to appear in `.claude/docs/reference-index.md`? If so, a reference-index row is a required deliverable, not optional.
- **OQ3**: Which doc surfaces are the minimal, non-duplicating home for the apps-via-issues convention (edit an existing doc vs. one new note)? Follow the project rule against duplicating documentation.
- **OQ4**: Confirm that `apps/<app-name>/` sub-naming is resolved per-app by the issue/implementation plan (no manifest-level multi-app config needed), consistent with F2/F3.

## Detailed Checklist

### Workstream A — Workspace package

- [ ] Create `.claude/workspaces/apps/manifest.yaml` with exactly:
  - `name: apps`
  - `scope: named`
  - `default_artifact_root: apps/`
  - `default_planning_root: .spec/workspaces/apps/`
- [ ] Confirm field formatting matches `.claude/workspaces/website/manifest.yaml` and `.claude/workspaces/strategy/manifest.yaml` (no trailing slash drift; `named` scope; artifact root equals `apps/`).
- [ ] Decide and apply OQ1 (whether a `blueprints/` directory must exist). Default: omit it unless `framework:verify` requires it; if required, add an empty `blueprints/.gitkeep`.

### Workstream B — Registration / discovery

- [ ] Verify `apps` appears in `listWorkspacePackages()` output (the package is enumerable purely from its manifest — F1).
- [ ] Resolve OQ2: if the grounding index must list workspace packages, add a `.claude/docs/reference-index.md` row for `.claude/workspaces/apps/`.
- [ ] Confirm `admin-activate-workspace apps` resolves by package name and would create `.spec/workspaces/apps/` runtime state with root sentinel `workspace: apps` (F3) — validated by reading the activation contract, not by mutating live root state in this framework repo.

### Workstream C — Convention documentation

- [ ] Resolve OQ3 and document, in the minimal non-duplicating surface: apps are built through the root `issues/` lifecycle, deliverables live at `apps/<app-name>/`, and app builds consume `.spec/shared/deliverables/` (consume-only).
- [ ] Ensure the documentation does not imply blueprint execution, skill delegation, skill-gap recommendation, or promotion from apps (the locked non-goals).

### Workstream D — Verification & regression

- [ ] Run `bun run framework:verify`; confirm green with the new blueprint-less workspace.
- [ ] Run `bun run hooks:typecheck` if any `.ts` surface is touched (expected: none — this is manifest + docs).
- [ ] Regression: confirm existing workspaces (`website`, `strategy`, `global`, `pitch`, `seo`, `landing-pages`) still resolve and that adding `apps` does not introduce a duplicate-slug or cross-package blueprint conflict (none expected — apps has no blueprints).
- [ ] Preservation: no change to `dev-build-astro`, the `website` workspace gates, the mini-blueprint walk, or the issues lifecycle scripts.

## Acceptance Criteria

1. `.claude/workspaces/apps/manifest.yaml` exists with `name: apps`, `scope: named`, `default_artifact_root: apps/`, `default_planning_root: .spec/workspaces/apps/`, and `apps` is enumerated as a recognized workspace package.
2. `admin-activate-workspace apps` activates the workspace by package name (no blueprint required), producing `.spec/workspaces/apps/` runtime state and root sentinel `workspace: apps`.
3. The convention is documented: apps are built via the root `issues/` lifecycle with deliverables at `apps/<app-name>/`.
4. App builds can consume `.spec/shared/deliverables/` (consume-only); nothing promotes app outputs back into shared.
5. `bun run framework:verify` passes with the blueprint-less `apps` workspace present.
6. No new orchestration mode, no mini-blueprint change, no new skills, no skill-delegation/recommendation behavior, and no promotion-from-apps plumbing are introduced.
7. `tamdoma.ai` and the subdomain client portal are not delivered here; they are validating consumers only.

## Done Means

The framework recognizes `apps` as an activatable, blueprint-less named workspace; a custom app can be planned, built, checked, and merged entirely through the existing issues mechanism with its files at `apps/<app-name>/`, picking up shared brand/design/content deliverables — and `framework:verify` stays green.

## Grounding Anchors

- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .claude/docs/reference-index.md
- .claude/docs/framework-overview.md
- .claude/workspaces/website/manifest.yaml
- .claude/workspaces/strategy/manifest.yaml
- .claude/workspaces/global/manifest.yaml
- .claude/hooks/infrastructure/blueprint-resolution.ts
- .claude/skills/admin-activate-workspace/SKILL.md
- .claude/workflow/orchestrator/workspace-activation.md
- .claude/workflow/orchestrator/state-and-modes.md
- .claude/workflow/orchestrator/mini-blueprint-plan.md

## Doc/Code Tensions

- **Seed direction superseded (central).** The seed's `## Recommended Direction` (extend the mini-blueprint walk for free-form steps; add skill-gap recommendation; keep the lane decoupled from the issues lifecycle) is fully replaced by operator-locked decisions: the issues lifecycle *is* the build engine, the mini-blueprint is untouched, and skill delegation/recommendation is dropped. The seed's exclusion "no coupling to the `issues/` lifecycle" inverts to "the issues lifecycle is the intended build path." Recorded here so the inherited brief is not silently trusted.
- **Vocabulary divergence.** "Free-form orchestrated build lane" no longer maps to any deliverable; "orchestration" is out of scope entirely. The slug `freeform-build-orchestration` is a legacy label retained only for seed traceability.
- **Resolver vs verifier (needs confirmation).** Confirmed against `blueprint-resolution.ts` that the package *resolver* recognizes a manifest-only, blueprint-less workspace (F1). NOT yet confirmed: whether `bun run framework:verify` or the `reference-index.md` index contract independently requires a blueprint or an index row. Tracked as OQ1/OQ2 for the implementation-grounding pass; `framework:verify` source was not read in this planning pass.
- No doc-versus-live-surface contradiction was observed among the contracts that were checked (`website`/`strategy` manifests, `blueprint-resolution.ts`, `admin-activate-workspace`, `workspace-activation.md`).

## Addendum Log

- 2026-06-22 — Issue imported from seed `issues/open/freeform-build-orchestration.md` and the planning brief sharpened in place via an operator planning grill (three `AskUserQuestion` rounds plus two operator clarifications). Grill re-founded the issue: build engine = root issues lifecycle; root `issues/` home; issues-lifecycle discipline only; skill delegation/recommendation dropped; activatable blueprint-less `apps` named workspace; consume-only shared deliverables; single issue. Independent consultant positions remain pending.

# Planning Brief

Issue root: `issues/open/freeform-build-orchestration/`
Seed: `issues/open/freeform-build-orchestration.md`

> Note on the slug: the seed filename `freeform-build-orchestration` predates the operator grill that re-founded this issue. The work no longer touches any orchestration mechanism. The slug is retained only for traceability to the seed; the real deliverable is "register an `apps` workspace built through the issues lifecycle." See `## Doc/Code Tensions`.

## User Intent Snapshot

- **Requested change**: Register a new framework-level named workspace, `apps`, so a client project can hold completely custom, free-form applications at `apps/<app-name>/`. The workspace exists to make those apps a first-class part of the client project and to let their builds consume shared/promoted deliverables. The apps are built entirely through the existing root `issues/` lifecycle (`consult-issue` → `implement-issue` → `check-issue` → `merge-issue`), not through the framework's blueprint/orchestration mechanism.
- **Outcome sought**: `apps` is a recognized, activatable workspace package. Custom apps land at `apps/<app-name>/`, are planned/built/checked/merged through the issues mechanism, and can read brand/design/content assets that other workspaces promoted into `.spec/shared/deliverables/` so each app stays consistent with the rest of the client project.
- **Why this matters now**: The operator's own `tamdoma.ai` site and a future subdomain client portal are the first consumers. Today a custom app has no home as a workspace and no clean way to pick up shared deliverables while being built with the issues discipline the operator already relies on.
- **Constraints and exclusions**: No new orchestration mode. No change to the mini-blueprint walk. No new skills, no skill-delegation, and no skill-gap recommendation behavior. Apps consume shared deliverables but do not promote their own. The apps workspace carries no blueprints. `tamdoma.ai` and the subdomain portal are validating consumers, not deliverables of this issue.
- **Decision trigger**: Approve this synthesized brief to advance into implementation planning; the operator wants the issue created and this brief authored after a relentless grill plus a full dual-consultant review, both of which are complete.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Grounding confirmed the framework already recognizes any workspace package by its `manifest.yaml` alone, so the core deliverable is one manifest plus the documentation/registration that makes it legible — not new machinery.

## Scope

In scope:

1. A new framework-owned workspace package `.claude/workspaces/apps/` whose only required artifact is `manifest.yaml` (`name: apps`, `scope: named`, `default_artifact_root: apps/`, `default_planning_root: .spec/workspaces/apps/`), matching the existing `website`/`strategy` named-workspace pattern.
2. The workspace must be **activatable by package name** through `admin-activate-workspace apps` with **no blueprint** required: activation resolves the package by name, sets the root sentinel `workspace: apps`, creates `.spec/workspaces/apps/` runtime state, and may create/reuse the named artifact root `apps/` (the framework scaffolds the named artifact root eagerly during activation — see F3). App deliverables then land under `apps/<app-name>/`.
3. Documentation/registration that establishes the convention: apps are built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`, and app builds **consume** `.spec/shared/deliverables/` for brand consistency.
4. The registration surfaces that keep the new package legible and merge-clean: a `reference-index.md` directory row, a one-clause correction plus apps mention in `llm-context.md`, and a short dedicated apps note in `framework-overview.md` (see `## Deliverables` and `## Judge Synthesis` for why all three, and why none is a `framework:verify` gate).

## Non-Goals

- No free-form orchestrated build lane; no extension of the mini-blueprint walk; no new orchestration mode, schema field, gate, or state machine change.
- No new skills. No skill-delegation when a build step maps to an existing skill. No skill-gap recommendation behavior. (This reverses the seed's centerpiece — see `## Doc/Code Tensions`.)
- No promotion of app outputs into `.spec/shared/deliverables/` (consume-only).
- No blueprints inside `.claude/workspaces/apps/`, and no empty `blueprints/.gitkeep` unless `bun run framework:verify` is empirically observed to require it.
- No reconciliation of the framework-wide activation lazy-vs-eager materialization mismatch (see `## Doc/Code Tensions`). This issue only removes the false lazy-materialization promise from this brief and records the tension; the framework-wide fix is named as an open item, not absorbed here.
- No coupling work to "keep apps decoupled from the issues lifecycle" — the issues lifecycle is now the intended build engine, which inverts the seed's exclusion.
- Not building `tamdoma.ai` or the subdomain client portal; not changing `dev-build-astro` or the `website` workspace gates.

## Deliverables

1. **`.claude/workspaces/apps/manifest.yaml`** — the workspace package manifest, four lines mirroring `.claude/workspaces/website/manifest.yaml`: `name: apps`, `scope: named`, `default_artifact_root: apps/`, `default_planning_root: .spec/workspaces/apps/`. No `blueprints/` directory.
2. **`.claude/docs/reference-index.md`** — one directory-level row for `.claude/workspaces/apps/`, modeled on the `pitch/`/`strategy/` rows but stating the real shape (issues-built, no blueprints, consume-only). This is a **merge-time documentation deliverable**, not a `framework:verify` gate: adding the row in the same branch makes the merge-time drift auditor a no-op for the manifest add; omitting it would leave the auditor emitting an avoidable `route-back-required` row at merge.
3. **`.claude/docs/llm-context.md`** — a one-clause correction to the workspace definition (make the `blueprints/` subfolder optional, since a blueprint-less package is now valid) plus a compact apps mention in the agent-facing workspace vocabulary. See `## Doc/Code Tensions`.
4. **`.claude/docs/framework-overview.md`** — a short dedicated apps note mirroring the `## Pitch Workspace` precedent (apps built through the root `issues/` lifecycle; deliverables at `apps/<app-name>/`; consume-only shared deliverables). There is no flat workspace enumeration to append to.
5. **Green `bun run framework:verify`** with the blueprint-less `apps` workspace present.

## Inputs Reviewed

- Seed report: `issues/open/freeform-build-orchestration.md` (treated as pre-planning material; its recommended direction is superseded by the operator grill).
- Operator grill answers (recorded in `## Decision Framing` as operator-locked decisions).
- Both planning consultant positions and both rebuttal addendums (including the operator-requested deeper round) in `planning/claude.md` and `planning/codex.md`.
- Live framework surfaces listed in `## Grounding Anchors`.

## Findings

- **F1 — A workspace is recognized by its manifest alone.** `listWorkspacePackages()` in `.claude/hooks/infrastructure/blueprint-resolution.ts` (lines 264–282) enumerates `.claude/workspaces/` and keeps any directory with a readable `manifest.yaml`. No blueprint is required for a package to be a first-class, listed workspace. A blueprint-less `apps` workspace is therefore legitimate.
- **F2 — The manifest shape is fixed and minimal.** `readWorkspaceManifest()` (lines 128–148) reads only `name`, `scope`, `default_artifact_root`, `default_planning_root`. For `scope: named`, `validatePlacement()` (lines 193–197) requires `default_artifact_root` to equal `<name>/` — so `apps/` is mandatory and correct. The manifest mirrors `.claude/workspaces/website/manifest.yaml` exactly, with `apps` substituted (confirmed four-line shape).
- **F3 — Activation works by package name without a blueprint, and eagerly scaffolds the named artifact root.** `admin-activate-workspace` resolves the target through `blueprint-resolution.ts` **or** locates the package manifest directly when the input is already a workspace/package name (`.claude/skills/admin-activate-workspace/SKILL.md`). Activation sets `workspace: apps` in the root sentinel and creates `.spec/workspaces/apps/` runtime state (`.claude/workflow/orchestrator/workspace-activation.md`). It also creates the physical named artifact root during activation: `ensureSpecExists()` scaffolds it for an active `scope: named` workspace, and `.claude/hooks/tests/test-workspace-pathing-migration.ts` (line 229) asserts `fs.existsSync(tempRoot/'website')` with the message "Workspace artifact root created during activation." So activation **may create/reuse `apps/`**; app deliverables then live under `apps/<app-name>/`. (The brief's earlier "lazy materialization" claim was wrong — corrected here; see `## Doc/Code Tensions`.)
- **F4 — Consume-only pickup needs no new plumbing.** `.spec/shared/deliverables/` is the canonical home for shared deliverable truth and is readable by any workspace (`workspace-activation.md`; `framework-overview.md` "Shared Deliverables"; `llm-context.md` line 97 "Any workspace can read these"). An app build that targets `apps/<app-name>/` reads that path directly; nothing new is built to enable consumption.
- **F5 — The issues mechanism already builds free-form, stack-agnostic deliverables.** The root `issues/` lifecycle is repo-level and skill-agnostic; `implement-issue` writes wherever the implementation plan targets. Building an app at `apps/<app-name>/` requires no orchestration change — it sidesteps the skill-registry coupling the seed targeted by not using orchestration at all.
- **F6 — Building via issues respects the framework verify boundary.** `framework-overview.md` (lines 520–522) explicitly keeps `framework:verify` from sourcing canonical issue data from `issues/open/`. The new `apps` package lives under `.claude/` (framework code that `framework:verify` covers); the apps themselves live at `apps/<app-name>/` (deliverables). The verify boundary stays intact.
- **F7 — `framework:verify` tolerates a blueprint-less package, but `apps` would be the first one (empirical run is the closure).** The resolver tolerates a missing `blueprints/` directory (`listBlueprintFiles` returns `[]`); the verify chain's only workspace-specific unit runs inside a temp dir and never enumerates real `.claude/workspaces/` packages or asserts a blueprint exists. Every workspace shipping today (`website`, `landing-pages`, `seo`, `pitch`, `strategy`, plus `global`) carries at least one blueprint, so there is no live precedent for a zero-blueprint package surviving the full chain. The contract evidence says it will; the honest closure is to actually run `bun run framework:verify` once the manifest exists. (Resolves OQ1.)
- **F8 — The reference-index requirement is a merge-time documentation contract, not a verify gate.** Inside `framework:verify`, the index auditor runs as `audit-reference-index-drift.ts --self-test` (in-memory fixtures, no live-tree read). The real audit is a `base..head` git-diff drift *report* consumed at merge time (verdict rows, no `process.exit(1)`), and a covering directory row satisfies coverage for new files beneath it. Manifests are never individually indexed; packages appear at the directory level (`.claude/workspaces/pitch/`, `.claude/workspaces/strategy/`). So the correct index unit is a `.claude/workspaces/apps/` directory row, and it is a merge-cleanliness deliverable rather than a `framework:verify` blocker. (Resolves OQ2.)

## Decision Framing

All major forks were resolved by the operator during the grill and are **locked**; consultants did not reopen them:

1. **Build engine** — LOCKED: the root `issues/` lifecycle drives apps. No mini-blueprint extension, no new orchestration mode.
2. **Issues home** — LOCKED: the existing root `issues/` folder (shared with framework dev issues). No workspace-local or per-app issues lifecycle.
3. **Orchestration facilities** — LOCKED: the issues-lifecycle discipline (planning consult, implement, check, operator approval before merge) is sufficient. No handoff-v1, workspace execution logs, or deterministic orchestrator verification requirements.
4. **Skill delegation / skill-gap recommendation** — LOCKED: dropped entirely. No new skills, no delegation, no recommendation.
5. **Workspace posture** — LOCKED: an activatable, blueprint-less named workspace.
6. **Deliverable direction** — LOCKED: consume `.spec/shared/deliverables/` only; no promotion from apps.
7. **Issue shape** — LOCKED: a single focused issue, not a series.

The four residual open questions are now **resolved** by the dual-consultant review (no operator fork remained):

- **OQ1 — blueprint-less package and `framework:verify`**: Resolved by F7. The resolver and the temp-dir-only verify unit tolerate zero blueprints; `apps` is simply the first such package, so the closure is one empirical `bun run framework:verify` run. An empty `blueprints/.gitkeep` is added only on demonstrated need, never speculatively.
- **OQ2 — reference-index requirement**: Resolved by F8. Add a `.claude/workspaces/apps/` directory row as a merge-time documentation deliverable; it is not a verify gate.
- **OQ3 — doc surfaces**: Resolved (see `## Judge Synthesis`). Update both configured grounding docs, once each: a one-clause correction plus apps mention in `llm-context.md`, and a short dedicated apps note in `framework-overview.md`. The two are different audiences (compact agent vocabulary vs human-facing overview), so this is not duplication.
- **OQ4 — per-app naming**: Resolved. `apps/<app-name>/` sub-naming is decided per-app by each app's own issue/implementation plan; no manifest-level multi-app config is needed (consistent with F2/F3).

## Judge Synthesis

Both consultants converged on the core and resolved every residual on evidence; nothing requires an operator decision. The merged judgment:

- **Manifest-only, blueprint-less `apps` package (agreed).** One four-line `manifest.yaml` mirroring `website`; no `blueprints/` directory, because the resolver recognizes packages by manifest alone (F1) and creating an empty blueprints folder would be dead scaffolding against the locked "no blueprints" non-goal.
- **Directory-level index row (agreed).** `.claude/workspaces/apps/`, not a manifest-file row — the live index indexes packages at the directory level, and a covering directory row discharges drift coverage for the manifest (F8).
- **Both grounding docs, once each (resolved on evidence).** Codex pressed for both `llm-context.md` and `framework-overview.md`; Claude initially hedged toward one. The deeper round settled it on the live text: `llm-context.md:123` asserts every workspace definition has "a `manifest.yaml` and `blueprints/` subfolder," which a blueprint-less `apps` falsifies — so that doc needs a one-clause correction (make `blueprints/` optional), not merely a mention. `framework-overview.md` has no flat enumeration to append to; its precedent is a dedicated `## Pitch Workspace` section, so `apps` belongs as a short dedicated note. The two edits serve different audiences and are not duplication.
- **Activation materialization (resolved; brief corrected).** The brief's original F3 "lazy materialization — the physical `apps/` folder appears only when real artifacts are written" was false. `ensureSpecExists()` eagerly creates the named artifact root during activation (`test-workspace-pathing-migration.ts:229`). Synthesis neutralizes F3 and reworded Acceptance Criterion 2 to "activation may create/reuse the named artifact root; app deliverables live under `apps/<app-name>/`," and records the doc/test tension. This issue does **not** reconcile the framework-wide lazy-vs-eager mismatch; that is named as an open item.
- **No activation run in this framework repo (agreed, reinforced).** `admin-activate-workspace apps` flips the framework's own root sentinel and would now also eagerly create an `apps/` folder here. Validate activation by reading the contract; leave empirical activation to a real client project.

## Decision

Ship exactly four artifacts, in order: (1) `.claude/workspaces/apps/manifest.yaml`; (2) a `.claude/workspaces/apps/` directory row in `reference-index.md`; (3) a one-clause correction plus apps mention in `llm-context.md`; (4) a short dedicated apps note in `framework-overview.md` — then run `bun run framework:verify` and confirm green with the blueprint-less package present. No blueprint, no `blueprints/.gitkeep` (unless verify is observed to require it), no new skills/orchestration/promotion plumbing. This is a single issue, not a series. **No operator fork remains; the brief is ready to approve for implementation planning.**

## Detailed Checklist

### Workstream A — Workspace package

- [ ] Create `.claude/workspaces/apps/manifest.yaml` with exactly:
  - `name: apps`
  - `scope: named`
  - `default_artifact_root: apps/`
  - `default_planning_root: .spec/workspaces/apps/`
- [ ] Confirm field formatting matches `.claude/workspaces/website/manifest.yaml` (no trailing-slash drift; `named` scope; artifact root equals `apps/`).
- [ ] Do not create a `blueprints/` directory. Add an empty `blueprints/.gitkeep` only if `bun run framework:verify` is observed to require it (F7).

### Workstream B — Registration / discovery

- [ ] Confirm `apps` appears in `listWorkspacePackages()` output (enumerable purely from its manifest — F1).
- [ ] Add a `.claude/workspaces/apps/` directory-level row to `.claude/docs/reference-index.md`, modeled on the `pitch/`/`strategy/` rows, stating: custom client apps at `apps/<app-name>/`, built through the root `issues/` lifecycle, carries no blueprints, consume-only shared deliverables. Related links: `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md` (F8).
- [ ] Confirm (by reading the contract, not by mutating live root state) that `admin-activate-workspace apps` resolves by package name, sets root sentinel `workspace: apps`, creates `.spec/workspaces/apps/`, and may create/reuse the `apps/` artifact root (F3). Do not execute activation in this framework repo.

### Workstream C — Convention documentation

- [ ] In `.claude/docs/llm-context.md`, soften the workspace-definition clause so a `blueprints/` subfolder is optional (the resolver requires only `manifest.yaml`), and add a compact apps mention: apps built through the root `issues/` lifecycle; deliverables at `apps/<app-name>/`; consume-only shared deliverables.
- [ ] In `.claude/docs/framework-overview.md`, add a short dedicated apps note mirroring the `## Pitch Workspace` precedent (there is no flat enumeration to append to).
- [ ] Ensure none of the doc edits imply blueprint execution, skill delegation, skill-gap recommendation, orchestration, or promotion from apps (the locked non-goals).

### Workstream D — Verification & regression

- [ ] Run `bun run framework:verify`; confirm green with the blueprint-less `apps` workspace present (empirically closes OQ1/F7).
- [ ] Run `bun run hooks:typecheck` only if any `.ts` surface is touched (expected: none — this is manifest + docs).
- [ ] Regression: confirm existing workspaces (`website`, `strategy`, `global`, `pitch`, `seo`, `landing-pages`) still resolve and that adding `apps` introduces no duplicate-slug or cross-package blueprint conflict (none expected — apps has no blueprints).
- [ ] Preservation: no change to `dev-build-astro`, the `website` workspace gates, the mini-blueprint walk, or the issues lifecycle scripts.

## Acceptance Criteria

1. `.claude/workspaces/apps/manifest.yaml` exists with `name: apps`, `scope: named`, `default_artifact_root: apps/`, `default_planning_root: .spec/workspaces/apps/`, and `apps` is enumerated as a recognized workspace package.
2. `admin-activate-workspace apps` activates the workspace by package name (no blueprint required): it resolves the package, sets the root sentinel `workspace: apps`, creates `.spec/workspaces/apps/` runtime state, and may create/reuse the named artifact root `apps/`; app deliverables live under `apps/<app-name>/`. Validated by reading the activation contract, not by executing activation in this framework repo.
3. The convention is documented in both configured grounding docs: a corrected, apps-aware `llm-context.md` and a dedicated apps note in `framework-overview.md` — apps are built via the root `issues/` lifecycle with deliverables at `apps/<app-name>/`.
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
- .claude/docs/llm-context.md
- .claude/workspaces/website/manifest.yaml
- .claude/workspaces/strategy/manifest.yaml
- .claude/workspaces/global/manifest.yaml
- .claude/hooks/infrastructure/blueprint-resolution.ts
- .claude/hooks/tests/test-workspace-pathing-migration.ts
- .claude/skills/admin-activate-workspace/SKILL.md
- .claude/workflow/orchestrator/workspace-activation.md
- .claude/workflow/orchestrator/state-and-modes.md
- .claude/workflow/orchestrator/mini-blueprint-plan.md
- .claude/workflow/scripts/contracts-verify.ts
- issues/.scripts/audit-reference-index-drift.ts

## Doc/Code Tensions

- **Seed direction superseded (central).** The seed's `## Recommended Direction` (extend the mini-blueprint walk for free-form steps; add skill-gap recommendation; keep the lane decoupled from the issues lifecycle) is fully replaced by operator-locked decisions: the issues lifecycle *is* the build engine, the mini-blueprint is untouched, and skill delegation/recommendation is dropped. The seed's exclusion "no coupling to the `issues/` lifecycle" inverts to "the issues lifecycle is the intended build path." Recorded so the inherited brief is not silently trusted.
- **Vocabulary divergence.** "Free-form orchestrated build lane" no longer maps to any deliverable; "orchestration" is out of scope entirely. The slug `freeform-build-orchestration` is a legacy label retained only for seed traceability.
- **Activation materialization — lazy doc vs eager scaffolding (real tension; pre-existing, framework-wide).** `.claude/workflow/orchestrator/workspace-activation.md` ("## Lazy Materialization", lines 65–67) says the physical `<workspace>/` directory "appears only when that workspace needs real artifacts," but `ensureSpecExists()` eagerly creates the named artifact root during activation: `.claude/hooks/tests/test-workspace-pathing-migration.ts` (line 229) asserts `fs.existsSync(tempRoot/'website')` "Workspace artifact root created during activation." This fires identically for every `scope: named` workspace; it is not introduced by `apps`. This issue corrects the brief's false lazy promise (former F3) and records the tension; it does **not** reconcile the framework-wide doc/test mismatch — that reconciliation is a separate open item.
- **`llm-context.md` `blueprints/` generalization falsified (real tension; the apps fix).** `.claude/docs/llm-context.md` (line 123) states a workspace "Definition lives at `.claude/workspaces/<package>/` with a `manifest.yaml` and `blueprints/` subfolder." The resolver recognizes a package by `manifest.yaml` alone and `listBlueprintFiles` returns `[]` for a missing `blueprints/` directory (`.claude/hooks/infrastructure/blueprint-resolution.ts`); a blueprint-less `apps` is the first package to falsify the "and `blueprints/` subfolder" clause. Fix: soften that clause to make `blueprints/` optional when documenting `apps` (Workstream C).
- **Resolver vs verifier (resolved).** Confirmed against `blueprint-resolution.ts` that the package resolver recognizes a manifest-only, blueprint-less workspace (F1). The verify chain's index auditor runs `--self-test` only and the real audit is a merge-time git-diff drift report (F8); the workspace verify unit runs in a temp dir and asserts no blueprint (F7). No `framework:verify` gate requires a blueprint or an index row; `apps` is simply the first blueprint-less package, so an empirical verify run is the closure.

## Addendum Log

- 2026-06-22 — Issue imported from seed `issues/open/freeform-build-orchestration.md` and the planning brief sharpened in place via an operator planning grill (three `AskUserQuestion` rounds plus two operator clarifications). Grill re-founded the issue: build engine = root issues lifecycle; root `issues/` home; issues-lifecycle discipline only; skill delegation/recommendation dropped; activatable blueprint-less `apps` named workspace; consume-only shared deliverables; single issue. Independent consultant positions remain pending.
- 2026-06-22 — Both planning consultant independent positions written (Claude and Codex), then one rebuttal round each, then an operator-requested deeper round (rebuttal of the peer's rebuttal). Both converged: manifest-only blueprint-less `apps`, directory-level index row, single issue.
- 2026-06-22 — Planning synthesis. Rewrote `plan.md` into one decision brief. Resolved OQ1 (verify tolerates blueprint-less; empirical run is the closure — F7), OQ2 (index row is a merge-time documentation deliverable, not a verify gate; directory-row unit — F8), OQ3 (both configured grounding docs, once each: a one-clause `blueprints/`-optional correction plus apps mention in `llm-context.md`, and a dedicated apps note in `framework-overview.md` mirroring `## Pitch Workspace`), and OQ4 (per-app naming is per-issue). Corrected the former F3 lazy-materialization claim (falsified by `ensureSpecExists`/`test-workspace-pathing-migration.ts:229`) and reworded Acceptance Criterion 2 to "activation may create/reuse the named artifact root." Recorded two real doc/code tensions (activation lazy-vs-eager; `llm-context.md:123` `blueprints/` generalization). No operator fork remained; brief ready to approve for implementation planning.

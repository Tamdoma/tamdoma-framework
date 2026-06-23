# Implementation Brief

Issue root: `issues/open/freeform-build-orchestration/`
Status: Synthesized execution contract. The planning decision is settled in `planning/plan.md`; this brief is the canonical execution plan. Awaiting operator approval to advance to `I-ready` and run `implement-issue`.

## Inherited Intent Snapshot

- **Requested change**: Register an activatable, blueprint-less `apps` named workspace so custom client apps live at `apps/<app-name>/`, are built through the root `issues/` lifecycle, and can consume `.spec/shared/deliverables/`.
- **Execution outcome sought**: `.claude/workspaces/apps/manifest.yaml` plus the minimal registration/documentation that makes `apps` a recognized, activatable workspace, with `bun run framework:verify` green and a blueprint-less package present.
- **Why this implementation matters now**: First consumers are `tamdoma.ai` and a future subdomain client portal; the operator wants apps to be a first-class part of the client project without inventing new orchestration.
- **Constraints and exclusions**: No new orchestration mode, no mini-blueprint change, no new skills, no skill-delegation/recommendation, no promotion from apps, no blueprints in the workspace, no resolver/activation code changes. Do not run `admin-activate-workspace apps` in this framework checkout. Do not build `tamdoma.ai` or the portal here.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The core deliverable is one manifest plus three documentation edits — no TypeScript, no new abstraction.
- **Execution trigger**: Execution begins once the operator approves this brief and the issue reaches `I-ready`.

## Implementation Scope

In scope, exactly four artifacts plus their verification:

1. `.claude/workspaces/apps/manifest.yaml` — a new four-line named-workspace manifest mirroring `.claude/workspaces/website/manifest.yaml`, with no `blueprints/` directory.
2. One `.claude/workspaces/apps/` directory-level row in `.claude/docs/reference-index.md`.
3. A one-clause correction plus a compact apps mention in `.claude/docs/llm-context.md`.
4. A short dedicated `## Apps Workspace` note in `.claude/docs/framework-overview.md`.

The verification surface is `bun run framework:verify`, run twice (manifest-only, then post-docs), plus a static pre-verify resolver code read.

## Non-Goals

Carried verbatim from `planning/plan.md`:

- No free-form orchestrated build lane; no mini-blueprint extension; no new orchestration mode, schema field, gate, or state-machine change.
- No new skills; no skill-delegation; no skill-gap recommendation behavior.
- No promotion of app outputs into `.spec/shared/deliverables/` (consume-only).
- No `blueprints/` directory inside `.claude/workspaces/apps/`, and no empty `blueprints/.gitkeep` unless a concrete `framework:verify` failure proves a present directory is required (observed-failure repair path only, never a planned fallback).
- No resolver, activation, or lifecycle-script code changes.
- No reconciliation of the framework-wide activation lazy-vs-eager materialization mismatch (recorded in `## Doc/Code Tensions`; framework-wide fix is a separate open item).
- No change to `dev-build-astro` or the `website` workspace gates; not building `tamdoma.ai` or the subdomain portal.

## Deliverables

1. **`.claude/workspaces/apps/manifest.yaml`** — exactly:
   ```yaml
   name: apps
   scope: named
   default_artifact_root: apps/
   default_planning_root: .spec/workspaces/apps/
   ```
   Four lines, mirroring `.claude/workspaces/website/manifest.yaml` with `apps` substituted. The trailing-slash `apps/` is mandatory because `validatePlacement()` requires `default_artifact_root` to equal `<name>/` for `scope: named`. No `blueprints/` directory.
2. **`.claude/docs/reference-index.md`** — one directory-level row for `.claude/workspaces/apps/`, adjacent to the existing `.claude/workspaces/pitch/` and `.claude/workspaces/strategy/` rows, matching their `| Path | Purpose | Related Docs |` column shape and stating the real shape (issues-built, no blueprints, consume-only). A merge-time documentation deliverable, not a `framework:verify` gate.
3. **`.claude/docs/llm-context.md`** — in the `### Workspaces` block, soften the workspace-definition clause (line ~123, "a `manifest.yaml` and `blueprints/` subfolder") to make `blueprints/` optional, and add one compact apps line: apps is a blueprint-less named workspace built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`. Do not restate consume-only (already documented at line ~97, "Any workspace can read these").
4. **`.claude/docs/framework-overview.md`** — a short dedicated `## Apps Workspace` section mirroring the brevity of the existing `## Pitch Workspace` precedent (there is no flat workspace enumeration to append to): apps are custom client apps built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`, consuming `.spec/shared/deliverables/` and promoting nothing back.
5. **Green `bun run framework:verify`** with the blueprint-less `apps` workspace present.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is one YAML file plus three markdown edits; no `.ts` surface is expected to change.

## Risks

Severity-ordered, each tied to the smallest safe fix and explicit verification:

1. **F7 empirical — first blueprint-less package (primary).** `apps` would be the first workspace package with no blueprint, and no shipping workspace lacks one today. The resolver and the temp-dir-only workspace verify unit tolerate a missing `blueprints/` directory by contract, but the full `framework:verify` chain has no live precedent for a zero-blueprint package. Mitigation: (a) statically confirm by code reading that `listWorkspacePackages()` enumerates `apps` from its manifest and `listBlueprintFiles('apps')` returns `[]` when `blueprints/` is absent (`.claude/hooks/infrastructure/blueprint-resolution.ts`); (b) run the manifest-only verify checkpoint to isolate any failure to a four-line diff. The `.gitkeep` escape hatch is used only if that checkpoint is red and the failing chain member specifically requires a present `blueprints/` directory (`.claude/workflow/scripts/contracts-verify.ts`).
2. **Doc-structure scanners (secondary).** Adding a new `## Apps Workspace` H2 to `framework-overview.md` is the most plausible verify-run-#2 failure, because the chain runs `sections:scan`, `test:canonical-section-coherence`, and `test:section-required-fields` (`package.json`). These are not confirmed heading-agnostic. Mitigation: mirror the exact heading/structure of `## Pitch Workspace`; if a scanner fires, match the structure it expects. This is why the post-docs verify run exists.
3. **Markdown table integrity.** A malformed reference-index row breaks the table for any reader. Mitigation: mirror the `pitch/`/`strategy/` rows column-for-column (`.claude/docs/reference-index.md`).
4. **Executing from the stale seed (process).** Before this synthesis the execution contract still read "Pending planning approval" throughout; `implement-issue` executes from `implementation/plan.md`, so a stale plan would mis-drive execution. Mitigation: this synthesis rewrites the plan into the current execution contract (resolved by this brief).
5. **Over-building (scope).** Adding resolver changes, activation changes, skills, or a speculative `blueprints/` folder would violate the locked non-goals because package discovery and blueprint absence already work without new code (`.claude/hooks/infrastructure/blueprint-resolution.ts`). Mitigation: the ordered execution below adds only one manifest and three doc edits; the regression checklist asserts no TypeScript/lifecycle/activation change.
6. **Merge-time drift (accepted, not a verify failure).** Omitting the index row would not fail `framework:verify` but would emit an avoidable `route-back-required` drift row at merge; adding it in the same branch makes the merge-time auditor a no-op for the manifest add (`issues/.scripts/audit-reference-index-drift.ts`).
7. **Accidental root-state mutation.** Running `admin-activate-workspace apps` in this checkout would flip the framework's own root sentinel and eagerly scaffold an `apps/` folder here (`.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`). Mitigation: validate activation by reading the contract only; never execute it here.
8. **Scope drift in prose.** The doc edits must not imply blueprint execution, skill delegation, skill-gap recommendation, orchestration, or promotion from apps. Mitigation: wording stays "built through the root `issues/` lifecycle, consume-only"; re-read all three edits against the non-goals.

## Ordered Execution Structure

Execute strictly in order. The two verify checkpoints are mandatory and isolate F7 from doc-scanner failures.

### Step 0 — Pre-verify resolver code read (no edits)

- Read `.claude/hooks/infrastructure/blueprint-resolution.ts` and confirm `listWorkspacePackages()` enumerates a package from a readable `manifest.yaml` alone, and that `listBlueprintFiles('apps')` returns `[]` when `blueprints/` is absent. This converts F7's "contract says green" into a static checkable claim before any command runs. It does not replace the empirical run.

### Step 1 — Manifest (artifact 1)

- Create `.claude/workspaces/apps/manifest.yaml` with the exact four fields above.
- Diff against `.claude/workspaces/website/manifest.yaml`; confirm only the `apps` / `apps/` / `.spec/workspaces/apps/` substitutions differ (no trailing-slash drift, `scope: named`).
- Do NOT create `blueprints/` or a `.gitkeep`.

### Step 2 — Verify checkpoint #1 (manifest only)

- Run `bun run framework:verify` with only the manifest added. Expected green: the `--self-test` drift/classify auditors do not read the live `.claude/workspaces/` tree, so the missing index row is not an in-chain gate.
- If green: proceed to Step 3.
- If red: record the failing chain member and the exact contract it asserts. Evaluate an empty `blueprints/.gitkeep` ONLY if that member specifically requires a present `blueprints/` directory; otherwise fix the named contract directly. Do not add `.gitkeep` speculatively.

### Step 3 — Registration & documentation (artifacts 2–4)

- Add the `.claude/workspaces/apps/` directory-level row to the workspaces table in `.claude/docs/reference-index.md`, mirroring the `pitch/`/`strategy/` rows.
- Soften `.claude/docs/llm-context.md` so `blueprints/` is optional, and add one compact apps line in `### Workspaces`. Do not restate consume-only.
- Add a short `## Apps Workspace` section to `.claude/docs/framework-overview.md` mirroring `## Pitch Workspace`.
- Re-read all three edits and confirm no prose implies orchestration, blueprint execution, skill delegation/recommendation, or promotion from apps.

### Step 4 — Verify checkpoint #2 (after docs)

- Run `bun run framework:verify` again. This run catches anything the doc edits could trip; watch the doc-structure scanners (`sections:scan`, `test:canonical-section-coherence`, `test:section-required-fields`). Confirm green.

### Step 5 — Activation contract validation (read-only)

- Confirm by reading the contract — not by executing — that `admin-activate-workspace apps` resolves the package by name, sets the root sentinel `workspace: apps`, creates `.spec/workspaces/apps/` runtime state, and may create/reuse the named artifact root `apps/` via `ensureSpecExists()` (`.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`). Do NOT run activation in this checkout.

### Step 6 — Typecheck gate (conditional)

- Run `bun run hooks:typecheck` ONLY if a `.ts` surface was touched. Expected: none — skip otherwise.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-22
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready (control-root lifecycle read during QA)
- Merge readiness: implementation clean; lifecycle not yet in check phase
- Summary: Contract review found the implementation limited to the requested manifest plus three documentation edits. No implementation fixes are required; the control-root lifecycle still reports `I-ready`, so merge readiness awaits the normal implementation-to-check phase handoff.

#### Fix Checklist
- [x] No implementation fixes required by this review.

### Review - Claude

- Last review date: 2026-06-22
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review of the worktree implementation. The changed surface is exactly the four planned artifacts (manifest + three doc edits); an independent `bun run framework:verify` run in the worktree is green (exit 0) with the blueprint-less `apps` package present, empirically closing the F7 risk. No fixes required.

#### Fix Checklist
- [x] No implementation fixes required by this review.

## Regression Checklist

- [x] `bun run framework:verify` green at both checkpoints (manifest-only and post-docs) with the blueprint-less `apps` package present.
- [x] Existing workspaces (`website`, `strategy`, `global`, `pitch`, `seo`, `landing-pages`) still resolve; `apps` adds no duplicate-slug or cross-package blueprint conflict (none expected — apps has no blueprints).
- [x] No change to `dev-build-astro`, the `website` workspace gates, the mini-blueprint walk, or the issues lifecycle scripts.
- [x] No change to resolver (`blueprint-resolution.ts`), activation code, or any `.ts` surface; `hooks:typecheck` run only if that assumption is violated.
- [x] The reference-index table renders correctly (row mirrors the `pitch/`/`strategy/` columns).
- [x] No doc prose implies orchestration, blueprint execution, skill delegation/recommendation, or promotion from apps.

## Rollout Notes

Low risk: additive workspace package plus documentation. No runtime behavior change to existing workspaces. The only empirical uncertainty is F7 (first blueprint-less package surviving the full verify chain), isolated by the manifest-only checkpoint. Activation is not exercised in this checkout; empirical activation belongs to a real client project where an `apps/` artifact root is intended.

## Done Means

The framework recognizes `apps` as an activatable, blueprint-less named workspace; a custom app can be planned, built, checked, and merged entirely through the existing issues mechanism with its files at `apps/<app-name>/`, picking up shared deliverables — and `bun run framework:verify` is green with the blueprint-less package present.

## Grounding Anchors

- issues/config.yaml
- issues/.scripts/lifecycle.ts
- package.json
- .claude/docs/reference-index.md
- .claude/docs/llm-context.md
- .claude/docs/framework-overview.md
- .claude/workspaces/website/manifest.yaml
- .claude/workspaces/strategy/manifest.yaml
- .claude/hooks/infrastructure/blueprint-resolution.ts
- .claude/hooks/tests/test-workspace-pathing-migration.ts
- .claude/skills/admin-activate-workspace/SKILL.md
- .claude/workflow/orchestrator/workspace-activation.md
- .claude/workflow/scripts/contracts-verify.ts
- issues/.scripts/audit-reference-index-drift.ts

## Doc/Code Tensions

- **`llm-context.md` `blueprints/` generalization falsified (the apps fix).** `.claude/docs/llm-context.md` (line ~123) states a workspace "Definition lives at `.claude/workspaces/<package>/` with a `manifest.yaml` and `blueprints/` subfolder." The resolver recognizes a package by `manifest.yaml` alone and `listBlueprintFiles` returns `[]` for a missing `blueprints/` directory (`.claude/hooks/infrastructure/blueprint-resolution.ts`); a blueprint-less `apps` is the first package to falsify the "and `blueprints/` subfolder" clause. This issue applies the one-clause "optional" fix as Deliverable 3.
- **Activation lazy doc vs eager scaffolding (pre-existing, framework-wide).** `.claude/workflow/orchestrator/workspace-activation.md` describes lazy materialization, but `ensureSpecExists()` eagerly creates the named artifact root during activation (`.claude/hooks/tests/test-workspace-pathing-migration.ts` asserts "Workspace artifact root created during activation"). This fires identically for every `scope: named` workspace; it is not introduced by `apps`. This issue does not reconcile it (named as a separate open item); it only avoids relying on the false lazy promise and keeps activation out of this checkout.
- No new tension surfaced during the implementation grounding pass beyond the two carried from planning.

## Addendum Log

- 2026-06-22 — Implementation seed created during seed import. Awaiting planning synthesis and approval before this brief is finalized.
- 2026-06-22 — Implementation synthesis. Both implementation consultant independent positions plus rebuttals complete; transitioned `I-draft -> I-synth` and rewrote this brief from the seed into the execution contract. Synthesis adopted the converged shape: four artifacts (manifest + three doc edits), no `blueprints/`, two-checkpoint verify (manifest-only isolation then post-docs run), a Step-0 pre-verify resolver code read (`listWorkspacePackages()` / `listBlueprintFiles('apps')`), `.gitkeep` strictly as observed-failure repair, activation validated by reading the contract (never run in this checkout), and the doc-structure scanners flagged as the verify-#2 watch surface. No operator fork remained.
- 2026-06-22 — Review by Codex using GPT-5 Codex. Verified the worktree implementation against the contract: changed implementation surface is the requested manifest plus three docs, no `.claude/workspaces/apps/blueprints/`, no TypeScript/lifecycle/activation changes, no activation-created `apps/` or `.spec/workspaces/apps/` root state, and `bun run framework:verify` passed in QA after docs. Control-root lifecycle still reported `I-ready` during review, so merge readiness awaits the normal check-phase handoff.
- 2026-06-22 — Review by Claude using Claude Opus 4.8 (claude-opus-4-8). Phase derived fresh as `C-ready`. Independently re-ran `bun run framework:verify` in the worktree — green (exit 0) with the blueprint-less `apps` package present, empirically closing F7 and the doc-structure-scanner watch (`sections:scan`, `test:canonical-section-coherence`, `test:section-required-fields`). Confirmed the changed surface is exactly the four planned artifacts, no `blueprints/`, no `.ts`/resolver/activation/lifecycle changes, and no accidental `apps/` or `.spec/workspaces/apps/` activation artifacts. Both present reviewer subsections clean → merge-ready; held at `C-ready` (no transition — a normal review never advances to `D-merge`), awaiting operator approval. Review persisted to the control-root `plan.md` where the synthesis and the Codex review subsection live; the worktree `plan.md` copy remains the pre-review snapshot.

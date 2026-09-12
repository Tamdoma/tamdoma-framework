# Tamdoma Framework — Quick Reference for Agents

Tamdoma is an AI-powered project factory. You describe what you want built (website, landing page, e-commerce store, SEO campaign), and the framework breaks that goal into ordered phases, each handled by a specialized AI skill, producing real deliverables.

## Three Zones

- `.claude/` — **The engine.** Skills, blueprints, hooks, orchestrator. You don't edit this; it runs things.
- `.spec/` — **The memory.** Project state, logs, brand info, and shared or intermediate workspace deliverables live here.
- Root folders (such as `website/` or `docs/`) — **The output.** Final shipped artifacts for the active named workspace live here.

The six protected root artifacts cross these broad zones: `admin-fetchmerge`
resolves their co-ownership and provenance rules before committing. The
canonical contract is in [Architecture](architecture.md#protected-root-artifacts).

## Execution Hierarchy

**Workspace > Blueprint > Phase > Skill > Subroutine**

- **Workspace** — A project category (e.g., "website"). Groups related blueprints.
- **Blueprint** — A full playbook for one project type (e.g., "national-brand-website"). Lists every phase from start to finish.
- **Phase** — One ordered step in the blueprint. Phases run sequentially. Some are checkpoints requiring user approval before continuing.
- **Skill** — A specialist AI worker invoked by a phase. Each skill does one type of job (architecture, design, writing, development, testing, admin).
- **Subroutine** — A reusable methodology module a skill can load for specific techniques.

## How Skills Are Scoped

Skills are deliberately sized — not too broad, not too narrow. Each skill produces exactly one class of deliverable. This is enforced by three scope gates:

1. **Direct ask** — A user could request this outcome by name without referencing a parent skill. If not, it's too narrow — make it a subroutine instead.
2. **Single outcome** — It produces one end result. If you need "and" to describe it, it's too wide — split it.
3. **Single reason to change** — Only one kind of requirement change would cause you to modify this skill. Two independent reasons means it's too wide.

For example: `dev-build-astro` (one Astro site build) passes all three gates. A hypothetical `developer` skill (Astro + SvelteKit) fails gate 2 — two deliverable classes. A hypothetical `dev-build-navigation` fails gate 1 — no one asks for just navigation without naming a parent.

Skills also enforce scope through explicit exclusions. `arch-create-ia` defines structure but does NOT write content. `write-content` writes text but does NOT create IA or URL hierarchy. This chain — IA defines structure, wireframe defines section order, content fills in text, mockup renders it visually — shows how each skill maps to exactly one phase.

Subroutines are techniques loaded inside a skill. They pass their own gates: single job, not requestable on their own, and worth their own file (otherwise inline them).

## Skill Inventory

**admin/** — project lifecycle
- `admin-project-init` — Initialize root control-plane state
- `admin-activate-workspace` — Activate or reuse workspace runtime state
- `admin-select-blueprint` — Select a blueprint to start a guided workflow
- `admin-select-extensions` — Add or remove an allowed extension before its attach point in the active blueprint walk
- `admin-project-status` — Display current project status
- `admin-schema-sync` — Check for and apply schema updates
- `admin-fetchmerge` — Fetch and merge latest framework updates
- `admin-apply-framework-update` — Reconcile project state with upstream framework changes
- `admin-pre-update-check` — Analyze committed and mutable local `.claude/` divergence against the exact upstream commit before updating
- `admin-satellite-network-decommission` — Two-stage operator-triggered tear-down for satellite networks with a cooldown window (Stage 1 snapshot + graceful-decay link removal, Stage 2 domain retirement + CF Pages archival)

**arch/** — information architecture
- `arch-create-ia` — Design URL hierarchy, page taxonomy, navigation (does NOT write content)
- `arch-create-wireframe` — Create section-list wireframes (section names and order only)
- `arch-design-landing-wireframe` — Create conversion-optimized landing page wireframes
- `arch-create-analytics-config` — Create GTM/GA4 analytics configuration

**design/** — visual identity and UI
- `design-create-design-system` — Define color palette, typography, Tailwind design tokens
- `design-create-mockup` — Create homepage variant mockups as HTML/Tailwind prototypes; refine a chosen variant into `final.html` from a Lens annotation snapshot
- `design-create-components` — Extract reusable component library from a chosen mockup
- `design-create-compositions` — Produce per-page composition maps linking content to components

Key rule: Local-business projects with `business_scope` `PLB` or `SAB`, supported industries (`plumbing`, `hvac`, `electrical`, `roofing`), homepage, and service-detail or industry-detail pages must satisfy the Local-Business Coverage Contract by including `comp-section-client-gallery` and `comp-section-service-area-grid`.

**write/** — copy and content
- `write-content` — Write website copy for all page types (does NOT create IA)
- `write-draft-landing-copy` — Write conversion-focused landing page copy

**dev/** — code implementation
- `dev-build-astro` — Build a production-ready Astro website from mockups and content
- `dev-build-redirects` — Propose, freeze, and emit reviewed static redirect rules without running a build

**test/** — verification and QA
- `test-verify` — Verify phase outputs against upstream artifacts, including render-layer slices such as `verify/render-coverage` for body/meta-presence and `verify/meta-content-coverage` for deterministic meta semantics
- `test-audit-deliverable` — Validate deliverables against specs with structured QA reports
- `test-audit-technical-seo` — SEO planning, validation, and crawlability audits

**meta/** — framework self-authoring
- `meta-create-skill` — Build new skills with folder structures and definitions
- `meta-create-blueprint` — Generate multi-phase workflow blueprints
- `meta-update-skill-subroutines` — Add/update subroutines in existing skills

**cast/** — team communications
- `cast-satellite-status-report` — Render a no-JS HTML status report for a satellite network at `seo/satellite-network/<network_id>/STATUS.html`
- `cast-draft-changelog` — Draft an honest client-facing changelog from the session narrative and real modified files, emitted under `.spec/broadcasting/deliverables/client-changelog/`

## Init Lifecycle

Three commands set up a project before work begins:

1. `/admin-project-init` — Creates root control-plane state at `.spec/orchestrator/state.md` and authoritative mode config at `.spec/config.md`
2. `/admin-activate-workspace` — Creates or reuses workspace runtime state under `.spec/workspaces/<name>/`
3. `/admin-select-blueprint` — Picks the blueprint (playbook) that drives the phase sequence

After init, the orchestrator runs phases in order.

## Deliverables

- **Shared** (`.spec/shared/deliverables/`) — Cross-project assets like brand tokens (colors, fonts, spacing). Any workspace can read these.
- **Workspace** (`.spec/workspaces/<name>/deliverables/`) — Project-specific outputs (site maps, mockups, design components). Skills read shared assets and write workspace-specific deliverables.
- **Final named-workspace artifacts** (`<active artifact_root>/`) — Shipped outputs may use `outputs.deliverable_path` or `outputs.deliverable_dir` beneath the active named workspace root. This authority does not apply to logs, global workspaces, inactive workspaces, or caller-invented roots.

## State Structure

- `.spec/orchestrator/` — Root project-level state (control plane)
- `.spec/workspaces/<name>/orchestrator/` — Current phase and runtime state per workspace
<<<<<<< HEAD
- `.spec/workspaces/<name>/orchestrator/resume-state.md` — Workspace Resume State used only when a workspace is parked at `workflow_state: awaiting_operator_resume`; schema `1.3.0` records a handoff path and digest with an explicit `armed_gate` (unconfirmed next-phase handoff) role, or an `empty` role for a park with nothing queued and no path or digest, plus the dispatch cue, carried-forward evidence, and a decision register classified by operator, framework, or judgment authority. Before authorization, startup re-grounds boundary-touching judgment entries against current framework docs and reports each as confirmed or rejected.
=======
- `.spec/workspaces/<name>/orchestrator/resume-state.md` — Workspace Resume State used only when a workspace is parked at `workflow_state: awaiting_operator_resume`; schema `1.3.0` records a handoff path and digest with an explicit `armed_gate` (unconfirmed next-phase handoff) or `reentry_reference` (already-run handoff provenance) role, or an `empty` role for a park with nothing queued and no path or digest, plus the dispatch cue, carried-forward evidence, a decision register classified by operator, framework, or judgment authority, and an `archive` pointer pinning the sha256 digest of `resume-state-archive.md`, which holds retired register entries and is never parsed at resume. Before authorization, startup re-grounds boundary-touching judgment entries against current framework docs and reports each as confirmed or rejected.
>>>>>>> 802cbbbb3 (feat(resume-state-retention): digest-pinned archive sidecar for retired registers)
- `.spec/workspaces/<name>/orchestrator/invariants/INV-N.md` — Operator-declared run-scoped invariants propagated into subsequent active-workspace handoffs
- `.spec/workspaces/<name>/deliverables/` — This workspace's outputs
- `.spec/workspaces/<name>/logs/` — Execution history
- `.spec/shared/` — Brand info and cross-workspace assets

## Issue Lifecycle Vocabulary

- **Issue lifecycle phase** means the authoritative value in control-root `issues/open/<slug>/state.yaml` or `issues/open/<series>/state.yaml`. Issue paths are slug-only or `NN`-marker-only and do not encode lifecycle phase.
- **Lifecycle control root** means the primary checkout that owns authoritative lifecycle state writes, including standalone `state.yaml` and series state, plus checkpoint commits for `issues/open/**`.
- **Implementation root** means a managed issue worktree used for code and editable issue artifacts such as `plan.md`, `claude.md`, and `codex.md` on its worktree branch; it does not own lifecycle state writes.
- **Inert issue snapshot** means any `issues/open/**` copy inside a managed worktree. It may be stale or absent, and lifecycle tooling must not require it as an authority; merge absorbs own issue-artifact drift back to the control-root version.
- **Series index** means `SERIES.md` as a stateless locator table: `Order | Mode | Leaf | File`. It does not carry lifecycle phase.
- **Execution marker** means the `NNp-` or `NNs-` segment on series leaf artifacts. It is separate from lifecycle phase and separate from blueprint phases.
- **Config-grounded issue skills** means the global issue lifecycle skills read `issues/config.yaml`; `grounding: none` disables framework grounding, while configured `index` and `docs` paths are grounding entry points, not the boundary. Grounding is the framework files actually read from those entry points and any configured live surfaces; verification is checking a cited contract against a live surface and recording whether it is `confirmed` or `diverged`.

## How Things Are Created

### Workspaces
- Definition lives at `.claude/workspaces/<package>/` with a `manifest.yaml` and optional `blueprints/` subfolder.
- `manifest.yaml` declares: `name`, `scope` (`named` or `global`), `default_artifact_root`, `default_planning_root`.
- Runtime state is separate at `.spec/workspaces/<package>/` (orchestrator state, deliverables, logs) — created by the launcher, not the framework.
- Named workspaces have a fixed `artifact_root` (e.g., `website/`). Global workspace has no fixed root.
- The `apps` workspace is blueprint-less; custom apps are planned and built through the root `issues/` lifecycle, with deliverables at `apps/<app-name>/`.

### Blueprints
- Single `.md` file at `.claude/workspaces/<package>/blueprints/<name>.md`.
- Frontmatter: `name`, `version`, `type: blueprint`, `workspace_package`, `workspace_scope`, `artifact_root`, `planning_root`, `phases` array.
- Each phase entry requires: `name`, `skill`, `checkpoint` (bool). Optional: `scope`, `subroutines`, `parallelizable`.
- Must have minimum 2 phases and at least 1 checkpoint.
- Body includes: workflow diagram, phase narratives, handoff criteria, skill gap analysis.
- Created via `meta-create-blueprint`.

### Skills
- Folder at `.claude/skills/<prefix>-<name>/` containing `SKILL.md`, `kit/quickref.md`, `scripts/`.
- `SKILL.md` frontmatter: `name`, `version`, `_schema_version: "3.0.1"`, `description` (40–80 words), `model`, `tools`, `output-type` (`artifact` or `log`), `workspace`.
- Name pattern: `[prefix]-[action]-[object]`. Prefix must be one of: `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- Process always starts with `Step 0: Load Handoff (BLOCKING)` — skills halt on missing inputs, never search or invent data.
- Optional subfolders: `subroutines/`, `libraries/`.
- Created via `meta-create-skill`.

### Subroutines
- File at `<skill-folder>/subroutines/<partition>/<name>.md` (e.g., `arch-create-ia/subroutines/detection/business-scope.md`).
- ID is exactly two kebab-case segments: `<partition>/<name>`.
- Partition folders (such as `detection/`, `mapping/`, `planning/`, `validation/`) are created as needed.
- The parent skill's `SKILL.md` lists all subroutines in a `## Subroutines` table. Invocation is via `subroutines: [<partition>/<name>]` in the handoff input.
- Subroutines are not requestable on their own — they only run inside their parent skill.
- Created via `meta-update-skill-subroutines`.

## Key Rules

- Skills are found by direct invocation or catalog registry (no semantic search).
- Hooks enforce quality automatically.
- Checkpoints pause execution for user review.
- Every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer.
- Section-shape alignment across writer, composition, extractor, and component surfaces halts with `SECTION_SHAPE_UNDECLARED`, `SECTION_SHAPE_MISMATCH`, or `COMPONENT_SHAPE_UNDECLARED`.
- Active workspace operator invariants are declared as `INV-N.md`; the resolver carries them through `operator_invariant_refs[]` and the handoff validator blocks silent drops.
- Navigation-resident inventories render through composition `dataSource` and derived canonical datasets, not writer-authored entity enumeration.
- The orchestrator manages phase sequencing — it is the project manager.
- The orchestrator dispatches skills through the `Skill` tool with a handoff path, normalized at PreToolUse by `.claude/hooks/infrastructure/enforcement/normalize.ts`.
- Integrations live at `integrations/` and talk to external APIs.

## One-Liner

You pick a blueprint. The orchestrator runs its phases. Each phase calls a skill. Skills produce deliverables. Hooks keep quality high. You approve at checkpoints. The finished product lands in your root folder.

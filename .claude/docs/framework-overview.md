# Tamdoma Framework — How It All Works

A bird's-eye explainer for anyone new to the framework.
No code knowledge required.

---

## The Big Picture (30 Seconds)

Tamdoma is an AI-powered project factory. You describe what you want built
(a website, a landing page, an e-commerce store, an SEO campaign, a Google Ads campaign), and the framework breaks that goal into an ordered sequence of steps — each handled by a specialized AI "skill" — to produce real, finished deliverables.

Think of it like a **digital agency inside your terminal**, where every
department (architecture, design, copywriting, development, QA) is an AI
skill that knows its craft, follows a playbook, and hands its work to
the next department automatically.

---

## Getting Started — The Init Lifecycle

Before any work begins, three commands set up the project:

```
/admin-project-init  →  /admin-activate-workspace  →  /admin-select-blueprint
     (root state)           (workspace state)             (playbook)
```

1. **Project init** creates the root control-plane state (`.spec/orchestrator/state.md`) and authoritative mode config (`.spec/config.md`).
2. **Activate workspace** creates or reuses workspace runtime state under `.spec/workspaces/<name>/`.
3. **Select blueprint** picks the playbook that drives the phase sequence.

After these three steps, the orchestrator begins running phases.

---

## Branch 1 — The Three Zones

Everything in the project lives in one of three zones.
Each zone has a clear job:

```
YOUR PROJECT ROOT
│
├── .claude/          THE FRAMEWORK        (the machine)
├── .spec/            THE PROJECT TRUTH    (the memory)
└── website/          THE DELIVERABLES     (the output)
    docs/
    (other root folders)
```

### What each zone does

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   .claude/   =   THE MACHINE                                │
│                                                             │
│   This is the engine. It contains:                          │
│     - Skills        (the workers — design, write, build)    │
│     - Blueprints    (the playbooks — step-by-step plans)    │
│     - Hooks         (the guardrails — quality enforcement)  │
│     - Orchestrator  (the manager — runs the show)           │
│                                                             │
│   You don't edit this. It runs things for you.              │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   .spec/   =   THE MEMORY                                   │
│                                                             │
│   This is where all project knowledge lives:                │
│     - Root state (.spec/orchestrator/) — project-level      │
│     - Workspace state (.spec/workspaces/<name>/) — per-     │
│       workspace handoffs, logs, and deliverables            │
│     - Shared assets (.spec/shared/) — brand info and        │
│       cross-workspace deliverables                          │
│     - Durable framework patches (.spec/patches/)            │
│                                                             │
│   Root owns the control plane. Workspaces own runtime.      │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   Root folders (website/, docs/, etc.)   =   THE OUTPUT     │
│                                                             │
│   These are the actual things you ship:                     │
│     - Built websites ready to deploy                        │
│     - Production code, assets, pages                        │
│                                                             │
│   This is what your clients see and what goes live.         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### A simple analogy

| Zone       | Analogy                      |
|------------|------------------------------|
| `.claude/` | The factory and its workers  |
| `.spec/`   | The project binder and notes |
| Root folders | The finished product on the shelf |

Six protected root artifacts cross this simple three-zone model. Framework
updates resolve them in one pre-commit ownership transaction; see
[Protected Root Artifacts](architecture.md#protected-root-artifacts).

---

## Branch 2 — The Execution Hierarchy

This is how work actually flows, from top to bottom.

```
  WORKSPACE                     "What kind of project is this?"
      │
      ▼
  BLUEPRINT                     "What's the full game plan?"
      │
      ▼
  PHASE  →  PHASE  →  PHASE    "What step are we on right now?"
      │
      ▼
  SKILL                         "Who does this step?"
      │
      ▼
  SUBROUTINES                   "What specific techniques do they use?"
```

Let's walk through each level.

---

### Level 1: Workspaces — "What kind of project is this?"

A workspace is a **project type**. It groups together all the blueprints
that belong to one category of work.

```
┌──────────────────────────────────────────────────────┐
│                    WORKSPACES                        │
│                                                      │
│   ┌──────────────┐       ┌──────────────────────┐    │
│   │   "website"  │       │      "global"        │    │
│   │              │       │                      │    │
│   │  Blueprints  │       │  Shared templates    │    │
│   │  for building│       │  and cross-project   │    │
│   │  websites    │       │  blueprints          │    │
│   └──────────────┘       └──────────────────────┘    │
│                                                      │
└──────────────────────────────────────────────────────┘
```

**Analogy:** Workspaces are like departments in a company.
The "website" department handles all website projects.

---

### Level 2: Blueprints — "What's the full game plan?"

Each workspace contains **blueprints** — complete playbooks for a
specific type of project. A blueprint lists every phase needed from
start to finish.

```
┌─────────────────────────────────────────────────────────────────┐
│              WEBSITE WORKSPACE — BLUEPRINTS                     │
│                                                                 │
│   ┌─────────────────┐  ┌─────────────────┐                      │
│   │  National Brand  │  │  Local Business │                     │
│   │  Website         │  │  Website        │                     │
│   │                  │  │                 │                     │
│   │  36 phases       │  │  37 phases      │                     │
│   │  Full branding   │  │  SEO-focused    │                     │
│   │  + SEO + content │  │  + maps + local │                     │
│   │  + client review │  │  + client review│                     │
│   └─────────────────┘  └─────────────────┘                      │
│                                                                 │
│   ┌─────────────────┐  ┌─────────────────┐                      │
│   │  E-commerce      │  │  Advertising    │                     │
│   │  Website         │  │  Landing Page   │                     │
│   │                  │  │                 │                     │
│   │  Product catalog │  │  25 phases      │                     │
│   │  + payments      │  │  Quick, focused │                     │
│   │  + checkout      │  │  conversion page│                     │
│   │  + client review │  │  + client review│                     │
│   └─────────────────┘  └─────────────────┘                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Analogy:** If a workspace is a department, a blueprint is a
Standard Operating Procedure (SOP) — the exact recipe for how
to deliver a specific type of project.

---

### Level 3: Phases — "What step are we on right now?"

A blueprint breaks the project into **phases** — ordered steps
that run one after another. Some phases need your approval before
the next one starts (checkpoints).

Here's the checkpoint cadence for a typical National Brand Website blueprint:

```
Project Init
    |
    v
Info Gathering ◆ -> Information Architecture ◆
    |
    v
Wireframing -> SEO Planning -> Content -> Design -> Mockups
    |
    v
Lens Client Review ◆ <-> Mockups Refine ◆
    |
    v
Components -> Compositions -> Development -> QA
    |
    v
Deployment Prep ◆ -> Bring-Up -> Analytics -> Go-Live
    |
    v
SEO Audit Offer ◆ -> optional SEO Fix -> SEO Fix Return ◆
    |
    v
URL Indexing ◆ -> Complete

◆ = Checkpoint: you review or perform the named operator action before moving on
```

The Client Review ⇄ Refine pair is a loop: the client annotates
the published mockup (via the partner mockup host, Lens), the
refine phase applies the edits into the canonical homepage file,
and the loop repeats until you approve the result. Deployment Prep
also pauses so the operator can push the prepared repository before
Workers bring-up begins.

**Analogy:** Phases are like stations on an assembly line.
The car body gets welded at station 1, painted at station 2,
and so on. Each station is a specialist.

---

### Level 4: Skills — "Who does this step?"

Each phase calls a **skill** — a specialist AI worker that knows
exactly how to do one type of job.

When a phase calls a skill, the orchestrator uses the canonical Skill lane, normalized at PreToolUse by `.claude/hooks/infrastructure/enforcement/normalize.ts`: a `Skill` tool call whose argument is the handoff path. This lets PreToolUse validate the handoff and open the declared-output window before the worker runs; the skill's SKILL.md `!` lines inject the resolved route's principles, libraries, and subroutine documents into context.

The framework's canonicalization anchor is `.claude/hooks/infrastructure/enforcement/normalize.ts`. The canonicalization map there and the prose canonical here and in `orchestrator.md`/`llm-context.md` form a coordinated pair. Any future upstream rename of the canonical spawn tool requires updating both in one PR.

```
┌─────────────────────────────────────────────────────────────────┐
│                    SKILL CATEGORIES                             │
│                                                                 │
│   CATEGORY      WHAT THEY DO                    EXAMPLES        │
│   ─────────     ──────────────────────────      ──────────      │
│   arch-         Plan structure & systems        Site maps,      │
│                                                 wireframes,     │
│                                                 analytics       │
│                                                                 │
│   design-       Create visual designs           Design systems, │
│                                                 mockups,        │
│                                                 components      │
│                                                                 │
│   write-        Write content & copy            Page content,   │
│                                                 landing copy    │
│                                                                 │
│   dev-          Build & code                    Astro sites     │
│                                                                 │
│   test-         Review & validate               SEO audits,     │
│                                                 code review,    │
│                                                 QA testing      │
│                                                                 │
│   admin-        Manage the project              Launch, resume, │
│                                                 merge, status   │
│                                                                 │
│   cast-         Communicate externally          Discord updates │
│                                                                 │
│   meta-         Improve the framework itself    Create new      │
│                                                skills/blueprints│
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Analogy:** Skills are the employees. The architect draws the
floor plan, the designer picks the colors, the writer fills
the pages, the developer builds it, and QA checks the work.

---

### Level 5: Subroutines — "What specific techniques do they use?"

Skills can load **subroutines** — small, reusable methodology
modules that give the skill extra instructions for a specific task.

```
   SKILL: arch-create-ia (Information Architecture)
      │
      ├── subroutines: [detection/business-scope]
      │     "Figure out what the business actually does"
      │
      ├── subroutines: [detection/business-model]
      │     "Identify how they make money"
      │
      ├── subroutines: [mapping/solution-hierarchy]
      │     "Organize services into a logical tree"
      │
      ├── subroutines: [mapping/content-hub]
      │     "Plan content clusters for SEO"
      │
      └── subroutines: [structure/url-design]
            "Design clean, SEO-friendly URLs"
```

**Analogy:** If a skill is an employee, subroutines are the
specific techniques in their training manual. A designer knows
how to create mockups (the skill), and within that they use
specific techniques like "variant planning" (the subroutine).

---

## Deliverables — Where the Work Product Lives

Deliverables are the **actual files produced** by skills during
execution. Shared and intermediate workspace deliverables live in `.spec/`
and are split into two buckets:

```
┌─────────────────────────────────────────────────────────────────┐
│                       DELIVERABLES                              │
│                                                                 │
│   .spec/                                                        │
│     │                                                           │
│     ├── shared/deliverables/         SHARED DELIVERABLES        │
│     │     │                                                     │
│     │     └── design/                                           │
│     │           └── brand-tokens/    Colors, fonts, spacing     │
│     │                                that apply to ALL projects │
│     │                                                           │
│     └── workspaces/                                             │
│           └── website/                                          │
│                 └── deliverables/     WORKSPACE DELIVERABLES    │
│                       │                                         │
│                       └── design/    Design files specific      │
│                                      to THIS website project   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Shared Deliverables — `.spec/shared/deliverables/`

These are **cross-project assets** that any workspace can use.

- Brand tokens (colors, typography, spacing) that define your
  company's visual identity
- Anything that should stay consistent no matter what project
  you're building

Think of it as your **brand headquarters** — the single source
of truth for "what does our brand look like?"

### Workspace Deliverables — `.spec/workspaces/<name>/deliverables/`

These are **project-specific outputs** produced by the skills
during that particular project.

- The site map for *this* website
- The mockups for *this* landing page
- The design components for *this* e-commerce store

Think of it as the **project folder** — everything created
specifically for the job at hand.

### Final Named-Workspace Artifacts — `<active artifact_root>/`

Final shipped outputs may be declared through `outputs.deliverable_path` or
`outputs.deliverable_dir` beneath the resolved artifact root of the active
named workspace, such as `website/` or `seo/`. That authority does not extend
to `outputs.log_path`, global workspaces, inactive or other workspace roots,
or roots supplied only by the caller.

### How they connect

```
  Shared Deliverables                 Workspace Deliverables
  (your brand DNA)                    (this project's work)
        │                                      │
        │    ┌──────────────────────┐          │
        └───>│    SKILL EXECUTION   │<─────────┘
             │                      │
             │  Skills READ shared  │
             │  assets and WRITE    │
             │  workspace-specific  │
             │  deliverables.       │
             │                      │
             │  When something is   │
             │  useful for ALL      │──── "promote" ───> Shared
             │  projects, it gets   │
             │  promoted to shared. │
             └──────────────────────┘
```

---

## Integrations

The framework can bridge to external apps and tools through an integrations layer at `integrations/`. Each integration provides a `config.yaml` and is auto-discovered by the framework's registry. Integrations are not services — the framework does not host or manage the external tool's runtime; it reaches it over HTTP, SSH, or a pinned local CLI. Command-bearing integrations run through the one canonical entrypoint: `bun run integration <slug> <command>`.

---

## Pitch Workspace

The `pitch` workspace owns client-facing pitch presentation workflows. Its first blueprint, `client-pitch-presentation`, sequences setup, outline, dedicated pitch copy, narration synthesis, Hyperframes composition and render, assembly, post-approval publish, and deployment.

## Apps Workspace

The `apps` workspace owns custom client apps. It has no blueprints; apps are planned and built through the root `issues/` lifecycle, write deliverables under `apps/<app-name>/`, consume `.spec/shared/deliverables/`, and promote nothing back.

## Integration Capabilities

Integrations declare no kind taxonomy. Each config carries the universal `integration` and `status` fields plus only the optional capability blocks the tool actually has: `profiles` (named credential environments), `auth` (HTTP session exchange, requires profiles), `commands` (runner commands, `doctor` mandatory), `cli` (pinned local CLI), and `settings` (the validated settings bucket). Lens declares profiles + auth + commands + settings; seo-spider declares profiles + commands + settings with SSH inside its own commands; Hyperframes is config-only with cli + settings.

---

## Operator Invariants, Handoffs, And Deferrals

Operator invariants are workspace-run obligations declared as `INV-N.md` files under `/.spec/workspaces/<workspace>/orchestrator/invariants/`. Once declared, the resolver writes applicable refs into subsequent active-workspace handoffs as `operator_invariant_refs[]`, and the handoff validator blocks silent drops. Phase deferrals move known work to a later phase through blueprint and handoff planning; invariants bind the current run until explicitly superseded.

### Session-Boundary Continuity

<<<<<<< HEAD
Workspace Resume State extends handoff intent across a session boundary without making resume automatic. Before operator-initiated compaction, `admin-create-resume-state` parks one handoff path, digest, and explicit role in `/.spec/workspaces/<workspace>/orchestrator/resume-state.md`, classifies carried decisions by operator, framework, or judgment authority in the schema `1.3.0` decision register, then sets workspace `workflow_state: awaiting_operator_resume`. An `armed_gate` is an unrun handoff and must still have `user_confirmation.proceed: false`; an `empty` parks a workspace with nothing queued and carries no path or digest. On the next startup, the orchestrator reads that artifact before relying on summary-only context, verifies the role-specific evidence, then re-grounds boundary-touching judgment entries against current framework docs and reports each as confirmed or rejected before asking the operator for explicit dispatch authorization. Operator-authorized decisions remain final and are excluded from re-grounding.
=======
Workspace Resume State extends handoff intent across a session boundary without making resume automatic. Before operator-initiated compaction, `admin-create-resume-state` parks one handoff path, digest, and explicit role in `/.spec/workspaces/<workspace>/orchestrator/resume-state.md`, classifies carried decisions by operator, framework, or judgment authority in the schema `1.3.0` decision register, retires superseded or closed register entries into a digest-pinned `resume-state-archive.md` sidecar, then sets workspace `workflow_state: awaiting_operator_resume`. The readiness gate verifies the pinned archive digest without parsing the archive. An `armed_gate` is an unrun handoff and must still have `user_confirmation.proceed: false`; a `reentry_reference` names an already-run handoff and must still have a finalized ledger record; an `empty` parks a workspace with nothing queued and carries no path or digest. On the next startup, the orchestrator reads that artifact before relying on summary-only context, verifies the role-specific evidence, then re-grounds boundary-touching judgment entries against current framework docs and reports each as confirmed or rejected before asking the operator for explicit dispatch authorization. Operator-authorized decisions remain final and are excluded from re-grounding.
>>>>>>> 802cbbbb3 (feat(resume-state-retention): digest-pinned archive sidecar for retired registers)

---

## Skill Discovery

Skills are found through **direct invocation** (you name the command or skill) and a **catalog-only registry** that reads each skill's `SKILL.md` `description:` field. There is no semantic search layer. For details, see [Semantic Routing](semantic-routing.md).

---

## The Full Picture — Everything Together

In the full flow, phase-to-skill execution moves through the canonical Skill lane before a skill writes deliverables and logs.

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   YOU: "I need a national brand website"                        │
│                                                                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│  .claude/  ORCHESTRATOR                                         │
│                                                                 │
│  "Got it. Let me find the right playbook."                      │
│                                                                 │
│   1. Picks workspace: "website"                                 │
│   2. Picks blueprint: "national-brand-website"                  │
│   3. Reads your brand info from .spec/shared/business/          │
│   4. Starts running phases in order                             │
│                                                                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │
         ┌──────────────────┼──────────────────┐
         ▼                  ▼                  ▼
 ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
 │  PHASE 1     │  │  PHASE 2     │  │  PHASE 3     │
 │  Info        │  │  Site Map &  │  │  Wireframes  │    ...
 │  Gathering   │  │  URL Design  │  │              │
 │              │  │              │  │              │
 │  skill:      │  │  skill:      │  │  skill:      │
 │  (manual)    │  │  arch-       │  │  arch-       │
 │              │  │  create-ia   │  │  create-     │
 │  YOU fill in │  │              │  │  wireframe   │
 │  your brand  │  │  subroutines:│  │              │
 │  details     │  │  - biz scope │  │              │
 │              │  │  - biz model │  │              │
 │              │  │  - url design│  │              │
 └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
        │                 │                 │
        ▼                 ▼                 ▼
 ┌────────────────────────────────────────────────────┐
 │                                                    │
 │   .spec/  PROJECT TRUTH                            │
 │                                                    │
 │   shared/business/        Your brand, goals, etc.  │
 │   shared/deliverables/    Cross-project assets     │
 │   workspaces/website/                              │
 │     ├── deliverables/     This project's outputs   │
 │     ├── logs/             What happened and when   │
 │     └── orchestrator/     Current phase & state    │
 │                                                    │
 └────────────────────────────┬───────────────────────┘
                              │
                              ▼
 ┌────────────────────────────────────────────────────┐
 │                                                    │
 │   website/   FINAL DELIVERABLE                     │
 │                                                    │
 │   The actual built website, ready to deploy.       │
 │   This is what your client sees.                   │
 │                                                    │
 └────────────────────────────────────────────────────┘
```

---

## Quick Reference — Key Concepts

| Concept         | What it is                                         | Analogy                        |
|-----------------|----------------------------------------------------|--------------------------------|
| **Workspace**   | A category of projects (e.g., "website")           | A department                   |
| **Blueprint**   | A full playbook for one project type               | A standard operating procedure |
| **Phase**       | One step in the playbook                           | A station on the assembly line |
| **Checkpoint**  | A pause where you review before continuing         | A quality gate                 |
| **Skill**       | An AI specialist that does one type of work        | An employee / craftsperson     |
| **Subroutine**  | A reusable technique a skill can load              | A page from the training manual|
| **Extension**   | A named bundle of phases a blueprint inserts when selected (see [extensions](extensions.md)) | An add-on module |
| **Orchestrator**| The manager that runs phases in order              | The project manager            |
| **Hooks**       | Automated checks that enforce quality rules        | The compliance department      |
| **Default browser path** | Agent-driven browser work defaults to [`connectors/browser-automation`](browser-default.md), with packs only for deduplicated recipes | The standard browser lane |
| **Canonical Data Source** | A framework-owned inventory rendered through composition `dataSource`, derived from `_navigation-spec.json` instead of writer copy | The shared parts bin |
| **Shared Deliverables** | Brand assets used across all projects      | Brand headquarters             |
| **Workspace Deliverables** | Files produced for one specific project | The project folder             |
| `.claude/`      | The framework engine (skills, blueprints, hooks)   | The factory                    |
| `.spec/`        | Project knowledge, state, and intermediate outputs | The filing cabinet             |
| Root folders    | The final shipped product                          | The product on the shelf       |

---

## Verification

Blueprints also carry a `## Phase Contracts` section that classifies phase boundaries as blocking, advisory, or intentionally no-blocking. `framework:verify` scans that section so cross-phase promises name an existing enforcement layer before a downstream phase relies on them.

Scripts wired into `bun run framework:verify` must not source canonical live issue data from `issues/open/`: live `issues/open/<slug>/state.yaml`, live issue folders, `SERIES.md` rows, and root seeds are mutable lifecycle surfaces, not fixtures. The registered Root Artifacts `issues/.scripts/lifecycle.ts` and `issues/config.yaml` may be imported/read as durable lifecycle law and configuration; the lifecycle module's `--self-test` lane is fixture-only and verification-safe, while `--audit-bridge` remains an explicit live-issue audit outside `framework:verify`.

Hook tests wired through `hooks:selftest` and `hooks:parity` run under the root `bunfig.toml` `[test] preload`, which redirects the framework-owned `.spec/` fixture root to a fresh temporary directory. Tests seed state through the shared fixture helpers or inject an effective-phase resolver; production hook processes still default to the consumer's live `.spec/`. Verification must not read from or write to the consumer's live `.spec/` tree.

For issue worktree flows, the primary checkout is the lifecycle control root for authoritative `issues/open/**` writes and checkpoint commits. Managed worktrees are implementation roots: their copied `issues/open/**` artifacts are inert snapshots that may be stale or absent, while lifecycle tooling resolves authoritative state writes back to the control root and the merge path reconciles worktree-carried issue artifacts to the control-root version, stopping only on cross-issue artifact deltas.

---

## One-Liner Summary

> **You pick a blueprint. The orchestrator runs its phases.
> Each phase calls a skill. Skills produce deliverables.
> Hooks keep quality high. You approve at checkpoints.
> The finished product lands in your root folder, ready to ship.**

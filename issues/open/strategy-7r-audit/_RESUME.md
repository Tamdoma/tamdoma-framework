# RESUME — strategy-7r-audit series (post-compaction handoff)

> Working note for continuing the `/consult-issue` materialization of series `strategy-7r-audit`.
> Delete this file once the series is finalized and the sweep is closed. It is invisible to the
> lifecycle scanners (a non-marker file at the series root), so it does not affect state.

## Mission (one line)

Extract the 7R marketing methodology from the source repo, integrate it into tamdoma-framework as
committed `_shared/libraries` canon, build a runnable `strategy` workspace + `7r-audit` blueprint +
skills/subroutines, and produce a canonical R0–R7 reference 7R audit promoted to a shared deliverable.

## Paths

- **Target (here):** `D:/Code/Tamdoma/tamdoma-framework`
- **Source (7r-extract):** `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`
  - The parent seed's relative `.claude/...` anchors are **source-relative** (resolve under 7r-extract), NOT target-relative. (Doc/Code Tension recorded in every leaf plan.md.)
- **Parent seed:** `issues/open/7r-framework.md` (still describes "extraction only" — see "Optional" below).

## Settled decisions (from a 3-batch + follow-up planning grill — all locked)

1. **Scope:** Extract **+ integrate + full machinery** (overrides the seed's extraction-only non-goal).
2. **Knowledge home:** extracted 7R method → `.claude/skills/_shared/libraries/` (committed canon). Includes the **4 craft docs this repo lacks**: `conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md` (verified absent here; the canon libs humanizer-*/digital-pr-angles/motion-vocabulary/impeccable-design-contract/html-artifact-fidelity/markdown-leak-walker/meta-slice ARE present and are excluded by the target-ownership rule).
3. **Machinery:** new `.claude/workspaces/strategy/` (manifest + blueprints) + a `7r-audit` blueprint + a **small set of skills with rich subroutines** (operator preference). Skill family deferred to the 08s/09s skill-gap analysis (no `intel`/`strategy` prefix exists; bias `test-audit-*` like seo's audit blueprints, reuse existing skills, add `arch-*`/`write-*` only for independently-requestable artifacts).
4. **Deliverable:** the **7R audit** = a per-run blueprint **deliverable**, **R0–R7 (8 stages)**, landing at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<slug>/`, **promoted to** `.spec/shared/deliverables/audit/7r-audit/<slug>/`. Audit model = **"both: reference + reusable"** — build the reusable libraries/blueprint/skills AND author one canonical reference audit (10s).
5. **Leftover sweep:** 5 read-only Explore agents, run **now (plan-completeness)** against the 7r-extract source to find knowledge the 6 extraction bundles missed; fold gaps into the plan.md addenda. STILL OWED (see Remaining).
6. **Series shape:** approved 4 phases / 11 leaves (re-derived from scratch).

## Series structure (DONE on disk)

```
issues/open/strategy-7r-audit/
  SERIES.md                                   [DONE]
  state.yaml                                  [DONE — written + committed (6a657e60); audit-bridge green]
  01-knowledge-extraction/   (6 parallel; barrier before 02)
    01p-persuasion-doctrine/   02p-substrate-ontology/   03p-journey-canon/
    04p-intel-method/          05p-execution-method/      06p-craft-principles/
  02-knowledge-integration/  (sequential; barrier before 03)
    07s-coherence-and-landing/
  03-machinery-build/        (sequential; barrier before 04)
    08s-workspace-and-blueprint/   09s-strategy-skills/
  04-deliverable-and-qa/     (sequential; final)
    10s-reference-audit/   11s-integration-qa/
```

**Leaf keys** (for `createSeriesState`, in order): `persuasion-doctrine, substrate-ontology, journey-canon, intel-method, execution-method, craft-principles, coherence-and-landing, workspace-and-blueprint, strategy-skills, reference-audit, integration-qa`.

## What is DONE

- Full folder tree + 6 files per leaf created (`planning/{plan,codex,claude}.md`, `implementation/{plan,codex,claude}.md`).
- `SERIES.md` written (state-free, 4-col `| Order | Mode | Leaf | File |` tables — validated against lifecycle `parseSeriesRows`).
- **All 11 `planning/plan.md`** authored execution-grade (Locked Series Leaf Issue Template, retargeted to `_shared/libraries/` + machinery build).
- `planning/codex.md` (all 11) + `implementation/{plan,codex,claude}.md` (all 11) = **pending scaffolds**.
- `planning/claude.md`: **only 01p and 02p written** (substantive). The other 9 are still pending scaffolds.
- **Lifecycle state FINALIZED** (post-compaction): series committed (e7152ea4) → `state.yaml` written via `createSeriesState` (all 11 leaves `P-draft`; `created` = materialization commit author date 2026-06-17T17:49:42+02:00) → committed (6a657e60). `--audit-bridge` green; canonical `phase series` read confirms `P-draft`.
- **5-agent leftover sweep CLOSED** (post-compaction): 5 read-only Explore agents over the source; findings folded into each owning leaf `plan.md` (checklist bullets tagged `(sweep G#)` + an Addendum Log closure line); tally recorded in 11s; two cross-leaf seams (05p/06p report-build; 02p/04p OCEAN) routed to 07s Workstream B. Tally (must-fold / nice) — 01p 0/3, 02p 2/3, 03p 3/1, 04p 2/9, 05p 9/8 (added two unlisted sources: `design-create-design-system`, `dev-build-report`), 06p 2/5. None waived.

## What REMAINS (post-compaction)

1. **[DONE — post-compaction] Finalize lifecycle state** — committed e7152ea4 → `createSeriesState` → committed 6a657e60; `--audit-bridge` green. Procedure retained below for reference:
   ```bash
   cd D:/Code/Tamdoma/tamdoma-framework
   # a) commit the materialized series first — this is the createdFor() timestamp source
   git add issues/open/strategy-7r-audit
   git commit -m "feat(strategy-7r-audit): materialize 11-leaf issue series + planning briefs

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
   # b) capture the commit's author ISO timestamp
   CREATED=$(git show -s --format=%aI HEAD)
   # c) write state.yaml via the exported function (leaf keys in order)
   bun -e "const L=require('./issues/.scripts/lifecycle.ts'); L.createSeriesState(process.cwd(),'strategy-7r-audit',['persuasion-doctrine','substrate-ontology','journey-canon','intel-method','execution-method','craft-principles','coherence-and-landing','workspace-and-blueprint','strategy-skills','reference-audit','integration-qa'],process.env.CREATED,'issues/open/7r-framework.md')"
   # d) commit state.yaml
   git add issues/open/strategy-7r-audit/state.yaml
   git commit -m "chore(strategy-7r-audit): write series lifecycle state

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
   ```
   - **Invariant:** `createSeriesState` writes `created` for every leaf = the value you pass. Later `transitionSeriesLeaf` calls `assertSeriesMatchesPhysical`, which requires `leafState.created === createdFor(leafDir)` where `createdFor` = git author-ISO of the commit that first added the leaf's files. So the leaf files MUST be committed (step a) and `created` MUST be that commit's `%aI` (step b). Committing all leaves in one commit makes every leaf's `createdFor` identical → consistent. (Issues are tracked on `main` here as the lifecycle control root — see repo's prior `add issues` commits; this is the lifecycle's designed behavior, the one place "branch first" does not apply.)
   - All 11 leaves stay at `P-draft` until both consultant files per leaf have substantive position + rebuttal.

2. **[DONE — post-compaction] 5-agent leftover sweep** (operator-requested, plan-completeness): ran 5 read-only `Explore` agents; findings folded per owning leaf; closure recorded in 11s. Original spec retained below: spawned 5 read-only `Explore` agents over `D:/Code/Tamdoma/tamdoma-playground/7r-extract/` to find in-source knowledge the 6 bundles' scope missed. Suggested split: (1) `_shared/libraries/*` persuasion+craft, (2) `concept/audience-concept-substrate.md` + `_shared/intel/harvest/ocean-*.ts`, (3) `7r-journey.md` + `phase-input-map.json` + README, (4) all journey `intel-*` SKILL.md bodies + kit/quickref, (5) the R1–R7 stage skills' SKILL.md bodies + libraries (test-audit-technical-seo, arch-create-ia, write-content, arch-crm-model, write-nurturing-flows, write-pr-backlink-plan, dev-build-report). Each returns: knowledge items present in source but NOT covered by the matching leaf's plan.md. Fold gaps into the relevant leaf plan.md `## Addendum Log` / sections; record closure in 11s plan.md.

3. **`planning/claude.md` for the remaining 9 leaves** — the OPERATOR will write these per-leaf while going over the leaves (they explicitly took this over). 01p + 02p are already done as reference style. Do NOT auto-generate them.

4. **Optional — sharpen the parent seed** `issues/open/7r-framework.md`: it still says "extraction only / no machinery", which now contradicts the approved scope. Per the grill-gate edit lane, sharpen its existing sections (Scope, Recommended Direction, Acceptance, Constraints, the breakdown) to reflect extract+integrate+full-machinery and add one `## Addendum Log` line. Low priority; the leaf plan.md files are the authoritative briefs.

5. **Clean up** this `_RESUME.md` once 1–4 are closed.

## Key framework grounding already gathered (so you don't re-research)

- **Blueprint anatomy:** frontmatter `name/version/type: blueprint/workspace_package/workspace_scope/artifact_root/planning_root/phases[]`; body needs `## Workflow`, `## Phase Intent`(or `## Phases`), `## Handoffs`, `## Constraints`, `## Phase Contracts` (Blocking + ALWAYS-present empty Advisory + No-Blocking tables; each Blocking row: unique `PCC-<ABBR>-NNN`, `enforced_by`, `evidence` path), `## User Checkpoints`, `## Skill Gap Analysis`. Checkpoint = `checkpoint: true` per phase (PostTool `checkpoint_gate`, cleared only on operator approval). `test-verify`/`test-audit` QA phases are always `checkpoint: false`, placed after lossy stages. Phase decomposition rules SPLIT-01..03 / NO-SPLIT-01..02. Closest analogs: `.claude/workspaces/seo/blueprints/{technical-seo-audit,backlink-portfolio-audit}.md`. Schema: `.claude/schemas/blueprint.schema.yaml`. Blueprint needs ≥2 phases + ≥1 checkpoint.
- **Workspace:** registered by filesystem only (manifest + ≥1 non-`_` blueprint; no registry). `manifest.yaml` required: `name`, `scope` (`named`), `default_planning_root` (`default_artifact_root` optional). Pattern: `default_artifact_root: strategy/`, `default_planning_root: .spec/workspaces/strategy/`.
- **Skill/subroutine:** folder = `SKILL.md` + `kit/quickref.md` + `scripts/.gitkeep` (+ `subroutines/<partition>/<name>.md`, optional `libraries/`). SKILL.md frontmatter incl. CC2.x block (`context: fork`, `allowed-tools`, `disable-model-invocation: true`, `argument-hint`). Partitioned skills need a `## Subroutines` catalog table (id `^[a-z0-9-]+/[a-z0-9_-]+$`, catalog↔disk bijection) + dispatch boilerplate + mention `handoff.subroutines`. `framework:verify` skill-shape scan: ≤500 lines, bijection, id shape, plural field, no singular `handoff.subroutine`, leaf-static (no `Task(`/`Agent(`/own `subroutines:`). New-skill-vs-subroutine gate in `.claude/skills/_principles/principles-meta.md`. Prefixes: admin/arch/cast/design/dev/improve/meta/test/write (verb-first; NO intel/strategy).
- **Deliverable promotion:** automatic via `ownership: shared` in a subroutine's `outputs_written` (or `output_scope: shared` in SKILL.md) → `.spec/shared/deliverables/<category>/<name>/` (mechanism in `.claude/hooks/infrastructure/shared-promotion.ts`).
- **Gitignore reality:** `.spec/` is gitignored in this framework repo ("framework has no deployed state"); only `.spec/shared/infrastructure/deploy-accounts.yaml` is tracked. A 7R audit under `.spec/shared/deliverables/` needs a `!` exception to be committed — design in 08s, apply in 10s:
  ```gitignore
  !.spec/shared/deliverables/
  .spec/shared/deliverables/*
  !.spec/shared/deliverables/audit/
  .spec/shared/deliverables/audit/*
  !.spec/shared/deliverables/audit/7r-audit/
  ```
- **Lifecycle config:** grounding active — `index: .claude/docs/reference-index.md`; docs `llm-context.md`, `framework-overview.md`; surfaces `issues/.scripts/lifecycle.ts`, `issues/config.yaml`.

## Skills present vs absent in target (drives 09s)

- PRESENT & reusable: `arch-create-ia`, `write-content`, `test-audit-technical-seo`, `test-audit-backlink-portfolio`.
- ABSENT (must build or subsume): ALL `intel-*`, `dev-build-report`, `arch-crm-model`, `write-nurturing-flows`, `write-pr-backlink-plan`.

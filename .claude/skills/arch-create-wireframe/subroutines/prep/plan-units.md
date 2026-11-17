---
name: prep/plan-units
parent_skill: arch-create-wireframe
version: "2.0.0"
description: |
  Builds the evidence digests, writes route facts, one unit input per usable read, the unit manifest and the
  batch assignments by script, then runs the blocking prep-evidence gate.
inputs:
  required:
    - key: page_plan_path
      type: path
      description: "IA page plan (page-plan.yaml)"
    - key: ia_path
      type: path
      description: "IA deliverable (ia.md)"
    - key: competition_report_path
      type: path
      description: "Competition report.yaml; its folder is the competition run dir"
    - key: competitor_marks_path
      type: path
      description: "IA competitor marks (competitors.yaml)"
    - key: business_data_path
      type: path
      description: "Client business folder"
    - key: evidence_path
      type: path
      description: "Evidence dir <deliverables>/architecture/evidence/<project>/"
    - key: output_path
      type: path
      description: "Wireframes dir <deliverables>/architecture/wireframes/<project>/"
outputs:
  - key: manifest
    type: path
    description: "Unit manifest at context/architecture/[project]/unit-specs/manifest.yaml"
  - key: batch_assignments
    type: path
    description: "Batch assignments at context/architecture/[project]/unit-specs/_batch-assignments.yaml"
---

# Plan Units (Prep)

## Purpose

Prep turns the page plan, the competition reads and the business records into script-written inputs for the batch workers. The model runs commands and reports their lines. It writes no evidence file itself.

## Paths

- `E` = `evidence_path`, `W` = `output_path`.
- `<deliverables>` = `E` with its trailing `architecture/evidence/<project>/` removed. `<project>` = the last folder of `E`.
- `<competition>` = the folder holding `competition_report_path`.
- `<specs>` = the folder of `unit_execution.manifest_path_pattern` (`context/architecture/[project]/unit-specs/`).
- `<rel>` = a path with its leading `/` removed. The integration runner reads plain filesystem paths, so run it from the project root.
- `<max>` = `max_cost_usd_per_call.value` from `.claude/skills/arch-research-keywords/data/settings.yaml`.

## Process

### Step 1: Build The Evidence

Run in order. Any non-zero exit stops prep with the printed line.

```bash
bun .claude/skills/arch-create-wireframe/scripts/build-parse-list.ts --plan <page_plan_path> --competition <competition> --marks <competitor_marks_path> --deliverables <deliverables> --project <project>
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo content-parsing --input <rel E>/content-parsing-tasks.json --out <rel E> --max-cost <max>
bun .claude/skills/arch-create-wireframe/scripts/build-digests.ts --deliverables <deliverables> --project <project>
bun .claude/skills/arch-create-wireframe/scripts/check-evidence.ts --deliverables <deliverables> --project <project>
```

Copy the content-parsing cost line to the log. Saved answers are reused at $0 on a rerun. `build-digests.ts` prints one `THIN` line per thin read. The prep gate reports the pages on those reads (Step 4).

### Step 2: Plan The Units

```bash
bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <page_plan_path> --ia <ia_path> --competition <competition> --business <business_data_path> --deliverables <deliverables> --project <project> --specs <specs>
```

It writes:

- `E/route-facts.yaml`: one entry per scope page with stem, template type, services, locks with offered status, disclosures, office or area, and evidence (`kit/contracts.md` §Route Facts).
- `E/units/<read>.yaml`: one unit input per usable read (`kit/contracts.md` §Unit Input).
- `<specs>/manifest.yaml` and `<specs>/_batch-assignments.yaml`, one `read-card` row per unit.

It prints `UNIT <read> <routes>`, `FACTS_ONLY <route> <reason>` and `LOCK_NOT_OFFERED <route> <key>`. Copy every line to the log.

Units are reads. Pages that share a read share one unit and one card. A geo page borrows its parent landing page's read and is never a unit. A page with no usable read is facts-only: its route-facts entry carries `evidence.kind: facts_only` with reason `thin`, `captcha_skipped`, `unread` or `no_read`.

### Step 3: Check Batch Fit

```bash
bun .claude/skills/_shared/scripts/batch-lane.ts fit <specs>/manifest.yaml <specs>/_batch-assignments.yaml arch-template-build-batch
```

Exit 0 prints `batch=<id> pages=<n> size=<n>` per batch. Any refusal stops prep with the printed line, because the script owns the grouping.

### Step 4: The Prep Gate

The run's last step runs the gates through `run-verification-gates.ts --handoff` (SKILL.md §Run Gates). The blocking gate `prep-evidence` runs `check-prep.ts --evidence E --business <business_data_path> --wireframes W`. It exits 1 with:

- `THIN_READ <route> <read> ...`: the page's own read is thin in `E/reads.yaml`.
- `DISCLOSURE_TEXT_MISSING <route> disclosures[i]`: a required disclosure for that page type has no text in `facts/trust.yaml`.
- `OVERRIDE_STALE: <file>: <key>`: an `W/overrides.yaml` stem or section id no longer exists.

When prep wrote every file, the log records `coverage: complete`. `THIN_READ` and `DISCLOSURE_TEXT_MISSING` lines are the gate's own findings, recommended `fix`. They reach operator triage through the gate, never as log residue, and the operator answers each one:

- `fix`: a targeted re-read through `arch-extract-competition-data` for `THIN_READ`, or the missing text added to `facts/trust.yaml` for `DISCLOSURE_TEXT_MISSING`, then rerun prep. The rerun recomputes `E/reads.yaml`, so a read that is no longer thin becomes a unit.
- `good enough`: accepted. The page keeps its facts-only entry and gets a facts-only brief at finalize.

`OVERRIDE_STALE` halts prep. The operator corrects `W/overrides.yaml`.

CAPTCHA-skipped, unread and read-less pages are facts-only and never gate findings. The gate never names them.

## Validation Checklist

- [ ] Evidence scripts, `plan-units.ts` and `batch-lane.ts fit` exited 0
- [ ] Every printed `UNIT`, `FACTS_ONLY` and `LOCK_NOT_OFFERED` line is in the log
- [ ] The log records `coverage: complete` when every prep file was written, and the prep gate ran, or prep halted
- [ ] No evidence file was written by hand

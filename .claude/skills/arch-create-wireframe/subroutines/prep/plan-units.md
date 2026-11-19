---
name: prep/plan-units
parent_skill: arch-create-wireframe
version: "2.0.0"
description: |
  Builds the evidence digests, writes route facts, one unit input per read, the unit manifest and the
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

Write the parse list. A non-zero exit stops prep with the printed line.

```bash
bun .claude/skills/arch-create-wireframe/scripts/build-parse-list.ts --plan <page_plan_path> --competition <competition> --marks <competitor_marks_path> --deliverables <deliverables> --project <project>
```

Fetch the pages. Copy the cost line and the exit line to the log. Saved answers are reused at $0 on a rerun.

```bash
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo content-parsing --input <rel E>/content-parsing-tasks.json --out <rel E> --max-cost <max>
```

Then run both evidence scripts in order, whatever the fetch exit code was. Prep stops only when one of them exits non-zero, with the printed line.

```bash
bun .claude/skills/arch-create-wireframe/scripts/build-digests.ts --deliverables <deliverables> --project <project>
bun .claude/skills/arch-create-wireframe/scripts/check-evidence.ts --deliverables <deliverables> --project <project>
```

The fetch exit code alone decides nothing, because `build-digests.ts` refuses a parse-list page with no saved response and treats a recorded vendor failure as not usable. `build-digests.ts` prints one `THIN` line per read below the usable page-1 default. Copy it to the log as a note. It never stops prep.

### Step 2: Plan The Units

```bash
bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <page_plan_path> --competition <competition> --business <business_data_path> --deliverables <deliverables> --project <project> --specs <specs>
```

It writes:

- `E/route-facts.yaml`: one entry per scope page with stem, template type, services, locks with offered status, disclosures, office or area, and evidence (`kit/contracts.md` §Route Facts).
- `E/units/<read>.yaml`: one unit input per read (`kit/contracts.md` §Unit Input).
- `<specs>/manifest.yaml` and `<specs>/_batch-assignments.yaml`, one `read-card` row per unit.

It prints `UNIT <read> <routes>`, `READ_NOTE <route> <read> usable_page1 <n>`, `FACTS_ONLY <route> <reason>` and `LOCK_NOT_OFFERED <route> <key>`. Copy every line to the log. `READ_NOTE` lines are notes for the unit model, never residue.

Units are reads. Every saved read used by a scope page is a unit, whatever its usable page-1 count. Pages that share a read share one unit and one card. A page with `borrows` (a geo page or geo service page) borrows that route's read and is never a unit; a lender with no read makes it facts-only. A page without its own saved read is facts-only: its route-facts entry carries `evidence.kind: facts_only` with reason `captcha_skipped`, `unread` or `no_read`.

### Step 3: Check Batch Fit

```bash
bun .claude/skills/_shared/scripts/batch-lane.ts fit <specs>/manifest.yaml <specs>/_batch-assignments.yaml arch-template-build-batch
```

Exit 0 prints `batch=<id> pages=<n> size=<n>` per batch. Any refusal stops prep with the printed line, because the script owns the grouping.

### Step 4: The Prep Gate

Before leaving prep on any route, including `default`, run:

```bash
bun .claude/skills/arch-create-wireframe/scripts/check-prep.ts --evidence E --business <business_data_path> --wireframes W
```

Exit 1 halts before any topic-card unit runs. Record the findings and write the prep log before returning. On route `prep`, also run the configured gates through `run-verification-gates.ts --handoff` (SKILL.md §Run Gates), so the blocking `prep-evidence` gate records the findings for operator triage. The checker exits 1 with:

- `DISCLOSURE_TEXT_MISSING <route> disclosures[i]`: a required disclosure for that page type has no text in `facts/trust.yaml`.
- `OVERRIDE_STALE: <file>: <key>`: an `W/overrides.yaml` stem or section id no longer exists.

When prep wrote every file, the log records `coverage: complete`. `DISCLOSURE_TEXT_MISSING` lines are the gate's own findings, recommended `fix`. They reach operator triage through the gate, never as log residue, and the operator answers each one:

- `fix`: the missing text is added to `facts/trust.yaml`, then prep reruns.
- `good enough`: accepted as is.

`OVERRIDE_STALE` halts prep. The operator corrects `W/overrides.yaml`.

Read notes, CAPTCHA-skipped, unread and read-less pages are never gate findings. The gate never names them.

## Validation Checklist

- [ ] `build-parse-list.ts`, `build-digests.ts`, `check-evidence.ts`, `plan-units.ts` and `batch-lane.ts fit` exited 0
- [ ] The fetch cost and exit lines and every `THIN` note are in the log
- [ ] Every printed `UNIT`, `READ_NOTE`, `FACTS_ONLY` and `LOCK_NOT_OFFERED` line is in the log
- [ ] The log records `coverage: complete` when every prep file was written, and the prep gate ran, or prep halted
- [ ] No evidence file was written by hand

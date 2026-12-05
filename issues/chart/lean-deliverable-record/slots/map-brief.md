# Opening map brief: lean-deliverable-record (slots B, C, D)

You are a consultant slot for the chart `lean-deliverable-record` in the Tamdoma framework repo `/home/ivan/Work/infra/tamdoma/framework`. Work alone. Do not read any other slot's map (`map-A.md`, `map-B.md`, `map-C.md`, `map-D.md` in this folder) until told. Edit no file except your own return file.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later and not only now. Ground every claim in a surface you inspected (path and function or heading, no line ranges needed) or a dated outside source. Keep it proportional: this is one chart, not the whole framework.

The chart's job (signposts 7a, operator 2026-12-03): define one deliverable record per finished phase — fixed header filled by script, client summary and free body written by a model, optional chart rows, client/internal flag — written to a local outbox. Push to the portal is wired only when the new portal's API exists (need N8, pending). The portal bridge, changelog and report skills and the metadata boundary are kept.

## Intake (read these)

- Operator words on the portal: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/INTAKE.md`, the operator sources that mention the portal, deliverables, changelogs, reports, payments and the whiteboard transcription (search for "portal").
- This chart's intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-deliverable-record/INTAKE.md`.
- Earlier slot returns on the portal (2026-12-03): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/portal-B.md`, `portal-C.md`, `portal-context-C.md`.

## Locks (decided; chart around them, do not re-argue)

- Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-deliverable-record/forks/signposts.md`, `## Taken` (1a measure first; 2a five kinds of part; 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the 2026-12-03 correction: few fast cheap headless end-to-end tests, deterministic tests only where objective; 7a the record above; 8a fix forward, no migration layer, one implementation per job, delete legacy surfaces with no live caller) and `## Needs` (N8 pending: new portal API contract).
- Semi-autopilot signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/semi-signposts.md` `## Taken`; and the line in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/signposts-semi-merged.md` `## Changes from A's draft` about C's S9: the shape is A's pick, a minimal append-only outbox per closed phase, no portal payload before N8.
- Walk control (chart lean-walk-control, not yet handed off): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-walk-control/forks/record.md` `## Taken` — one append-only `orchestrator/phase-records.jsonl` per workspace, one line per closed visit, written by the advance command only, readers take the last line per visit key, fields listed there; `forks/advance.md` `## Taken`; CHART.md `## Destination`. This chart consumes that record; it does not redesign it.
- Deterministic rule (standing design, `/home/ivan/.akrogon/releases/080fa0ff7e2979015a8e9c8fc05d33c120f0a839/skills/chart-issues/assets/standing-design.md`, the line starting "A script decides only what has one right answer"): a script checks only objective facts; what a model decides (summary quality, what is client-facing, which items matter) is the model's recorded choice, never a word count or text match.

## Live surfaces (inspect what you need)

- `integrations/portal/` (README.md, index.ts, shared.ts, commands/*), `integrations/_runner.ts`, `integrations/docs/app-api-contract.md`.
- `.claude/skills/cast-draft-changelog/`, `.claude/skills/cast-satellite-status-report/`, `.claude/skills/admin-client-handover/`, the `test-audit-*` report skills.
- `.claude/skills/_shared/libraries/report-emitter/`, `report-structure.md`, `report-build-method.md`; `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`.
- Blueprints and their per-phase declared outputs under `.claude/workspaces/*/` (find where phases declare outputs), the advance and phase-close code under `.claude/hooks/` and `.claude/workflow/scripts/`.
- New portal: `/home/ivan/Work/infra/tamdoma/portal/userinput/` (no code yet). Old portal: `/home/ivan/Work/infra/tamdoma/portal-old/` (for example `packages/shared/src/reportEnvelope.ts`).

## Research

Operator instruction (2026-12-03): find how practitioners solve this in agentic engineering, using only the last 3-4 months of sources (roughly August to December 2026). Name who, why they are worth hearing, the date and the finding. Tiers: operator material, named practitioner, primary docs/code/changelog, then model knowledge only with the searches that found nothing stronger. Topics worth checking: agent-run work producing client-facing deliverables or reports; outbox/event-log patterns for handing records to another app; structured header plus free model-written body; versioning a record contract before the consumer exists.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-deliverable-record/slots/map-<your slot letter>.md` with these parts:

1. Surfaces: what exists today that this chart uses, keeps or replaces (path, one line each).
2. Forks: each material question as one line, its options, your pick with reason and cost, and what each option breaks or invites later.
3. Practitioner questions: questions an experienced builder would ask, each with your research line (tier · source · date · finding).
4. Pitfalls: each trap and what removes it (a part of an option, a probe before handoff, a done-criterion, or an operator step).
5. Fog: material work you cannot state as a precise question yet.
6. Off route: work you would exclude and why.
7. Needs: anything only the operator can supply or approve.
8. Split: the leaves you would propose, with any real dependency (including on lean-walk-control's leaves).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report step

After writing the return file, run: `hc send t4vv "done <your slot letter>: <absolute return path>"`.

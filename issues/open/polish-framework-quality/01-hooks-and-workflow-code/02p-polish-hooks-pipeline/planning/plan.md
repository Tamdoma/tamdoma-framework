# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/02p-polish-hooks-pipeline/`

## User Intent Snapshot

Polish hooks validation, pretool, posttool, userprompt, scripts, and types folders (~10.5k lines).

- Requested change: bring `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}` up to `.claude/docs/quality-standards.md` Part I with behavior byte-for-byte preserved.
- Outcome sought: identical hook decisions and emissions with tighter types and faster per-event execution.
- Why this matters now: these folders are the event pipeline — pretool/posttool/userprompt hooks fire on every matching tool event in every session.
- Constraints and exclusions: seed Operator-Locked Decisions bind in full; message tokens and halt codes frozen.
- Decision trigger: operator grill rounds locked all series forks (2026-07-01).

## Observed Symptom

Event-pipeline hook code with mixed idioms and unmeasured per-event overhead.

Concretely: `validation/` (20 files, ~6.1k lines), `pretool/` (5 files), `posttool/` (5 files, incl. `posttool-skill.ts` which runs verification gates), `userprompt/` (1 file), `scripts/` (5 files, ~1.9k lines incl. `scan-skill-shape.ts`, `scan-section-shape-alignment.ts`), `types/` (2 files). Idioms vary file to file and there is a dedicated runtime-overhead test (`test-hook-runtime-overhead.ts`) but no recorded per-module baseline.

## Expected Behavior

Identical hook decisions and emissions with tighter types and faster per-event execution.

Observable end state: for identical events, every allow/block/warn decision, every emitted message's frozen tokens, and every scan verdict is unchanged; `test-hook-runtime-overhead.ts` still passes; measured per-event overhead is equal or lower.

## Scope Of The Leaf

.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/** only.

Named surfaces: the six folders above and nothing else. `infrastructure/` is leaf 01; `tests/` is leaf 03.

## Non-Goals

- No decision-logic changes, no new validations, no relaxations.
- No edits outside the six folders; no renames of exports imported by tests or infrastructure (frozen).
- No fixing of existing operator-rule violations in behavior (deferred findings only).

## Deliverables

- Polished TS across the six folders; within-leaf restructuring where warranted.
- Per-file parity notes; before/after benchmarks for per-event paths; deferred-findings list; index-row updates only where purposes changed.

## Inputs Reviewed

Parent seed, `.claude/docs/quality-standards.md`, reference-index Hooks section, `package.json` (hooks:selftest chain, skills:scan, sections:scan), `CLAUDE.md`.

## Findings

- `bun run skills:scan` and `sections:scan` are user-facing entry points into `hooks/scripts/` — their CLI contracts and output tokens are frozen surfaces.
- `posttool-skill.ts` executes verification-gates registries from skills — gate names and registry parsing are frozen contracts shared with skill leaves.
- The hooks:selftest chain imports these folders' exports by name; export names are effectively frozen except pure-internal helpers.

## Recommended Direction

Review against Part I; prioritize per-tool-event hot paths; benchmark before/after.

Expansion: treat `pretool/`, `posttool/`, and `userprompt/` as hot (per-event), `validation/` as warm (invoked by the pipeline), `scripts/` as operator-invoked cold paths, `types/` as free. Apply §§2–9 uniformly, §11 deliberately on hot files, and record measurements.

## Decision Framing

- Hot/warm classification per file — consultants confirm from hook registration before implementation.
- Whether shared helpers duplicated between validation files justify an in-leaf shared module (evidence-backed dedup).
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate files/lines per folder; map external importers (frozen exports) vs internal helpers.
- [ ] Baseline gates green; capture per-event benchmark baseline (pretool/posttool paths) with a throwaway harness.

Workstream B — polish (per file):
- [ ] Part I §2 types (no `any`, boundary-only guards per Operator rule 4), §3 functions, §5 control flow, §6 errors, §9 comments.
- [ ] Evidence-backed dedup of copy-paste validation helpers into in-leaf shared modules.
- [ ] Message prose polish only around frozen halt codes/tokens (Locked Decision 11).

Workstream C — performance:
- [ ] §11 passes on hot files (shape stability, allocation, async); before/after numbers recorded in the implementation plan.
- [ ] `test-hook-runtime-overhead.ts` green before and after.

Workstream D — verification and preservation:
- [ ] `hooks:typecheck`, `hooks:verify`, `hooks:selftest`, `hooks:parity`, `framework:verify`, `skills:scan`, `sections:scan` all green.
- [ ] Diff audit: halt codes, gate names, CLI output tokens, cross-leaf export names byte-identical.
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

All gates green, parity note per changed file, hot-path benchmarks recorded.

Checkable: seven gate commands exit 0; parity notes complete; benchmark table covers every touched hot-path file; frozen-token grep clean.

## Constraints And Exclusions

Hook block/warn message tokens and halt codes frozen; cross-leaf exports keep names.

Binding operator-locked decisions: 1, 2, 4, 6, 7, 8, 9, 10 (N/A — TS), 11, 16, 20 (see seed).

## Done Means

The six folders conform to quality-standards Part I or carry recorded justifications, all gates are green, per-event overhead is measured equal-or-better, and hook behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/docs/llm-context.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; operator grill rounds 1–4 plus the Phase-01 round bound this brief (2026-07-01).

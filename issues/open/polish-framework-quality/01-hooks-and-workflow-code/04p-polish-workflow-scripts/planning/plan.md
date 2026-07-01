# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/`

## User Intent Snapshot

Polish .claude/workflow/scripts (7 TS files, ~2.4k lines) of merge/docs/contracts tooling.

- Requested change: bring `.claude/workflow/scripts/` up to `.claude/docs/quality-standards.md` Part I with identical script behavior.
- Outcome sought: identical outputs and self-test results with cleaner structure.
- Why this matters now: these scripts gate merges, docs review, and contract verification; they are operator-facing tooling that must stay trustworthy.
- Constraints and exclusions: seed Operator-Locked Decisions bind in full; `issues/.scripts/` is explicitly leaf 17's territory.
- Decision trigger: operator grill rounds locked all forks; lifecycle-source question settled in the Phase-01 round (2026-07-01).

## Observed Symptom

Workflow tooling scripts predate the quality standard.

Concretely: 7 TS files (~2.4k lines) including `contracts-verify.ts` (the `contracts:verify` gate), `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts` (validates the global merge-issue skill against fixtures), and `pull-init-issues-payload.ts` (the sanctioned sync lane from the global init-issues payload).

## Expected Behavior

Identical script outputs and self-test results with cleaner structure.

Observable end state: every script's stdout contract, exit codes, `--self-test` lane, and fixture verdicts are unchanged; `contracts:verify`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, and `issues:pull-init-payload` behave identically.

## Scope Of The Leaf

.claude/workflow/scripts/** only.

Named surfaces: the 7 TS files. `issues/.scripts/**` (leaf 17), `.claude/workflow/**/*.md` (leaf 13), and workflow fixtures (read-only test data) are out.

## Non-Goals

- No output-format, exit-code, or classification changes; no new script capabilities.
- No edits to fixtures under `.claude/workflow/fixtures/`.
- No touching `pull-init-issues-payload.ts`'s byte-identity contract semantics — leaf 17 depends on it exactly as-is.

## Deliverables

- Polished TS with parity notes per file; deferred findings; index-row updates only where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Part I, package.json script wiring, reference-index Workflow section.

## Findings

- Each script exposes a `--self-test` lane wired into `framework:verify`/docs gates — the built-in parity instrument for this leaf.
- `check-merge-recipe-coverage.ts` reads the GLOBAL `~/.claude` and `~/.codex` merge-issue SKILL.md files: it will also serve as an acceptance check for leaf 17's edits; its matching logic (frozen) defines part of what leaf 17 must preserve.
- Scripts are cold paths (operator/merge-time), so §11 performance work is free-wins only (Locked Decision 6).

## Recommended Direction

Review against Part I; keep one-line stdout contracts and self-test lanes byte-stable.

Expansion: apply §§2–9 per file; dedup any shared parsing helpers within-leaf; leave CLI argument surfaces and all matched output untouched.

## Decision Framing

- Whether the scripts share enough parsing/reporting logic to justify one in-leaf shared module — evidence decides.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — baseline:
- [ ] Run all four package-script entry points plus `--self-test` lanes; record verdict baselines.
- [ ] Map cross-file duplication with evidence.

Workstream B — polish:
- [ ] Part I pass per file (types, functions, control flow, errors, comments; Operator rules 1–11).
- [ ] Evidence-backed dedup into in-leaf helpers; free performance wins only.

Workstream C — verification and preservation:
- [ ] `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `hooks:typecheck`, `framework:verify` all green.
- [ ] Diff audit: stdout contracts, exit codes, matched strings byte-identical.
- [ ] Parity note per changed file; deferred findings recorded.

## Acceptance Criteria

All gates green including each script's --self-test; parity note per changed file.

Checkable: the seven commands above exit 0; self-test verdicts unchanged; parity notes complete.

## Constraints And Exclusions

issues/.scripts is leaf 17's territory; script CLI contracts and matched output frozen.

Binding operator-locked decisions: 1, 2, 4, 6 (cold — free wins only), 7, 8, 9, 15 (respect the sync lane), 16, 20 (see seed).

## Done Means

All seven scripts conform to Part I or carry justifications, every gate and self-test is green, and script behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-01 round (lifecycle sources fork) bound this brief (2026-07-01).

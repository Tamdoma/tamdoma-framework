# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `04-removal-verify`
Issue root: `issues/open/framework-redundancy-removal/04-removal-verify/04s-removal-verify/`

## User Intent Snapshot

Prove zero residue of all removed concepts and full framework health after the three removal leaves merge.

- Requested change: run a repo-wide verification sweep over every concept the series removed, fix stragglers, and record clean scan output as closure evidence.
- Outcome sought: durable proof that no contract surface re-teaches the removed concepts to future agents or grounded planning passes.
- Why this matters now: prior concept removals in this framework left stragglers because each contract surface is maintained independently.
- Constraints and exclusions: no new concept work; only verification and straggler sweeps of the three prior leaves.
- Execution/decision trigger: starts only after phases 01-03 have all merged.

## Observed Symptom

Prior concept removals in this framework have historically left stragglers in doc indexes, fixtures, and registries because each surface is maintained independently.

Expanded: the seed's own audit found the same defect repeated across independent contract layers (category registry, write-lane allowlist, startup runbook, command table, routing tables, template scaffold, hook special-cases, doc index), and found registries already drifting apart — evidence that per-surface maintenance does not converge without an explicit cross-surface verification gate.

## Expected Behavior

A repo-wide scan for learnings, corrections, COR-N, improvements.md, the improve category, test-review-code, and admin-review-handoff finds zero references outside issues/, and hooks verify, typecheck, and framework verify scripts all pass.

Expanded: every scan term returns zero matches outside `issues/`; `bun run hooks:verify` and `bun run hooks:typecheck` pass; the recorded scan output is attached to this issue as series closure evidence; any straggler found is fixed inside this leaf and re-scanned to zero.

## Scope Of The Leaf

Read-only verification sweep plus any residual reference cleanup it uncovers across .claude/ and the spec template, with the full hook verification and framework test suites as the gate.

Named-surface inventory:

- Scan root: the whole repository excluding `issues/` (contract surfaces live under `.claude/`, root `CLAUDE.md`, and `.claude/workflow/.spec-template/`).
- Scan terms: `learnings`, `corrections.md`, `COR-N`, `improvements.md`, `improve` category tokens (`improve-` prefix, `improvement`, `principles-improve`, `/.spec/improvement/`), `test-review-code`, `admin-review-handoff`.
- Gates: `bun run hooks:verify`, `bun run hooks:typecheck`, plus the framework verify scripts the repo exposes at series close.
- Evidence artifact: recorded clean scan output attached to this leaf's implementation record.

## Non-Goals

- No new concept work, no new removals beyond stragglers of leaves 01-03, no scope extension to skills or docs the prior leaves did not touch.
- No relitigating settled leaf decisions (patch archive location, sentinel destination, routing disposition, fixture baseline).

## Deliverables

- Executed scan set with recorded output (zero matches outside `issues/` per term).
- Straggler fixes, if any, each traceable to one of the three removal leaves.
- Passing `hooks:verify`, `hooks:typecheck`, and framework verify runs at series close.
- Closure evidence recorded in this leaf's implementation plan / addendum log.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md`.
- The three sibling leaf briefs (surface inventories double as the scan checklist).
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- The materialization grounding pass already found surfaces the seed's per-leaf scopes missed (nine-file `improve` prefix footprint, `spawn-gate.ts` allowlist, extra fixture/tests, no learnings rows in `reference-index.md`) — confirming that this integration leaf must scan from terms, not from the seed's inventories.
- Scan terms need word-boundary care: `improve` appears as innocent prose (e.g. legacy snapshot fixtures, `naming-convention.md` verb synonyms); the scan must target category tokens, not the English word.

## Recommended Direction

Run the scans and full verification, fix any straggler references found, and record the clean scan output as the series closure evidence.

Reasoning: a term-driven cross-surface sweep is the only gate that catches surfaces every earlier inventory missed; recording the output makes the advertised-equals-exercised contract auditable at series close.

## Decision Framing

- No open forks. This leaf inherits all decisions from leaves 01-03 and executes a verification contract.

## Detailed Checklist

- [ ] Workstream A — scans:
  - [ ] Scan for `learnings`, `corrections.md`, `COR-N`, `improvements.md` outside `issues/`; expect zero.
  - [ ] Scan for `improve-` prefix tokens, `improvement` category tokens, `principles-improve`, `/.spec/improvement/` outside `issues/`; expect zero category hits (documented prose exemptions listed with justification).
  - [ ] Scan for `test-review-code`, `admin-review-handoff` outside `issues/`; expect zero.
- [ ] Workstream B — gates:
  - [ ] `bun run hooks:typecheck` passes.
  - [ ] `bun run hooks:verify` passes.
  - [ ] Framework verify scripts pass at series close.
- [ ] Workstream C — stragglers and evidence:
  - [ ] Fix any straggler; attribute it to its source leaf; re-scan to zero.
  - [ ] Record final clean scan output as closure evidence in this leaf.
- [ ] Preservation:
  - [ ] No edits outside straggler fixes; no behavior changes to live skills or hooks.

## Acceptance Criteria

All scans return zero matches outside issues/; bun run hooks:verify and hooks:typecheck pass; the recorded scan output is attached as closure evidence.

Individually checkable expansion:

- [ ] Each scan term's final run returns zero matches outside `issues/` (prose exemptions explicitly justified).
- [ ] `bun run hooks:verify` and `bun run hooks:typecheck` pass on the merged tree.
- [ ] Closure evidence (scan output) is recorded in this issue root.

## Constraints And Exclusions

No new concept work; this leaf only verifies and sweeps stragglers from the three prior leaves.

Inherited operator-locked decisions: everything locked in leaves 01-03; the update chain, `cast-draft-changelog`, business/project skills, and `test-verify` remain untouched.

## Done Means

The recorded scans prove zero residue of every removed concept, all verification gates pass, and the series is closable on evidence.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index consulted for residue rows (partial read plus targeted row greps).
- `.claude/docs/llm-context.md` - canonical prefix registry the final state must match.
- `package.json` scripts `hooks:verify` / `hooks:typecheck` (via project instructions) - the verification gates this leaf runs.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- None observed during the materialization grounding pass beyond those recorded on leaves 01-03; this leaf exists because such tensions historically survive per-surface maintenance.

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 raised no questions for this leaf; all inherited decisions settled on leaves 01-03.

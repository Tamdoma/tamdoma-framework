# Brief 8: Update cycle and deployed snapshot

## 1. Goal

Implement plan D12 modules. Checklist item 17. Acceptance A15. Pure modules; no dependency on other
briefs. Note: brief-1's schema and brief-7's guards consume the shapes defined here; keep them
exactly as specified.

## 2. Numbered acceptance criteria

1. `lib/update-cycle.ts` implements the design block verbatim: `UpdateIdea` (five kinds),
   `RejectReason`, `IdeaOutcome`, `CycleIdea`, `CycleSite`, `GateIntent`, `UpdateCycle`, and
   `affectedSites`, `openCycleSite`, `effectiveIdeas`, `openUpdateCycle`, `setIdeaOutcome`,
   `setPlannedSlug`, `setGateIntent`, `closeCycleSite` with the specified halt codes
   (`UPDATE_CYCLE_OPEN`, `UPDATE_CYCLE_NOT_FOUND`, `PLANNED_SLUG_CONFLICT`).
2. `affectedSites` returns every config site with no `update_cycles`, the open sites of the last
   cycle, and `[]` after the last open site closes. `openUpdateCycle` halts while a site is open.
   The same `idea_id` under two cycle ids is two ideas. `effectiveIdeas` drops discarded-cycle ideas
   and rejected ideas and keeps deployed-cycle applied ideas. `closeCycleSite` on a site with no open
   entry halts. One test per behavior.
3. `lib/deployed-snapshot.ts` implements the design block verbatim: layout, `deployedSnapshotRoot`,
   `currentSnapshot` (null when absent, `SNAPSHOT_INVALID` on tree-hash mismatch), `publishSnapshot`
   with the specified order (tmp dir, hash, rename, atomic `current.json` swap, then cleanup).
4. A second publication keeps the first revision until `current.json` names the second. A crash
   injected after the directory rename and before the pointer leaves `currentSnapshot` returning the
   first revision. A corrupted tree file halts `SNAPSHOT_INVALID`. `snapshot.json` never appears
   inside `tree/`. Publishing a site holding `09-deploy/deploy_pending.json` leaves that file out of
   `tree/`. One test per behavior.
5. A ledger written with `update_cycles` stays 0.4.0, and a 0.3.0 ledger with the field fails schema
   validation (uses brief-1's schema; if brief-1 drifted, return a mismatch instead of editing it).

## 3. Read-first list

- `plan.md` D12 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` "Update cycle record" and "Deployed snapshot" verbatim blocks (same folder)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/atomic-write.ts` (atomic file pattern to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` and
`deployed-snapshot.ts`; new tests under `.claude/workspaces/seo/satellite-network/test/`. Interfaces
are the design blocks verbatim; copy them from design.md, do not paraphrase. Mutators are pure and run
inside `updateNetworkLedger` by callers. Tree hashing: hash of sorted `relpath:sha256` lines (same
convention as `audit-io.ts hashTree`).

## 5. Do-not, reasons and exceptions

- Do not add callers; brief-9 wires plan to these modules. Reason: this unit is definitions plus
  tests. Exception: none.
- Do not edit the ledger schema or ledger scripts. Reason: brief-1 owns them. Exception: a mismatch
  to B on drift.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: callers stay for brief-9 because units stay ordered; ledger files stay with brief-1 because
  interfaces stay stable; `issues/` stays untouched because the lifecycle rejects it; scope changes come
  back as mismatches unless B revises this brief.

## 6. Ordered steps

1. `update-cycle.ts` with one test per criterion-2 behavior, tests first, red then green (criteria 1-2).
2. `deployed-snapshot.ts` with one test per criterion-4 behavior (criteria 3-4).
3. Schema interplay test (criterion 5); run section 7.

Advisory size: about 4 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

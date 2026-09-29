# Brief-6: ranked-section heading match (#12)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-6.md`.

## 1. Goal

Fix blocker #12 in-branch per operator decision: `firstRankedListItem`
(audit-core.ts) must match the ranked section by heading canonical form
ENDING in `ranked-list`, so `The ranked list` (and any `<prefix> ranked
list`) matches alongside the bare `ranked-list`.

## 2. Numbered acceptance criteria

- AC1: a dist page whose ranked-section h2 reads `The ranked list`
  (with the client anchor in the first `<li>` of the following `<ol>`)
  passes the rank-placement check. Proven by a fixture test in the
  existing rank-link scenario style.
- AC2: the existing `ranked-list` literal case still passes, and the
  negative scenarios (second-item, unranked-list, text-mismatch) still
  fail with their expected reasons (no regression).
- AC3: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`:
  `firstRankedListItem` (~line 824; canonical form
  `text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-')`
  compared `=== 'ranked-list'`), plus its callers in
  `checkLinkPayload` (rank branch, `planned_position_mismatch`).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`:
  rank-link scenarios (~line 764: `homeBody` with literal
  `<h2>ranked-list</h2>`, scenario table, `clientLinkFailureCase`).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. `audit-core.ts` `firstRankedListItem`: change the equality to also
   accept canonical forms ending in `-ranked-list` (exact operator
   decision). One predicate line.
2. `run-fixtures.ts`: extend the rank-link scenario set with a
   `the-ranked-list` h2 variant proving AC1 (mirror the existing
   `clean` scenario with `<h2>The ranked list</h2>`).
3. No other files.

## 5. Do-not, reasons and exceptions

- Do not redesign the check (no id-based matching, no fuzzy
  thresholds): the operator fixed the decision. A better design is a
  mismatch with evidence, not a unilateral improvement. Only a
  revised brief from B authorizes a change.
- Do not touch renderer, fixtures, or any other check (minimal
  diff). No exception.
- Do not run the live replay or any `claude -p` session (B's
  labelled run only). No exception.
- Restated: one predicate line plus its fixture case; nothing else.
  Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Read the check + fixtures; reproduce the miss with the new case
   first (red). (AC1 red)
2. Change the predicate; full rank-link scenario set green. (AC1-AC2 green)
3. Section-7 command; paste results.

Advisory size: 2 files, under 8 turns. Work clearly beyond it returns
a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=9656ff4f29f7a5e6b7986932bbb75f18adf1c9a2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted fixture test command for red/green evidence (derive
it from the file: the `run-fixtures.ts` runner and any `test:*`
script covering it). B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC3 hold with pasted red then green output and a
passing section-7 run. No end-to-end artifact is owed by this brief.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

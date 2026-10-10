# Brief-4: mixed-batch stop, keep, and retry-alone (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop-u4`

## 1. Goal

A stopped mixed batch keeps its proven selected units and retries the
rest alone. Binding: D6 (stop whole, keep `complete` at current revision
via the live evaluator, retry the rest through the existing retry
helper; selection never proves a unit), D7. Proves criterion 4.

## 2. Numbered acceptance criteria

1. Given a mixed batch holding selected-design (B) and excluded-design
   (C) units with real evaluator dispositions, the helper returns the
   kept set as exactly the B units with `complete` disposition at the
   current revision.
2. The helper builds a retry-alone input carrying only B's non-complete
   units, shaped for the existing retry helper; C units appear in
   neither output.
3. The stop-then-split flow uses the U2 stop path for the batch dispatch
   (import, do not reimplement).
4. A retry-alone dispatch for B passes U1 admission while a C dispatch
   still refuses (prove with the landed U1/U2 code in one integration
   case).
5. One deliberate break (e.g. keep by file presence instead of
   disposition) turns the criterion-1 test red.

New tests need no cited source. Do not change any existing assertion,
fixture, or recorded output; on conflict return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`readOutcomes`,
  `unitStatus`, `unfinishedUnits`, retry helper; merged leaf, import only)
- `.claude/skills/_shared/scripts/active-set.ts` plus the U1 retired-set
  reader (landed; read, do not edit)
- `.claude/workflow/scripts/stop-excluded-worker.ts` (U2; landed; import)
- `.claude/hooks/tests/unit-outcome-spine.test.ts` stages 3-4 (how
  dispositions and retry inputs look in the live shape)
- Pattern to copy: the stage-4 retry-input construction.

## 4. Change list and needed interfaces

- New `.claude/skills/_shared/scripts/retirement-retry.ts`: takes a
  batch manifest dir plus the retired set, reads live dispositions with
  `readOutcomes`/`unitStatus`, returns `{kept: unit_ids, retry: input}`
  per D6; exposes one entry used by the orchestrator-side caller.
- New `.claude/skills/_shared/scripts/retirement-retry.test.ts` with a
  seeded manifest plus outcome store in the `unit-outcomes.ts` shape.
- Chunks landing first: U1 (admission + retired set), U2 (stop path).
  Owned paths: the two new files only. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `unit-outcomes.ts`, the U1 reader, the U2 stop script, or
  any other file; this unit adds two files only, so it cannot collide
  at cherry-pick. Exception: none.
- Do not keep units by file presence or by the selection record; D6
  requires the live `complete` disposition. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch
  with evidence. Exception: a revised brief from A.
- Restated: two new files only, disposition-only keep rule, mismatch on
  conflict unless A revises the brief.

## 6. Ordered steps

1. Read the read-first files; confirm the outcome-store and retry-input
   shapes (criteria 1-2).
2. Write the new test first with a seeded mixed batch; watch it fail
   (all criteria).
3. Implement the helper (criteria 1-3).
4. Add the U1-admission integration case (criterion 4).
5. Deliberate-break check, section 7 commands, then commit the two files.

Advisory size: about 2 files, under 10 turns.

## 7. Commands

Gate before returning (run from the worktree):

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Iterate with:

```sh
bun test ./.claude/skills/_shared/scripts/retirement-retry.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the gate passes, and only the two owned
paths are committed. Paste command results. Link criterion 4 to the
test. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

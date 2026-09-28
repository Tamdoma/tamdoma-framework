# Brief 11: decommission, reject and discard wording

## 1. Goal

Reword the remaining `legacy` hits in decommission, reject and discard
files without behavior change (reject keeps its 0.3.0 branch per plan
D5). Checklist C3.11-C3.13.

## 2. Numbered acceptance criteria

1. `admin-satellite-network-decommission/SKILL.md:7,38` and
   `test/run-fixtures.ts:164,320` (`legacy CF Pages` /
   `legacy Pages`): reworded to hosting vocabulary without `legacy`
   (suggested: drop the word, e.g. "CF Pages projects are archived");
   behavior and assertions unchanged.
2. `admin-satellite-reject/SKILL.md:8,38` (`legacy behavior`) and
   `scripts/resolve-gate.ts:33` (comment): reworded to `0.3.0`
   behavior; the 0.3.0 branch itself byte-unchanged.
3. `admin-satellite-discard/test/fixture.ts`
   (`legacyLedger` option ~70, ~334-336) and
   `test/reject-branch.test.ts` (comment, describe, cases): option
   renamed to `frozenLedger`, comments reworded; 0.3.0 behavior and
   assertions unchanged.
4. No `legacy`/`anonymiz` grep hit remains in the owned files.
5. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract, D5)
- The six owned files at the cited lines
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the plan's `0.3.0` / `frozen` vocabulary for
  old-ledger references.

## 4. Change list and needed interfaces

- Edit only the six files in criteria 1-3. Wording only, plus the
  `legacyLedger` -> `frozenLedger` identifier rename (update every
  use in the two discard test files).
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not change behavior, assertions, or the reject 0.3.0 branch:
  wording and the one identifier rename only.
- Do not touch other briefs' files (in particular
  `admin-satellite-network-decommission/scripts/link-resolution.ts`,
  owned by brief 4).
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: behavior edits risk shutdown suites; cross-unit
  edits cause pick conflicts; scope changes need B. Exception:
  revised brief.

## 6. Ordered steps

1. `bun install` (criterion 5 setup).
2. Decommission rewords (criterion 1).
3. Reject rewords (criterion 2).
4. Discard rename + rewords (criterion 3).
5. Grep proof of absence (criterion 4) + section 7 command
   (criterion 5).

Advisory: about 6 files, under 28 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 10: renderer, status-report and anatomy wording

## 1. Goal

Reword the remaining `legacy` hits in renderer, status-report and
anatomy files without behavior change. Checklist C3.8-C3.10.

## 2. Numbered acceptance criteria

1. `dev-render-satellite/SKILL.md:59,126` (`legacy-compatible`,
   `legacy-compatible handoffs`) and
   `scripts/render-sites.ts:118` (`legacy build handoff`) reworded
   with meaning preserved; no behavior change.
2. `cast-satellite-status-report/scripts/gather-network-state.ts:159`
   (`legacy-contract network`) and `test/run-fixtures.ts:397-398`
   (`legacyHtml`, `LEGACY_NETWORK_NO_REVIEW`) reworded to
   `0.3.0`/`frozen` wording; rendering behavior and assertions
   unchanged.
3. `arch-differentiate-satellite-anatomy/SKILL.md:114` (`legacy
   sitemap`) reworded per its local list meaning; requirement
   unchanged.
4. No `legacy`/`anonymiz` grep hit remains in the owned files.
5. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- The five owned files at the cited lines
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the plan's `0.3.0` / `frozen` vocabulary for
  old-ledger references; plain synonyms elsewhere.

## 4. Change list and needed interfaces

- Edit only the five files in criteria 1-3. Wording only.
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not change behavior, assertions, or test counts: wording only.
- Do not touch other briefs' files (in particular
  `dev-render-satellite/test/run-render-sites.test.ts`, owned by
  brief 4).
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: behavior edits here risk v2 suites; cross-unit
  edits cause pick conflicts; scope changes need B. Exception:
  revised brief.

## 6. Ordered steps

1. `bun install` (criterion 5 setup).
2. Renderer rewords (criterion 1).
3. Status-report rewords (criterion 2).
4. Anatomy reword (criterion 3).
5. Grep proof of absence (criterion 4) + section 7 command
   (criterion 5).

Advisory: about 5 files, under 24 turns.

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

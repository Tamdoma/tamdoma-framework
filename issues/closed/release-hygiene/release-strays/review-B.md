# Review B: release-strays

Initial blind review, 2026-10-28. Verdict: **ready**.

Base: `867f672f99e92e22e2489c2060563b73a6aecaf0`.
Reviewed head: `d8e87b6e56799d66c21f714588507c7f00f9f3b4`.

## Scope and findings

Reviewed the complete four-file diff against the brief, design Q3, plan D1–D8 and implementation report. No Fixes, Nits or operator actions. Q1/Q2 remain excluded. No peer review was read and no code or commits were changed.

Both tracked strays are deleted. The exact ignore rules are inside the framework marker block, at `.gitignore:46` and `:47`. The builder and updater remain unchanged, matching the source-removal decision. The new fixture joins the existing runtime `*.fixtures.ts` discovery in `test:factory-update`; no planned test or runner is skipped, filtered or disabled.

Opened `docs/reference-index.md`, `admin-factory-update/SKILL.md` and `admin-emdash-fleet/SKILL.md`, then followed the actual release builder, root-file block merge and Python callers. No documented behavior changed. No AREA.md or lesson removal appears in the diff.

## Verification

- **P1, criterion 1:** the recorded final fixture invokes the real `buildReleaseCommit` on HEAD and checks each deleted path in its resulting tree. Both index and release-tree checks pass. The review's live `git ls-files` also returns neither path.
- **P2, criterion 2:** the same fixture passes real-file ignore probes, source/pattern/block-line checks and the unignored-candidate check. Review read-back confirms both original stray paths match the shipped `.gitignore` rules. The new file and its helpers have no changes after the recorded final green run.
- **P3, criterion 3:** the fixture's real `python3 export-tool.py reorder` invocation passes and produces nonempty output. Actual backup and restore callers name the source `.py`, not the deleted `.pyc`.

Kept proof logs, all read back with `akrogon log`:

- `check release-strays-fixture: 1 implementation/check-release-strays-fixture-1793221739394-1968909.log`: planned red, tracked stray and missing ignore rule fail while source execution passes.
- `check release-strays-fixture: 0 implementation/check-release-strays-fixture-1793221944919-1975208.log`: all three sections pass on the reviewed head, after the final fixture edit.
- `check cheap: 0 implementation/check-cheap-1793221967038-1975468.log`: required configured checks pass. Completed leaf receipt `80cbc6ed-1cb4-484f-a3ad-95d343c3c124` records setup 0, cheap 0 and the exact reviewed head, ending at `2026-10-28T21:12:47.041Z`.
- `check review-b-current-receipt: 0 implementation/check-review-b-current-receipt-1793222057629-1994088.log`: receipt, live untracked-path check, ignore-rule attribution and clean worktree.
- `check review-b-proof-inventory: 0 implementation/check-review-b-proof-inventory-1793222033809-1991569.log`: actual source callers, shared-block implementation and clean `git diff --check`.

Existing current green evidence is sufficient, so no redundant suite rerun. No configured check is red or incomplete. Two inspection captures (`review-b-diff` and `review-b-boundaries`) ended 1 because an inventory search had no matches and an assumed `d1-export.ts` path did not exist. These were navigation commands, not product tests; the successful proof-inventory capture locates the actual callers. Every capture completed with its `check` line.

## Test-Change audit

Only trailer in `867f672f99e92e22e2489c2060563b73a6aecaf0..HEAD`, on `d8e87b6e56799d66c21f714588507c7f00f9f3b4`:

```text
Test-Change: .claude/skills/admin-factory-update/test/release-strays.fixtures.ts real check-ignore -v output puts the pattern at field 2 with a tab before the pathname; cat-file -e per stray path replaces a whole-tree ls-tree that overflows execFileSync maxBuffer on the framework tree
```

Accepted under `src/test-files.ts`: the existing fixture is a test path. Read-back of `check-release-strays-fixture-1793221771349-1970612.log` shows the real framework-tree listing failure and empty parsed ignore pattern. The final diff replaces the oversized listing with membership probes of the same real release tree and correctly parses the real Git output. Both absence assertions and both ignore assertions remain. This changes neither proof command nor acceptance outcome, and the final green run follows these edits. No test expectation was weakened or deleted.

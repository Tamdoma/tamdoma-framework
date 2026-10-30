# Brief: U3 — delete the markdown section-root check and its instruction lines

## 1. Goal

Implement plan decision D4's deletions for leaf `rendered-reachability`: the `nav_routes`-omission rule in `verify-network.ts` goes away entirely, and both statements of it in `chrome-copy-instruction.md` go away. Reachability is now judged on rendered pages elsewhere; nothing replaces the deleted code here.

## 2. Acceptance criteria

1. In `.claude/skills/write-satellite-content/scripts/verify-network.ts` delete the `homeTargets` computation and the block that emits the chrome repair item for an omitted section root (`nav_routes:/<root>`), roughly lines 795–832 — the code that builds the set of routes linked from the home page body and flags `sectionRoots` missing from `nav_routes` that the home body does not link. `homeTargets` is used only by this block; if a grep shows another consumer, keep the helper and return a mismatch note instead.
2. The remaining chrome checks in that file (nav_labels shape, label constraints, `nav_routes` ⊆ sitemap, duplicates, blank fields, `chrome_copy_invalid` variants) are untouched.
3. In `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` delete the bullet stating the `nav_routes` selection/home-link rule and the "verify additionally flags …" clause in the enforcement paragraph — per the design correction. If no replacement sentence exists in the file, add none; the reachability rule is stated once in `site-design.md` by another unit.
4. Grep `write-satellite-content/` (SKILL.md, subroutines, scripts comments) for another statement of the same rule (`nav_routes` must cover every section root / unlinked root refused); if found, delete that statement too and name the file in your report.
5. `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` ~780–840 — the block to delete and its surroundings.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — the two statements.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the committed rewritten case `nav_routes omission the home body does not link is not refused` must pass; do not edit it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md`
- any other file under `.claude/skills/write-satellite-content/` found carrying the same rule statement (AC 4)

No prerequisite chunks. No shared test resource (its test file is owned but must not be edited).

## 5. Do-not, reasons and exceptions

- Do not touch the committed test `verify-network.test.ts`: if it stays red after correct deletions, return a mismatch with the failing output. Exception: a revised brief from A.
- Do not add a replacement check or warning: the design deletes the rule; the rendered reachability check lives in another unit's files.
- Do not delete `sectionRoots` imports used elsewhere or unrelated chrome validation: only the omitted-root repair block and `homeTargets` go.
- Do not run `akrogon verify` or `checks`: A owns them.
- Restating: a red planned test is a mismatch return; deletions stay minimal; a second statement of the rule outside the named files is deleted and reported, anything else is left alone.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the block at verify-network.ts ~795–832; confirm `homeTargets` has no other consumer (`grep -n homeTargets`), then delete per AC 1–2.
3. Delete the two statements in `chrome-copy-instruction.md` per AC 3.
4. Sweep for mirrored statements per AC 4.
5. Run the targeted command (section 7).
6. Commit only your files with message `refactor(rendered-reachability): delete markdown section-root check`.

Advisory size: ~2–3 files, ~10 turns.

## 7. Commands

- `akrogon run-check --name u3-verify-network -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence and report

The block and both instruction statements are gone, remaining chrome checks untouched, targeted test green, one commit. Report fills the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

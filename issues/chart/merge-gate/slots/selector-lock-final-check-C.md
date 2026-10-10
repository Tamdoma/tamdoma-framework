# Selector lock: final-shape check, slot C, 2026-10-10

Repo at ee556c1c2. Disagreements and missing pieces only.

F1. Item 2, select-all on an empty diff. selectScripts (run-test-changed.ts:112-117) picks every leaf script when `matched.size === 0`, and an empty changed set has no matches. Probe 2026-10-10 (Bun 1.4.3-canary.1+620b50f6a, calling selectScripts with the repo's package.json and ownership map): `[]` selects 141 of 141; `package.json`, `_shared/libraries/page-measure.mjs` and `issues/open/x/plan.md` each select 141 of 141; `dev-cf-workers-deploy/scripts/deploy-core.ts` selects 14. With item 2's core alias, an empty diff becomes a 445 s run, and the "nothing selected" branch at :165-168 stays unreachable. The Taken needs: an empty changed set selects nothing, and a test for it. Also decide whether `issues/` and `learnings/` paths count as changes: today they trigger select-all, and whether a seat worktree's diff against AKROGON_BASE ever contains them is unverified (sampled merged commits carry none; pass artifacts are written under the leaf folder, location relative to the worktree not checked).

F2. Item 1, "B at check". check-issue SKILL.md:61 reruns checks only for a code change, missing evidence or a specific concern, and :87 has B run every `checks` command after repairs. So B runs `selected` after repairs or on a concern, not at every check. The Taken should say that, or the cost and coverage claims for B are off.

F3. Item 2, tests. Three of the four listed tests already exist: owned folder plus always (run-test-changed.test.ts:116), shared path selects every leaf script (:143), unowned registered script fails (:172), failing selected scripts named with non-zero exit (:182). Only the core-alias behaviour (and F1's empty-diff case) is new. Listing the existing ones as new work misstates the leaf's size.

F4. Item 2, protocol wording. Under select-all the seat runs `framework:verify:core` plus its own selftest, which is the full verify in all but name. INTAKE.md:201 calls seats running framework:verify early "against protocol", and cheap-checks merged M2 repeats it. The Taken should state that select-all at seats is the sanctioned exception under area-selection 2a, so the next review does not block it on that sentence.

Items 1 (otherwise), 3: none.

# Cheap checks rebuttal, slot C, 2026-10-10

Disagreements with cheap-checks-merged.md only. Framework paths at HEAD b7ff45e46; akrogon paths absolute. Practitioner tier unless marked.

## R1. X1 (B): `test_changed` = `framework:verify:fast` moves the heavy run to the worker loop

- Workers receive only the `test_changed` command and run it "as work lands", up to 3 workers at once in their own worktrees (/home/ivan/Work/infra/akrogon/skills/implement-issue/SKILL.md:53,55; brief-template.md:37). Under B's shape every worker unit runs `hooks:selftest` (B E8: 154.7 s; stalled 13 min today in my run), three at a time on one host. That is the #207 load class, now at implement time, for a check whose cheap members take 8 s.
- `test_changed` is defined as the changed-tests command against the branch point (init-akrogon/SKILL.md:48,55). The selector-lock fork decides whether run-test-changed.ts (package.json:11) occupies that name. Binding fast to it settles that fork here by occupation.
- "One list, no second list to drift" is not reached: `fastBaseline` at verify-aliases.test.ts:11-22 already duplicates package.json:166 and is the lock that keeps fast honest. A pair of lists exists in both options; the question is only whether an assertion joins them. C's assertion joins `checks` to fast; B leaves `checks` with one name and the pair unjoined.

## R2. X3 (B E4): AKROGON_BASE is the same proof, not "a similar diff check"

- schema-producer-gate.ts:94-98 resolves `main` and `merge-base main HEAD`. AKROGON_BASE is "the leaf's branch point on the configured default branch refreshed on rebase" (init-akrogon/SKILL.md:48), which is that merge-base when local `main` is current. Reading the base from AKROGON_BASE changes the input commit, not the analysis (:51,:67 diff `.claude/schemas/` from the base).
- Correction to my P4: a stale local `main` only moves the merge-base to an older ancestor, so the diff widens to include sibling schema changes already merged. The failure mode is a false demand on a sibling's change, not a missed bump. Lower weight than I gave it, still a wrong answer on a stale checkout (A's X4 check found local main 9 commits behind).

## R3. X6: the merge-only core class is 2 of 10, not 3

- M5 places unit-outcome-evaluator's failure in `hooks:selftest` (review-B.md:148-149), which `checks` already runs. X6's "6 of 10" counts it as merge-only. With today's checks plus the added names, 7 of the 10 are catchable before merge; the residual is motion-coverage-probes and log-facts-reader (rest-a lane suites), which stay at merge under round 3 1a.

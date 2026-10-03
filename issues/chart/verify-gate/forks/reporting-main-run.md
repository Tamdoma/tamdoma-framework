# Reporting and main runs

## Question
Q1: How does a run report every failure, and where does the full post-merge or nightly main run happen (no CI runs tests today), and who acts on red?

### Carries
- Root-state guard wrapper (package.json:93) stays.

## Findings
See INTAKE.md Agent findings.

### Reshaped 2026-10-03 after gate-composition 2c and area-selection 1a|2a
- Q1: when a full run has several failures, does it show all of them or stop at the first?
- Q2: with every merge running the full set on the exact commit that lands, does main also need its own scheduled run?

### Research 2026-10-03 (A, single slot)
- better-than-training · `package.json:96` (HEAD 23fe38631) · `framework:verify:core` is one `&&` chain, so it stops at the first red step. Row 8 of #115 shows the same inside one runner: 4 failures, only the first visible.
- better-than-training · measured, Bun 1.4.2 scratch probe 2026-10-03, discarded · `bun run --sequential --no-exit-on-error a b c d` with b and d failing ran all four, labelled each line with its script name, printed "Exited with code N" per failed step, and exited 3. Changed: no new runner is needed. The guard wrapper stays around it.
- better-than-training · akrogon `skills/merge-issue/SKILL.md:37,47` · merge rebases, runs `checks` then `merge_checks`, and pushes fast-forward only, redoing all three after a rejection. So the commit that lands on main is the commit that passed the full run.
- better-than-training · `git log --first-parent main` since 2026-09-26, excluding `issues/` · operator direct commits ("add issues") touch only `learnings/` and `.claude/settings.json`. The #115 drift happened while `merge_checks` was parked (e9b0104bd until ab700d4cc). Remaining ways main turns red without a merge: dependency or environment drift (B: markdown-it missing in some checkouts) and time-dependent tests.
- better-than-training · akrogon `skills/implement-issue/SKILL.md:38`, `check-issue/SKILL.md:59` · a red check with no cause in the leaf's diff is rerun at `AKROGON_BASE`, and red on base fails the leaf with the base SHA for the operator. That is today's red-main detector.
- practitioner · carried from gate-composition: Hoare (not-rocket-science) and merge queues test the integrated candidate before landing. Google SWE ch. 23 runs broad tests post-submit only because presubmit cannot afford them. Changed: under 2c the post-submit role is already filled by the merge run.

## Taken
Operator 2026-10-03, verbatim: "1a | 2a"

- Q1 1a: the full run uses `bun run --sequential --no-exit-on-error` over the same steps, inside the root-state guard, so one run shows every failing step and still exits non-zero. Runners that stop at their own first failure are fixed with their outcome group (outcome-inventory 3a). Reason: #115 hid 9 failures behind each other. Foreclosed: 1b stop at first failure.
- Q2 2a: no separate scheduled main run. Every merge runs the full set on the exact commit that lands, and an outside break surfaces as red on base at the next leaf. Reason: fewest moving parts. The #115 drift came from the parked merge check, now restored. Foreclosed: 2b daily timer with Discord alert.

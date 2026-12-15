# Signposts: release-workflow-guard

Verbatim copy; the original is issues/chart/label-period-coverage/forks/signposts.md.

Original of the 2026-12-15 door session's signposts, covering label-period-coverage (#1066), release-workflow-guard (#1067) and emdash-section-data (#1068, #1069). Full autopilot: A's decision record, no printed round. The latest earlier record (issues/chart/update-dropped-paths/forks/signposts.md, picks 1a 2a 3a 4a) was read as proposed answers.

## Question

Q1. In what order do the charts run?
Research: better-than-training, slots/signposts-research-B.md D1-D2, read 2026-12-15. The three have no dependency on each other, and #1068 and #1069 share one seed path. It kept those two in one chart.
- 1a. label-period-coverage, release-workflow-guard, emdash-section-data. Reason: the two small ones leave quickly, and the first is an observed false failure on a client run. Cost: the largest loss waits.
- 1b. release-workflow-guard first. Reason: it has write access. Cost: no consumer push has been observed, while #1066 already cost a client run 20 minutes.
- 1c. emdash-section-data first. Reason: largest damage. Cost: two small settled fixes wait behind open decisions.

Q2. How far does each fix go?
Research: better-than-training, slots/signposts-research-B.md R1-R4, read 2026-12-15. #1068 has a second cause (sections fed by dataSource never reach the seed) and #1069 also affects custom pages. It widened the question from the reported lines to the rule behind them.
- 2a. Fix at the cause, preferring the change that removes a rule or a second copy of it. What cannot be carried faithfully stops loudly. Cost: emdash-section-data is larger than its reports.
- 2b. Fix only the reported lines. Cost: the same losses return by the next path.

Q3. Are already installed consumers and already converted sites in scope?
Research: better-than-training, installed emdash 1.0.1 src/seed/apply.ts and run-factory-update.ts planUpdate per slots/signposts-research-B.md F2 and S3, read 2026-12-15. Changing stored block types is breaking, and the updater keeps edited workflows by a decision taken on 2026-12-14 (update-dropped-paths removal-set O2 rejected).
- 3a. New installs and new conversions only. Cost: an old clone keeps the unguarded workflow, listed as unresolved-retired by the updater.
- 3b. Retrofit existing copies and stored sites. Cost: reopens a settled decision and needs live access.

Q4. What proves the fixes?
Research: operator, words recorded in update-dropped-paths/forks/signposts.md, read 2026-12-15: "Make the tests small but meaningful" and "Why is my CPU burning?".
- 4a. Steps in kept tests and in-memory pipelines with distinct values per section. No new test file unless no kept test reaches the boundary. No full suite while charting. Cost: no browser render proof for EmDash.
- 4b. Add local EmDash boots and a real consumer push. Cost: slow runs and a live consumer repo.

## Findings

- Research: slots/signposts-research-B.md (skipped relabelling, one return; B t6dp, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-label-period-coverage--/2026-12-15T09-49-26-351Z_d8fa1aff-16e7-4b47-aaaf-9d96492211f5.jsonl, collected 2026-12-15).
- A, GitHub docs read 2026-12-15 through a fetch helper: the job-level `if: ${{ github.repository == 'octo-org/octo-repo-prod' }}` example (https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions), a skipped job reports Success, and == ignores case (https://docs.github.com/en/actions/reference/workflows-and-actions/expressions).
- Dissent: B put release-workflow-guard before label-period-coverage (D1). The charts are independent, so the order changes no outcome.

## Taken

A's picks under Full autopilot, 2026-12-15, not operator words: 1a 2a 3a 4a.

1a by speed (standing value) and the observed cost in #1066. 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?". 3a by evidence: the stored-type limit and the 2026-12-14 decision. 4a by the operator's standing words quoted in Q4. Rejected: 1b and 1c (no outcome gain), 2b (the loss returns), 3b (live access, reopens a settled decision), 4b (slow runs).

Traps avoided: 1a small settled fixes idling behind open decisions; 2a a guard stacked on a silent loss; 3a breaking stored block types; 4a proofs that pass by count while the wrong content is seeded.

Nothing dropped.

## Needs

- none foreseen: framework code changes with free local proofs.

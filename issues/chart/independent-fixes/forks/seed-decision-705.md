# Seed decision #705

## Question

Tamdoma/tamdoma-framework#705: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-19T00:47:07Z); permission admin; pull time 2026-11-19T01:05:22Z.
- Reading, A's (2026-11-19, autopilot): the decision's words support two readings that change the leaf. A takes "environment" = the process env the test roots set, for every test file, plus the reported in-process snapshot write, because the report's title names process-wide env and its contributing cause is that snapshot write. The other reading, every file any timed-out body writes in any suite, is named; the leaf states late writes by other suites' timed-out bodies, and a leaked repo-root override, as residuals. Not against the plain words: the next case's settings and the reported files are its own.
- Finding, non-blocking (B, slots/map-B.md Q705-2; D X3, slots/temp-root-restore-rebuttal-D.md): an owner-checked restore alone leaves the timed-out body writing through env into the next case's root, so it would not meet the decision as written. Answered inside the decision by the explicit snapshot root (forks/temp-root-restore.md Taken, decision 4); the chart goes on.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

A timed-out case does not change the environment of the case that runs after it, so the next case passes or fails on its own behaviour.

seed decision from Tamdoma/tamdoma-framework#705, taken at import on 2026-11-19, not asked, decided by ivanjuras

# Design: ledger-fact-order

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### agent-ledger fact order (forks/ledger-order.md, Taken)

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: its own one-line deterministic leaf here. Reason: it is part of #729's handed change set, a real recorded failure, and moving it to test-run-fixes would split #729's ownership across charts. Signpost: 5a.
- Rejected: hand to test-run-fixes (B); recorded only (A's first draft).

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: all other forks (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a proven bug fix: the failing run on main is the red, the same run passing is the green. No model stage, no paid call.

## Leaf architecture

Owned surface: `.claude/hooks/tests/agent-ledger.test.ts` (`factNames`, :100-102).

Exclusions: the agent-ledger code under test.


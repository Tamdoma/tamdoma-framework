# Same-name Skill forks serialize into pairs; distinct names launch together

## Case

Measured 2026-09-18 on Claude Code 2.1.276 with 2 s sleep workers: six same-name calls in one message ran as pairs (flat=2), pattern background, sync, background, sync, background, sync, each pair about 10 s apart. Five distinct-name slot skills in one message all backgrounded at once, launches about 0.5 s apart, with five-way overlap.

## Evidence

`fork-concurrency 2026-09-18 2.1.276 flat=2`. Full measurement in `issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md`: the Skill tool dispatches serially and refuses to background a fork when a live task already has the same canonical skill name, so same-name calls hold the turn in pairs; distinct registered names avoid that condition.

## Learning

Distinct registered names are the only in-primitives way to concurrent Skill forks.

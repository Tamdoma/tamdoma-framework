# Brief: move-pins-to-56

## What

Everything in the framework that decides which model a skill, batch slot, new skill or recording driver runs on names `claude-opus-5-6` and `claude-sonnet-5-6` instead of the 5.5 IDs, at the same effort. Everything that records what a past run used still says 5.5.

## Why

Opus 5.6 and Sonnet 5.6 are out at the same prices. The operator wants the skills on them.

## Done-criteria

1. Every `.claude/skills/<name>/SKILL.md`, the batch slot pool, the new-skill templates and the pin oracle name the 5.6 IDs where they named the 5.5 IDs. No skill's effort changes. `contracts:verify` passes.
2. Every script that launches or checks a new run uses the 5.6 IDs, and the evidence folders those scripts name say 5.6.
3. No committed recording, bench result or pin-test row changes, and the replays of those recordings still pass.
4. The homepage design step log prices a 5.6 session at the published rates: Opus 4/20 and Sonnet 2/10 USD per million input/output tokens.

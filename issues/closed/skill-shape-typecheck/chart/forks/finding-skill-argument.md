# Finding skill argument in checkSubroutineInputShape

## Question
Q1. Should the two `subroutine_input_shape` findings pass `skill.skill` to `makeFinding`, matching the other call sites, or should `makeFinding` accept a `Skill`?

### Carries
none

## Findings
- `makeFinding` takes `skillName: string` and 11 other call sites already pass `skill.skill`. Changing the signature would touch all of them for no gain.
- The `Finding.skill` field is consumed by reports and tests as a string.

## Taken
Operator, 2026-09-14: "let's chart it", accepting the recommendation to pass `skill.skill` at both call sites. Reason: smallest change, consistent with the file. Foreclosed: widening `makeFinding` to accept a `Skill` object.

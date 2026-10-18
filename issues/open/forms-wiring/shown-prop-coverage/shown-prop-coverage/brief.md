# Brief: shown-prop-coverage

## What
The composition producer lists in `binding.shown` only props the section renders. Coverage (`shownFieldErrors`, `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:135`) resolves each through the existing binding resolver (`.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:1080`, `:898`) instead of reading top-level fields, so literal, reference and block-held values count, and a missing or blank value still fails (A,B).

## Why
Coverage reads `entry[field]` only, so a shown field bound to a literal fails even though it renders (#248).

## Done-criteria
1. A shown field bound to a literal, to a record reference, or held in a block passes when its resolved value is non-blank.
2. A shown field whose resolved value is blank, or whose binding is missing, fails naming the section and field.
3. A fresh real composition at this leaf's head lists only rendered props and passes coverage with no top-level duplicates, recorded with revision, date and command.

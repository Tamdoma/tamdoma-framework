# Brief: prose-asserts

## What
Delete test assertions that only check English wording in committed markdown (SKILL.md, subroutines, blueprints, docs, READMEs). Keep checks of:
- frontmatter fields
- headings or table shapes that code parses
- literal tokens that runtime code reads: commands, paths, ids, sentinels, enum values, halt codes

When a test mixes both kinds, keep its literal assertions and drop its sentence assertions.

## Why
These tests catch no runtime bug and fail on every wording edit. D measured them as cheap in CPU (under 10 CPU-s in total), so the value here is upkeep and noise, not speed. The operator wants only meaningful behavior tested.

## Done-criteria
1. For every markdown file that a deleted assertion read, a wording-only edit (one sentence reworded, no frontmatter, parsed heading or literal token touched) passes the lanes that read that file. Shown once per file in the report, then reverted.
2. Every remaining assertion that reads committed markdown checks a frontmatter field, a parsed heading or table shape, or a literal token that code reads. The report lists each kept one with the code that reads it.
3. Lanes left with no assertions are removed from package.json, and `verify-aliases.test.ts` stays green.

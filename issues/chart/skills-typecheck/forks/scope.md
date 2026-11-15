# Scope

## Question

Q1. Test files (`*.test.ts`, `test/`; 604 to 671 strict errors in 101 to 112 files): out of this chart, in under `strict: false` like `tsconfig.tests.json`, or classified by owning project?

Q2. Fixtures and the `dev-build-astro/kit/` pattern files that compile only inside a client site: excluded by one stated path rule in the config, given ambient stubs, or checked inside a fixture site project?

Q3 and Q4 (`.claude/shared` and the hooks fixture file; TS7016 and TS5097) moved to [check-shape](check-shape.md) on 2026-11-14 (A, reshape after the N4 answer): both define what the one config's program holds.

### Carries

- Signposts: forks/signposts.md Taken 1a (fewer parts), 3a (replace a duplicated part with one simpler part), 4a (every change to what blocks is the operator's, needs sheet).
- Map: ../slots/map-merged.md.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."

## Findings

Map M5 (tests: 604 to 671 errors; fixtures hold deliberately broken and non-module files), M4 (6 kit pattern files import `astro:*` and consumer-generated JSON). B asked to classify by owning project; A, C, D proposed one path rule (map-merged Options per fork).

## Taken

Operator answer 2026-11-14T08:38:23Z, door t3k, verbatim: "D3 yes", to the N4 late item for skills-typecheck (forks/signposts.md `## Needs`), whose text reads: "Test files, `fixtures/` and the dev-build-astro `kit/` pattern files that only compile inside a client site stay out by one stated rule in that config."

- Q1: tests are out of this chart's check. Foreclosed: `strict: false` test inclusion and per-project classification (B's ask; it stays recorded only).
- Q2: fixtures and the dev-build-astro `kit/` pattern files are excluded by one stated path rule in `tsconfig.skills.json`. Foreclosed: ambient stubs (they drift) and a fixture site project.

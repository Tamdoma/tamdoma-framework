# Design: noindex-deploy

## Binding decisions, verbatim

### noindex-source (framework chart cf-deploy-fixes, operator 2026-09-28)

1 (round 2). Should deploy allow a site where every page is hidden from Google?
- 1a (recommended) Deploy looks at the built pages. If every page is noindex, it skips the sitemap and records that.
- 1b Deploy also reads the declared hidden-pages list and requires both to match.


Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

Answer 1a. Reason: no new setting, matches what ships, the build already checks declared noindex routes. Foreclosed: 1b, a second intent check at deploy.


### Excluded decisions
- workers.dev pitch routing belongs to `pitch-workers-dev`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: offline tests use the existing offline harness.
- Secrets: none for offline proof.
- No vanity tests: tests run real prep and bring-up on fixture dists.
- Negative and edge cases: criterion 4.
- End to end: criterion 5.

## Leaf architecture

Owned surfaces: `skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `data/deploy-log.schema.json`, `data/project-deploy.schema.json`, affected fixtures and schema-version updates, tests (B).

Exclusions: `dev-build-astro` sitemap finalizer stays as is.

Dependencies: none.

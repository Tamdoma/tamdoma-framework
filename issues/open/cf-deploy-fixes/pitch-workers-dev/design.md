# Design: pitch-workers-dev

## Binding decisions, verbatim

None apply to this leaf.

### Excluded decisions
- `noindex-source` (1a) belongs to `noindex-deploy`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: offline tests use the existing offline Cloudflare harness, no auth is faked in production code.
- Secrets: none for offline proof.
- No vanity tests: tests read the written wrangler config.
- Negative and edge cases: criterion 3.
- End to end: criterion 4.

## Leaf architecture

Owned surfaces: `skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, its tests, `package.json` (C).

Dependencies: none.

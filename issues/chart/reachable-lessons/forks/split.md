# Split: reachable-lessons

## Question

Q1. How do the two taken outcomes reach the lifecycle?
- P1: two standalone issues, `lint-orphan-expressions` owning #1062 and `upgrade-recovery-version` owning #1063, one leaf each, no `blocked-by`. Each report closes when its own leaf lands. Cost: two owner folders.
- P2: one issue `reachable-lessons` with two parallel leaves, both carrying both identities. Cost: neither report closes until both leaves land, and each leaf carries a report it does not fix.
- P3: one leaf for both. Cost: mixes two unrelated surfaces (`biome.json` and `run-upgrade.ts`) in one review.

### Carries

- `forks/upgrade-serving-version.md` Taken (H0), `forks/lint-orphan-rule.md` Taken (L1, S1, C1). Independent outcomes, no dependency.

## Findings

- The two changes share no file and no consumer: `biome.json` against `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`.
- Shapes rule: a GitHub report has exactly one completion owner, and every leaf under it carries the identity.
- Repo pattern: standalone issues hold one leaf of the same slug (`issues/closed/writers-write-the-spec-sections/`).
- Slugs checked 2026-12-13: no open, closed or parked folder and no `issues/log.jsonl` row for either.

## Taken

A's pick under Full autopilot, 2026-12-13, not operator words: P1. Each report has its own owner and closes on its own land. Decided by the evidence (no dependency, no shared file) and the standing value of speed. Rejected: P2 (ties two closes together and puts a report on a leaf that does not fix it), P3 (one review across two unrelated surfaces).

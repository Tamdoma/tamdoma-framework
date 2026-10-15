# Brief: bounded-lane-ownership

## What
Fix the read-resolver crash for test:emdash-kit (test-changed-reads.ts:860 via :556) and give the six lanes that already resolve bounded (hooks:verify-mojibake, validators:verify-motion-vocabulary-fixtures, test:motion-probe, test:e2e:emdash-kit, test:e2e:hero-small-h1, test:version-migration) path ownership, so they run only when a change touches what they read.

## Why
97 lanes run on every leaf as "always"; three of these six are top-cost (motion-probe 44-46 s, e2e:emdash-kit 38-47 s). The breadth lock requires ownership proven by the resolver, never guessed (forks/always-floor.md).

## Done-criteria
1. The read resolver resolves test:emdash-kit without crashing.
2. A change touching none of a de-always'd lane's resolved reads does not select it; a change touching one of its reads does.
3. The reference check still fails when a lane's mapping misses a file it reads.
4. The `test_changed` and `cheap` checks pass.

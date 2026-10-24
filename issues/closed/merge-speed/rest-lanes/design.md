# Design: rest-lanes

## Binding decisions, verbatim

### lanes (chart issues/chart/merge-speed/forks/lanes.md)

Operator 2026-10-20: "o2". Four rest lists, rest-a split in two and test:variant-parity moved out of rest-b; lists stay hand-kept `bun run --sequential` scripts, no new runner. Reason: the most wall time for a list edit only. The pool's main gain, no hand upkeep, is partial because longest-first ordering needs durations kept by hand or read from logs, and the pool would be machinery needing its own prerequisite leaf.

Foreclosed: three rebalanced lists (O1); a bounded pool or any new runner script (O3); splitting heavy items into direct core members; every rest item in core's unbounded `bun run --parallel`.

### waits (same chart, forks/waits.md)

Operator 2026-10-20: "o1". The mocked retry cases stop sleeping for real, inside this leaf. Reason: pure waste, a few lines, no effect on other tests.

### red-stop (same chart, forks/red-stop.md)

Operator 2026-10-20: "o1". Every core script keeps running after a red, every failure shown. Foreclosed: stopping unstarted members on a first red.

### Excluded here

- stages (forks/stages.md, "stages o2"): hooks:selftest moving into core belongs to leaf selftest-in-core, which is blocked by this leaf. This leaf keeps `framework:verify:fast` before core.
- gate (forks/gate.md, "o1"): test:browser-owner stays in cheap. This leaf does not touch cheap.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: criteria 1 and 2 are package.json shape properties, proven by the existing verify-alias and playback-lane tests, which read package.json rather than a hand-copied list. Their lane-specific expectations are updated where the lane set changes, each with its reason. Criterion 3 changes how a test drives its mocked server, not what it proves. Each retry case keeps its assertions. Real waits are replaced, and recording their lengths is an optional new check the plan may add (B, C final F2). Criteria 3 and 4 are cost criteria against a baseline measured on the same host, before and after recorded, with no time cap. No machinery is built.

## Leaf architecture

Owned surfaces: package.json `framework:verify:core` and the `framework:verify:rest-*` scripts, plus one new rest lane alias. Also `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`, and the lane expectations in `.claude/hooks/tests/verify-aliases.test.ts` and `.claude/hooks/tests/playback-lane.test.ts` where they name the lane set.

Lane shape: each lane stays `bun run --sequential --no-exit-on-error <members>`, and core stays `bun run --parallel --no-exit-on-error`. Core gains one direct member (13 instead of 12).

Retry waits: `monkey-indexer-rest.ts` `sleepFor` calls `Bun.sleep`. The test file already replaces `Bun.sleep` in one case ("minute near-exhaustion sleeps to the reset boundary and proceeds") and restores `originalSleep` after each test. The mocked retry cases use the same replacement. The library is unchanged. Today those cases check responses and request counts, not wait lengths. Only the minute-reset case records `sleepCalls`. Recording the waits in the retry cases is a new check, not a preserved one, and the plan decides whether to add it (B).

Consumers of the lane set: `verify-aliases.test.ts` asserts "the rest-b remnant is exactly two sequential rest lanes with disjoint members" and checks lane-root reachability. `playback-lane.test.ts` checks that no `framework:verify:*` core member contains test:playback-probe. Both read package.json. `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` ("promotion smoke removal and wiring") reads `framework:verify:rest-b` and requires it to contain `test:backlink-promotion-map`, which is why the lane holding that item keeps the rest-b name (C). Open for the plan: which expectations name the lane count and must change, and which keep holding as they are.

Held disagreement (C final F1): C asks criterion 1 to also bound the head run, so that its slowest rest lane is no slower than that run's slowest direct core member. A holds no such bound. Four balanced lanes come to about 118-122 s by merge-log arithmetic, and cf-workers-deploy runs 111-115 s, so that bound would sit inside run-to-run noise and work as a guessed cap, which shapes.md refuses. Criterion 1's local-optimum rule binds the plan, and criterion 4 records the head run's lane and member times for the checker.

Pitfalls: former lane neighbours that now run side by side may share scratch paths or order. A red seen only under the new layout is moved back or fixed at its isolation cause (criterion 4), within the brief's Repair scope, which also covers a member's own code and tests (A,B,C). Host load varies between runs, so base and head core runs happen on the same host at similar load, and their load is recorded.

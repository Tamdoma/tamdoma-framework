# Brief: updater-history-walk

## What

The factory updater reads a consumer's shipped history in a fixed number of git processes instead of one full-tree listing and one commit read per first-parent commit, and that read does not pass through the buffered git call capped by `GIT_MAX_BUFFER`. The old-genesis consumer fixture (2026-09-19 base) keeps its real genesis, and its 600000 ms spawn override goes so the harness's 120000 ms bound applies. Owned: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`readShippedTuples` and what it calls), fixture files under `.claude/skills/admin-factory-update/test/` the change needs including `fixture-harness.ts` if the plan exports its spawn bound, and `test/run-with-genesis.ts` only if the plan makes the read async.

## Why

`test:factory-update` went from about 95 s to about 535 s and sets the length of every merge verify (it sits on the slowest core lane). 488 s of it is one fixture whose updater call walks 8,519 first-parent commits with one `git ls-tree -r -z` plus one `git cat-file -p` each, and the walk grows by about 12 s a day. Real consumers walk `origin/release` the same way, 1,033 commits since `RELEASE_GENESIS` today, about 1 min per update and growing with every release.

## Done-criteria

1. An update's shipped-history read runs the same number of git processes for a release history of any length: an own test runs the updater's history read on two synthetic release chains of different lengths and observes the same git process count, and shows red against the current per-commit reader.
2. The shipped path/mode/blob set is unchanged: `bun run test:factory-update` passes with every fixture's expected outcome unchanged, and an own test on a history with two or more published releases (two-parent release commits) returns the same set from the new reader as from the reader at the leaf's base.
3. The one-pass read returns the full set when its output is larger than one read chunk: an own test reads a synthetic history whose pass output spans several chunks, including a record split across a chunk boundary, and gets the full set.
4. The shallow-clone refusal keeps its message and the shallow fixtures' outcomes are unchanged; a failed history read exits 1 with a message naming the genesis and carrying git's stderr; a genesis that is not on the incoming first-parent chain is refused with a message naming the incoming commit and the genesis. An own test shows each of the last two.
5. The updater copied alone, its `scripts/` folder only, into an empty temp dir still loads and completes a history read: an own test shows it.
6. The old-genesis consumer case completes with its 600000 ms spawn override removed and the harness's 120000 ms bound in effect (exported from the harness or set locally, plan's choice).
7. `bun run test:factory-update` solo in the leaf worktree takes less time after the change than before it, both times recorded in the implementation report with the host load at each run.

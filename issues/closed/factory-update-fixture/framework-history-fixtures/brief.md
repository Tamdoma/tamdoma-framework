# Brief: framework-history-fixtures

## What

The seven `admin-factory-update` fixtures that build from the framework's own history (`project-wrangler`, `wrangler-removed`, `bun-pin-drop`, `transition-single`, `transition-five`, `history-read-count`, `history-read-parity`) move to `.claude/skills/admin-factory-update/test/framework-history/`. That folder joins `RELEASE_DROPS` in `scripts/release-build.ts`, so releases stop shipping it. `run-fixtures.ts` also runs the `*.fixtures.ts` files in that folder when it exists, and prints one SKIP line naming the folder when it does not (not counted in the summary's skips). The moved history-read fixtures report SKIP naming `PRE_CHANGE_READER` when that commit is absent, like the other moved fixtures do for their pins. `test:factory-update-proofs` stops depending on framework history. Outcome: `bun run test:factory-update` and `bun run test:factory-update-proofs` pass in a consumer, fetched or not, and the framework checkout still runs every moved fixture.

## Why

#864: in a consumer that has fetched `tamdomasource`, `project-wrangler.fixtures.ts` finds OLD_BASE as an object, runs, publishes the consumer's own HEAD as a framework release and fails the updater's first-parent genesis walk. The same class publishes the consumer's tree as a framework release in `wrangler-removed`, `bun-pin-drop` and `history-read-parity` (a consumer that declares its own root wrangler fails `wrangler-removed`), and the history-read fixtures and `fixture-harness-proof.test.ts` fail in consumers that never fetched the framework. Each such fixture seeds its consumer at a pin older than the release that ships it, so a consumer-side run never tests that consumer's own update; the update path stays covered in consumers by the synthetic fixtures.

## Done-criteria

1. A release built by `buildReleaseCommit` from the leaf head holds no path under `.claude/skills/admin-factory-update/test/framework-history/`. In a consumer-shaped checkout of that release tree (history unrelated to the framework's, `.claude/installed-release` present, root `package.json` declaring `devDependencies.wrangler` `^4.125.0`, a real `node_modules` directory), once with the framework's objects fetched as `tamdomasource` and once with none, `bun run test:factory-update` and `bun run test:factory-update-proofs` each exit 0, and `test:factory-update` prints one SKIP line naming the absent `framework-history` folder. (#864's goal.)
2. In the framework checkout at the leaf head, `bun run test:factory-update` runs each of the seven moved fixtures from `test/framework-history/` and each reports PASS.
3. In a `--depth 1` clone of the leaf head, `bun run test:factory-update` reports each moved fixture whose pinned commit is absent as SKIP naming that commit, `history-read-count` and `history-read-parity` included, and none of the seven reports FAIL.

# Intake: test-paths-with-spaces

## Scope
framework:verify:core passes from a consumer checkout whose path contains spaces or other special characters.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#190
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#190
# framework:verify:core is permanently red when the consumer checkout path contains a space (test:factory-update, test:cf-pages-deploy)

Source: Tamdoma/tamdoma-framework#190
URL: https://github.com/Tamdoma/tamdoma-framework/issues/190

Unverified intake.

## Observation
In a consumer whose checkout path contains a space, two test groups in `framework:verify:core` fail on every run:

1. **`test:factory-update`**: every fixture throws
   `runner not found at /home/rudi/Work/Erica/Ethos%20Aesthetics%20+%20Wellness/.claude/skills/admin-factory-update/scripts/run-factory-update.ts`
   (46 occurrences; FAIL check-mode, check-output, untouched, transition-single, transition-five fixtures, among others). The path is built as `new URL("../scripts/run-factory-update.ts", import.meta.url).pathname` in `.claude/skills/admin-factory-update/test/fixture-harness.ts:21`. The same pattern appears at `fixture-harness.ts:22-23`, `replay-consumer.ts:41` and `:61`, `root-meta.fixtures.ts:19`, `schema-gate.fixtures.ts:14` and `transition-five.fixtures.ts:27`.
2. **`test:cf-pages-deploy`**: every network-deploy and redeploy-reconcile test (25 tests) fails with
   `Received: "error: Script not found \"Aesthetics\"\n"`,
   for example "unready and halted sites are skipped, listed and fail the run with NETWORK_INCOMPLETE". `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:331` sets the child env `BUN_OPTIONS: "--preload " + fixture.offline.preload_path`, and the preload path contains the space.

Production scripts were not observed to be affected: live satellite deploys from the same checkout path worked.

## Location
- Release `3fd38a7e24ccb7110b0ccf0d85fbcd5c9a018ea2`; the same code is on main `09f8b8047`.
- Consumer checkout: `/home/rudi/Work/Erica/Ethos Aesthetics + Wellness`, Linux, bun 1.4.2.
- Surface: `bun run framework:verify:core`, specifically `test:factory-update` and `test:cf-pages-deploy`.

## Reproduction
1. Place a consumer checkout under a directory whose path contains a space.
2. Run `bun run test:factory-update`.
3. Run `bun test ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`.

Fails on every run.

## Expected behavior
Both test groups pass regardless of the checkout path.

## Urgency
`framework:verify:core`, the post-update verification, can never go green for consumers whose path contains a space. That is common for folders migrated from Windows or macOS. A healthy update looks broken, and real regressions in these groups are masked. Known workaround: none, short of moving the checkout to a path without spaces.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

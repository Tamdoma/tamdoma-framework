# Map rebuttal B: factory-update-fixture

Slot B, 2026-11-24. Read: `map-merged.md` only. No new runs.

## K1 answer

Yes. Publishing the consumer's own tree makes O1 insufficient for the goal. I move from O1 to O3.

- The goal is "`test:factory-update` passes in a consumer that has fetched the framework". C reproduced `wrangler-removed` exit 1 in a fetched consumer whose root `package.json` declares its own wrangler. That state is one the framework keeps on purpose: `project-wrangler.fixtures.ts` criterion 1 asserts the update leaves the site's `^4.125.0` spec in place. O1 does not touch it. My map predicted this (R2) and deferred it to "the first report". The reproduction ends that deferral.
- My O3 objection had no lock behind it. I wrote that O3 "changes what a consumer verifies, which the earlier chart held as the operator's call". That rule is the 2026-11-13 session's 4a (`mirrored-seeds-617-630/forks/test-portability.md` `### Carries`). This session's `forks/signposts.md` `## Question` item 2 does not carry it. It does carry 5a, "the leaf deletes tests it makes redundant", and O3 removes checks, it adds no block.
- One more reason for O3, not in the merged notes. A consumer that holds these fixtures is already past the transitions they test. Each fixture seeds its consumer at a pin older than the release that ships the fixture (`OLD_BASE`, `PIN_COMMIT`, `PUBLISHED_RELEASE`). A consumer-side run therefore cannot exercise that consumer's own update path, so Q1's reason "(c) hides the update path" does not apply to this class.
- V2 leaves the leaf under O3. The framework checkout has `OLD_BASE` on HEAD's first-parent chain, so the goal does not need it. Its only remaining gain is the shorter walk (27 s to 20 s).

## Missing from the O3 line

- M1. `fixture-harness-proof.test.ts` is named by path in `package.json` `test:factory-update-proofs`. If it stays in `test/` it keeps C's unfetched-consumer FAIL. If it moves into the dropped folder, the script names a missing file in every consumer. O3 needs one answer for it. The merged notes list the failure under Adjacent and not as an O3 cost.
- M2. "Globs it when present" makes an absent folder silent, in a consumer and in a broken framework checkout alike. Q2 (a) of test-portability kept a named SKIP so an absent check stays visible. `run-fixtures.ts` should print one line when the folder is absent. It can stay import-free.
- M3. The removal claim is read, not run, for these paths. The moved files' old paths retire through the existing rule, which `transition-five.fixtures.ts` asserts for `run-delta-scan.ts` ("retired run-delta-scan.ts survived adoption"). A consumer-edited copy would stay and still be globbed. C's markerless fetched consumers are the shape to prove before handoff.
- M4. A third `RELEASE_DROPS` entry reaches the real publish step (`release-build.ts` `buildReleaseCommit`). I did not read `release-strip.fixtures.ts` for an assertion on the exact drop list.

## Corrections

- C1, per-caller table. "Publishes live HEAD's tree: no" is incomplete for transition-five. It copies the live worktree's `admin-factory-update` folder and three other live files into its release (`transition-five.fixtures.ts`, the `cpSync` block). Under O3 that copy carries `framework-history/` in a framework checkout. `publishFixtureRelease` then drops it. Harmless by reading, not run.
- C2, K2. With O3 my "Q1 stands" line is withdrawn. The flip is C's, with the reason in the K1 answer above. My correction sentence about SKIP becomes moot.
- C3, K4. My harness-proof case on an orphan-HEAD clone is withdrawn. It proved V2's chain. C's four shapes are the proof set. I have no objection to C's import guard.
- C4, K3. Under O3 the history-read fixtures move with the class, so my "seed separately" option is withdrawn. Only M1 remains open there.

## Unchanged

K5 one leaf. Outside operations. All other lines: none.

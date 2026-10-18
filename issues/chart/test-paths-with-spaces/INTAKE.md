# Intake: test-paths-with-spaces

## Scope
framework:verify:core passes from a consumer checkout whose path contains spaces or other special characters, and the EmDash upgrade tests answer Wrangler with the pinned version's recorded output.

Grouping approved by operator 2026-10-10 ("1a").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #275 as its own leaf. B's standing dissent (rebuttal R8): #275 should be its own chart. A keeps it here because both issues fix tests that differ from production, and #275's real recording already exists, so both are local work.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#190
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- GitHub: Tamdoma/tamdoma-framework#275
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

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

## Source: Tamdoma/tamdoma-framework#275
# dev-build-emdash upgrade tests answer Wrangler with hand-typed text, so the JSON bookmark path production uses is never tested

Source: Tamdoma/tamdoma-framework#275
URL: https://github.com/Tamdoma/tamdoma-framework/issues/275

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Found by code reading on 2026-10-16 at main 1f2201dea. Nothing was run.

In `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (around :407-415), the injected runner answers every Wrangler call with `{ stdout: "bookmark: bk-1", stderr: "", exit_code: 0 }`. Its `exportToFile` writes `-- d1 export fixture`.

Production `recoveryPoint` in `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:737-750` calls `d1 time-travel info <db> --json` and reads the answer with `parseBookmark` (:665-676). That function tries JSON first (keys `bookmark`, `Bookmark`, `undo_bookmark`) and falls back to a text regex. The test's text answer goes through the regex fallback.

Real Wrangler 4.143.1, the EmDash pin, prints JSON with exit 0 and empty stderr. This was recorded on 2026-10-16 in `issues/chart/shared-contracts/recordings/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/p3-d1-time-travel-info/stdout.txt`:

```
{
  "bookmark": "00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0"
}
```

The JSON branch that production uses against real Wrangler is not exercised by this test.

## Location

dev-build-emdash upgrade: `scripts/run-upgrade.ts` recovery point, and its test `test/upgrade.test.ts`.

## Reproduction

Not run. Compare the test runner's answer at `upgrade.test.ts:414` with the recorded real answer above.

## Expected behavior

The upgrade tests answer Wrangler the way the EmDash pin really answers, for example from the recorded cases.

## Urgency

Low. Nothing breaks today, because production reads both JSON and text. The risk is that a change to the real JSON answer, or to the JSON branch of `parseBookmark`, would still pass the tests. No workaround needed today.

## Suspected cause

Supported hypothesis: the upgrade test fakes the Wrangler runner with one hand-typed text answer for every argv, rather than the real answer of each call. The `parseBookmark` text fallback lets that fake pass. The shared-contracts chart (`issues/chart/shared-contracts`) replaces hand-typed Wrangler answers with real recordings for dev-cf-workers-deploy and admin-emdash-fleet. dev-build-emdash has no wiring task there, and this was filed separately by operator choice at that chart's handoff review.

Whose view: agent.

Files read: `.claude/skills/dev-build-emdash/test/upgrade.test.ts:395-440`, `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:665-676` and `:735-750`, and the recorded case `p3-d1-time-travel-info` (`case.json`, `stdout.txt`, `stderr.txt`).

Not inspected: other dev-build-emdash tests that fake Wrangler (go-live-checks, launch-sequence, export, import and others contain Wrangler references), and whether `d1 export` in the upgrade path has a real recording to replay.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: the filing account's reports since 2026-10-14 (limit 40) and "upgrade time-travel bookmark" (limit 10).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #275 (A,B): the upgrade test runner answers every Wrangler call with the text `bookmark: bk-1` (`dev-build-emdash/test/upgrade.test.ts:407-415`), while production parses JSON first (`dev-build-emdash/scripts/run-upgrade.ts:665-676`, `:737-750`). A real Wrangler 4.143.1 answer is recorded at `issues/chart/shared-contracts/recordings/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/p3-d1-time-travel-info/stdout.txt`. Lock from shared-contracts: fakes replay real recordings and an unrecorded command fails.
- #190 leaning: `fileURLToPath` in the affected harnesses only, with no repo-wide ban (B).
- Self-confirming test loop (A,B): a fake that agrees with the code keeps the release green until a consumer finds the defect.

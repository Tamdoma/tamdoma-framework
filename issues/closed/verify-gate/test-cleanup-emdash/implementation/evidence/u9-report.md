All green. Final report:

## Sub-brief 9 report — unit `upgrade-misc`

**Commit:** `b7c04d71bc579442bf58a90f0a72c0538889f5e8`

### Verdict table — `upgrade.test.ts` (25 tests, all judged)

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| upgrade.test.ts | freezePlan returns canonical host + exact freeze paths | keep | freeze allow/bypass path set is the contract with `pathFreezePlan`/`freeze-check.spec.ts` + access-gate fixtures; exact-match is the contract | `bun test upgrade.test.ts` |
| upgrade.test.ts | freeze halts ACCESS_FREEZE_WORKERS_DEV_ENABLED on keep_enabled | keep | paid-path guard: freezing a workers.dev-enabled site must halt before any gate opens; asserts code, no openGate, no record | same |
| upgrade.test.ts | dueScheduled ×4 (inside, published+scheduledAt, past-due, after window) | keep | halts upgrades that would collide with scheduled publishes; all 4 boundary branches covered | same |
| upgrade.test.ts | assertExactPair accepts exact equal pair | keep | positive gate: valid bump must pass | same |
| upgrade.test.ts | assertExactPair refuses two different versions | replace | pin-divergence guard; old check passed on any coded error — named code pins the correct guard firing | seeded B1 red `.temp/red-b1-mismatch-code.log`, green `.temp/green-upgrade.log` |
| upgrade.test.ts | assertExactPair refuses range specifiers | replace | range-target + range-pins guards; same any-code weakness, now named codes (RANGE for range targets, MISMATCH for range pins) | seeded B2 red `.temp/red-b2-range-code.log` |
| upgrade.test.ts | bump to current pair records bump none, never commits | keep | no-op upgrade must not fake a commit or push | `bun test upgrade.test.ts` |
| upgrade.test.ts | no-op migration/sitemap failure halts, no canary success ×2 | keep | failed no-op verification must not publish canary success nor close the gate | same |
| upgrade.test.ts | commitExactFiles returning pre_bump_head halts UPGRADE_BUMP_NO_CHANGE | keep | empty-bump guard | same |
| upgrade.test.ts | rollback refuses same-head / unset bump_commit, never reverts ×2 | replace | rollback must refuse when there is nothing to revert to; any-code → `UPGRADE_ROLLBACK_REFUSED` | seeded B3 red `.temp/red-b3-rollback-code.log` (both tests fail) |
| upgrade.test.ts | assertCanaryRecord missing/failed/success | keep | non-canary paid upgrades require a proven canary | same |
| upgrade.test.ts | non-canary run without canary record halts | keep | same guarantee through the CLI path | same |
| upgrade.test.ts | assertAwaiting refuses non-awaited step | replace | decide must reject wrong-step writes; any-code → `UPGRADE_DECISION_NOT_AWAITED` | seeded B4 red `.temp/red-b4-awaiting-code.log` (both decide tests fail) |
| upgrade.test.ts | applyDecision records go on awaiting record | keep | decision persistence guarantee | same |
| upgrade.test.ts | cliMain decide refuses non-awaited step | keep | same guard through CLI; already asserted named code | same |
| upgrade.test.ts | UPGRADE_SCHEDULED_DUE leaves open gate, unfreeze closes ×2 | keep | freeze cleanup guarantee; real `closeGate` proves app/token deletes land | same |
| upgrade.test.ts | go halts UPGRADE_DRILL_COMMIT_MISMATCH | keep | paid-path: backup manifest must prove deployed commit before unfreeze | same |
| upgrade.test.ts | rollback prints manual restore command + never executes time-travel restore | replace (merged lint §11) | operator-only destructive-restore guarantee; source-scan lint could not catch argv-array invocation | seeded B5 red `.temp/red-b5-tt-exec.log` |
| upgrade.test.ts | records/logs contain no access credential | keep | credential-leak guarantee (security) | same |
| upgrade.test.ts | leaf scripts contain no time-travel restore invocation | delete (replaced) | weak lint: misses argv-form `"time-travel","restore"` invocations; replaced by execution proof above | see mapping table |

### Verdict table — sweep leftovers (not in waves 1–3 lists)

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| helpers/copy-fixture.test.ts | copyFixture builds identical tree | keep | helper contract: byte-identical copy | `bun test copy-fixture.test.ts` |
| helpers/copy-fixture.test.ts | (added) copyFixture refuses scratch inside git repo | replace/added | real guarantee per brief §5 (lesson 2026-09-30); previously unproven | seeded B6 red `.temp/red-b6-git-guard.log`, green `.temp/green-copy-fixture.log` |
| helpers/copy-fixture.test.ts | freePort usable port | keep | helper contract | same |
| import-validators.test.ts | IMPORT_NOT_VERIFIED/BLOCKED + header parse (1 test, 8 asserts) | keep | import guards block paid-content corruption; asserts named codes via `toThrow` | `bun test import-validators.test.ts` 8 calls pass |
| acceptance-labels.test.ts | 4 deriveExpectedLabels checks | keep | admin-UI label contract used by launch/acceptance consumers; build-seed runs end-to-end | `bun test acceptance-labels.test.ts` (not re-run; heavy, unchanged — see limitations) |

### Helper verdicts (`helpers/index.ts`, `helpers/content-fixture.ts` — no edits)

| helper | verdict | evidence |
|---|---|---|
| `copyFixture` | keep | identical-tree + git-scratch guard now both proven; guard kept per brief §5 |
| `freePort` | keep | port-range proof exists |
| `setupContentFixture` | keep | pipeline helper; any break fails consumers `content-update`, `content-update-lock`, `content-fix-flow` |

### Old-to-new mapping (non-keep rows)

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| `typeof error.code === "string"` in assertExactPair mismatch | `error.code === "UPGRADE_BUMP_VERSION_MISMATCH"` | same commit, green | yes |
| `typeof onTarget/onPins/rangePins.code` in assertExactPair range | named `UPGRADE_BUMP_VERSION_RANGE` / `MISMATCH` | same commit, green | yes |
| `typeof error.code` in 2 rollback-refusal tests | `UPGRADE_ROLLBACK_REFUSED` | same commit, green | yes |
| `typeof error.code` in assertAwaiting test | `UPGRADE_DECISION_NOT_AWAITED` | same commit, green | yes |
| source-scan lint §11 (time-travel restore) | rollback test asserts no spawn/runner/git argv pair `time-travel,restore` | same commit, green before deletion | yes |

### Seeded breaks (mutation → red → revert → green)

- B1: `upgrade-plan.ts` pins-differ halt `MISMATCH`→`RANGE` → `assertExactPair refuses two different versions` red.
- B2: range-specifier halt `RANGE`→`MISMATCH` → `assertExactPair refuses range specifiers` red.
- B3: `run-upgrade.ts` `UPGRADE_ROLLBACK_REFUSED`→`UPGRADE_NO_GO` → both rollback-refusal tests red.
- B4: `assertAwaiting` code `NOT_AWAITED`→`TIMEOUT` → both decide tests red.
- B5: `rollbackSequence` calls `spawnOrThrow(["wrangler","d1","time-travel","restore",...])` → new no-exec assertion red (`Expected: false / Received: true`).
- B6: `copyFixture` guard call removed → new git-repo guard test red (`promise resolved` instead of rejecting).
- All reverted; final `bun test upgrade.test.ts` 25 pass, `copy-fixture.test.ts` 3 pass, `bun run test:emdash-upgrade` exit 0. Logs under `.temp/`.

### Sweep line

Compared `find` output of both skill test dirs against the wave-1–3 unit lists: all `admin-emdash-fleet` files covered; `dev-build-emdash` leftovers judged here were `acceptance-labels.test.ts`, `helpers/copy-fixture.test.ts`, `import-validators.test.ts`. `scripts/freeze-check.spec.ts` is operator tooling under `scripts/`, not a test-dir file.

**Changed files and reasons:** `test/upgrade.test.ts` (named-code assertions, argv recording, lint → execution proof); `test/helpers/copy-fixture.test.ts` (added guard proof).
**Tests run:** `bun test` on upgrade.test.ts (25 pass), copy-fixture.test.ts (3 pass), import-validators.test.ts (1 pass); `bun run test:emdash-upgrade` exit 0; targeted `tsc --noEmit` exit 0; `hooks:parity` 17 pass; `contracts:verify` ok.
**Known limitations:** `acceptance-labels.test.ts` verdicted keep-by-reading, not re-executed (heavy build-seed runs, unchanged by this commit); the no-exec proof covers run/rollback paths exercised in tests, a new production spawn path added elsewhere would still appear in `spawnCalls` for those paths only.
**Unverified criteria:** none.
# Implementation report: emdash-test-contracts

## Base and head

- Base (AKROGON_BASE / merge-base with origin/main): `022d40cf15ac530c38067dde918be9600bbf799d`
- Committed head: `737e0158356b2a21494be98df870a0d1007fe82b`
- Refreshes: fetched origin before first unit and after last commit; branch already descended from `022d40cf1`, no rebase movement either time.

## Changed files and reasons (one commit per file)

| Commit | File | Correction |
|---|---|---|
| `2e08d03b3` | `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts` | `setupContentFixture` write-profile argv gains `--composition-maps <fixture>/inputs/composition-maps` (required since 65c9ec983). Covers content-fix-flow, content-update-lock, content-update. |
| `3a9145c90` | `.claude/skills/dev-build-emdash/test/import.test.ts` | Both write-profile calls (beforeAll and the media-less variant) gain the same flag (65c9ec983). |
| `79397134d` | `.claude/skills/dev-build-emdash/test/build-seed.test.ts` | Happy-path media-plan expectation names both gallery images by source with alt, sha1, bytes, usages; literal expectations, no production-helper import (7a10e4153). |
| `737e01583` | `.claude/skills/dev-build-emdash/test/route-cli.test.ts` | `stubLaunchFetch` answers GET `/` with 200 + `Content-Type: text/html` before its unchanged 404 fallthrough (0af9d2af5); adds one test asserting an unstubbed path still returns 404 (plan D8). |

Each commit carries a `Test-Change:` trailer citing its product commit. No product code (`scripts/`), fixture, or package script changed.

## Commands run

1. Fail-before (recorded at plan.synthesis, head = base `022d40cf1`):
   `akrogon run-check --name 'emdash-six-file-red-baseline' -- bun test --isolate <six files>`
   → exit 1, 35 pass / 6 fail, 104.34s. Log: `implementation/check-emdash-six-file-red-baseline-1793119004436-921851.log`. The six fails are exactly the stale contracts: 4× write-profile USAGE setup failures, media count `Expected 1, got 2`, `LIVENESS_HTTP_ERROR` 404 on `/`.

2. Pass-after (head `737e0158`):
   `akrogon run-check --name 'emdash-six-file-green' -- bun test --isolate ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/import.test.ts ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts`
   → `check emdash-six-file-green: 0` — 66 pass, 0 fail, 596 expect() calls, 478.14s wall. Log: `implementation/check-emdash-six-file-green-1793119740875-1088702.log`.

3. `akrogon verify` on head `737e0158` → `verify leaf 737e0158356b2a21494be98df870a0d1007fe82b: green`.

## Criteria results

- C1 — green: all four setup-blocked files run their real cases end to end (content-fix-flow, content-update-lock, content-update, import). The red baseline observed exit-2 USAGE without the flag, and no `scripts/` file changed, so required-argument and conversion-fit checks are untouched.
- C2 — green: `happy path builds setup and fill seeds` passes asserting `images.length === 2` with literal source/alt/sha1/bytes/usages for both `public/images/gallery-1.jpg` and `public/images/gallery-2.jpg`; written independently of `offerMediaPlan`.
- C3 — green: `route-cli launch writes launch.json on stubbed success` passes through `gateClose` with the real `checkLiveness` probing `/` (200 + text/html over `stubLaunchFetch`); new test `route-cli launch fetch stub returns 404 for unstubbed paths` passes.

## Post-repair classification

No newly exposed failures. All six files run whole (66/66 pass); nothing to classify, repair, or suppress beyond the four planned corrections.

## Proof-command corrections

None; the planned command ran as written.

## Known limitations / unverified criteria

- The leaf proves only the six named files green; per the design, no claim that the whole `test:emdash-conversion` directory passes.
- Wall times recorded: red 104s (setup-blocked, not representative), green 478.14s, `akrogon verify` per its own receipt.

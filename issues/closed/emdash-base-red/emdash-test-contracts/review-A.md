# Review A: emdash-test-contracts

- Base: `022d40cf15ac530c38067dde918be9600bbf799d`
- Reviewed head: `737e0158356b2a21494be98df870a0d1007fe82b` (4 commits, 4 files, +23/−1, all under `test/`)

## Diff scope check

Every changed line is inside `.claude/skills/dev-build-emdash/test/`; no `scripts/` product code, no fixture change, no package script change, no gate. Matches the design's exclusions and plan D1–D4 exactly.

## Verification evidence

- Fail-before (plan.synthesis, on base): `check-emdash-six-file-red-baseline-1793119004436-921851.log` — 35 pass / 6 fail, the 6 fails being exactly the stale contracts (4× write-profile USAGE, media count 1→2, liveness 404).
- Pass-after on reviewed head: `akrogon run-check 'emdash-six-file-green'` → exit 0, 66 pass / 0 fail / 478.14s (`check-emdash-six-file-green-1793119740875-1088702.log`).
- `akrogon verify` on head → green.
- `Test-Change:` trailers present on all four commits, each citing its product commit (65c9ec983, 65c9ec983, 7a10e4153, 0af9d2af5).

## Criteria

- C1: Both write-profile callsites (content-fixture helper, import beforeAll + media-less variant) pass `inputs/composition-maps`. Green run shows all four previously setup-blocked files executing their real assertions. `scripts/` untouched, so required-argument and conversion-fit checks are unchanged by construction; the red baseline itself observed the exit-2 USAGE contract still live.
- C2: `media.images` asserts length 2 with literal source/alt/sha1/bytes/usages for `public/images/gallery-1.jpg` and `public/images/gallery-2.jpg`, sorted by source, written independently of `offerMediaPlan` — no production-helper import added.
- C3: `stubLaunchFetch` serves `base + "/"` GET with 200 + `text/html` before the unchanged 404 fallthrough; `runLaunch` still uses the real `checkLiveness` (no `deps.checkLiveness` injected), and the launch test reaches `gateClose`. New test `route-cli launch fetch stub returns 404 for unstubbed paths` covers the fallthrough clause (plan D8). Stub base-URL normalization and `new URL("/", workers_dev_url)` resolve to the same `…/` string; confirmed `workers_dev_url` carries no trailing slash.

## Plan conformance

- D5 commit ownership: corrections committed at implement under the wrong-expectation exception, one commit per file, each `Test-Change:` trailer naming file + product commit. Matches.
- D6 post-liveness trace: `persistConfigSyncSmoke` (file I/O), stubbed `closeGate`, `deleteGateCredentials`, 400 `SETUP_COMPLETE` on `setup/admin`, 302→login on `/_emdash/admin` — all confirmed live in `launch-core.ts` and the stub; green run confirms no additional stub routes needed.
- Post-repair classification duty: nothing newly exposed; 66/66 pass across all six files.

## Docs

No agent or human doc describes this behavior change (stale test repair only); one line: no documented behavior changed, no AREA.md touched.

## Findings

None.

## Verdict

`ready`

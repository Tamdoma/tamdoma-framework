# Implementation report: review-case-recorder

Serial-solo run (plan D8: one wave, one unit). No workers, no grant, no model call.

## Changed files and reasons

- `.claude/workflow/scripts/lib/rendered-review-case.ts` (new): case loader/validator
  (`loadRenderedReviewCase`, `RenderedReviewCaseError` naming field + detail), seeder
  (`seedRenderedReviewCase` writes state files, rewritten network config, per-site dist +
  rewritten build-record + capture files + rewritten manifest, and the reviewed site's prior
  review bound to the seeded hashes), and `assertCaseResult` comparing the recorded review
  against the case's expected result down to the named (peer, page_kind, region) triple.
  All hash fields are recomputed from case bytes; stored hashes are never trusted.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts`: `--case <dir>` flag valid only with
  `--kind rendered-review` (default: committed stub case); the rendered-review `seed` loads +
  seeds the case and builds the KindSeed from case fields; every selected spec's `seed(null)`
  runs in `main()` before the consumer is built, and a `RenderedReviewCaseError` exits 1 with
  `case '<dir>' refused: <field>: <detail>`; recordings copy to
  `rendered-review/<name>/recording/`; `capture_command` records the `--case` argument; the
  code-built seed (`REV_*`, `revJobs`, `seedDistAndBuild`, `seedCaptureTree`, `seedPriorReview`,
  stub PNG constants) is deleted; header docstring + USAGE updated.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (committed in the test-first
  commit): per-case replay enumeration; `assertCaseResult` on the materialized
  `site-review.json`; six case-machinery tests. Later typecheck fix: `dryRun` returns string
  stdout/stderr via piped `Bun.spawnSync`; `clonePeerSites` types the entry as `Record`.
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (test-first commit): `recordingDirOf`/
  `caseDirOf` resolve `<kind>/<name>/recording|case`; stage-1 test checks the recorded review
  against the case expected result.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`: recording moved to
  `stub/recording/` byte-identical (two `git mv` batches); new `stub/case/` built from the
  recorded seeded inputs (`prior-review.json` = recorded review with `review_session_id`
  restored to `unit-outcome-seed/u7-judge`, serialized through `parseSiteReviewValue`);
  README rewritten for the case layout.

## Refresh

- Base `c57a71350` → `a66a2ff9e`; head `41cd6e0c6` → rebased `73f595ec8` (clean rebase, no
  conflicts). `AKROGON_BASE=a66a2ff9e`.

## Commands run and results

- `akrogon run-check --name check-unit-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
  - intended-red run (planning head): `check check-unit-outcome-proof: 1 …/check-check-unit-outcome-proof-1792617149863-2859886.log` — 9 red.
  - green on head `385f277e3`: `check check-unit-outcome-proof: 0 …/check-check-unit-outcome-proof-1792617409164-2871547.log` — 22 pass, 0 fail.
- `akrogon run-check --name unit-outcome-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts`
  - intended-red run: `check unit-outcome-spine: 1 …/check-unit-outcome-spine-1792617153873-2860075.log` — 1 red.
  - green on head `385f277e3`: `check unit-outcome-spine: 0 …/check-unit-outcome-spine-1792617409419-2871717.log` — 29 pass, 0 fail.
- `akrogon verify` on committed head `385f277e3`: first run red on hooks:typecheck in the test
  file (Bun.spawnSync options/stdout typing and a too-narrow `sites` cast) → `check-cheap: 2
  …/check-cheap-1792617449452-2873719.log`; repaired in `385f277e3` (test-file only, trailer
  carried) → `verify cheap: 0 …/check-cheap-1792617499043-2882734.log`, `verify leaf 385f277e3: green`.
- Wall time: `akrogon verify` ≈ 4.5 minutes (minutes-size command; logged per the rule).

## Done-criteria

1. `--case` + `--dry-run` prints handoff and argv for the stub case and for a fourteen-peer
   case cloned from the stub peer, launching nothing: proven by `dry-run prints handoff and
   argv for the committed stub case` and `…for a fourteen-peer case built from the stub peer`,
   green in check-check-unit-outcome-proof-1792617409164-2871547.log on `385f277e3`.
2. The stub case reproduces the original seeder's pre-launch model-facing bytes including the
   seeded prior review, and the existing recording replays: `stub case seeds byte-identical
   pre-launch inputs` (per-path byte equality over 60 seeded files; seeded `site-review.json`
   equals `prior-review.json`, not the worker output) plus all `rendered-review/stub` replay
   tests, green in the same log and spine log check-unit-outcome-spine-1792617409419.
3. Mutated expected result → fail on a named peer fails naming expected and recorded:
   `expected fail makes the replay refuse naming expected and recorded`, same log.
4. Changed PNG rebinds seeded manifest hash and prior review together; >14 peers and missing
   reviewed captures refused pre-launch with named errors: `changed capture PNG rebinds…`,
   `a fifteen-peer case is refused…`, `a case lacking the reviewed site captures is refused…`,
   same log.
5. extraction-review and satellite-update replay unchanged: all their replay tests green in
   both logs.

## check.fix repair: F2 (no-test-respawn)

Rejected run `e56c8fd1-5d9f-4e54-8c76-b103f2929317` (merge attempt `461af0a0`).
Rebase target / merge base `a66a2ff9e`; rejected head `faace0ef5`.

Recorded failing command (as configured, merge_checks verify):
`akrogon run-check --name 'verify' -- sh -c '… bun run framework:verify'` — log
`implementation/check-verify-1792618142030-2921992.log`. Failing output:
`+ ".claude/workflow/scripts/check-unit-outcome-proof.test.ts :: Bun.spawnSync -> test"`
inside `no-test-respawn.test.ts` (`owned surfaces spawn no test files, lanes or
self-test runs > no banned literal inside any spawn call`), caused by `131405edf`'s
`Bun.spawnSync(['bun', 'test', spine, '-t', 'recorded kind:'], …)`.

Reproducing command (narrowest red on the rejected head):
`bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`.
Red on `faace0ef5`: `check fix-F2-red: 1
implementation/check-fix-F2-red-1792618254925-3154739.log` (6 pass, 1 fail).

Repair `993693aaa`: case enumeration moved into `renderedReviewCaseDirs` in
`lib/rendered-review-case.ts`; the spine's `RECORDED_RUNS` and the checker's
`replayTargets` consume it; the second-case contradiction proof runs in-process
on a copied fixture tree through the same enumeration + `assertCaseResult` path —
the proof survives without spawning another test runner. `131405edf`'s respawning
test replaced; its assertion text (`expected fail p2[u7-peer,home,main]` /
`recorded result=pass`) is kept verbatim.

Rerun on repaired head `993693aaa` (base `a66a2ff9e`):
- reproducing command green: `check fix-F2-green: 0
  implementation/check-fix-F2-green-1792618300566-3216828.log` (7/7).
- `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`:
  `check check-unit-outcome-proof: 0 …/check-check-unit-outcome-proof-1792618311057-3231834.log` (24/24).
- `bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts`:
  `check unit-outcome-spine: 0 …/check-unit-outcome-spine-1792618301817-3218760.log` (29/29).
- `akrogon verify` on `993693aaa`: `verify cheap: 0
  …/check-cheap-1792618356852-3246145.log`; `verify leaf 993693aaa: green` (~4.5 min).

No refresh needed (origin/main unchanged at `a66a2ff9e`). No operator action.

## Known limitations

- The driver live path (`runKind` against a real consumer with a real `claude -p` launch) is
  unchanged in behavior but was not exercised — this leaf launches no model call by design; the
  next recording under `phone-chrome-fit`'s G1 is the first live run of the new path.
- `network-config.json` `sites[]` is verbatim from the case (clone-built cases control the site
  set); `site_url` inside a cloned peer's `build-record.json` stays the template's value —
  irrelevant to seeds/replays, noted for future real-capture cases.

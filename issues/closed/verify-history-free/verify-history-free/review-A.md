# Review A: verify-history-free

Base: `5c72519c8` (origin/main at review). Reviewed head: `00a433683`.
Commits: `b3e30d14b` (tests, fixtures, deletions), `00a433683` (gate skip).

## Diff judgment

- `schema-producer-gate.ts`: `resolveBase` keeps argv validation first,
  `--base` then trimmed `AKROGON_BASE`, then the new marker probe, then
  `origin/HEAD`, else `UsageError` — matching locked correction order.
  `installedConsumer` is `lstatSync().isFile()` with ENOENT → false; no
  marker content read; non-ENOENT lstat errors propagate (a marker whose
  parent dir is unreadable has no locked answer and stays loud — correct).
  Skip prints `{skipped:true, reason, unbumped_paths:[]}` to stdout,
  `exitCode = 0`. `runProducerGate` signature unchanged. Matches plan D2–D4.
- `schema-gate.fixtures.ts`: 7 new marker cases plus `expectSkipped`/
  `writeMarker`/`GateReport` fields; asserts reason contains
  `.claude/installed-release` and `unbumped_paths` empty. No existing case
  edited.
- `verify-history-free.test.ts` (hooks/tests): builds the criterion's
  scratch — site commit as `refs/remotes/origin/main`, symlinked worktree
  tree + real `.claude/installed-release`, snapshot commit — and runs the
  literal `bun run test:satellite-content` plus three gate spawns inside
  it. Placement under `.claude/hooks/tests` is the documented exception
  (no-test-respawn scans only `.claude/skills` + `.claude/workflow`;
  precedent `context-acceptance-consumer-lock.test.ts:159`). The file
  cannot run itself inside the nested suite (not in
  `test:satellite-content` paths). `consumerEnv` strips `AKROGON_BASE`
  and context vars. `git`'s cosmetic ELOOP warnings on `.gitignore`/
  `.gitattributes` in the scratch were traced: git refuses to chase the
  top-level symlink during `add`; commits succeed (plan D8).
- `content-batch-schemas.test.ts`: BASE_REV `git show` loop replaced by
  `fixtures/id-bearing-manifests/`; `checkIdBearing` extracted; the
  `session_id` mutation case throws as planned; live-population
  validation half kept. `execFileSync` import dropped cleanly.
- `finding-records.test.ts`: `baseKinds()` + base-table half deleted;
  retired-code assertion kept git-free and now covers `FINDING_RECORDS`
  too (criterion 5's "and FINDING_RECORDS" leg). `VERIFY_REL`/`RECORDS_REL`
  still used by the SLOW tsc cases; `execFileSync` still used.
- Deletions `content-batch-replay.ts` + `content-batch-cleanup.test.ts`:
  no references remain (`grep` clean outside fixture data).
- Fixture manifests: 4 files, all `https?://` hosts end `.example`
  (`cottonwood-plumbing.example` kept, `fx-NN.example` otherwise);
  296 (site, page, judgment) id pairs recorded identical to `c660cdb05e`
  in `report.md`. JSON parses.

## Criterion coverage

1. Scratch suite exit 0 + three gate skip legs → `check-consumer-verify: 0`
   log (44.65 s; nested suite leg 44.56 s).
2. Marker malformed → UsageError; marker removed → `schema-gate-missing-base`
   (existing case proves the markerless UsageError naming all three
   sources); non-regular marker → `schema-gate-marker-directory`.
3. `--base`/`AKROGON_BASE` beat marker → `marker-flag-base`,
   `marker-env-base` (both flag the unbumped change); markerless +
   origin/HEAD → `origin-head-unbumped` (existing).
4. Committed-file proof + `idBearing > 0` + session_id mutation → in
   `satellite-content` log; pair equality recorded in `report.md`.
5. Retired-code assertion → in `satellite-content` log; the case fails on
   violation by construction (`toBeUndefined` on live tables).

## Checks / receipts

- `akrogon verify` on `00a433683`: green (includes `cheap` →
  `framework:verify:cheap` with `test:schema-version-bumps` and
  `hooks:selftest`, which picks up the new hooks test).
- Kept logs cited in `report.md`: `schema-gate-fixtures: 0`,
  `consumer-verify: 0`, `satellite-content: 0`. Plan-stage red logs
  (`schema-gate-fixtures: 1`, `consumer-verify: 1` on the pre-gate head)
  are the intended red evidence, correctly retained.
- Test-Change trailers: one per changed test file on `b3e30d14b`, citing
  brief items — satisfied. Worker commit touched no test file.

## Docs / AREA.md / pointers

- No AREA.md in the diff. One shell listing of doc surfaces:
  `grep -rln 'schema-producer-gate|installed-release|schema-version-bumps'
  docs/ README.md CLAUDE.md .claude/skills/*/SKILL.md .claude/docs/
  .claude/guides/` → no hits. The gate's resolution order is documented
  only inside `schema-producer-gate.ts` (header + `USAGE`), which the diff
  updates coherently. No documented behavior changed outside code.

## Audit of counts

One delegated pi launch (worker U2) recorded in `report.md` under a
declared-no-grants leaf; matching `check-verify-history-free-test` and
`schema-gate-fixtures` worker logs present. No paid/live operations.

## Findings

Fix: none.

N1 (Nit): comment on `BaseResolution` reads "whose snapshot carry" for
"carries" — grammar only, no behavior. Deferred: a comment-wording edit
has no failing check today; a Fix would need a docs gate or reader-visible
harm, neither present.

## Verdict

`ready`

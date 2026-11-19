# Plan: verify-history-free

Bug fix plus deletions (Tamdoma/tamdoma-framework#690). A consumer repo holds
no framework objects: `origin` is the consumer's own site history and
framework files arrive as snapshot commits, so `git merge-base` /
`git show <rev>` against framework revisions fail and
`test:schema-version-bumps` resolves a meaningless consumer base. The leaf
removes every history read kept as a permanent test and gives the schema
gate an installed-consumer skip.

## Decisions

- D1 (1a): `baseKinds()` and the base-table half of `finding-records.test.ts`
  delete outright. A kind edit is an ordinary reviewed change to the single
  `FINDING_RECORDS`/`ITEM_KIND` table; nothing re-guards it. Still caught:
  compile errors for deleted codes still in use (`finding-records` SLOW tsc
  cases), the retired-code assertion, dispatch cases in
  `verify-network.test.ts` (785, 851, 1154).
- D2 (2a + corrections): argument validation first, then `--base`, then a
  trimmed `AKROGON_BASE`, then the marker check, then `origin/HEAD`, else
  `UsageError` — all unchanged except the marker check inserted before
  `hasOriginHead`. The skip requires `.claude/installed-release` to be a
  regular file (`lstatSync().isFile()`), `ENOENT` → not installed, other
  lstat errors propagate. Marker content is never read, so an empty or
  malformed marker cannot crash. Output on skip: exit 0, one stdout JSON
  object `{skipped: true, reason: <string naming .claude/installed-release>,
  unbumped_paths: []}`.
- D3: `resolveBase` returns a discriminated union
  `{kind: "base", base: BaseSelection} | {kind: "skip", reason: string}`;
  `import.meta.main` branches on `kind`. `runProducerGate` keeps its
  `BaseSelection` parameter unchanged.
- D4: skip JSON is the shape `schema-gate.fixtures.ts` parses (C's binding
  mechanism): three keys, `skipped`, `reason`, `unbumped_paths`. `GateReport`
  gains `skipped?: boolean; reason?: string`.
- D5 (3a): the four `weave-manifest.json` files recorded at `c660cdb05e`
  are committed as
  `.claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/weave-manifest.<site>.json`.
  Synthetic domains: `fx-NN.example` (NN = 01–51, sorted order of the 52
  distinct hosts); `cottonwood-plumbing.example` kept as the already-
  synthetic client host (fixture-network `.example` convention). Every
  `https?://` host replaced; no non-`.example` host remains. Session/tool id
  pairs preserved verbatim (296 pairs verified byte-for-byte against
  `c660cdb05e`, recorded below; the implement pass records the same
  comparison in `implementation/report.md`).
- D6 (3a): `content-batch-replay.ts`, `content-batch-cleanup.test.ts` and
  the base/head byte-identical test delete together; the live-population
  manifest-validation half of the id-bearing test stays (reads working-tree
  files only), and the BASE_REV loop now iterates the committed fixtures.
- D7: the criterion-1 consumer proof is
  `.claude/hooks/tests/verify-history-free.test.ts`, spawned inside
  `test:satellite-content` in a scratch repo. It lives under `hooks/tests`
  because `no-test-respawn.test.ts` forbids a scanned test file spawning
  `bun test`; hooks/tests is outside the guard's `TEST_DIRS` (precedent:
  `context-acceptance-consumer-lock.test.ts:159` spawns
  `execFileSync(process.execPath, ['test', '--isolate', ...])`). The file is
  never in the nested suite's paths, so no recursion guard is needed.
- D8: scratch construction = site commit as `refs/remotes/origin/main` →
  worktree materialized as symlinks (top-level dirs as dir-links, `.claude`
  a real dir of per-child links so the marker is a real committed file,
  `node_modules` a dir-link) + marker file → `git add -f -A` → snapshot
  commit. Not `git archive`: the full archive is ~755 MB; the criterion
  needs the tree *committed*, and symlink blobs contain no framework
  objects. `git`'s `unable to access '.gitignore'/'.gitattributes'` ELOOP
  warnings during `add` are cosmetic (it refuses to chase the link);
  commits succeed and no content is lost — `git add -f` bypasses ignore
  rules anyway.
- D9: `package.json` is untouched — `test:satellite-content` names
  directories, not files, so the deletions need no script edit (design's
  "only if it names a deleted file" answered: it does not).
- D10: no doc is affected. `schema-producer-gate.ts` documents its own
  behavior in the file header (comment left accurate by D2); no agent or
  human doc names the gate's resolution order or the deleted tests.

## Open-for-the-plan answers (design)

- Synthetic domain set: `fx-NN.example` (D5).
- `schema-gate.fixtures.ts` repos are built fresh with no marker: confirmed;
  marker cases write `MARKER_PATH` themselves via `writeMarker`.
- Fixture names/folder: `fixtures/id-bearing-manifests/weave-manifest.site-{1..4}.json`
  (D5).

## Read-first paths

- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`
  (`resolveBase`, `import.meta.main`, `installedConsumer`)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`
  (`MARKER_PATH`, `writeMarker` — interface only, imported nowhere by the
  gate; the marker is a regular-file existence probe)
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`
  (`runGate` env discipline, `repo()`, `repoWithOrigin()`, `expectSkipped`)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`MARKER`,
  `git`/`writeFile` conventions, temp-repo config)
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`
  (`FIXTURE_SITES`, `ID_BEARING_FIXTURES`, `checkIdBearing`)
- `.claude/skills/write-satellite-content/test/finding-records.test.ts`
- `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`
  (scanned dirs; why the consumer proof sits in hooks/tests)
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` (nested
  `bun test` precedent)
- `.claude/hooks/tests/harness/linked-repo.ts` (symlink-materialization and
  `.env`-name discipline)
- `learnings/LESSONS.md:36` (git-negative fixtures need scratch outside
  repositories — the scratch here *is* a repo by construction, built in
  `mkdtemp`, matching the binding avoidance mechanism)
- `docs/reference-index.md` (area map)

## Interfaces

- Marker: `.claude/installed-release`, regular-file check only
  (`lstatSync().isFile()`; content ignored).
- Skip JSON: `{skipped: true, reason: string, unbumped_paths: []}` on
  stdout, exit 0.
- `BaseResolution` union (D3) inside `schema-producer-gate.ts` only.
- Gate spawn contract (unchanged): `bun <gate>` cwd = repo root; args
  `[]` or `["--base", <ref>]`; `AKROGON_BASE` trimmed.

## Checklist by wave

### Wave 1 (parallel-safe, disjoint paths, ≤3 units)

- U1: satellite test edits and fixtures.
  Owns: `.claude/skills/write-satellite-content/test/finding-records.test.ts`,
  `content-batch-schemas.test.ts`, `content-batch-replay.ts` (deleted),
  `content-batch-cleanup.test.ts` (deleted),
  `test/fixtures/id-bearing-manifests/weave-manifest.site-{1..4}.json`.
  Criteria 3(what leg), 4, 5.
- U2: schema gate skip.
  Owns: `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`
  (`resolveBase`, `installedConsumer`, `import.meta.main`),
  `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`
  (marker cases — already landed in the test commit; U2 lands the gate
  code only).
  Criteria 1(gate legs), 2, 3.
- U3: consumer scratch proof driver.
  Owns: `.claude/hooks/tests/verify-history-free.test.ts`
  (already landed in the test commit; nothing left to write — the unit
  exists only to own the rerun of criterion 1's proof after U2 lands).
  If implementation is serial-solo this collapses into the wave anyway.

U3's criterion-1 proof depends on U2's gate for its skip legs and on U1's
deletions for its suite leg, so the consumer test is run at implement end
after both land (already committed; green shown in plan below).

`implement: subagents` → two real units (U1, U2); waves of ≤3 hold.

### Docs

No doc affected (D10): no SKILL.md, guide, or agent doc names the gate's
base resolution or the deleted tests. `schema-producer-gate.ts`'s header
comment stays accurate under D2 without edits.

## Verification

Every proof command is an existing runner (`bun run <script>`,
`bun <script>`, `bun test`) or one direct product invocation
(`bun <gate>`). No merge_checks or whole-suite requirement added; the
criterion-named `bun run test:satellite-content` stays as written.

| # | Criterion | Observation | Command | Size / rerun |
|---|---|---|---|---|
| 1 | Consumer scratch: suite exits 0; gate skips (origin/HEAD set/unset; blank env) | `verify-history-free.test.ts` builds the scratch and asserts exit 0 on `bun run test:satellite-content` and three `bun <gate>` skip runs. Real boundary: the product's own package script and gate process inside a real git repo lacking framework objects. Catches: git-object reads and consumer-base resolution returning as failures. | `bun test --isolate ./.claude/hooks/tests/verify-history-free.test.ts` (inside `hooks:selftest`) | minutes / rerun when satellite suite membership, gate or test layout changes |
| 2 | Marker malformed → UsageError; marker removed + no origin/HEAD → UsageError naming three sources; marker not a regular file → today's resolution | `schema-gate-marker-malformed`, `schema-gate-marker-directory`, existing `schema-gate-missing-base` cases in `schema-gate.fixtures.ts`. Real gate process on synthetic repos. | `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` (inside `test:factory-update`) | seconds / rerun when `resolveBase` changes |
| 3 | Marker + `--base`/`AKROGON_BASE` → unbumped flags; no marker + origin/HEAD → flagged | `schema-gate-marker-flag-base`, `schema-gate-marker-env-base`, existing `schema-gate-origin-head-unbumped`. | same as #2 | seconds / same |
| 4 | Id-bearing proof reads committed files only; >0 id-bearing pages; missing `session_id` fails; no non-synthetic host | `recorded fixture manifests carrying session/tool ids still validate` reads `fixtures/id-bearing-manifests/`; `an id-bearing page whose anchor judgment lacks session_id fails the invariant` clones-and-deletes a judgment field. Id-pair equality to `c660cdb05e` is a one-time record (below), not a shipped test (B's correction). | `bun run test:satellite-content` | seconds / rerun when fixtures or `weave-manifest` schema change |
| 5 | `ITEM_KIND` and `FINDING_RECORDS` exclude the three retired codes, no git | `retired codes stay gone from ITEM_KIND and FINDING_RECORDS` reads the imported tables. | `bun run test:satellite-content` | seconds / rerun when either table changes |

One-time record (criterion 4, implement report input): 296
(site, page, judgment) `(session_id, tool_use_id)` pairs — site-1: 45,
site-2: 66, site-3: 63, site-4: 122 — identical between the committed
fixtures and `c660cdb05e:.../weave-manifest.json`. Hosts replaced per D5;
`[a-z0-9-]+\.example` (`.example` reserved by RFC 2606, matching the
`cottonwood-plumbing.example` convention already in the recordings).

## Condition trace (decision ↔ criterion)

- D2 skip precedence: criterion 1's three legs (origin/HEAD set → skip not
  origin/HEAD base; unset → skip not UsageError; blank env → skip not
  resolution). Covered by `verify-history-free.test.ts` case 2 —
  each leg is a separate gate process on the same scratch.
- D2 arg-validation-first: `schema-gate-marker-malformed` (UsageError with
  marker present). Red shown by TEMP-VIOLATION moving the marker check
  above argv handling: `expected exit 1, got 0`.
- D2 regular-file: `schema-gate-marker-directory` (UsageError for a dir
  marker). Red shown by TEMP-VIOLATION replacing `.isFile()`:
  `expected exit 1, got 0`.
- D2/--base/AKROGON_BASE order: `schema-gate-marker-flag-base`,
  `schema-gate-marker-env-base` (explicit base still flags, never skip).
  Same ordering violation would turn them red (flag exits 1 ≠ skip 0 —
  shown by the same TEMP-VIOLATION run failing at malformed first; the
  order is one `if` chain so the three cases share the violation).
- D2 reason names marker: `expectSkipped` asserts `reason` contains
  `.claude/installed-release`.
- D2 reads no marker content: marker written as `"0".repeat(40)+NL` (valid
  shape) and the design's D-correction pins content-blindness by the
  `lstatSync`-only implementation; a malformed-content marker case adds
  nothing the regular-file check doesn't already prove (traced: content
  is never opened).
- D5/D6 committed-only reads: the suite leg of criterion 1 cannot pass if
  any retained test reaches for git objects (scratch has none) — the whole
  nested run is the red-on-violation; a `git show`/`merge-base` for
  framework revisions in the scratch prints `fatal: path ... exists on
  disk, but not in '<rev>'` (recorded).
- Criterion 4 invariant violation: mutation test deletes `session_id` from
  the first id-bearing page's first judgment and expects `checkIdBearing`
  to throw — the violation is the deliberate break inside the test
  (standing design's deliberate-break rule), no temp edit needed.
- Criterion 5 kept-state: the assertion reads live imports; a retired code
  re-added to either table fails `toBeUndefined()` — traced through the
  same process, no separate temp edit (violation is a one-line source
  edit the review can exercise).
- D7 placement: `no-test-respawn` test re-run (suite leg of `bun run
  test:satellite-content`) confirms the new file is outside scanned dirs.
- No model-choice, outside-call, paid or credential criteria: none named
  in the brief; `env_names` empty, `Missing:` absent from
  `akrogon status verify-history-free`.

## Shown red at planning (live evidence)

Kept logs (`akrogon run-check`):
- `check satellite-content: 0 implementation/check-satellite-content-1795034639441-3148969.log` (green after test commit)
- `check schema-gate-fixtures: 1 implementation/check-schema-gate-fixtures-1795034641943-3151470.log` (intended red: skip not implemented; first 21 cases green)
- `check consumer-verify: 1 implementation/check-consumer-verify-1795034669653-3152115.log` (intended red: suite leg green, gate legs fail `skipped Expected: true Received: undefined`)

- Criterion 1 (pre-fix state, captured in a hand-built scratch):
  `git show "$(git merge-base HEAD origin/main)":.../verify-network.ts` →
  `fatal: path '.claude/skills/write-satellite-content/scripts/verify-network.ts' exists on disk, but not in '5a0d733cce2aaa52be2c469211d51b0ab67b5eab'`
  (the site commit); `git show c660cdb05e:.../site-1/04-content/weave-manifest.json` →
  `fatal: path '.../weave-manifest.json' exists on disk, but not in 'c660cdb05e...'`.
  After the test-commit edits the suite leg passes: `2 pass 0 fail`
  (`verify-history-free.test.ts`, 33.4s).
- Gate skip legs (gate absent — the committed state): `schema-gate-marker-skip-no-base` →
  `expected exit 0 skip, got 1` (UsageError JSON); consumer test case 2 →
  `with origin/HEAD skipped Expected: true Received: undefined` (kept logs above).
- Ordering/isFile violations (implemented gate + TEMP-VIOLATION, then
  reverted): `schema-gate-marker-malformed: expected exit 1, got 0`;
  `schema-gate-marker-directory: expected exit 1, got 0`.
- Criterion 3 pre-fix: gate with `--base` on marker-less behavior is the
  existing `schema-gate-*` suite — green at base, red under the same
  ordering violation.
- Criterion 5: assertion shape is `toBeUndefined()` on live imports;
  cannot go red without re-adding a retired code (violation is the
  product change, not a broken test) — traced, not run.
- Criterion 4 mutation: red proven inside the test by `expect(...).toThrow()`
  on the mutated judgment (deliberate-break rule satisfied by the case
  itself).

## Restart boundaries

Not a slow-run leaf. The only minute-scale work is the nested suite run
inside `verify-history-free.test.ts` (~35 s at HEAD); it is atomic inside
one test process with `mkdtemp` + `finally rmSync`, no shared state.

## Test commit

`69b7c737c` — tests, fixture manifests and deletions only; gate product
code excluded (reverted to base after green/red captures). Implement pass
re-applies the `schema-producer-gate.ts` change under U2.

## Grant lines

No paid or covered launches this pass. `akrogon status verify-history-free`
shows `env_names: []` and no `Missing:` lines.

## Implementation notes

- 2026-11-18 (check.fix, review-B F1): D8 corrected — the scratch
  materializer copies the framework tree as real files instead of
  linking it (a linked `.claude/skills` let `import.meta.dir`-rooted git
  reads escape to producer history, which B demonstrated). Only
  `node_modules` stays a dir link. `buildConsumerScratch` now also
  asserts the original #690 reads fail inside the scratch
  (`merge-base HEAD origin/main` is the site commit; `git show` of a
  framework path from that commit and from `c660cdb05e` exit non-zero),
  making the isolation check part of the proof rather than an
  assumption.

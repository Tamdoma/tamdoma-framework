# Implementation report: verify-history-free

## Scope

Brief items 1–3, done-criteria 1–5. Bug fix plus deletions
(Tamdoma/tamdoma-framework#690): a consumer repo holds no framework objects,
so the leaf removes every retained base-revision read and gives the schema
producer gate an installed-consumer skip. Tests landed at plan.synthesis
(`b3e30d14b` after rebase); the only product unit was U2's gate edit, run as
one delegated worker.

## Refresh record

- Fetch `origin`: `27e790f2d..774df3aec` on `release`, `main` already at
  `5c72519c8` for the refresh. Branch was `ahead 1, behind 5`.
- Rebase `verify-history-free` onto `origin/main` (`5c72519c8`):
  prior base `513133c1e`, new base `5c72519c8`; prior head `69b7c737c` →
  new head `b3e30d14b` (test commit replayed cleanly, no conflicts).
- `AKROGON_BASE` per `akrogon config`: `513133c1e...` (printed value;
  the rebase is recorded above and the leaf's criterion proofs are
  git-free or use synthetic repos, so they do not consume it).

## Launch count lines

- Launch 1: pi subagent (devin/swe-2-max) for unit U2, worktree
  `verify-history-free-u2`, count 1 of no bound — the leaf declares no
  `grants[]` and no paid operation; `implement: subagents` is the
  configured mode. Outcome: completed, commit `c19f6bf38b`, cost tracked
  in the session transcript. No prior use (first delegated launch this
  leaf).

## Changed files and reasons

- `b3e30d14b` (test commit, landed at plan.synthesis):
  - `.claude/skills/write-satellite-content/test/finding-records.test.ts` —
    `baseKinds()` and the base-table test half deleted (brief 1); kept
    git-free retired-code assertion extended to `FINDING_RECORDS`
    (criterion 5).
  - `content-batch-schemas.test.ts` — BASE_REV `git show` loop replaced by
    committed fixtures (brief 3, criterion 4); base/head replay test
    deleted; `session_id` mutation case added (criterion 4's "fails when"
    leg).
  - `content-batch-replay.ts`, `content-batch-cleanup.test.ts` — deleted
    (brief 3).
  - `test/fixtures/id-bearing-manifests/weave-manifest.site-{1..4}.json` —
    the `c660cdb05e` manifests, every host replaced by `fx-NN.example`
    (client `cottonwood-plumbing.example` already synthetic, kept);
    (site, page, judgment) session/tool id pairs byte-identical.
  - `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` —
    `expectSkipped`, `writeMarker`, `GateReport` skip fields, 7 marker
    cases (criteria 1–3).
  - `.claude/hooks/tests/verify-history-free.test.ts` — criterion-1
    consumer scratch proof (hooks/tests sits outside the
    `no-test-respawn` scanned dirs; precedent
    `context-acceptance-consumer-lock.test.ts:159`).
- `00a433683` (worker U2 cherry-pick, product):
  - `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` —
    `lstatSync` import, `BaseResolution` union, `installedConsumer`
    (lstat-only, ENOENT → not installed), marker check after trimmed
    `AKROGON_BASE` and before `hasOriginHead`, skip JSON
    `{skipped:true, reason, unbumped_paths:[]}` on stdout exit 0.

No package.json change: `test:satellite-content` names directories only
(plan D9). No doc affected (plan D10).

## Criterion 4's one-time id-pair comparison

Computed at plan time against `c660cdb05e` and recorded here as the
criterion's report entry: all 296 `(slug, generation|judgment,
session_id, tool_use_id)` tuples are identical between the committed
fixtures and `git show c660cdb05e:<site>/04-content/weave-manifest.json`
(site-1: 45, site-2: 66, site-3: 63, site-4: 122). Method: per-page
generation pair plus per-anchor-judgment pair, JSON order preserved; the
scrub replaced only `https?://` hosts.

## Commands and results

Wall times recorded for minute-scale commands.

- `akrogon run-check --name schema-gate-fixtures -- bun
  .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` on
  `00a433683`: exit 0, all 28 `*-ok` lines incl. the 7 marker cases.
  `check schema-gate-fixtures: 0 implementation/check-schema-gate-fixtures-1795034870936-3222268.log`
- `akrogon run-check --name consumer-verify -- bun test --isolate
  ./.claude/hooks/tests/verify-history-free.test.ts` on `00a433683`:
  2 pass 0 fail, ~45 s (nested suite ~44 s).
  `check consumer-verify: 0 implementation/check-consumer-verify-1795034917714-3231203.log`
- `akrogon run-check --name satellite-content -- bun run
  test:satellite-content` on `00a433683`: 926 pass 0 fail, ~44 s.
  `check satellite-content: 0 implementation/check-satellite-content-1795034963546-3285851.log`
- `akrogon verify` on `00a433683`: `verify leaf 00a433683…: green`
  (cheap check = install + guard own-modules + `framework:verify:cheap`,
  which includes `test:schema-version-bumps` and `hooks:selftest`).
  Receipt kept by the command itself (exempt from run-check).

Worker-kept logs (folded in): `check schema-gate-fixtures: 0
implementation/check-schema-gate-fixtures-1795034810102-3181588.log`,
`check verify-history-free-test: 0
implementation/check-verify-history-free-test-1795034839715-3182798.log`.

## Done-criteria map

1. Consumer scratch suite + three gate skips → `consumer-verify` log
   (criteria 1's exact boundary: `bun run test:satellite-content` and
   `bun <gate>` inside a repo holding no framework objects).
2. Malformed/missing/non-file marker → `schema-gate.fixtures.ts` cases
   `marker-malformed`, `missing-base`, `marker-directory` (plus
   `marker-skip-no-base` covering the marker-without-origin half of
   criterion 1 inside the fixture runner).
3. Explicit-base precedence → `marker-flag-base`, `marker-env-base`;
   markerless origin/HEAD unbumped → `origin-head-unbumped`.
4. Committed-fixture proof → `recorded fixture manifests carrying
   session/tool ids still validate` reading
   `fixtures/id-bearing-manifests/` plus the `session_id` mutation case;
   pair-equality recorded above.
5. Retired codes absent from `ITEM_KIND` and `FINDING_RECORDS` →
   `retired codes stay gone from ITEM_KIND and FINDING_RECORDS` in
   `finding-records.test.ts` (in the `satellite-content` log).

## Known limitations / unverified criteria

- `node_modules` remains a dir link into the producer checkout inside
  the scratch; nothing the suite runs derives a repo root from it.
- `origin/HEAD` in the scratch is a symbolic ref with no real remote;
  consumers' remotes differ only in transport, not resolution.
- All criteria verified; none unverified.

## Check.fix (review-B F1), 2026-11-18

- Handed-off head by review-B's check.repair: `980f24492` on base
  `5c72519c8`. Pass opened with refresh: first rebase to `e2592cf56`
  (head `5525e0a9b` after the F1 commit), second rebase to `0b8ae046a`
  (head `e7836746c`, then `27f33ab9c`). No conflicts.
- Commit `e7836746c` (F1 fix):
  `materializeFramework` copies the framework tree as real files
  (B's kept `node_modules` dir link and F2's source-marker skip
  unchanged), and `buildConsumerScratch` now asserts the original #690
  reads fail inside the scratch: `merge-base HEAD origin/main` is the
  site commit and `git show <merge-base>:<framework path>` and
  `git show c660cdb05e:<manifest>` exit non-zero. Plan note D8
  corrected in `plan.md`.
- One red run mid-fix: `content-writing closes through the
  parallelizable branch` hit bun's default 5s timeout under load
  (proof kept: `check-consumer-verify: 1` at
  `implementation/check-consumer-verify-1795035641228-3595887.log`).
  Commit `27f33ab9c` raises that test's timeout to 30s (it spawns ~8
  bun subprocesses).
- Fresh greens on `27f33ab9c`:
  `check consumer-verify: 0 implementation/check-consumer-verify-1795038392482-980896.log`
  (nested suite 926 pass inside the real-file scratch),
  `check satellite-content: 0 implementation/check-satellite-content-1795038424562-996976.log`,
  `check schema-gate-fixtures: 0 implementation/check-schema-gate-fixtures-1795038425529-1007671.log`,
  `akrogon verify` leaf green on `27f33ab9c`.
- F1 red evidence is review-B's reproduction log
  (`check-review-b-boundary-and-pairs-1795035143879-3461475.log`): the
  linked scratch escaped to producer history; the real-file scratch
  makes those reads fail, asserted in `buildConsumerScratch`.

## Environment

`akrogon status` showed `env_names: []` and no `Missing:` lines; no
credential or operator blocker arose.

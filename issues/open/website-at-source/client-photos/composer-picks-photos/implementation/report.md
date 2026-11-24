# composer-picks-photos — implementation report

Delegated run (`implement: subagents`), one wave of two disjoint units.

## Base and head

- Base: `6c71a5c918` (`origin/main` at rebase). Prior base before the opening
  refresh: `4080c5686b` (leaf commits replayed cleanly, no conflicts).
- Head: `aeb05337b` (trailer-only commit) / leaf content head `5becd1fb14`.

## Commits (lane order)

1. `dccda7ce4b` — planned criterion tests (P1–P4): `composer-photo-reads.test.ts`
   new + P1 case in `image-slot-assignment.test.ts` (A, tests-first).
2. `285c0d3023` — test repairs for the reviewed-fills contract (A):
   `image-slot-assignment`, `media-intake-spine`, `batch-size-fit`,
   `gate-repair-verdict`, `apply-change-routes`.
3. `de82ab19b5` — bound the audit doc pin to `## Unit Derivation` (A test fix).
4. `8547c61659` — A repairs of worker-flagged mismatches: `shared_identity`
   literal guard (M1), `--pool-map` assigns + pool-revision assertions in
   media-intake-spine (M2), `capture.ts` recapture CLI (M3), P3 repair-path
   fixture gap (U2's reported mismatch).
5. `f14b154dd4` — U1 pick (`d33413655c`): `image-slot-assignment.ts`
   reviewed-only fills (pool-pick block, `claimed`/`relSet`/`eligible`,
   `readPoolMap`, `sharedIdentityGaps`, `reviewedKeys`, `shared_identity`
   code, `assign --pool-map` all removed; `AssignmentManifest.pool_revision`
   dropped; `AssignInput.pool_map_path` optional+ignored), `image-prop-wiring`
   shared_identity arm + doc rows + fixture dir deleted, spine pack flipped
   (`about` hero `media_path`, `service` hero `by_page.plumbing`, fill bytes
   under `pack/compositions/.spec/...`), `.gitignore` negation for the new
   fixture bytes.
6. `e801651b53` — U2 pick (`cb10d8bef0`): `design-compose-batch`
   `reads.create`/`repair` now declare `photo_map_path`, `photo_notes_path`,
   `source_paths`; `page-planner` units carry them; `composition-slot-audit`
   derives them on `missing_slots` findings and drops `--pool-map` from
   `assign`; both compose subroutines pick from the map by width/height;
   `missing-slots` repair fills from `photo_map_path` (custom `images[]`,
   template `by_page`, `alt` from `photo_notes_path`).
7. `5becd1fb14` — A: seed a mixed-revision manifest in the publisher dedupe
   test (the real assign can no longer produce a pool pick; dedupe stays
   pinned for stale manifests).
8. `aeb05337b` — trailer-only commit: `Test-Change:` for every changed
   test-matched path (8 `.test.ts` files, capture script, pack files,
   deleted recheck fixture).

## Worker returns

- U1 (sa-1, worktree `-u1`, removed): slots 28/28, wiring fixtures 17/17,
  spine 3b green; typecheck red only on the `shared_identity` literal test
  assertion (repaired by A in commit 4); flagged M1–M3 test mismatches, all
  resolved as expectation corrections.
- U2 (sa-2, worktree `-u2`, removed): `u2-contract` 6/7 (one fixture gap,
  fixed by A), `u2-guard`/`u2-lane`/`u2-grv`/`u2-acr` green; the reads.repair
  swap turns the two repaired test files green as predicted.

## Commands run (results)

- `bun install --frozen-lockfile --backend=copyfile` — 804 pkgs, both worktrees.
- `check changed-tests: 0` — `check-changed-tests-1795489585897-427110.log`
  (187 tests, pre-refresh).
- `check changed-tests-post-rebase: 0` —
  `check-changed-tests-post-rebase-1795489772601-912601.log` (187 tests on
  rebased head; an earlier non-isolated run showed 9 cross-file reds in
  apply-change-routes — rerun `--isolate` clean, also clean solo).
- `check typecheck: 0` — `check-typecheck-1795489596655-490160.log`.
- `check wiring: 0` — `check-wiring-1795489600758-530223.log`
  (`test:image-prop-wiring`, 17 fixtures).
- `check cheap-verify: 0` — `check-cheap-verify-1795489625035-546724.log`
  (`akrogon guard own-modules` + `bun run framework:verify:cheap`).
- `akrogon verify` on `aeb05337b`: **green** (fresh-checkout receipt).

## Criteria

1. Unfilled slot → no manifest entry; reviewed fills only: green —
   `image-slot-assignment.test.ts` 28/28 incl. the pinned P1 case.
2. Every composer unit carries `photo_map_path`/`photo_notes_path`/
   `source_paths`, reads lists declare them, guard admits declared reads:
   green — `composer-photo-reads.test.ts` 7/7 (P2 doc pins, P3 real
   `batch-lane create`+`repair` + `check-batch-reads`, P4 `pretool-read`).
3. Lane carries the keys through create and repair: green — `batch-size-fit`,
   `gate-repair-verdict`, `apply-change-routes` all pass against the new
   `reads` declarations.
4. Business-read guard admits map+notes, refuses undeclared: green — P4 +
   `business-read-guard` 4/4.
5. No "skipped in batch" guidance; composer picks by width/height: landed in
   U2 docs (page/template-composition, missing-slots); exercised indirectly
   by the reads contract proofs. No live compose run exists to re-verify —
   recorded limitation.

## check.fix pass (2026-11-24)

Reviewed base/head by both seats: base `6c71a5c918`, head `aeb05337bf`.
B's check.repair head at handoff: `49613e22d3` (B's six fixes + proof).
Handed-off head after this pass: `208de08e6c`. No branch refresh was needed
— `origin/main` was already the merge-base at pass start.

B repaired F1/F2/F3/F5/F6 (`ab7a53b187`, `a79e229376`, `c3debf4979`,
`eac59ff901`, `8dbc315d4f`, `49613e22d3`) and handed one item to A:

- **B F4** (`batch-lane.ts` repair manifest join clobbered the finding's
  `source_paths` with the stale planner row):
  - `59243c7e44` — A's reproduction: `out/compositions/manifest.yaml` gains
    rows (`home` predating the README, `landing` carrying a deleted notes
    path) and a second `missing_slots` finding for `landing`; P4 opens the
    repair handoff's own read window. Red before the fix:
    `check fixa-f4-red: 1` (`batch-lane repair` exit 1,
    `check-batch-reads: unit landing ... NOTES-GONE.md`).
  - `d63bf1e53` — worker sa-3's fix, cherry-picked: the join fills
    `unit.source_paths` only when undefined. The worker's extra
    `emitHandoffs` copy-order change was a workaround for a test-side
    indexing defect and was reverted by amendment — filesystem readdir
    order is tmpfs-newest-first vs btrfs-oldest-first, so index-based
    lookup was wrong on one host either way.
  - `208de08e6` — A's test fix: items looked up by `unit_id`; the repair
    window check moved after the create window closes (it previously
    passed through the create window's declaration).
  - Green: `check fixa-f4-green2: 0` (8/8). Worker logs:
    `check repro-before: 1`, `check repro-after3: 0`,
    `check typecheck2: 0`, `check neighbors2: 0`, `check emit-consumers: 0`.

Proofs after the repair: `check fixa-proofs: 0` (188 tests, 8 files),
`check fixa-typecheck: 0`, `check fixa-neighbors: 0` (146 tests),
`akrogon verify` on `208de08e6c`: green.

## Known limitations

- `recordings/audit|repair` under `tests/fixtures/image-slot-assignment/`
  stay stale (re-capture denied, N5); stage-3a replays assert their recorded
  shapes (including the now-removed `assignment_manifest_path` repair key),
  which is the honest record of those runs.
- `capture.ts` patched for the new CLI/keys but not re-run (paid re-capture
  denied); its `stageRepair` "pool gained photos" narrative no longer holds
  under reviewed fills — flagged for the next paid capture.
- `AssignInput.pool_map_path` remains an optional ignored field so existing
  callers type-check; the CLI flag is gone.

## Wall time

- Wave: ~10 min elapsed (both workers in parallel).
- `akrogon verify`: ~8 min (fresh checkout, full checks suite).

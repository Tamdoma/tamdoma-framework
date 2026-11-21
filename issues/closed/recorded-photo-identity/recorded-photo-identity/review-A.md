# Review A: recorded-photo-identity

Base `008cc39638`, reviewed head `46f8dfbdcd` (two commits: `d05d2d2da9`
tests, `46f8dfbdcd` product + doc). Initial review; B reviews blind in
parallel.

## Evidence

- `check impl-tests: 0 implementation/check-impl-tests-1795246985864-1514264.log`
  — `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`,
  50 pass / 0 fail on `46f8dfbdcd` (implement A's run; no code or test change
  since, so no rerun needed).
- `akrogon verify` — green on `46f8dfbdcd` (report cites the receipt line).
- Planning red: `check plan-tests: 1` — all five new cases red on the
  pre-change code, all existing green (plan.md red record; deliberate-break
  evidence for the new lane).
- Diff scope: `site-media-publisher.ts` +55/−2, `site-media-map.md` ±1 line,
  test file +211 lines of additions only — matches plan U1's owned surface;
  `image-slot-assignment.ts` and composer prose untouched per the design's
  exclusions.

## Judgment

- D1–D3 implemented as planned: the lane sits after the brand lookup and
  before the generic throw; `poolByOutput` hit takes precedence, so
  `kind === 'output'` is determined by `rel === record.output_path` — a
  source_path kind can only reach the branch through `poolBySource`, whose
  entry's `output_path` differs from `rel`, making the kind check consistent
  by construction. Hash pinning is per path kind; the drift, missing-bytes
  and managed-pool-escape refusals reuse the pool lane's shapes.
- D5 canonicality: `push` dedupes by verbatim identity and the
  photo-record item takes `peer.pool_revision` (or `poolMap.revision`), so
  whichever lane plans the shared `source_path` first produces the identical
  item — criterion 4's order independence is structural, not just tested.
  Each assignment still validates before its own `push`.
- C3 holds through the unchanged `resolveDestinations` `.webp` guard: the
  new lane now reaches destination resolution, so the re-encode collision
  throws `SITE_MEDIA_NAME_COLLISION` instead of being pre-empted by the old
  generic DERIVATIVE throw. Verified by the new test.
- Doc: `site-media-map.md` `entries` bullet now enumerates bundle → brand →
  photo-record in the code's order and states the per-kind hash pin and the
  `output_hash` byte verification — accurate against the implementation.
  `site-media-publish.md`'s error table needs no change (error kinds
  unchanged). No `AREA.md` in the diff; documented behavior changed only in
  the updated bullet, which is correct.
- Tests are at the real boundary (real `assignImageSlots` → real
  `computeMediaMap`/`publishMedia` over tmpdir trees with real raster
  bytes), no mocks, additions only. T5's manifest reversal exercises the
  publisher's true input. Assertions name fixed error codes and hashes, not
  prose.
- Grants: empty; no paid or live operations ran; no count lines owed.
  `akrogon status` showed no `Missing:` env.
- Report links each criterion to its proof command and green result on the
  reviewed head; the green run postdates the latest change to the test file
  and the product code.

## Findings

None.

## Verdict

ready — all four done-criteria proven green on the reviewed head; diff
matches plan and design exclusions; docs updated.

# Implementation report: file-ownership

Base: `30eb2e894ceb92ebe98e0fbb92b437875205610b`. Committed head: `ce2902cb8`
(`file-ownership: file-level updater ownership with shipped-tuple adoption`).
Branch `file-ownership`, 38 files, +2728/-273. Nine sequential workers (briefs 1-9);
B-side repairs: replay exact-path fix (3 lines), brief-8 M2/M4 notes, brief-3 guard line.

## Changed files and reasons

- `scripts/run-factory-update.ts` (rewrite, brief 1): file-level owned set D1,
  `planUpdate`/`refuseWorktreeClashes`/`readShippedTuples` pure and exported,
  `RELEASE_GENESIS` constant, `runUpdateWithGenesis(genesis)` export, literal-pathspec
  checkout via mkdtemp pathspec file, fixed D9 recovery pipeline, D10 marker
  write-or-restore, D11 check/refusal output, submodule and reserved refusals,
  lazy provenance (no walk when zero diffs). `failBoth` is a `function`
  declaration for tsc `never` narrowing.
- `test/run-with-genesis.ts` (new, brief 2): test-only entry
  `--genesis <sha> [--check] [--overwrite] [<ref>]` per D6/N6.
- `test/fixture-harness.ts` (brief 2): `ownedFiles` (D1 formula),
  `runRunnerWithGenesis`, exact-path asserts, deleted `ownedTops`/`unionTops`;
  `assertOutsideOwnedUnchanged` carves out the marker (protected but legitimately
  written; `assertMarker` covers it).
- `test/replay-consumer.ts` (brief 2 + B): `ownedFiles` migration plus B-side
  exact-path fix of `isProtectedPath`/`discoverEdited` (topOf-against-exact-set
  would mark everything protected); `topOf` import removed.
- `package.json` (brief 2, N1): `run-with-genesis.ts` added to `skills:typecheck`.
- 10 existing fixtures migrated `ownedTops`->`ownedFiles` (brief 8;
  `lifecycle-noop`, `refusals` needed no edit): plus design-mandated behavior
  repairs R1 first-adoption diverged to single exit-0 adoption via genesis entry
  (D4/N3), R2 check-mode D11 prefixes (N4), R3 retired consumer-deleted to exit 0
  plus exact-path `legacy/old.md` (C2), R4 install D9 recovery text plus protected
  marker assert.
- `transition-single/five` (brief 9, authorized flow rewrite): new-runner steps
  via genesis entry with `OLD_BASE`, stop-overwrite pairs collapsed to single
  adoption runs; transition-five delta-scan deletion tail removed (contradicts D4
  "markerless produces no remove"; survival covered by C9b5 and first-adoption).
- 23 new fixtures (briefs 3-7): ownership, retirement, clashes, consumer-path
  (incl. R0/R1/R2), literal-paths, protected, reserved, check-output, genesis,
  scale (510,000 path bytes), marker-atomicity (6 combos + 2 controls), recovery,
  11 markerless C9a/C9b.
- Docs: `SKILL.md` verified unchanged against live stop output (M5). No other
  doc affected; no AREA.md stale.

## Commands run with results and artifacts

Per worker (section 7 each): `test_changed` with
`AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b` green every round
(parity 17/0, contracts ok with pre-existing backlink warnings), plus each
worker's fixture files singly green. Logs: `/tmp/brief1-logs/` (worker 1 used
`/tmp/fo-logs/`), `/tmp/brief2-logs/`, ..., `/tmp/brief9-logs/`.

B final gates (all from worktree root, logs in `/tmp/b-gates/`):

```
bun run test:factory-update   -> all 35 fixture files passed (test-factory-update.log)
bun run skills:typecheck      -> exit 0 (skills-typecheck.log)
bun run hooks:typecheck       -> exit 0 (hooks-typecheck.log)
bun run hooks:verify          -> exit 0, mojibake + image-prop-wiring PASS (hooks-verify.log)
bun run contracts:verify      -> contracts: ok, pre-existing warnings only (contracts.log)
test_changed (AKROGON_BASE=..)-> exit 0 (parity.log)
rg banned names in skill dir  -> no match (exit 1); both U ls-tree calls carry -r
```

Suite tee log: `/tmp/factory-update-tests/2026-09-26T12-22-32.323Z.log`.
Red-then-green: markerless fixtures carry verbatim red lines
(`Release history ended at ... before reaching genesis b8026b2b...` via plain
runner) plus green runs; transition red logs at `/tmp/brief8-logs/`.

## Known limitations

- Plan L1 stands: markerless adoption retires nothing; pre-adoption-only files
  stay outside every later union.
- Tracked gitlinks type as `file` for clash purposes (incoming path under a
  submodule boundary refuses `file-dir-clash`).
- `assertOwnedMatchesRelease` still passes owned paths on argv without
  `--literal-pathspecs` (pre-existing); new fixtures assert byte-identity
  directly for glob-magic paths instead.
- C7b/C7c isolation relies on the update removing the base-shipped reserved path
  so the installed-tree check fires (still exit 1 either way).
- C10b staging-failure combo uses a zero-op rerun (a lock at checkout time fails
  earlier than the marker stage); it reaches `git add` and fails there as forced.
- Transition-five delta-scan deletion tail removed per D4 (see above).

## Unverified criteria

None. C1-C14 via 35/35 fixtures, C15 via rg (B re-verified post-commit state),
C16 via the four gates above.

## Repair round 1 (check.fix)

Before: `ce2902cb8`. After: `6267abe90`
(`file-ownership: repair review findings, SKILL check wording and glob-proof assert`).
Worker brief-10 plus a B-side 2-line replay wording completion.
Repaired: SKILL `--check` bullet names D11 operation lines (A-F1, B-F1);
check-output clash asserts use pre-run snapshots (B-N2); replay stale
"tops" wording fixed in comment, print, report line, and discovery line
(B-N1ab); `assertOwnedMatchesRelease` uses whole-tree diff filtered in
process, no owned argv pathspec (A-N1, plan N8). Deferred, decided:
replay adoption-stage rework (needs a real consumer to verify) and
`emitReserved` removal (intended pure-function self-containment, A-N2).
Rerun after repair: `test:factory-update` 35/35
(`/tmp/b-gates/test-factory-update-r1.log`, tee
`/tmp/factory-update-tests/2026-09-26T12-41-33.359Z.log`), `skills:typecheck`,
`hooks:typecheck`, `hooks:verify`, `test_changed` all exit 0
(`/tmp/b-gates/*-r1.log`).

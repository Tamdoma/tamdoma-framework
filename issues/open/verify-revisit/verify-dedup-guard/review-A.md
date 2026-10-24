# Review A: verify-dedup-guard

Base `448d255fe`, reviewed head `b7eea741d` (4 commits: `a3aa50eb5` tests+machinery, `bea0170b3` package.json, `84d9a3d12` testing.md, `b7eea741d` promotion-map re-pin).

## Evidence

- `akrogon verify` on `b7eea741d` → `verify cheap: 0` (`implementation/check-cheap-1792865915826-1834074.log`), receipt `verify leaf b7eea741d…: green`.
- Post-pick file run `check post-pick-u2: 0` — 27/27 in `verify-aliases.test.ts`, including all new dedup, ignore-pattern and doc tests.
- Planning-time reds recorded in `plan.md` (`check dedup-tests-red: 1`): alias check named `test:backlink-promotion-map reached 2 times via framework:verify:cheap, framework:verify:rest-b`; file check named `backlink-audit-spine.test.ts: hooks:selftest, test:backlink-audit-spine`.
- One in-pass repair: `promotion-map.test.ts` rest-b pin → cheap pin, `Test-Change` trailer cites brief criterion 1; `check promotion-map-fix: 0`, then verify green.

## Judgment per surface

- C1: promotion-map once (cheap kept, rest-b dropped); spine once (cheap alias kept, selftest ignores it via `--path-ignore-patterns` on its own entry — cwd-relative form matching bun's verified semantics). Holds.
- C2: alias conflicts count `bun run` tokens across cheap+core union members (catches double-name in one body and via distinct referrers); file conflicts expand the union closure honoring repeatable `=`/space-form ignore patterns on dirs and explicit files; both read package.json + live/derived trees; no lane names or member counts pinned (fixtures use renamed lanes). Planted-reach fixture tests prove the detectors go red naming the duplicate. Holds.
- C3: `## Merge-cost duty` carries owner, slowest-scripts read, `akrogon flaky` and merge-report recording; no cost table, no ceiling (design-rejected forms absent). Holds.
- Test-diff rules: each test-file change carries `Test-Change` with a cited brief outcome; no expectation weakened, only the superseded lane pin moved to its correct target.
- Docs/indexes: `reference-index.md` and `.claude/README.md` name `testing.md` as a page, not section text; no documented behavior changed beyond the leaf's own scope. No `AREA.md` touched.
- Design exclusions kept: no lane rebalancing, no seconds ceiling, no hand-copied list.

## Nits

- N1: `Bun.Glob(pattern).match` approximates bun's `--path-ignore-patterns` matching; a future pattern using syntax where the two diverge would be missed. Deferred: current usage verified against real `bun test` runs on this host (`a.test.ts`, `dir/name`, `**` forms); promotion = a pattern bun matches but Glob rejects observed in a red union check.

## Verdict

ready

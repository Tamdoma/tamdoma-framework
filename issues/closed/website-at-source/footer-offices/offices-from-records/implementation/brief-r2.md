# Worker brief R2: gate reader parity and zero-locations pass in Check 31

## Scope

One file: `.claude/skills/dev-build-astro/scripts/lib/architecture/footer-offices-check.js`. Nothing else.

## Problems (review F2)

1. `recordedAddress` returns the FIRST `- Address:` bullet under `## Facts`. The shared reader `factBullets` in `.claude/skills/_shared/libraries/business-records/index.ts` builds a Map where duplicate labels are last-wins. `admin-add-business-records` writes operator-supplied facts as an ordered array, so a record carrying a stale `Address` bullet followed by the corrected one is real data. Writer picks the corrected (last) address; the gate checked the stale one, so a build emitting the corrected address was failed and a stale footer would have passed.
2. `recordedOffices(lane)` returns `null` when the resolved lane has no `locations/` dir, and `checkFooterOffices` maps that to `[SKIP]`. Plan D5: a resolved lane with zero recorded offices is a PASS with 'no recorded office addresses'. Skip is only for no resolved lane.

## Repair

- Rewrite `recordedAddress(infoPath)` to mirror `factBullets` selection exactly: same `## Facts` bounds, same bullet regex `/^-\s+([^:]+):\s*(.+)$/`, same `(source: ...)` strip and trim, building a `Map` label→value and returning `map.get('Address')` — so the last `Address` bullet wins. Whitespace-collapse the returned value as today.
- `recordedOffices(lane)`: when `locations/` is absent (or has no subdirectories — same outcome), return `[]`, not `null`. Keep `null` only for "not a lane" if the call shape needs it; simplest: `checkFooterOffices` already returns `{ ok: true, message: 'no recorded office addresses', files: [] }` for `offices.length === 0`, so returning `[]` from `recordedOffices` when `locations/` is missing reaches it.

## Constraints

- Do not touch test files, fixtures, or `verify-astro-architecture.js`.
- Keep the module's CJS style, `files`/`ok`/`message` result shape, and the `[SKIP]` path when `resolveBusinessLane` finds nothing.
- Minimal diff.

## Verify

```
cd .claude/skills/dev-build-astro && bun test test/footer-offices-check.test.ts
```

All 5 tests must pass, including the two new currently-red cases `a corrected address bullet alongside the stale one checks the corrected address` and `a resolved business lane with no locations passes with zero recorded addresses`.

## Commit

One commit: `fix(footer-offices): gate reads last address bullet, empty lane passes` with trailer `Issue: offices-from-records`. Use `git -c commit.gpgsign=false`.

## Return

Commit sha, diff stat, test result.

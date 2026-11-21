# Brief: satellite-test-waits

## What

The satellite audit and capture tests stop paying waits and rebuilds that prove nothing, under the suite-cuts Q2 rule: the dilutor-liveness `/hang` case of the audit fixture runner (two 20 s waits) uses a short injected probe bound; the real 30 s operation-timeout waits in `.claude/skills/_shared/libraries/page-measure.test.ts` and the launch-failure sleep in `page-measure-runtime.test.ts` use short injected bounds where the test proves the logic around them; each shortened default is checked by value; `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` builds its read-only font fixture site once and shares it across its tests. Owned product seams: an optional operation bound in `.claude/skills/_shared/libraries/page-measure.mjs` and `page-measure.d.mts` with the default path unchanged for every other caller, and an optional dilutor probe bound in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, each default as a named export.

## Why

`test:audit-satellite-network` grew from about 110 s to about 380 s and `test:satellite-network` from about 175 s to about 330 s; each is a single core member near or over 5 min. About 40 s, 64 s and 31 s of real waiting sit in the named tests, and the private-browser test file rebuilds the same fixture site five times.

## Done-criteria

1. Each test whose wait or assertion boundary changes still fails against the fault it guards: the implementation shows each one red once against that fault, and the report lists each changed test with the behavior it still proves.
2. Each shortened default bound keeps a check that fails when the real default value changes, and every other caller of the two libraries runs with the default unchanged.
3. The private-browser tests build the font fixture site once per file and each test still passes when run alone.
4. The changed tests' own bun-printed times, and the dilutor-liveness case's solo time taken with the fixture runner's `--only` filter, are lower after the change than before, run solo in the leaf worktree and recorded in the implementation report; the solo script times before and after, and the font site build's share of the private-browser file's time, are recorded too.

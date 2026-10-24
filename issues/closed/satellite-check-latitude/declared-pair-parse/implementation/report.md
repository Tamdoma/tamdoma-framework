# Report: declared-pair-parse

Serial-solo implement (plan's single-unit wave). Base `9586d0127b55be1265cdbf773f6be505c2474ed0` (`origin/main`, refresh at pass start: already up to date, no rebase moves). Head `ee00a9f5246f8ce9087777b596ca860d3f22dfa7`.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — `validateSchemeContrast` keeps only the opaque-surface throw; the `textRoles` ratio loop deleted (D1). −7 lines.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — committed at plan time (`e7ca72c2b`): new cases `token parse accepts a declared pair below 4.5 and passes its colours through` (light + dark) and `token parse keeps opaque surface, reference and colour throws`; re-pin of `unsampled page role rejects a 1:1 token pair` to `CONTRAST_BELOW_AA` (D2); `desync` case asserts the finding names selector `p` (D5).

## Planned-test correction

- `ee00a9f52`: the `token parse accepts` case's `find` predicate expected a `background` field on the `CONTRAST_BELOW_AA` finding. Real halt output (recorded at plan time) carries `selector`, `foreground`, `excerpt`, `measuredRatio`, `requiredRatio`, `route`, `scheme` — no `background`. Corrected to locate the muted/elevated row by `selector === 'muted'` with `foreground === 'text.muted'`; the `measuredRatio` assertion is unchanged. Committed with a `Test-Change:` trailer citing the real output; the deliberate-break red at plan time (ratio throw `2.425 is below 4.5`) still fails the corrected assertion shape.

## Proof results (all on head `ee00a9f52`)

| Criterion | Command | Result |
|---|---|---|
| 1 | `akrogon run-check --name 'token-parse-accepts-low-pair' -- bun …/run-fixtures.ts --only 'token parse accepts'` | `check token-parse-accepts-low-pair: 0 …/check-token-parse-accepts-low-pair-1792836997413-1817861.log` |
| 1 | `--only '1:1 token pair'` (re-pinned companion) | `check one-to-one-token-pair: 0 …/check-one-to-one-token-pair-1792837003060-1824223.log` |
| 2 | `--only 'token parse keeps'` | `check token-parse-keeps-throws: 0 …/check-token-parse-keeps-throws-1792837003820-1824851.log` |
| 2 | `--only 'malformed dark'` | `check malformed-dark: 0 …/check-malformed-dark-1792837007703-1829810.log` |
| 3 | `--only 'desync'` | `check desync-names-element: 0 …/check-desync-names-element-1792837004956-1825752.log` |
| 3 | `--only 'contrast evaluator boundaries'` | `check evaluator-boundaries: 0 …/check-evaluator-boundaries-1792837005752-1827327.log` |
| 3 | `--only 'link on dark section'` | `check link-on-dark: 0 …/check-link-on-dark-1792837006793-1828344.log` |

Whole-suite regression (not a named criterion, run once for confidence): `bun run test:audit-satellite-network` — `check audit-satellite-full: 0 …/check-audit-satellite-full-1792837099276-1832915.log` (220 fixture cases, 72 bun tests, 0 fail). Wall time ≈1 minute per fixture run, ≈2 minutes for the suite.

`akrogon verify` on head `ee00a9f52`: `verify leaf ee00a9f5246f8ce9087777b596ca860d3f22dfa7: green`, cheap receipt `…/check-cheap-1792837144397-1963138.log`.

## Known limitations

- While `homepage-chain-recording`'s C2 removal is pending, a low declared pair still halts `CONTRAST_BELOW_AA` at `assertSatellitePairs`; criterion 1 is proven at the parse boundary plus colour pass-through, per design.
- Hover/focus declared contrast unproven (design Q3 accepted gap).
- No env values needed; `akrogon status` showed no `Missing:` names.

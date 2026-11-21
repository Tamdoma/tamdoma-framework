# Review A: path-like-copy

Base `008cc39638`, reviewed head `17609a90ff` (2 commits: `72055de527` tests red-first, `17609a90ff` product diff).

## Diff vs plan

Three product edits, one per decision:

- D1 `looksLikeRef` (candidate-binding.js:509): `startsWith` triple → `/^(\/|\.\.?\/|#)/` — exact Buffalo hunk, `EXTERNAL_SCHEME`/`ASSET_EXT` untouched.
- D2 asset-branch `pathLike` (check-extracted-entries.js:700): `/^\/|^\./` → `/^\.?\.?\//` — no `#` alternative; `#gallery` keeps its no-finding verdict (K1) as the plan's pass fixture proves.
- D3 route-branch non-copy test (line 707): `/^[/.#]/` → `/^(\/|\.\.?\/|#)/` — `#` kept for link-role verdicts.

D4 holds: no `leafRoleOf`/`MEDIA_VALUE` hunk (belongs to media-value-assets), no other `candidate-binding.js` hunks. Diff is 15 files: 2 product files, 1 test file, 12 fixture files. Nothing else touched; no `issues/` files on the branch.

## Behavior spot-check

Ran both new regexes over a value matrix on head: `...dots`, `.foo`, `..`, `x/y` → not path-like on either branch; `./x`, `../x`, `/x`, `./`, `../..` → path-like on both; `#a` → route-branch only. Matches the decided shape exactly.

## Criteria vs tests

Criterion 1 parts each have a catching test, all proven red-then-green in `implementation/report.md` with kept logs:

- `...` quote through `checkBinding` (path-like-copy.test.ts case 1), asset-role `images[0].slot`, undeclared `cards[0].quote` — red on `72055de527` (cee-fixture log `check-cee-fixture-1795246161825`, cb-test log `check-cb-test-1795246174977`), green on `17609a90ff` (`check-cee-fixture-1795246245467`, `check-cb-test-1795246246198`).
- `./` bad targets still fail through all three surfaces (case 2 + fail-asset + fail-route runs).
- `#` on asset leaf: `images[1].slot='#gallery'` in the pass run emits nothing before and after — verdict kept.

Proof commands run exactly as plan.md names; the last green runs post-date the last test change (tests froze at `72055de527`, green runs on `17609a90ff`). `akrogon verify` receipt `c0be416d` matches head `17609a90ff`, leaf green.

## Report audit

Report matches the log files on disk and the real diff; grants[] empty, count lines moot (no covered operation). The js-yaml env failure is recorded with its resolution (setup command), not a leaf cause.

## Docs/AREA check

`grep -rln "looksLikeRef\|checkLeafTargets" .claude/**/*.md` → no matches; no AREA.md in the diff. No documented behavior changed.

## Findings

None. No Fix, no Nit.

## Verdict

ready

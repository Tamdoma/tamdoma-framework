# Implementation report: convert-fit-parity

Base: `5c4ada3af8f538dd839e7f4266c66f434b314539` (refresh: fetch + rebase `origin/main`, no movement). Head: `2bd2905ffbaee9a7bb89435482c637e8a89bbbfc`.

## Changed files and reasons

Product commits (cherry-picked from wave-1 workers, then verified):
- `d52ef63b1` `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` + `kit/quickref.md` + `kit/README.md` — `SITE_GRAPH`/`[JSON_LD_GRAPH]` replaced by `JSON_LD_BY_ROUTE` route map + `jsonLdBlocks.map` emission; docs describe the map.
- `a4fbe5010` `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `replacedFileFindings`: `.json`-only `src/data` exemption via `resolveModuleFile`; `astro:transitions` fix names `phases/version-migration`; no fix advises deletion.
- `1b33876e1` `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `findJsonLdGraph` deleted; `jsonLdRouteMap(staticDir)` builds `"/route" -> [innerHTML...]`; `extractLayoutMarkup` skips `ld+json`; layout replaces `'[JSON_LD_BY_ROUTE]'` via `jsStringLiteral`.
- `c70cdea49` `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — in-pass repair: `scriptSources` skips `application/ld+json` (double-counted vs the `json-ld` aspect; position differs legitimately). Without it the criterion-1 crawl failed on `scripts`, not `json-ld`.

Test commits (planned red tests, then two cited expectation corrections):
- `dcb286646` + `fa6a45fdc` — criterion tests + helpers (`stampJsonLd`, `preConvert`/`beforeConvert` hooks), all committed red-first with evidence in plan.md.
- `a7822d8ba` — narrowed the criterion-2/5 count to the `ANALYTICS_*` literals (pattern comments contain `ld+json` twice; real output proved the file-wide count wrong).
- `2bd2905ff` — `/404` assertion corrected to own-block-only (crawler's `404.html` is the real `/404` route, which has a captured key).

## Worker returns

- U1 (73890f8→d52ef63b1): 3 files, `check u1-contract-text: 0`.
- U2 (e64633a→a4fbe5010): 1 file, `check u2-fit-findings: 0`.
- U3 (79372c0→1b33876e1): 1 file; mismatch-shaped return only because sibling U1 had not landed — combined worktree verified green afterward.

## Criterion proofs (head `2bd2905ff`)

| # | Command | Result | Wall |
|---|---------|--------|------|
| 1, 3 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t "each served route"` | `check crit13-final: 0 implementation/check-crit13-final-1793160854086-3397657.log` | 26.6 s |
| 2, 3, 5, 8 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "JSON-LD|route map"` | `check crit258-final: 0 implementation/check-crit258-final-1793160634913-3380566.log` (3 pass) | 7.8 s |
| 4 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` | `check crit4-final: 0 implementation/check-crit4-final-1793160883958-3401343.log` | 26.1 s |
| 6, 7 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts -t "replaced-file"` | `check crit67-final: 0 implementation/check-crit67-final-1793160601019-3379341.log` (2 pass) | 0.3 s |

`akrogon verify` on `2bd2905ff`: green (receipt: `verify leaf 2bd2905ffbaee9a7bb89435482c637e8a89bbbfc: green`).

## Failed checks resolved in-pass

- `crit258` first run red: test bug (file-wide `ld+json` count), fixed by `a7822d8ba`.
- `crit13` first run red: real product defect — `scripts` aspect double-counted `ld+json`; fixed by `c70cdea49`. Second red was the `/404` expectation, fixed by `2bd2905ff`.
- `crit4` first run red at plan.synthesis only (expected; SITE_GRAPH emitted on every page).
- Inconsistent checks: none; no known-red needed.

## Known limitations and unverified criteria

- Route JSON-LD is frozen at conversion (design's standing dissent preserved): CMS edits don't update it and CMS-created routes emit none — criterion 4 proves the intentional absence.
- `dev-build-astro/test/emdash-kit/site` layout keeps `SITE_GRAPH` per plan D6 (no consumer compares it with the pattern).
- No unverified criteria; all eight proven on the committed head.

## check.fix record (2026-10-28)

Head after repair: `0716efdca0ddbc7e359095da07bc9f7621697c9a`.

- **B-F1** (repaired by B in `check.repair`): route-map insertion used `String.replace` replacement syntax, so a captured `$$` (e.g. `priceRange: "$$"` on the built satellite-network site-1 page) collapsed to `$`. `3718e6970` added a regression test using that real block (red: `check repair-b-f1-direct-red: 1`, then green: `check repair-b-f1-direct-green: 0`); `0716efdca` made the insertion a replacement callback. Verified in-review: the callback form removes token interpretation for all captured text.
- **B-F2** (handed to A): deliberate map-miss fallback capture per plan D7. Temporary edit `?? []` → `?? JSON_LD_BY_ROUTE["/about"]` in `pattern-emdash-layout.astro`, `bun test --isolate ./.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` failed at the map-miss `application/ld+json` assertion as designed (`check fix-mapmiss-red: 1 implementation/check-fix-mapmiss-red-1793161649427-3599435.log`); edit discarded, same command green on the final head (`check fix-mapmiss-green: 0 implementation/check-fix-mapmiss-green-1793161683461-3649345.log`, 1 pass / 4 assertions). Condition proof recorded: the criterion-4 test now has a demonstrated failure mode against the new lookup.
- Planned proofs on the repaired head (run by B, read back): `repair-b-crit258` (criteria 2,3,5,8 + B-F1 regression), `repair-b-crit13-retry` (criteria 1,3 — one inconsistent transient fill failure, pass on retry), `repair-b-crit4` (criterion 4), `crit67-final` reused (criteria 6,7 — convert-fit untouched by the repair). `akrogon verify` green on `0716efdca`.

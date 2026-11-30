# Sub-brief 2 — W1U2 robots compare + sitemap gate branch (static-head-and-urls)

## 1. Goal

Implement plan decisions D7 and D8 of the static-head-and-urls leaf: `lib/compare.ts` compares robots as a token set without `index` and `follow`, and `verify-sitemap.js`'s EmDash branch takes its indexable route set from `expectedPages` over dist-emdash, comparing pathnames, with the per-collection count block deleted. Plan decision IDs: D7, D8. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. `compare.ts` robots compare: parse both sides' robots meta content as comma-separated tokens (lowercased, trimmed), drop `index` and `follow` from both sets, compare the remaining sets. Absent robots meta = empty set (= the `index`/`follow` defaults). Mismatch keeps aspect `robots` with route and both raw strings in detail. `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` — all tests green including the three new robots cases (`noindex, follow` ≡ `noindex` any order; `nofollow` on one side still mismatches; absent vs noindex mismatches). The two negative cases pass on main today for the wrong reason (exact strings differ) — after your change they must pass because the token sets genuinely differ; verify by reading your logic, not by assertion edits.
2. `verify-sitemap.js` `verifyEmdashDist`: the per-collection bucket/count block (the `expectedByBucket`/`routeBucket`/`SITEMAP_COLLECTION_COUNT_MISMATCH` machinery, roughly :530-575) is deleted. Instead the branch builds its indexable route set from `expectedPages` over dist-emdash: scan dist-emdash HTML pages, derive `{route, robots_content}` records per file (robots meta content or empty), read the URL policy with the existing `readUrlPolicy(distPath)`, and reuse the static branch's `expectedPages` + `fileUrl` logic so the carried `format`/`trailing_slash` in `dist-emdash/.build-origin.json` shapes the expected pathnames. Comparison is by pathname as `findLocProblems` already does for missing/noindex/extra. Because `findLocProblems` fails locs outside `expectedUrls` with SITEMAP_DIRTY_LOC and the emdash sitemap's locs carry the build's site rather than the crawl transport origin, build the expected set for the emdash branch as pathnames only — either pass an expectedUrls set built from the same records but re-origined to the build's site read from the sitemap locs themselves, or replicate the pathname-only subset of findLocProblems inline (missing/noindex/extra/duplicate); whichever is smaller. `SITEMAP_DIRTY_LOC`/`SITEMAP_MIXED_HOST_LOC` stay out of the emdash branch either way. The collection-sitemap-404 manifest check and the social-image block stay exactly as they are.
3. `bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` — all 12 green, including: both removal cases failing `SITEMAP_MISSING_ROUTE:<pathname>`, the new `SITEMAP_NOINDEX_LISTED:/about` case, and the pass fixture whose sitemap locs now carry `https://fixture-static.test` (proves pathname comparison: a whole-loc compare against expectedUrls would fail the pass fixture).
4. The pass fixture may need additions your branch now requires (e.g. `dist-emdash/.build-origin.json` if `readUrlPolicy` needs it, or robots metas on pages). You MAY edit files under `.claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/` — these are fixture inputs, and the leaf's trailer rule requires the commit carry a `Test-Change:` trailer per fixture file you touch naming what and why. You edit no `.test.ts` file.

You write and edit no test logic. A planned test that is wrong or stays red once the code and fixtures are correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (:719 robots compare)
- `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` — the three new robots tests at the end
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — whole file: `findLocProblems` (:16), `expectedPages` (:226), `verifyDist` (static branch), `verifyEmdashDist` (:592-ish), the count block to delete, `routeFilePath`, `emdashHtmlFiles`, `emdashPageRoute`
- `.claude/skills/dev-build-astro/scripts/lib/sitemap-slice` helpers if present (`readUrlset`, `normalizePathname`)
- `_shared/libraries/file-route/index.js` — `fileUrl`, `readUrlPolicy` semantics (`format`/`trailing_slash` shape the output)
- `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` — the contract
- `.claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/` — the fixture you may extend
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- `.claude/skills/dev-build-emdash/test/gates/fixtures/sitemap-emdash/**` (fixture inputs only, with trailers)

Chunks that must land first: none (wave 1). Shared test resource: none.

Interface contract: the emdash branch keeps printing `sitemap-shape: ok` / `sitemap-shape: N findings` and emits findings to stderr exactly as today; codes in use after your change: `SITEMAP_MISSING`, `SITEMAP_MISSING_ROUTE:<pathname>`, `SITEMAP_NOINDEX_LISTED:<pathname>`, `SITEMAP_EXTRA_ROUTE`, `SITEMAP_DUPLICATE_LOC`, `SITEMAP_RELATIVE_LOC`, `SITEMAP_COLLECTION_ROUTE_SERVED`, the manifest/map/origin malformed family, social findings — minus every `SITEMAP_COLLECTION_COUNT_MISMATCH`. `/404` stays excluded from the expected set (the static `expectedPages` already does this).

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts` file — tests are locked after planning; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `crawl-compare.ts`, `write-profile.ts`, `build-seed.ts`, `convert-shared.ts` or anything under `dev-build-astro/kit/` — other workers own those.
- The gate also runs a `--self-test` mode (see the file); keep it consistent with the new codes — check the selfTest fixture table at ~:373 and update expectation strings there if they name deleted codes. `verify-sitemap.js` is not a test file; it is your owned surface.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Read compare.ts and the robots tests. Implement the token-set compare (smallest diff: normalize both sides before the existing comparison).
2. Run the compare unit tests; iterate to green.
3. Read verify-sitemap.js end-to-end. Delete the count block; implement the expectedPages-based route set for the emdash branch.
4. Extend the pass fixture with whatever your branch legitimately requires (`.build-origin.json` in dist-emdash, trailing newline/robots details) — with `Test-Change` trailers.
5. Run the gate tests; iterate to green.
6. Run `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test` (or `bun`); keep it green.

Advisory size: 2-3 files plus fixture, under 50 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts
bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

Both targeted suites green. Commit exactly one commit containing all unit work, message naming the unit, with `Test-Change:` trailers for every fixture file touched (one per file, naming what was added/changed and that no test logic changed). Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

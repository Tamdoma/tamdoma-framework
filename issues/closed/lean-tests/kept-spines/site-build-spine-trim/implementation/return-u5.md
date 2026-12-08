# Return U5 — thin-build trim

Final commit: `5a62a935cdf9861e1b5eecdce7e0f7893464f73e`

## Section-8 report

Changed files and reasons:
- `.claude/skills/dev-build-astro/test/thin-build.test.ts` (+1/−109) — the only file. Dropped the `thin rendering: stacked notes share one surface` Chromium describe (D9), plus exactly the machinery the drop orphaned: `node:http` import, `CANVAS`/`PANEL` constants, `server`/`baseUrl` variables, the dist-serving `http.createServer` block and its `afterAll` close hook, the in-case dynamic imports of `@playwright/test` and `browser-owner`, and the stale header-comment/section labels describing them. Shared `browser-owner` library untouched — it is used by many other scripts/tests (grep-verified); everything removed was file-local.
- `implementation/ledger-u5.md` and `implementation/u5-after-thin-build.xml` written to the leaf implementation folder (outside the worktree, per brief).

Tests run:
- `bun install --frozen-lockfile --backend=copyfile` — clean.
- Pre-trim environment confirmation: `bun test --isolate` untrimmed — 5 pass / 0 fail, `check-u5-pretrim-green-1796400929170-2365932.log`.
- After-trim green + junit: `bun test --isolate --reporter=junit` — 4 pass / 0 fail, `check-u5-after-trim-junit-1796401279611-2378192.log`. Normalized `classname :: name` diff vs `baseline/thin-build.xml`: exactly the one dropped case (`stacked notes share one surface :: adjacent note roots collapse padding…`), zero added.
- Planted red: `check-u5-red-thin-1796401392187-2385210.log` — exit 1, red exactly at the thin-marker assertion `expect(distHtml['full-faq']).not.toContain('data-state')` (line 586) in the `full member` case; other three cases pass. Restored immediately; post-restore green 4/0 `check-u5-final-green-1796401524541-2390086.log`. Plant never committed.

Known limitations:
- Deviation from brief wording on the plant: "remove one item" from the 3-item full-faq fixture cannot produce red — with 2 items the faq still renders full (`thin = count <= 1`) and every full-member assertion stays green. The minimum red-producing mutation is reducing the fixture to a single item (two items removed), which is what was planted. The mutation stayed inside the full-faq fixture input as specified.
- `git checkout` restore was impossible without destroying the uncommitted trim (same file); the plant was reversed in place instead and verified zero-diff against the pre-plant trimmed state, then proven by the post-restore green run.

Unverified criteria: none.

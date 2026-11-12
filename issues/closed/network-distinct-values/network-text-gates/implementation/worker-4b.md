# Worker 4b — U4b: design-prep G7 + doc

Changed files and reasons:

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the reviewRequest branch now filters `reviewRequest.reasons` through a lazy once-per-run `gateNetworkText` recompute (`currentGateReasons`, memo declared after `loadNetwork` so --root runs with no requests pay zero collection). Gate-prefixed reasons (`SITE_PACKAGE_TEXT_REPEAT:`/`SITE_PACKAGE_CSS_CONTENT:`) survive only while byte-equal to a current `designReasonsForSite` string; `null` (gate threw, or input failures) keeps everything. An empty remainder leaves `repair` `'not-repair'` — no repair, no blocked row, no consume. Under `--root` the memo synthesizes `{sites: config.sites → current_state 'building', phase_log: [], update_cycles: []}` so `siteModes` marks every config site writable, and adds `per_site_overrides: []` to the raw network.json config the collector's `siteCityOf` requires.
- `.claude/skills/_shared/libraries/network-text/gate.ts` — `designReasonsForSite` now emits the collector's site-relative `entry.file` (`05-design-system/site-design/chrome.html`) in `SITE_PACKAGE_TEXT_REPEAT` instead of the package-relative `packageFileOf` strip. The locked U4b fixture plants reasons in that format and G7 is byte-equality; under the stripped format a live reason could never match, so the producer had to emit the same shape. `packageFileOf` removed.
- `.claude/skills/design-satellite-homepage/SKILL.md` — phase-lane step 5 names the collector-backed comparison and adds `SITE_PACKAGE_CSS_CONTENT`.

Tests run:

- `akrogon run-check --name u4b-prep -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — failed first with "No leaf worktree matches cwd", retried with `--leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates`.
- `check u4b-prep: 1 .../implementation/check-u4b-prep-1794416733340-4179618.log` — 56 pass / 1 fail on the first run (the live-repeat test: emitted reason's stripped file segment could not byte-equal the request string).
- `check u4b-prep: 0 .../implementation/check-u4b-prep-1794416952586-391344.log` — 57 pass / 0 fail after the `gate.ts` file-segment fix.

Known limitations:

- Requests written by the pre-gate `--network` pass (`<site>/<package-relative file>`) hold a dead format; G7 drops those reasons like any reason the current gate no longer emits.
- Gate reasons whose byte format drifts from `designReasonsForSite` output (for example the fixture's site-less `SITE_PACKAGE_CSS_CONTENT: site.css: …` string) are always dropped — the filter is byte equality, per D11.

Unverified criteria: none — §7 green; sibling gate suites (renderSites, prepareRenderedReview, --network) were not re-run (§7 names only this check) but their tests assert no reason file segment, only prefix/text.

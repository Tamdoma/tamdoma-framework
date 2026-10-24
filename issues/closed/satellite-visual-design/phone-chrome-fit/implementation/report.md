# phone-chrome-fit implement report — slot A

Serial-solo (config `subagents`, one unit per wave → A implements). Base: worktree rebased onto `origin/main` at a1cad6b63 (renderer 1.9.2, header-mark merged). 11 commits on the leaf branch.

## Refresh

| event | prior base | new base | prior head | new head |
|---|---|---|---|---|
| start-of-pass rebase | f4d9b52 (pre-header-mark) | a1cad6b63 (origin/main, header-mark + body-h1) | 45dc99f | rebased tip |

## Grant usage

G1 (rendered-review case re-record, bounds: ≤2 paid attempts, ≤5 top-level sessions, pin claude-opus-5-5/medium, re-record counts new):

| attempt | operation | session | result | residue |
|---|---|---|---|---|
| 1 | `run-unit-outcome-proof.ts --kind rendered-review` over committed stub case | 6614c70b | failed env: driver exported CLAUDE_PROJECT_DIR tripping the repo-paths guard; consumer removed | none |
| 2 | same, after driver fix `setRepoRootOverride` (7781eb9) | 0465e997 | complete, 51.1s, CLI 2.1.306; recording `agent-abe98bea7ea4d4465.jsonl` committed (8e11f42) | consumer dir removed |

## Units landed

- **U1 renderer** (f14966e): summary = 44px toggle (icon ☰→× CSS-only + label); focusout close without focus redirect; Escape unchanged; brand wraps in `.brand-text` (ellipsis dropped); `.site-mark` `vertical-align: top`; summary z-2 above nav z-1; per-width-band `--pinned-offset` re-measured headless; frozen `renderers/1.9.3/`.
- **U2 capture** (344491a, 2c344cd): `measurePhoneHeader`, `closes.tap`/`js_off` via `click_xy` + script-off tab; header state jobs at 360/390; `CAPTURE_CONTRACT_VERSION="2"` fingerprint bump; focus emulation per blepsis tab (see N1).
- **U3 review rules** (6205335): rubric phone rules; `measuredStateFailures` export; `REVIEW_CAPTURE_RECAPTURE` / `REVIEW_MEASURED_UNJUDGED` on affected sites only, peers exempt.
- **U4 case + recording** (f66b865, 8e11f42, fa0b7b0): stub case carries the new contract; re-recorded under G1; prior-review rebound to seeded hashes; `.lock` residue removed from the mirror.

## Criterion → evidence

| # | proof | log (implementation/check-*-….log) | result |
|---|---|---|---|
| 1,2,3 | phone-chrome.test.ts | check-phone-chrome-1792620397149 | 53 pass / 0 fail |
| 4 | page-measure.test.ts | check-page-measure-contract-1792621956810 | 21 pass / 0 fail |
| 4 | satellite-site-capture.test.ts | check-stub-capture-contract-1792620549460 | 3 pass / 0 fail |
| 5 | run-fixtures.ts (full) | check-run-fixtures-full-1792621303933 | all cases pass |
| 5,6 | verify-rendered-review.test.ts | check-verify-crosscheck-tests-1792620713410 | pass |
| 1–4 e2e | site-nav-e2e.test.ts | check-site-nav-e2e-1792621868653 | 1 pass (180 expects) |
| 7 freeze | phone-chrome freeze assertions + `bun ./.claude/skills/dev-render-satellite/test/record-expectations.ts` | check-phone-chrome-1792620397149, check-record-expectations-full-1792622444880-595404 | pass; frozen expectations through 1.9.3 replay byte-identical, current-source parity and both scenarios pass |
| 8 | check-unit-outcome-proof.test.ts | check-case-contract-1792621123597 | 25 pass / 0 fail |
| 8 | unit-outcome-spine.test.ts | check-spine-replay-1792621139059 | 29 pass / 0 fail |

Targeted extras during work: offset calibration probe (check-offset-calibration-1792620244503), renderer regressions suite (check-renderer-regressions-1792620449994), page-measure full (check-page-measure-full-1792620665723), freeze-1.9.3 assertion (check-freeze-193-1792620392347), gate cross-check `--only measured` (check-gate-crosscheck-1792620714944), dry-run + recording probes (check-rendered-review-record-*).

## Found in the diff (fixed in-leaf)

- **N1 headless focus**: blepsis `click_xy` never moved `document.activeElement` (hidden headless targets are not OS-focused), so the tap-close focus read was unmeasurable. Fixed by `Emulation.setFocusEmulationEnabled` per opened tab in `page-measure.mjs` — the same flag Playwright sets on attach. Verified red→green in the e2e.
- **N2 old-renderer e2e sites**: sites pinned to frozen 1.8.4 can never meet the new chrome contract. The e2e keeps the new capture contract on them and judges them as a real reviewer would: measured failures become fail P1 entries with `chrome` findings, the gate yields one `site-N/chrome` repair per failed old-renderer site, peers stay unjudged.
- **N3 gap-fixture stale P1**: `stageReviewGapNetwork` hand-wrote a 2-tuple P1; now enumerates manifest tuples (a real review's shape).
- **N4 stub-case seed parity**: seeded `site-review.json` equals case `prior-review.json` only when the stored hashes match the seeded values — rebound; `.lock` removed as non-input residue; path lists compared as sets (enumeration order is filesystem noise).
- **N5 proof driver env**: `run-unit-outcome-proof.ts` set `CLAUDE_PROJECT_DIR=consumer.root`, tripping the cross-checkout guard inside the child; now `setRepoRootOverride(consumer.root)` (7781eb9).

## Test-Change trailers

All planned-test and fixture edits carry `Test-Change:` trailers (commits 0d978ea…2c344cd). Implementation-made test edits: stale markup literals in render-page.test.ts + run-render-sites.test.ts (new toggle markup), page-measure.test.ts fixture CSS made contract-compliant, gap-network P1 derivation, sort fix, e2e era-split assertions.

## Checks

- `checks.cheap` (`bun run framework:verify:cheap`): first run red on `contracts:verify` — the SKILL.md `produces` wording made `skill-dependencies.yaml` stale; regenerated and committed; rerun green: check-framework-verify-cheap-1792622083729.
- `akrogon verify` on committed head ff1be2c38 (pre-citation-rewrite): `verify leaf ff1be2c38…: green`, receipt check-cheap-1792622119194.

## History note

The `check.review` move guard requires each changed/added test file named by a `Test-Change: <path>` trailer parsed by `git %(trailers)` — which only reads the final contiguous block. Commits were amended in place (message-only rewrites, three passes) so every one of the 41 changed test paths is cited; no tree changed. Verify ran on the pre-rewrite head ff1be2c38 whose tree is byte-identical to the final head.

## Inconsistent checks

None.

## Notes

- Committed head: f1d49d1d1 on base a1cad6b63, 12 commits.
- `merge_checks.verify` runs at merge; not run here.
- No operator blockers. No scope growth beyond plan D1–D12 and the found-fix list above.

## 2026-10-22 — check.fix (red merge ending, attempt d2d65a3c-00de-48ce-b02f-d989dca6a209)

Rejected run: `akrogon verify --attempt d2d65a3c-00de-48ce-b02f-d989dca6a209` → exit 1, `verify merge f69118d53254ca63c1009f16ab88c10bafeb25ac: red`.
Rejected base: 610fc39cf99424b14af02b39a04d0f27424960bf. Rejected head: f69118d53254ca63c1009f16ab88c10bafeb25ac.
Recorded log: check-verify-1792623211919-632024 (kept by B).

Refresh: `git fetch origin` → origin/main unchanged at 610fc39cf; leaf already on the rebased head from B's merge attempt, so no rebase was needed. Prior head f69118d53 → repair head 777f22552.

### Findings and repairs (commit 777f22552)

- **M1** `phone-chrome.test.ts` criterion-7 version check: `[1,10,1] > [1,9,2]` compared arrays lexicographically → false. Red on rejected head: `RENDERER_VERSION 1.10.1 must be a new version over 1.9.2`. Repaired to a numeric component comparison (expectation unchanged: still asserts newer than 1.9.2).
- **M2** `photo-emission.test.ts:482` `no-photos-page.html` golden: stale after the leaf's required chrome markup (brand-text/menu-icon/menu-label spans, focusout handler). Regenerated via the test's own `renderPage(ctx, source)` call; the byte diff is exactly the new chrome markup and nothing else. Real source: the leaf's brief criteria 1–3 markup.
- **M3** `favicon-e2e.test.ts` `exhausted-upgrade` fixture: expected `FAVICON_MARKS_EXHAUSTED`, got `VARIANT_SPREAD_EXHAUSTED` — the upgrade `to_version: 1.10.0` made the fixture site an old-version site under renderer 1.10.1, so variant planning exhausted before favicon marks ran. Repinned `to_version` to 1.10.1, same repair main applied in 610fc39cf when 1.10.0 froze. The exhaustion/unchanged-artifacts assertions are unchanged.
- **M4** `test:remote-image` `CONNECT cdn.shopify.com:443`: no cause in the leaf diff (leaf touches no dev-build-astro file). Retried the exact command twice: `node proxy-control.js && node run.js` red once, then `node run.js` green (`remote-image: all assertions passed`); also green on main 610fc39cf. **Inconsistent** — transient cold-fixture CDN attempt by the Astro image tooling, not leaf-caused. Logs: check-checkfix-remote-image-1792623428605-816892 (red), check-checkfix-remote-image-rerun-1792623447062-817719 (green). It also passed inside the merge-verify-rerun suite (line 2815); a second in-suite invocation hit the same transient (line 18295) and the suite still exited 0.

### Proof on repaired head 777f22552 (base 610fc39cf)

- Reproducing command rerun — `bun run framework:verify` (the merge_checks.verify unit): **green**, exit 0. `check merge-verify-rerun: 0 implementation/check-merge-verify-rerun-1792623738091-818480.log`
- Targeted rerun of the three repaired tests: phone-chrome 53/0, photo-emission 20/0, favicon-e2e 14/0. `check checkfix-M-green: 0 implementation/check-checkfix-M-green-1792623422557-813621.log`
- Red confirmation before repair (same three files on f69118d53): `check checkfix-M-red: 0 .../check-checkfix-M-red-1792623393502-810198.log` (1 fail each, as recorded by B).
- `akrogon verify` on 777f22552: `verify leaf 777f22552…: green`, receipt check-cheap-1792623791646.

No proof-command correction needed; no product repair (all three fixes are test/expectation corrections with real sources). No operator actions.

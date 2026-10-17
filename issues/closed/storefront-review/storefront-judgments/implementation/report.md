# Implementation report: storefront-judgments

Base: a121eee1dc4556a8a18cc779a2aa0561a6fb6f14 (`AKROGON_BASE` after refresh; branch was already current).
Head: 1f2013dfe (this report's commit will follow).

## What changed

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — judgment table gains `product-first-screen`, `image-delivery`, `card-navigation` (new `valid variations` column; existing rows carry `—`) plus a per-judgment rules block (consent dismissed-state rule, pointer-not-verdict, bytes/unobserved, incomplete evidence) and producer-dispatch rows to `dev-assemble-batch` (`design-compose-batch` for a composition-undeclared dead destination).
- Writer docs (worker U1): `product-page-guide.md` §3/§5 reworded to the first-screen outcome with the locked variations and consent rule; `component-construction.md` gains the Card Navigation Rule (stretched title link taught default, `relative`/`after:absolute after:inset-0`, variations, scope); `kit/contracts.md` gains the pointer line; `islands-patterns.md` ProductCard carries the title link.
- Fixtures (workers U3/U4): new route `/products/drain-jetter` in both cases' dist + real PNGs + `.build-origin.json`/`project/.build-published.json` (sorted routes; build_id `c53eca0f…` = sha256 of sorted routes joined by `\n`, both cases). Unacceptable: price + Add to basket at top 1038/1124 (below 800), 1600px image rendered at 305px, dead photo/title card. Acceptable: fixed buy bar with `Add to basket` link at 750, `object-fit: cover` oversized-pointer image, unobserved lazy image, stretched/whole-card/sibling-control cards.
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — product unit in `SLUGS`/compose/writer/assembly manifests, `comp-section-product-detail` + `comp-card-product` in the component map, SEEDED gains the three judgments, `runFile` resolves `output/` vs `output/_variant-review/` (the epilogue's run-dir contract), `routeOf` accepts bare-route items.
- `.claude/hooks/tests/finished-site-review.test.ts` — planned red extensions (routes, seeded judgments, recorded measured-JSON evidence, doc presence) plus the `_variant-review` findings path and conditional log-facts staging repairs.
- Recordings: `review-acceptable` (pass, empty findings, 2026-10-16T18:27:30→18:30:49Z) and `review-unacceptable` (fail, 10 findings incl. the three storefront judgments on `/products/drain-jetter`, 18:36:42→18:40:40Z), recorded serially in that order on the shared leased consumer.
- `.claude/hooks/tests/fixtures/finished-site-review/README.md` — route count and seeded list updated.

## Proof results

| criterion | proof | commit | result |
|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/finished-site-review.test.ts` (unacceptable blocks: seeded findings w/ `producer: dev-assemble-batch`, `kind: rendered_review`, fail verdict, measured evidence) | 1f2013dfe | pass — `check fsr-replay: 0 implementation/check-fsr-replay-1792176137086-1390735.log` (26 pass, 0 fail) |
| 2 | same file, acceptable blocks (empty findings, pass, sticky bar/oversized-pointer/unobserved/card anchors measured) | 1f2013dfe | pass — same log |
| 3 | doc-judgment test + recorded `unproven` + unobserved lazy image in the acceptable capture | 1f2013dfe | pass — same log |
| 4 | writer-doc test (guide/construction/contracts/islands markers) | 1f2013dfe | pass — same log |
| 5 | recordings committed (df82c21e2, 9ad20ae5a) replayed by the same test; serial order shown by session.json timestamps | 1f2013dfe | pass — same log |
| 6 | this report's duration table below | — | recorded |
| checks | `akrogon verify` on committed head | 1f2013dfe | `verify leaf 1f2013dfe: green` — `check cheap: 0 implementation/check-cheap-1792176196380-1392923.log` |

Worker-targeted evidence folded in: u3-capture `check-u3-capture-1792174098544-1111672.log`, u4c-capture `check-u4c-capture-1792175084649-1225238.log` (post-repair real captures over both fixtures).

## Slow run

Both recordings are slow runs: real `claude -p` sessions over the leased consumer `.temp/proof-34b/consumer-site-review`, run one after the other (lease admits one session). First acceptable run (18:20) completed but recorded a failing verdict — the fixture carried two real defects: `Buy now` was a dead `<button>` and five sections had undeclared `data-section` keys. In-branch fix `2e285b933` (link + composed sections + deeper lazy image), then re-recorded. One unacceptable run was killed by the tool's 120s wall (session interrupted mid-flight); the in-progress artifacts were committed (2f77cb6c4, `763adfa28` lineage) and the run retried detached to completion.

- Reused stages: none — each recording ran the full session.
- Blocked checks: none.

## Measured added review time (criterion 6)

Observed review span = the first tool result showing `CAPTURED` and exit 0 → the `site-review.json` Write call in `transcript-child.jsonl`. Baseline transcripts are read at `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`; current transcripts are the committed 2026-10-16 recordings. Times below are UTC.

| recording | capture completion observed | site-review Write call | observed review span | session total (dispatched→stopped) |
|---|---|---|---|---|
| 2026-10-08 acceptable | 03:55:50.747Z | 03:56:02.278Z | 11.531 s | 402.475 s (6.7 min) |
| 2026-10-16 acceptable | 18:28:53.485Z | 18:30:10.813Z | 77.328 s | 199.516 s (3.3 min) |
| 2026-10-08 unacceptable | 03:38:25.366Z | 03:39:28.768Z | 63.402 s | 529.061 s (8.8 min) |
| 2026-10-16 unacceptable | 18:37:45.692Z | 18:39:51.210Z | 125.518 s | 237.919 s (4.0 min) |

Added observed review time: +65.797 s acceptable and +62.116 s unacceptable for the runs with the added product page and judgments. These compare the same observable boundaries, not exact capture-process exit times or an isolated cost of the added judgments.

Both baseline capture calls returned a background-task handoff after 300 seconds, at 03:55:16.335Z acceptable and 03:37:52.651Z unacceptable. Those are not capture completion. Later reads of their task output establish successful completion at the observation times in the table. The exact completion instant between handoff and observation is absent from the recordings. Consequently, the baseline capture-end-to-Write spans are bounded at 11.531–45.943 s acceptable and 63.402–96.117 s unacceptable. The current captures completed in the foreground, so their tool results directly report completion, including a short output-collection delay. Exact added review time remains unproven, and model/runtime variation prevents attributing the observed difference solely to the new judgments.

Evidence: `check repair-B-F2-timings-current: 0 implementation/check-repair-B-F2-timings-current-1792176735164-1446663.log` extracts the four completion observations, Write calls and session durations. `check repair-timing-source: 0 implementation/check-repair-timing-source-1792176657829-1441842.log` retains the baseline background handoffs and successful task-output reads. No recording was edited.

## Known limitations / unproven

- Consent dismissal states are not seeded by either fixture (plan D6): `site-review.json` unproven lists them; storefront-capture's `product-consent`/`product-overlay` fixtures prove the capture-side evidence.
- `states_not_exercised`: hover/focus/active/click on cards are never exercised (evidence is static hit-test); listed unproven.
- Recorded `unproven` also lists content fidelity (render-coverage checked zero routes — no data files) and 1440-width-only differences.
- Model-judged review cannot prove exhaustive form coverage; `unproven` carries that standing note.
- Card images on the unacceptable page are also oversized pointers (same judgment, same route — harmless).
- Model cost not recorded (runner does not record it).

## Refresh record

Branch was already current on `origin/main` at pass start (`a121eee1d`); no rebase moved it. Fetch ok.

## check.fix — merge rejection repair (2026-10-16)

Merge attempt f9bebe00-f406-40ba-93b2-b79ac24ed1a8 ran `akrogon verify` (full merge check) on base `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`, head `80f8cb8d178b3debf570ff2adc160187db95abc3`: red. Two defect classes.

### M1 — shape-inline receipt tree pin

Reproducer `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json`: red (`revision-mismatch`) on the rejected head (`check merge-revision-reproducer: 1 implementation/check-merge-revision-reproducer-1792176988331-1515663.log`), green after `b3a5e9f45` re-pinned `source_skill_tree` to HEAD's design-create-components tree (`check fix-shape-receipt-after: 0 implementation/check-fix-shape-receipt-after-1792177111501-1523208.log`). The leaf changed only two doc files in that skill; the recorded stem-sampling trace exercises neither. Same repair as `695ae37f8` on the earlier scratch move.

### M2 — meta-content-coverage expectations

`site-capture.test.ts` pinned the five-route fixture (route list, `CAPTURED ... 5`); `operator-dispositions.test.ts` read recorded findings at `output/findings.json` before the epilogue moved to `_variant-review`. Both tracked this leaf's fixture/recording changes in `f90d1ffd1`: `check fix-meta-coverage2: 0 implementation/check-fix-meta-coverage2-1792177997679-1847350.log` (14 pass, 0 fail).

### Green rerun

Configured full merge-check command (the retained rerun uses the log name `fix-merge-verify-rerun2`):

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Rerun base: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`. Rerun head: `f90d1ffd1b4a310fdf899ae944bd40a4f472c019`, as recorded by the log's `head_ref`. Result: `check fix-merge-verify-rerun2: 0 implementation/check-fix-merge-verify-rerun2-1792178683127-1848252.log` — green. This fixes the report's commit reference and preserves the existing run. It does not resolve review F3's concern about the relabeled trace receipt.

## check.fix — F3 repair (2026-10-16)

The earlier `b3a5e9f45` repin was rejected (review-B F3): it relabeled the recorded session's observed `source_skill_tree` instead of supplying evidence for the new tree. Repaired by re-recording the live trace, not by editing provenance.

- Recording: `run-shape-inline-trace.ts --out-dir .temp/shape-inline-trace`, run-id `876a42d-20261016T193012Z` on consumer head `876a42de1fd47c340370b0022d5c0374a3c02cc6` (the repair head; the receipt commit itself is the only later change). New `source_revision` + `source_skill_tree` (`a682a6361cb88de253db79e6c1a866714f20d00c`, the leaf's documented tree), new transcript, evidence and artifact hashes. All five expected samples recorded.
- Commit `39b38820f` installs the run dir over `fixtures/shape-inline-trace/`. Reproducer green on the new recording: `check fix-shape-receipt-rerecord: 0 implementation/check-fix-shape-receipt-rerecord-1792179266318-2214837.log`.
- Green rerun: full merge-check command rerun on base `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`, head `39b38820f`: `check fix-merge-verify-rerun3: 0 implementation/check-fix-merge-verify-rerun3-1792179956335-2215396.log` — green.

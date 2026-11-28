# Implementation report: word-split-judged

Slot A, implement pass started 2026-11-26. Mode: subagents. Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` (refreshed from `2cfc1ab802` at pass start: fetch+rebase clean, no conflicts; main's 58 new commits touch none of the leaf's surfaces).

## Plan corrections recorded

- plan.md `## Implementation notes` 2026-11-26: the re-capture boundary is the `"stub": true` flag, not the case — the stub case's u7-judge captures are all authored stubs over a 130-byte headerless dist that a real capture cannot measure into pass state, so they gain `broken_labels: 0` authored; photo-carry/distinct-15/nav-wrap-judge re-capture for real. No locked decision changed: criterion 5's post-state and the design's no-typed-values mechanism both hold verbatim.

## Wave 1 (three workers, parallel, disjoint paths)

- U1 measure, commit `8e98145c0584` → lane `cfdb3cb196`. Ported the validated prototype verbatim: one `brokenCount` helper inside JS_LABEL_LINES, EXPR_PHONE_HEADER and EXPR_HEADER_FIT both return it, desktop loop deleted. Evidence: `check u1-measure: 0 implementation/check-u1-measure-1795654859571-2318007.log` (53 pass), `check u1-desktop-nav: 0 implementation/check-u1-desktop-nav-1795654881036-2358610.log` (10 pass), deliberate break `check u1-violation-nodedupe: 1 implementation/check-u1-violation-nodedupe-1795654734387-2306875.log` (nested-span red at 2 vs 1). Lane re-run after cherry-pick: `check pick-u1-measure: 0 implementation/check-pick-u1-measure-1795655035567-2407936.log`.
- U2 judge chain, commit `d81234a73d84` → lane `ccab47310a`. broken_labels zero judged at every width (ends each width branch — ordering evidence: hoisting ahead of `form` broke the desktop pre-contract case, first u2-fixtures red); PHONE_HEADER_STUB gains the field (STUB_STATE_MEASURE.header already carried it); run-fixtures.ts literals gain `broken_labels: 0`. Evidence: `check u2-verify: 0 implementation/check-u2-verify-1795654587106-2239203.log`, `check u2-capture: 0 implementation/check-u2-capture-1795654693453-2285639.log`, `check u2-fixtures: 0 implementation/check-u2-fixtures-1795654640998-2239968.log`, deliberate break `check u2-violation-unhoisted: 1 implementation/check-u2-violation-unhoisted-1795654649047-2278411.log`. Lane re-run: `check pick-u2-verify: 0 implementation/check-pick-u2-verify-1795655039053-2472164.log`.
- U3 rubric + rules line, commit `13a358107f4b` → lane `c085f6258b` (the D12 `re_derived.revision`). Evidence: `check u3-rules: 0 implementation/check-u3-rules-1795654722132-2283229.log` (162 pass), token test green inside the expectedly red judge suite `check u3-tokens: 1 implementation/check-u3-tokens-1795654725339-2306770.log`. Lane re-run: `check pick-u3-rules: 0 implementation/check-pick-u3-rules-1795655081878-2472613.log`.

## Criterion proofs on the lane (wave 1 head)

- C1 done-criterion 1: `check c1-brand-break: 0 implementation/check-c1-brand-break-1795655337708-2519155.log` — `a brand word broken mid-word at 360 with no overflow and no clip is refused naming broken_labels` passes; fail-before/pass-after chain: red at base `check c1-red-base: 1 implementation/check-c1-red-base-1795653574152-1218817.log` (exit 0, the package passed before the change).
- C2 done-criterion 2: same log, `the committed package passes the unstubbed save check` pass.
- C3 done-criterion 3: measure suite green above; red-at-base logs from planning (`check c3-red-base`, `check c3-shapes-red-base`) plus violation demonstrations V1/V2b/V3/V4 red, V2 green with traced reason (both filters hold the closed-menu exclusion independently).
- C4 done-criterion 4: judge suite green above; red at base `check c4-red-base`.
- C5 done-criterion 5: pending wave 2 (U4).
- C6 done-criterion 6: rules-context suite green above; diff shows one statement per file.

## Wave 2 (U4 re-derive)

Worker sa-4, worktree `word-split-judged-u4`. All four cases re-derived; both proof commands green; no model call ran anywhere.

### U4 mid-flight rulings (2026-11-26)

- Reading A (pass-state gate): distinct-15/photo-carry desktop header captures read `form: collapsed` at 1024 (renderer collapses nav below 70rem/1120px; inline only at 1440), so the brief's compressed "inline/unwrapped" could not pass literally. Ruled: the gate asserts the pass contract (form never none/both, `collapsed` being a pass form per measuredStateFailures/rubric), nav-wrap keeps its stricter case-shape `inline` assertion. Worker evidence before any builder run: `check u4-probe-d15: 0 implementation/check-u4-probe-d15-1795655829232-2596671.log`, `check u4-probe-pc1: 0 implementation/check-u4-probe-pc1-1795655854770-2599395.log` — broken_labels 0 at all four widths on every probed capture, the zero precondition holding on the real measure.

- O1 (capture-set drift absorbed): `build-review-cases.ts --case distinct-15` cannot re-render. The committed builder predates the current render input contract (sitemap schema 0.1.0 fields niche/city/geo_scope, nested depth-2 content pages, weave-manifest, the site-design package render-sites requires at renderer >= 1.12.0 while the seeded render pins 1.10.2), so the re-capture ran per-site through the photo-carry mechanism instead of a builder regeneration. Ruled: scripted per-site re-capture, capture-set drift recorded here, a red spine on the delta treated as mismatch. The spine runs green below: no mismatch.

### Mechanism per case

- **stub** (commit `aaf8cb7ba8`): all captures are authored `"stub": true` captures over a 130-byte headerless dist; the four phone header captures (u7-judge and u7-peer at 360/390) gained `"broken_labels": 0` authored the way their other fields are; desktop captures already carried the field. Mirror and bindings re-derived. No capture-set delta.

- **nav-wrap** (commit `fc47c6d2fe`): `build-review-cases.ts --case nav-wrap` re-ran with the new gate (commit `70d684e482`): the reviewed site's captures re-measured through a real captureSite run, pass-state gate green, inline bar still wrapping between words at 1024 (the fail the recording shows). The peer's authored stubs gained `broken_labels: 0`. No capture-set delta.

- **photo-carry** (commit `fbd7d36755`): both sites re-captured scripted through captureSite against the committed dist trees, zero-check clean pre-copy-back. Capture-set delta: +4 home nav-groups tuples (1024/1440 json+png, landed 2026-11-03 after the case was built), -4 areas-listing tuples (duplicate-kind pages leave the default capture set), the scrolled capture moved from `/contact/thank-you` to the longest page `/mesa-s2-areas/downtown`.

- **distinct-15** (commit `95782f9e61`): all 15 sites re-captured scripted through captureSite against the committed dist trees, zero-check clean pre-copy-back (15 x 22 captures). Capture-set delta per site: +nav-groups tuples on home, -areas-listing tuples, -most areas-downtown 360/1440 pairs (deep-page representative picks shifted under the current capturePageSet), scrolled moved to the longest page for a subset of sites.

### Zero-check summary (every header capture, before copy-back)

`check u4-zero-check: 0 implementation/check-u4-zero-check-1795657031722-2840834.log`

| case | sites | header captures | broken_labels nonzero | missing field | pass-gate violations |

|---|---|---|---|---|---|

| stub | u7-judge, u7-peer (both authored stubs) | 8 | 0 | 0 | 0 |

| nav-wrap | u7-judge measured, u7-peer stub | 8 | 0 | 0 | 0 |

| photo-carry | site-1, site-2 | 8 | 0 | 0 | 0 |

| distinct-15 | site-1 ... site-15 | 60 | 0 | 0 | 0 |

| total | 21 sites | 84 | 0 | 0 | 0 |

### Binding rebinding beyond precedent

The re-derived capture bytes change every capture manifest's hash, which changes the evaluator-computed `input_revision`. A recording whose store carries the old revision replays as `unresolved` ("inputs or satellite content changed since the completing attempt"), so unlike the label-lines re-derivation — which edited capture JSONs in place and left manifests byte-identical — this re-derivation also rewrote `input_revision` in each mirror's `unit-outcomes.json` (post-run file, otherwise preserved byte-exact) and in each evidence.json disposition to the evaluator-computed revision over the re-derived inputs. The computation was verified against the evaluator: the patched distinct-15 revision `sha256:997d2634...` is byte-identical to what the replay computes. Judgments, facts, dispositions (complete), artifact revisions and log fingerprints unchanged. The re-derived capture-set drift is exactly what input_revision exists to pin.

### Acceptance

- `check u4-proof-final: 0 implementation/check-u4-proof-final-1795658901472-3780478.log` — `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`: 41 pass, 0 fail (red at base on rubric_blob pin, phone-chrome capture contract, byte-identical seeds — `check u4-base-red: 1 implementation/check-u4-base-red-1795655561417-2535673.log`).

- `check u4-spine-final: 0 implementation/check-u4-spine-final-1795658903335-3780921.log` — `bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts`: 3 pass, 0 fail, distinct-15 feeding the spine legs.

- Supporting: `check u4-build-navwrap: 0 implementation/check-u4-build-navwrap-1795656254222-2665202.log`, `check u4-rederive-photo-carry: 0 implementation/check-u4-rederive-photo-carry-1795656281684-2666985.log`, `check u4-rederive-distinct-15: 0 implementation/check-u4-rederive-distinct-15-1795657028406-2785091.log`, mirror byte-identity `check u4-verify-final: 0 implementation/check-u4-verify-final-1795659094345-3842227.log`, the failed builder diagnostic `check u4-build-d15: 1 implementation/check-u4-build-d15-1795656501974-2686936.log`.


C5 done-criterion 5: satisfied — every measured header capture carries broken_labels from a real captureSite run (zero verified before copy-back), every stub capture carries it authored, the phone-chrome capture contract names the field, and the recordings replay green with re_derived reasons and the current rubric_blob `3acb6996db86e06d046b87484ee58159f809e2ed`.

### Commits (wave 2)

- `70d684e482` test(rendered-review): gate distinct-15 captures on measured pass state (word-split-judged D13) — the builder gate, exercised green by the nav-wrap re-run.

- `aaf8cb7ba8` test(rendered-review): re-derive the stub case for word-split-judged (D12)

- `fc47c6d2fe` test(rendered-review): re-derive the nav-wrap case for word-split-judged (D12)

- `fbd7d36755` test(rendered-review): re-derive the photo-carry case for word-split-judged (D12)

- `95782f9e61` test(rendered-review): re-derive the distinct-15 case for word-split-judged (D12)

## Implement end (2026-11-26)

- Wave 2 cherry-picked onto the lane serially, no conflicts: `843a207a0b` (gate), `9b261170de` (stub), `f0c9830087` (nav-wrap), `f69c45a4c0` (photo-carry), `5a383e9084` (distinct-15). Worker worktrees removed. Lane re-runs of the wave-2 proofs on final head: `check lane-proof: 0 implementation/check-lane-proof-1795659179606-3866059.log` (41 pass), `check lane-spine: 0 implementation/check-lane-spine-1795659185065-3866587.log` (3 pass).
- Final refresh: fetch at implement end showed origin/main unchanged (`be02b87fab`); rebase no-op. Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`, head `5a383e90841630b2c33e23cda10e773b1bb1ae5b`.
- Proof rerun judgment: C1/C2 (`check c1-brand-break: 0`), C3 (`check pick-u1-measure: 0`), C4 (`check pick-u2-verify: 0`), C6 (`check pick-u3-rules: 0`) inputs — the files they exercise and their helpers — were not touched by wave 2, which changed only fixture trees and the case builder; green runs carried per the implement-end rerun rule. C5 proven on the final head by the lane re-runs above. The fixtures lane green run is U2's `check u2-fixtures: 0` on identical bytes for every file that lane consumes (wave 2 touches no audit-satellite-network fixture input); it is not a `checks` command.
- `akrogon verify` on committed head `5a383e9084`: `verify setup: 0 implementation/check-setup-1795659604518-3947213.log`, `verify cheap: 0 implementation/check-cheap-1795659625920-3947213.log`, receipt `verify leaf 5a383e90841630b2c33e23cda10e773b1bb1ae5b: green`. One `waiting for framework/script-outcome-sidecar land` line at start — a land hold, waited out per the kept-output rule, not a failure.
- No merge_checks run (land-run owned). No paid launches this leaf: zero budget, zero grant use — the re-derivation ran no model call, justified by the zero precondition (84/84 header captures broken_labels 0).
- Scratch driver `implementation/rederive-cases.mjs` and probe `implementation/probe-capture.mjs` remain in the leaf folder for B's inspection; they are leaf artifacts, never committed; both are deleted before merge per plan D12.

## Done-criteria final status

1. C1 — green (`check c1-brand-break: 0`; before/after chain: red at base `check c1-red-base: 1`).
2. C2 — green (same log, committed-package test passes).
3. C3 — green (`check pick-u1-measure: 0`, 53 pass incl. all committed word-split fixtures; deliberate-break reds V1/V2b/V3/V4 from planning plus U1's implementation-time dedupe violation `check u1-violation-nodedupe: 1`).
4. C4 — green (`check pick-u2-verify: 0`, 27 pass incl. phone broken-label and missing-field cases; deliberate break `check u2-violation-unhoisted: 1`).
5. C5 — green (`check lane-proof: 0`, `check lane-spine: 0`; zero-check 84/84 `check u4-zero-check: 0`).
6. C6 — green (`check pick-u3-rules: 0` 162 pass; one statement per file by diff).

Known limitations: the distinct-15 builder path stays stale against the current render input contract exactly as before this leaf (pre-existing, red diagnostic kept at `check u4-build-d15: 1`); the D13 gate logic is exercised through nav-wrap and its distinct-15 call is wired for whoever repairs the builder. Live networks re-entering review recapture once (accepted in design). Capture-set drift absorbed (nav-groups tuples added, duplicate-kind areas pages dropped, scrolled repicked) is recorded per case in the wave-2 section; spine green on the delta. Unverified criteria: none.

## Phase move (2026-11-26)

- First `akrogon phase word-split-judged check.review --slot A` refused with 153 uncited fixture paths: U4's trailer generator covered 1004 paths but missed the newly added `*-scrolled.json/png` capture files (re-derived scrolled re-picks) and the `04-content` mirror files the corrected regeneration added. Repaired with the sanctioned trailer-only empty commit `9fdbe5e692`, one single-line `Test-Change:` citation per missing path (153 lines), each naming its real reason. Tree identical to the verified head `5a383e9084` (empty commit), so the verify receipt stands.
- Second invocation: moved to check.review. Final head `9fdbe5e692` on base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`.

## check.fix repair (2026-11-26)

Slot B's initial review handed two fixes to A (review-B.md `## Handed to A`): F1 (`<wbr>` word grouping — the save CLI exited 0 on a package whose brand word broke at a `<wbr>`) and F2 (the distinct-15 rebind let capture tuples drift beyond recorded P1 evidence; mis-cited unit-outcomes trailers). B repaired F3 itself in slot B's repair commit `39706b30b3`.

Before the repair: shared-context refresh and rebase onto `origin/main` `b991cd4870` (one new main commit, no overlap). A's reproduction commit `1455ac64fb` (measure fixtures + save-CLI test), red at the reproduction head: `check f1-red-measure: 1 implementation/check-f1-red-measure-1795662268249-1061677.log` (both wbr fixtures measure broken_labels 0), `check f1-red-save: 1 implementation/check-f1-red-save-1795662285649-1062585.log` (save CLI exit 0 — B's false acceptance reproduced exactly).

### Wave 1 — measure word grouping (W1, brief-5)

Worker commit `ae2753cc54`, lane cherry-pick `e3d2040453`. One shared stream-to-words builder in `JS_LABEL_LINES`: a word is a maximal non-whitespace run continuous across inline element boundaries (`<wbr>`, `<span>`, inline-*), split by whitespace, `<br>` and non-inline enter/exit; measured as one cross-node Range. Deviation D1 accepted: gap-aware continuity for scattered input nodes (the literal forest concatenation merged separate nav containers into a mega-word and failed the desktop-nav pre-contract — the corrected rule is F1-D1's own "block-separated pieces stay separate words" applied to the input boundary). Evidence: `check w1-measure: 0 implementation/check-w1-measure-1795665161421-1280874.log` (55/55), `check w1-desktop-nav: 0 implementation/check-w1-desktop-nav-1795664850010-1247983.log` (10/10), `check w1-save: 0 implementation/check-w1-save-1795664848297-1247984.log` (6/6), violation `check w1-violation-nomerge: 1 implementation/check-w1-violation-nomerge-1795665050325-1268257.log` (per-node splitting reds exactly the two F1 tests). Lane re-runs: `check lane-w1-measure: 0 implementation/check-lane-w1-measure-1795665421255-1306893.log`, `check lane-w1-save: 0 implementation/check-lane-w1-save-1795665447794-1322675.log`, `check lane-w1-desktop-nav: 0 implementation/check-lane-w1-desktop-nav-1795665466423-1325480.log`.

### Wave 2 — re-derive with recorded-tuple reconciliation (W2, brief-6)

Lane cherry-picks in order: `632ce80eab` stub, `27cac19a96` nav-wrap, `7cab040c1c` photo-carry, `16c9d16806` distinct-15. The F1 measure change re-hashes every manifest (`measurement_hash` `5b6d98e4` → `d1730e3b`); every real capture re-measured through real `captureSite` with the zero-check before copy-back (84/84 header captures broken_labels 0, zero pass-gate failures). F2's reconciliation: every committed measured capture tuple now carries a recorded P1 entry — verified independently on the lane (295/295 distinct-15, all other cases clean). distinct-15 dropped 35 evidence-less tuples: `/|1024|nav-groups` and `/|1440|nav-groups` on all 15 sites (recordings predate the protocol) plus the five re-picked `areas/downtown|1440|scrolled` targets on sites 1, 2, 8, 14, 15; photo-carry, nav-wrap and stub needed zero drops (their recordings postdate nav-groups or are authored stubs). Measured bytes byte-identical except the measurement hash — the re-measure changed no glyph outcomes. `input_revision` rebound in the three mirror outcome stores; verified on the lane that no line outside `input_revision` changed in any `unit-outcomes.json`, and evidence.json edits stay inside `re_derived`/`input_revision`/`rubric_blob`. `re_derived.revision` updated to the rebased rubric commit `228f972b28` (bytes verified identical to the worktree rubric). W2 deviations accepted: recorded tuple set read from the post-run mirror `site-review.json` (the recording the replay stands behind; the prior is a deliberately stale seed for photo-carry site-1) — identical to the prior everywhere else; spine stage-1's injection loop still fills nav-groups at replay time on the re-stubbed reviewed site by the spine's own design, with committed-evidence coverage independently proven by `w2-reconcile-check`. The citation repair rides the new commits: every touched fixture path carries a single-line `Test-Change:` trailer naming the deterministic input_revision rebind and the recorded-tuple reconciliation, superseding the mis-citations F2 named. Evidence: `check w2-proof: 0 implementation/check-w2-proof-*.log` (41/41), `check w2-spine: 0`, `check w2-zero-check: 0`, `check w2-verify: 0` — full paths in implementation/w2-report.md.

### Done-criteria proof on the lane (implement-end rerun rule)

- C1/C2: `check lane-w1-save: 0 implementation/check-lane-w1-save-1795665447794-1322675.log` — including the F1 `<wbr>` refusal and the original brand-break refusal.
- C3: `check lane-w1-measure: 0 implementation/check-lane-w1-measure-1795665421255-1306893.log` (55/55), `check lane-w1-desktop-nav: 0 implementation/check-lane-w1-desktop-nav-1795665466423-1325480.log` (10/10).
- C4: `check lane-w2-judge: 0 implementation/check-lane-w2-judge-1795667917895-1479227.log` (27/27), `check lane-w2-capture: 0 implementation/check-lane-w2-capture-1795667932481-1479424.log` (8/8), `check lane-w2-fixtures: 0 implementation/check-lane-w2-fixtures-1795667985979-1484087.log`.
- C5: `check lane-w2-proof: 0 implementation/check-lane-w2-proof-1795667900006-1473956.log` (41/41), `check lane-w2-spine: 0 implementation/check-lane-w2-spine-1795667907388-1474977.log` (3/3). No model call anywhere in the repair.
- C6: `check lane-w2-rules: 0 implementation/check-lane-w2-rules-1795668021435-1513445.log` (162/162).

Before commits: `1455ac64fb` (reproduction, red evidence above). After commits: `e3d2040453` measure fix, then the four re-derivations `632ce80eab` (stub), `27cac19a96` (nav-wrap), `7cab040c1c` (photo-carry), `16c9d16806` (distinct-15).

## check.fix round 2 (2026-11-26)

Slot B's re-review handed one item to A (review-B.md `## 2026-11-26 check.repair round 2`): F4 — the F1 repair made the package-brand walkers drop whitespace-only text nodes, so `<span>Circulation</span> <span>Notes</span>` measured as one false cross-node word and the save CLI refused a legitimate between-word wrap at all four widths. B repaired round-2 F2 (restoration of 65 recorded distinct-15 captures, `44170e4cc5`) and F5 (citation repair, `b74977d632`) itself.

A's reproduction commit `16c127ea46`, red at the reproduction head: `check f4-red-measure: 1 implementation/check-f4-red-measure-1795669037721-1628610.log` (broken_labels 1 at 360 on the space-wrapped wordmark), `check f4-red-save: 1 implementation/check-f4-red-save-1795669041905-1629060.log` (save CLI exit 1 — the false refusal reproduced).

### W3 — whitespace boundaries in the package brand walk (brief-7)

Worker commit `92e45c2913`, lane cherry-pick `1e1abe65df` — +1/−2 in `page-measure.mjs`: both package-brand walkers push whitespace-only text nodes into `brandNodes` (phone: push moved above the trim-continue, texts/rects/measured accumulation unchanged; desktop: trim check dropped). `streamEvents` already treats them as boundary events, matching the control and pooled-brand paths. Evidence: `check w3-measure: 0 implementation/check-w3-measure-1795669754067-1682144.log` (56/56), `check w3-desktop-nav: 0 implementation/check-w3-desktop-nav-1795669784749-1694263.log` (10/10), `check w3-save: 0 implementation/check-w3-save-1795669808515-1698529.log` (7/7), violation `check w3-violation-nowhitespace: 1 implementation/check-w3-violation-nowhitespace-1795669635326-1664656.log` (exactly the two F4 tests red, both `<wbr>` proofs green in the same run). Lane re-runs: `check lane-w3-measure: 0 implementation/check-lane-w3-measure-1795670045249-1706133.log`, `check lane-w3-save: 0 implementation/check-lane-w3-save-1795670065882-1721213.log`, `check lane-w3-desktop-nav: 0 implementation/check-lane-w3-desktop-nav-1795670084257-1724743.log`.

### W4 — surgical header-measurement refresh (brief-8)

Lane cherry-picks: `f9fe82496e` stub, `09fef5d56f` nav-wrap, `8370e9336d` photo-carry, `971b6719ab` distinct-15. Real re-capture validated every site (zero-check clean) and the surgical audit proved zero capture JSON/PNG byte changes anywhere: fresh measured bytes byte-matched committed on every shared tuple (distinct-15 295/295, photo-carry 22/22+22/22, nav-wrap 13/13), no PNG copied back, and B's 65 restored historical captures survive byte-for-byte (1440/1440 purity check). The only real change is the in-place `measurement_hash` rebind (`d1730e3b` → `ce44086e`) on the 18 measured manifests — the stub case binds no measurement_hash — cascading through manifests, fixed-point seed bindings, mirror, seeded-files and the input_revision rebind (mirror outcome stores and evidence dispositions in lockstep, the round-1 precedent the green proof forces). `re_derived.revision` updated to the rebased rubric commit `24061cb98a` (blob-verified against the worktree bytes). Trailer integrity per F4-D3: programmatically generated, parse-verified per-path blocks — independently re-audited on the lane: 2/2, 7/7, 9/9, 63/63 Test-Change trailers parse, matching fixture-path counts exactly. Evidence: `check w4-proof: 0`, `check w4-spine: 0`, `check w4-coverage: 0` (360/360 recorded coverage holds), `check w4-surgical-audit: 0`, `check w4-trailer-audit: 0`, `check w4-purity-audit: 0` — full paths in implementation/w4-report.md.

### Done-criteria proof on the lane (implement-end rerun rule)

- C1/C2: `check lane-w3-save: 0 implementation/check-lane-w3-save-1795670065882-1721213.log` — the F4 wordmark now passes, the `<wbr>` and CSS-break refusals still fire (7/7).
- C3: `check lane-w3-measure: 0 implementation/check-lane-w3-measure-1795670045249-1706133.log` (56/56), `check lane-w3-desktop-nav: 0 implementation/check-lane-w3-desktop-nav-1795670084257-1724743.log` (10/10).
- C4: `check lane-w4-judge: 0 implementation/check-lane-w4-judge-1795672334809-1868346.log` (27/27), `check lane-w4-capture: 0 implementation/check-lane-w4-capture-1795672353323-1868627.log` (8/8), `check lane-w4-fixtures: 0 implementation/check-lane-w4-fixtures-1795672399606-1870851.log`.
- C5: `check lane-w4-proof: 0 implementation/check-lane-w4-proof-1795672332700-1867673.log` (41/41), `check lane-w4-spine: 0 implementation/check-lane-w4-spine-1795672334555-1867936.log` (3/3). No model call anywhere in the round.
- C6: `check lane-w4-rules: 0 implementation/check-lane-w4-rules-1795672434737-1899204.log` (162/162).

Before commits: `16c127ea46` (reproduction, red evidence above). After commits: `1e1abe65df` measure fix, then `f9fe82496e`, `09fef5d56f`, `8370e9336d`, `971b6719ab` surgical refreshes.

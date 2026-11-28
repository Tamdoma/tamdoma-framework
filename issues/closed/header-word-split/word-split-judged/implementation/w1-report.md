# W1 report — check.fix repair of leaf word-split-judged (F1: word grouping across text nodes)

Worker: W1, worktree branch `word-split-judged-w1`, base `1455ac64fb`.

## Commit

`ae2753cc54040e3f73d6ebb596a9eb27390993ad` — `fix(word-split-judged): group words across text nodes in the label measure`

Diff: exactly one file, `.claude/skills/_shared/libraries/page-measure.mjs` (+111/-51). No test files, no fixtures, no `.d.mts` change (no signature changed — the word builder is internal to the `JS_LABEL_LINES` browser-evaluated string).

## What was implemented

Inside `JS_LABEL_LINES`, one shared stream-to-words builder per F1-D1/F1-D2:

- `streamEvents(roots, includeText)`: a recursive document-order walk producing text-node and boundary events. Whitespace-only text nodes are stream whitespace (a boundary), never skipped tokens. Entering or leaving a `<br>` or any element whose computed display does not start with `inline` is a hard boundary exactly equal to whitespace; `inline`/`inline-*` elements (including `<wbr>`) are continuous and contribute nothing. Display values are cached per element in a per-evaluation `Map` (`displayCache`).
- `wordsOfEvents(events)`: splits the stream on whitespace characters and boundary events; a word is a maximal run of non-whitespace characters recorded as (firstNode, firstOffset, lastNode, lastOffset) plus its string.
- `measureWord(range, w)`: one cross-node `Range` (`setStart(firstNode, firstOff)` / `setEnd(lastNode, lastOff)`), zero-area rects filtered as before.
- `labelLines(el)` (controls) feeds the walk with the unchanged visibility filter (`includeControlText`: visible parent under checkVisibilityCSS, box wider/taller than 1px, script/style/template/noscript excluded; whitespace-only nodes stay stream whitespace as before). `rects` accumulation, `lineCount` and the `label_lines` shape are unchanged; `text` is the words joined by single spaces, still passed through the same soft-hyphen strip and whitespace normalization.
- `wordRectsOfNodes(nodes)` (brand) feeds the same construction with the brand filter (script/style/template/noscript excluded) over a recursive flatten of the given nodes.
- `wordsBroken`, `brokenCount`, `controlElements`, `controlIsBrandHost`, `flattenTextNodes` and both phone/desktop expressions are unchanged.

### Gap-aware continuity (the one design point beyond the brief's letter)

`gapContinuous(a, b)` decides whether two consecutive top-level input nodes merge: it scans the real document between them inside their nearest common ancestor and reports continuous only when the gap carries nothing but whitespace text and inline element structure. A hard boundary in the gap — any non-inline element entered or exited, any non-whitespace filtered text — inserts a boundary event between the roots.

Why this is required: the brand callers hand the builder inputs in two shapes. Pooled inputs are the contiguous child nodes of one anchor, so the recursive flatten reproduces the true stream (`Circulatio` + `<wbr>` + `n Notes` merge as the spec demands). Package inputs are text nodes scattered across the header by an upstream TreeWalker — on the frozen package render they are the separate nav links/summaries — with real `</a></li><li><details><summary>` structure between them that the forest walk cannot see. Concatenating them literally (the brief's unqualified reading) fakes adjacency and merged every nav label into one mega-word whose cross-node Range picked up intervening hidden panel boxes: the pre-existing desktop-nav test `a one-row nav_links bar measures inline clean` went red with `broken_labels: 1` (first iteration, evidence below). This is precisely what F1-D1 forbids: "block-separated pieces stay separate words." The gap scan is the faithful implementation of "no hard boundary inside it" for inputs that are not a contiguous sibling run. It adds no boundary the spec would omit inside any single subtree, and it preserves the required `<wbr>` merge for both the pooled fixture (siblings under one anchor) and the save test's package fixture (two text nodes separated only by a `<wbr>` inside one span).

## Verification (all through akrogon run-check)

| check | result | log |
|---|---|---|
| w1-measure | `check w1-measure: 0` | implementation/check-w1-measure-1795665161421-1280874.log (55 pass, 0 fail — final post-restore run; identical green also at implementation/check-w1-measure-1795664931314-1247982.log) |
| w1-desktop-nav | `check w1-desktop-nav: 0` | implementation/check-w1-desktop-nav-1795664850010-1247983.log (10 pass, 0 fail) |
| w1-save | `check w1-save: 0` | implementation/check-w1-save-1795664848297-1247984.log (6 pass, 0 fail) |
| w1-violation-nomerge | `check w1-violation-nomerge: 1` | implementation/check-w1-violation-nomerge-1795665050325-1268257.log (53 pass, 2 fail) |

The two previously red F1 reproduction tests are green in the final measure log:

- `word-split-judged check.repair F1: a brand word split at a <wbr> counts at 360 and 390` (pass)
- `word-split-judged check.repair F1: a shown control split at a <wbr> counts on the desktop measure` (pass)

and the save suite's `a brand word broken at a <wbr> at 360 with no overflow and no clip is refused naming broken_labels` passes in the w1-save log (the unstubbed save CLI exits 1 naming broken_labels, with no overflow/clip at 360).

### Violation demonstration

Mutation: one-line change inside `streamEvents` pushing a boundary event after every non-whitespace text node (`{ events.push({ textNode: node }); events.push({ boundary: true }); }`), reverting word splitting to per-node. Result: exactly the two F1 measure tests failed (`a brand word split at a <wbr> counts at 360 and 390`, `a shown control split at a <wbr> counts on the desktop measure`), all 53 other tests passed — `check w1-violation-nomerge: 1 implementation/check-w1-violation-nomerge-1795665050325-1268257.log`. The mutation was then reverted byte-identically (restored from a pre-mutation copy; verified by the absence of the mutation marker and the green re-run) and the measure suite re-ran green: `check w1-measure: 0 implementation/check-w1-measure-1795665161421-1280874.log`. The committed tree is those exact bytes.

## Deviations from the brief

- D1: `gapContinuous` gap-aware merging across top-level input nodes, described above. Required because the brief's literal recursive flatten concatenates scattered package-brand text nodes and fails the pre-existing desktop-nav suite, which the brief itself requires green. Evidence of the intermediate failure: `check w1-desktop-nav: 1 implementation/check-w1-desktop-nav-1795664016371-1164328.log` (`a one-row nav_links bar measures inline clean` measured `broken_labels: 1`); a live browser probe showed the merged stream words (`"Start hereWater Heater Service"` etc.) spanning hidden panel boxes. After the fix the same test measures `broken_labels: 0` and the suite is green.
- D2: Environment, not implementation: the first w1-measure run failed before any test executed because the fresh worktree had no installed dependencies (`Cannot find package 'js-yaml'`): `check w1-measure: 1 implementation/check-w1-measure-1795663813724-1144588.log`. Fixed with `bun install` in the worktree; all evidence runs above are post-install.
- D3: The three green suites were started in parallel (shell background jobs), each through its own exact `akrogon run-check` invocation from the brief. The desktop-nav and save greens were recorded before the violation mutation; the restore was byte-identical to the bytes they measured (copy of the pre-mutation file), and the measure suite was re-run green after the restore to prove the final state.

No red test survived the implementation; no test file was touched.

# Worker brief 5 — check.fix W1: word grouping across text nodes (F1)

## Context

Leaf `word-split-judged` is in check.fix. Slot B's review (review-B.md F1) found a concrete hole in the leaf's measure: a site-package author can put `<wbr>` inside one word of a header wordmark. With `overflow-wrap: normal` and a constraining width the browser breaks the word exactly at the `<wbr>` — one glyph run per line, no overflow, no clip — but the measure reads `broken_labels: 0` because word splitting starts a new word at every text node boundary, so each fragment measures as its own one-line word. B proved the false acceptance end-to-end: the real unstubbed save CLI exited 0 on the staged package (`check b-wbr-geometry: 0 implementation/check-b-wbr-geometry-1795660461367-210940.log`).

A has already written and committed the reproduction tests at `1455ac64fb`:

- `page-measure.test.ts` — `phone-brand-wbr.html` and `control-wbr.html` fixtures plus two tests named `word-split-judged check.repair F1: ...`. Both are red now (`check f1-red-measure: 1 implementation/check-f1-red-measure-1795662268249-1061677.log`).
- `check-site-design-header-fit.test.ts` — `stageBrandWbr` plus the test `a brand word broken at a <wbr> at 360 with no overflow and no clip is refused naming broken_labels`, red now (`check f1-red-save: 1 implementation/check-f1-red-save-1795662285649-1062585.log`).

You write and edit NO tests, NO fixtures, NO test files. Your lane is product source only.

## Owns

- `.claude/skills/_shared/libraries/page-measure.mjs` — the `JS_LABEL_LINES` block only.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — only if a signature actually changes (none is expected).

## The repair (plan notes F1-D1, F1-D2 — read them)

Define word semantics once and implement them in one shared builder inside `JS_LABEL_LINES`:

1. **A word is a maximal run of non-whitespace characters with no hard boundary inside it.** Concatenation across adjacent text nodes is continuous across inline element boundaries (`<wbr>`, `<span>`, `<b>`, `<a>` — any element whose computed display is `inline` or `inline-*`). Entering or leaving a `<br>` or any non-inline element is a hard boundary, exactly equal to whitespace. `<wbr>` contributes no characters; it only creates the visual split the merged word then measures.
2. **One builder serves both callers.** `labelLines(el)` (controls; keeps its visibility filtering — visible parent under checkVisibilityCSS, box wider/taller than 1px, script/style/template/noscript excluded) and `wordRectsOfNodes` (brand; recursive flatten over the given nodes, script/style/template/noscript excluded) both feed the same stream-to-words construction. Build words as sequences of (node, offset) character positions, split the stream on whitespace characters and hard boundaries, and measure each word with cross-node `Range` client rects (`range.setStart(firstNode, off); range.setEnd(lastNode, end)`), filtering zero-area rects as today.
3. Whitespace-only text nodes are stream whitespace, not skipped tokens. A whitespace character is a word boundary and never part of a word.
4. `text` accumulation in `labelLines` keeps its current shape (words separated by spaces, normalized) — the line-count and fragment logic (`rects` accumulation, `lineCount`) do not change.
5. `wordsBroken`, `brokenCount`, `controlElements`, `controlIsBrandHost`, `flattenTextNodes` do not change in behavior. The phone and desktop expressions do not change.
6. Preserve every behavior the existing suite pins: `shapes.html` soft-hyphen CTA counts 1; `nested-broken.html` counts 1; the between-word wrap, hidden panel link, and logo-only fixtures read 0; the package-brand fixture counts 1 on both measures. The full file has 55 tests after A's additions — all must pass.

Implementation shape guidance: a recursive document-order walk producing events is the natural fit — the current TreeWalker cannot see element exits, and exits of non-inline elements are hard boundaries. Classify display with `getComputedStyle` and cache it per element (the walk is per-control; cost is bounded). Treat any display value starting with `inline` as continuous; treat everything else (including `none`, `contents`, list-item, table-*) as a hard boundary; `<br>` is always a hard boundary and `<wbr>` contributes nothing beyond being inline.

## Violation demonstration (required)

Before finishing, demonstrate at least one violation run: with the boundary-aware merging disabled (e.g. revert word splitting to per-node), the two F1 measure tests go red again while the pre-existing tests stay green. Record it as `check w1-violation-nomerge: 1 implementation/check-w1-violation-nomerge-....log`. Do not leave the mutation in — restore, re-run green.

## Commands (record every one through akrogon run-check)

```
akrogon run-check --name w1-measure --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts
akrogon run-check --name w1-desktop-nav --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts
akrogon run-check --name w1-save --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts
```

All three must be green (exit 0). The measure suite includes the two red F1 tests; the save suite includes the red F1 save test.

## Commits

One commit, message scoped `fix(word-split-judged): ...`, the body explaining the word semantics in two or three sentences. No test files in your diff — if a red test survives your implementation, that is a mismatch: stop and report, do not patch the test.

## Report back

- Commit hash, the three green log lines with their `check <name>: 0` paths, the violation log line.
- Any deviation from this brief with the evidence for it.

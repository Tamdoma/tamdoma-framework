# Worker brief 7 — check.fix round 2 W3: whitespace boundaries in the package brand walk (F4)

## Context

Leaf `word-split-judged`, check.fix round 2. Slot B's re-review (review-B.md, `## 2026-11-26 check.review after check.fix`, section F4) found a regression from the F1 repair: the package-brand walkers in both measure expressions drop whitespace-only text nodes (`n.textContent.trim() === ''` → `continue`, never pushed to `brandNodes`). `streamEvents` therefore never sees the space in `<span>Circulation</span> <span>Notes</span>`, and `gapContinuous` measures one false cross-node word through a real, rendered space. A wordmark wrapping at that space — the between-word wrap the rule explicitly allows — is refused: the save CLI exits 1 for `broken_labels` at all four widths while no glyph box crosses anything (`check b-recheck-inline-space: 0 implementation/check-b-recheck-inline-space-1795668376935-1583959.log`).

A has committed the reproduction tests at `16c127ea46`, red now:

- `page-measure.test.ts` — `pkg-brand-inline-space.html` fixture + test `word-split-judged check.fix F4: a literal space between spans stays a word boundary in the package brand` (red: phone reports 1, expected 0 — `check f4-red-measure: 1 implementation/check-f4-red-measure-1795669037721-1628610.log`).
- `check-site-design-header-fit.test.ts` — `stageBrandInlineSpace` + test `a brand wordmark wrapped at a literal space between spans passes the save check` (red: exit 1 — `check f4-red-save: 1 implementation/check-f4-red-save-1795669041905-1629060.log`).

You write and edit NO tests, NO fixtures. Your lane is product source only.

## Owns

- `.claude/skills/_shared/libraries/page-measure.mjs` only. `.d.mts` only if a signature truly changes (none is expected).

## The repair (plan notes F4-D1 — read them)

In **both** package-brand walkers (the phone expression's `else` branch walker and the desktop `EXPR_HEADER_FIT` non-pooled walker):

1. Push whitespace-only text nodes into `brandNodes` instead of skipping them — move the push before the trim check, or drop the trim check from the brandNodes condition. They participate in word grouping as boundary events, which is exactly how the control path (`streamEvents` pushes `{ boundary: true }` for whitespace-only nodes regardless of `includeText`) and the pooled-brand roots (the anchor's childNodes filter never excluded them) already treat whitespace. The walker loop reaches these nodes; they were only excluded from the pushed set.
2. Everything else keeps its current behavior byte-for-byte: whitespace-only nodes stay out of `texts`/`brand_text`, out of the clip-measurement `rects`/`measured` accumulation (phone path), and the menu/script/style/visibility skips are unchanged. In the phone path that means: push to `brandNodes` first, then keep the existing trim-continue for the texts/rects/measured accumulation.
3. The `<wbr>` merge must not regress: `phone-brand-wbr.html` counts 1, `control-wbr.html` counts 1, the F1 save test still refuses. `<wbr>` carries no text node — nothing about its continuity changes. `nested-broken.html` counts 1, the between-word wrap / hidden panel / logo-only fixtures read 0, `shapes.html` soft hyphen counts 1.
4. Do NOT change `gapContinuous`, `streamEvents`, `wordsOfEvents` or any other shared machinery unless you find a concrete case the roots-based fix misses; if you do, that is a deviation — report it with evidence rather than expanding scope.

## Violation demonstration (required)

Demonstrate one violation run: with the whitespace-boundary inclusion reverted (or the trim-skip restored), exactly the two F4 tests go red while the rest stay green. Record as `check w3-violation-nowhitespace: 1 implementation/check-w3-violation-nowhitespace-....log`, restore byte-identically, re-run green.

## Commands (record every one through akrogon run-check)

```
akrogon run-check --name w3-measure --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts
akrogon run-check --name w3-desktop-nav --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts
akrogon run-check --name w3-save --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts
```

All three green (exit 0).

## Commits

One commit, `fix(word-split-judged): ...`, body explaining the boundary semantics in two or three sentences. No test files in your diff — a surviving red test is a mismatch: stop and report.

## Report back

- Commit hash, the three green check lines, the violation line, deviations with evidence.
- Write full evidence to `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/implementation/w3-report.md`.

# W3 report — check.fix round 2 repair of leaf word-split-judged (F4: whitespace boundaries in the package brand walk)

Worker: W3, worktree branch `word-split-judged-w3`, base `16c127ea46` (A's F4 reproduction tests, red).

## Commit

`92e45c2913f9e8d0fc2efb9bf293e00e54f9a336` — `fix(word-split-judged): whitespace-only text nodes join the package brand walk as word boundaries`

Diff: exactly one file, `.claude/skills/_shared/libraries/page-measure.mjs` (+1/-2). No test files, no fixtures, no `.d.mts` change (no signature changed — both walkers are internal to the browser-evaluated expression strings).

## What was implemented

F4-D1 exactly, in both package-brand walkers:

1. **Phone expression (`EXPR_PHONE_HEADER`, the `else` package-brand walker):** `brandNodes.push(n)` moved above the `trim() === ''` continue. Whitespace-only text nodes now enter `brandNodes`; everything behind the continue — `texts`/`brand_text` accumulation, `range.selectNodeContents`, the `rects` clip-measurement accumulation, the `measured` ancestor set — is unchanged and still excludes them. The menu/script/style/visibility skips are untouched, ordered ahead of the push exactly as before.
2. **Desktop expression (`EXPR_HEADER_FIT`, the non-pooled walker):** the `trim() === ''` continue dropped; the walker's only accumulation is `brandNodes.push(n)`, so whitespace-only nodes join the set and nothing else changes. Menu/visibility/script-style skips unchanged.

Why this is the whole repair: `streamEvents` already pushes a `{ boundary: true }` event for whitespace-only text nodes regardless of `includeText`, and the pooled-brand roots never excluded them. The defect was only that the two package-brand walkers filtered these nodes out of the input set, so `streamEvents` never saw the space in `<span>Circulation</span> <span>Notes</span>` and `gapContinuous` measured one false cross-node word through a real, rendered space. With the nodes in the set, the space is a boundary event, `wordsOfEvents` produces two words, and the wrap at the space — the between-word wrap the rule allows — measures clean.

The `<wbr>` merge is structurally untouched: `<wbr>` is an element node carrying no text, so no text-node set membership affects its continuity, and `gapContinuous` still scans it as inline. Confirmed green below.

No change to `gapContinuous`, `streamEvents`, `wordsOfEvents` or any other shared machinery — the roots-based fix misses nothing on any committed test.

## Verification (all through akrogon run-check, run once each, foreground)

| check | result | log | tests |
|---|---|---|---|
| w3-measure | `check w3-measure: 0` | implementation/check-w3-measure-1795669754067-1682144.log | 56 pass, 0 fail |
| w3-desktop-nav | `check w3-desktop-nav: 0` | implementation/check-w3-desktop-nav-1795669784749-1694263.log | 10 pass, 0 fail |
| w3-save | `check w3-save: 0` | implementation/check-w3-save-1795669808515-1698529.log | 7 pass, 0 fail |
| w3-violation-nowhitespace | `check w3-violation-nowhitespace: 1` | implementation/check-w3-violation-nowhitespace-1795669635326-1664656.log | 61 pass, 2 fail |

Exact commands, run from the worktree root:

```
akrogon run-check --name w3-measure --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts
akrogon run-check --name w3-desktop-nav --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts
akrogon run-check --name w3-save --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts
```

### The two F4 tests, green on the committed bytes

- `word-split-judged check.fix F4: a literal space between spans stays a word boundary in the package brand` — pass (w3-measure log).
- `a brand wordmark wrapped at a literal space between spans passes the save check` — pass (w3-save log; unstubbed save CLI exits 0 with empty stdout).

### Regression guard, green on the committed bytes

- `phone-brand-wbr`/`control-wbr` counts: `a brand word split at a <wbr> counts at 360 and 390` pass, `a shown control split at a <wbr> counts on the desktop measure` pass (w3-measure log).
- F1 save refusal: `a brand word broken at a <wbr> at 360 with no overflow and no clip is refused naming broken_labels` pass, plus `a brand word broken mid-word at 360` pass (w3-save log).
- `nested-broken` mid-word split inside a nested span counts 1: `criterion 5: broken_labels counts a mid-word split inside a nested span` pass (w3-measure log).
- Between-word wrap / hidden panel / logo-only / shapes soft-hyphen expectations: all pass inside the 56/0, 10/0, 7/0 greens (no test in any of the three files failed).

## Violation demonstration

Sequence: the repair was applied first and copied aside (`/tmp/w3-page-measure-fixed.mjs`, sha256 `4b663e6b360cc9c0c9d2ddb14c65fc76c7740616e3f787c1a9aa9d71327ec19a`); the file was then reverted byte-identically to the HEAD state with `git checkout HEAD --` (sha256 `c6d41d624e94a2b075e394a703f7a7f1156218adce25f4a694300ab79690ea11` — the trim-skip state, equivalent to reverting the inclusion), and one run executed over both affected files:

```
akrogon run-check --name w3-violation-nowhitespace --leaf <leaf> -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts
```

Result, exactly as required: exit 1, **61 pass, 2 fail**, and the only two failures are the two F4 tests —

- `(fail) label-lines header measure > word-split-judged check.fix F4: a literal space between spans stays a word boundary in the package brand` (phone `broken_labels` expected 0, received 1 — the false cross-node word through the space)
- `(fail) check-site-design header fit measure > a brand wordmark wrapped at a literal space between spans passes the save check` (save CLI exit expected 0, received 1 — refused at all widths)

— while every other test in both files stayed green, including both `<wbr>` merge proofs (`a brand word split at a <wbr> counts at 360 and 390` pass, the save-side `<wbr>` refusal pass): the trim-skip state breaks the space boundary and nothing else. One invocation was used because the two F4 tests live in two different files and the brief requires the rest-green proof in the same run.

Restore: the fixed copy was copied back and verified byte-identical (`cmp` clean, sha256 `4b663e6b…` on disk) **before** the three green checks ran, so all three greens and the commit measure the exact final bytes. Worktree clean after commit (`git status --short` empty).

## Deviations

None. No test file or fixture touched, no shared-machinery change, no extra helpers, no scope beyond the two walkers. The violation command runs two files in one `bun test` invocation (positional file filters, same mechanism the plan's own verification section uses) rather than one of the three brief commands verbatim; this is the violation run, which the brief does not give a verbatim command for, and the two-file form is what the "rest stay green" clause requires.

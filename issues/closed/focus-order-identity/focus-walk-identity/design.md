# Design: focus-walk-identity

## Binding decisions, verbatim

From [focus-walk-identity](issues/chart/focus-order-identity/forks/focus-walk-identity.md) Taken:

A's pick under autopilot, 2026-10-21: 1a 2a 3a.

- Q1 (a): `measureFocusOrder` keeps visited elements in a fresh `WeakSet` held on `window` under the namespaced `Symbol.for('tamdoma.pageMeasure.focusWalk')` key. A setup eval installs fresh walk state before the first Tab press and never seeds it with the pre-Tab active element; each per-Tab eval decides the verdict page-side and returns the existing `{tag, id, text}` descriptor built separately from the verdict, and only the descriptor enters `focus_order`; a cleanup eval deletes the key after the loop. Reason: reference equality is element identity, with no DOM, attribute or layout change for later evals. Rejected: (b) element index, position not identity; (c) blepsis node-id op, second repo and no gain. Dissent: none.
- Q2 (a): the 20-Tab-press bound stays and counts presses; any change is off route. Reason: #355 is a false cycle, not budget; a cap field would change the evidence contract in four files. Rejected: (b) raise, no data; (c) cap field, outside destination. Dissent: none.
- Q3 (a): the per-Tab verdict is one of new element (recorded), same element as the previous press (not recorded, walk continues), or an earlier element (walk stops before recording). Reason: a back-to-back repeat is focus that has not left the top-document element, as with cross-origin iframes and shadow hosts (C's probe), so stopping there repeats #355 at host level and produces false P1 fails; a truly stuck element costs only the remaining presses with the same recorded order. Rejected: (b) stop on any repeat. Standing dissent: B holds that a consecutive observation is an already-visited element under the destination wording and would accept 3a only on an explicit destination ruling; A reads "returns to an element already visited" as requiring focus to have left it.
- Body entry: unchanged; the walk still records `document.body` when Chromium focuses it after the last control, as at main. Off route (C would drop it; B keeps it).

Off route (chart): the 20-press bound and any cap field; the `document.body` entry; descent into shadow roots and same-origin frames; `captureMenuOpen`'s 40-press walk.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 and 2 reproduce a proven bug, so they fail on the base and pass after. Criteria 3, 4 and 5 guard the kept bound, the no-trace rule and the return stop, and each is shown by one deliberate break: the bound raised, the cleanup eval removed, the earlier-element stop removed. The real boundary is `measurePage` on a page served by `serveStatic` in real headless Chromium through `launchIsolatedBrowser`, which is the pattern the existing nav-chrome fixture test in `page-measure.test.ts` uses. The product under test is page-measure's own blepsis-driven walk, so its proof drives that product rather than a Playwright browser flow. The standing "Playwright only, trace on" line governs end-to-end flows of a built product and does not apply here. The evidence is the Bun test output, recorded in the implementation report (A,B). Criterion 2's cross-origin iframe needs a second `serveStatic` origin. No new machinery. These tests are not in `checks` or `merge_checks`. The proof command is `bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts`, filtered to the new tests by name. One browser launch is shared across the new cases. No outside call: blepsis `eval` and `press_key` behavior is recorded in readiness `proofs`.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/libraries/page-measure.mjs`: `measureFocusOrder` and the evals it runs. `EXPR_FOCUS_DESC` stays as the descriptor builder or is folded into the per-Tab eval with the same output. The loop keeps `for (i < 20)` press counting, with skipped presses counting toward 20. It still breaks on a `null` descriptor.
- `.claude/skills/_shared/libraries/page-measure.test.ts`: new fixture tests for criteria 1 to 5.

Literal interfaces: the walk key is `Symbol.for('tamdoma.pageMeasure.focusWalk')`. Its value holds a `WeakSet` of recorded elements and the previous press's element. The per-Tab eval returns `{ desc, verdict }` with `verdict` one of `new`, `same`, `return`. `desc` is `null` or `{tag, id, text}` built exactly as `EXPR_FOCUS_DESC` builds it today. The verdict is checked in this order: the previous press's element gives `same`, an element in the set gives `return`, and anything else gives `new`, is added to the set and becomes the previous element. Only `desc` is pushed to `focus_order`.

Consumers of the changed state:

- `measureOnce` runs `EXPR_CONTRAST`, `EXPR_MOTION`, `EXPR_ROOT_ABS`, `EXPR_STRUCTURE`, `EXPR_TEXT_CHARS`, `EXPR_HIDDEN`, the reduced-motion evals, `evidence.beforeScriptOff` and the JS-off reload after the walk. They read DOM, attributes and computed styles, and the cleanup eval removes the only page state the walk adds.
- `review-variants.mjs` copies `measured.focus_order` by name. `page-measure.d.mts` types it `unknown[]`. Both rendered-review subroutines judge it by reach. The entry shape is unchanged, so none of them change.
- `satellite-site-capture.ts` and `finished-site-review/site-capture.ts` default `focus_order: []`. They are unaffected.

Exclusions: blepsis (`/home/ivan/Work/infra/blepsis`) is unchanged. `captureMenuOpen` is unchanged.

Open for the plan: whether the setup and cleanup evals use `evalVoid` or `evalOnPage` returning `null`; how the criterion 2 fixture's outer page references the second origin.

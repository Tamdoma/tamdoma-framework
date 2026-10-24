# Blind notes: focus-walk-identity, Slot B

All evidence inspected or observed on 2026-10-21. No other slot or fork files read.

## Q1. Element identity

1. **Pick:** (a), a fresh page-held `WeakSet` under a namespaced `Symbol.for` key. Check membership and add `document.activeElement` in the same per-Tab eval. Return an internal envelope containing repeat status and the existing descriptor, and append only `{tag, id, text}` to evidence. Object identity survives changes to labels and DOM position. Cost: initialization and cleanup evals plus one small internal response change. Reset before each walk and delete in `finally` before later measurements.
2. **Reject:** (b), the live document index. Inserting, removing, or reordering nodes can give a visited element a new index or a new element a visited index. It also scans the document on every press. (c), a new blepsis `DOM.describeNode` operation, can identify nodes but adds a cross-repository protocol change and remote-object handling for something existing eval already solves. The current label tuple cannot distinguish repeated controls.
3. **Evidence:** **operator**, `issues/chart/focus-order-identity/INTAKE.md`, Scope and Expected behavior: distinct elements must continue and evidence shape stays fixed by this brief. **better-than-training**, `.claude/skills/_shared/libraries/page-measure.mjs`, `EXPR_FOCUS_DESC`, `measureFocusOrder`, `measureOnce`: current tuple stops early, and contrast, motion, structure, text and hidden-state reads follow the walk. **better-than-training**, `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs`, `evalStr`: `Runtime.evaluate` uses `returnByValue` and awaits promises, so return JSON data while retaining the WeakSet in the page. Local headless probe distinguished both same-label links and later controls using that WeakSet without changing body HTML.
4. **Pitfalls/removal:** Do not stamp ids, attributes, or hidden nodes. Those change the document measured afterward. Keep state outside the DOM and delete it on every exit. Do not seed the set with the pre-Tab active element: the existing walk records only post-Tab focus. Longer traversal necessarily changes focus/scroll and can trigger page handlers. The guarantee should be no extra DOM mutation from identity tracking, not identical downstream results to the buggy short walk. Top-document identity still sees iframe/shadow hosts, addressed in Q3.
5. **Unasked question:** Does “without changing later measurements” mean avoiding tracker-created DOM changes? That is achievable. Requiring identical focus-dependent results after a longer walk conflicts with the requested fix.

## Q2. Bound

1. **Pick:** (a), keep 20 Tab presses. This fixes false cycle detection within the existing bound. Cost: pages with more controls still produce bounded evidence.
2. **Reject:** (b), raising the cap, changes coverage and runtime independently of identity. (c), adding a cap field, expands the evidence contract and its consumers without being needed for this destination.
3. **Evidence:** **better-than-training**, `page-measure.mjs`, `measureFocusOrder`, explicitly limits presses to 20. `captureMenuOpen` has its own 40-press reachability loop and does not use this identity key. `review-variants.mjs` forwards `measured.focus_order`, and the rendered-satellite-review and rendered-variant-review documents, Step 2: Judge P1, use it to judge control reachability. `page-measure.d.mts` exposes an array, with no completion field. **operator**, this brief's destination accepts a stated bound.
4. **Pitfalls/removal:** Twenty presses do not establish whole-page coverage. Prove the existing bound with more than 20 focusable elements and assert only the first 20 descriptors. Keep the menu walk out of this change.
5. **Unasked question:** Should reviewers later receive explicit truncation evidence? Useful as separate scope, unnecessary for this repair.

## Q3. Consecutive same element

1. **Pick:** Stop on the second observation of the same object, including consecutive observations. It is already visited. Cost: this remains a top-document focus walk, not a traversal of frame or shadow descendants.
2. **Reject:** Skipping repeated hosts or stationary focus and continuing to the cap contradicts the locked stop rule and makes a genuine focus trap consume the full budget. Descending into frames or shadow roots would introduce another identity and traversal contract.
3. **Evidence:** **operator**, brief destination says stop on an already visited element. **better-than-training**, `EXPR_FOCUS_DESC` reads `document.activeElement`, and blepsis `pressKeyStr` sends keyDown/keyUp without resolving descendant focus. **model-knowledge**, document-level activeElement can report an iframe or shadow host while focus moves internally. This behavior was not separately exercised here.
4. **Pitfalls/removal:** Do not describe host repetition as proof that an inner control repeated. State the top-document limitation. A fixture whose first control prevents Tab's default action proves consecutive repetition stops without appending a duplicate.
5. **Unasked question:** Is descendant focus capture required? Nothing in the destination requires it, so retain the present boundary.

## Proof and calls

Use the existing `page-measure.test.ts` nav-chrome fixture pattern: temporary served HTML, `serveStatic`, managed `launchIsolatedBrowser`, public `measurePage` or `capturePage`, and unconditional cleanup. Add a dedicated fixture with two no-id “Read more” links followed by a button and input. Assert both identical link descriptors are present, later controls appear, and descriptors contain only the three existing fields. Preserve body HTML and the absence of tracker state in a `beforeScriptOff` evidence hook. A DOM-reordering focus handler should also prove that a visited object remains visited despite moving in the document.

Observed locally through the existing page-measure/blepsis operations: current `measurePage` returns only the first link. A separate WeakSet probe observes `a, a, button, input, body, a`; the sixth observation is the first repeated object. In this headless Chromium run, Tab after the last control reports `document.body` with `document.hasFocus() === true`, then the next Tab reaches the first link. Body is currently accepted by `EXPR_FOCUS_DESC`, so do not accidentally assert four total entries or change body handling in this repair. The actual fixed loop should stop before appending the repeated first link.

Executed: `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'nav-chrome ops measure a synthetic fixture page'` passed: 1 test, 17 assertions. This verifies the available fixture and runner, not an implemented fix. The local probe completed and removed its runtime. No implementation files were changed. No live site, outside service, new dependency, or blepsis operation is needed.

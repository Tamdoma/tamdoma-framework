# Blind notes: focus-walk-identity (slot C)

Inspected at framework main `fe67110ec` (2026-10-21): `page-measure.mjs` (`measureFocusOrder`, `EXPR_FOCUS_DESC`, `measureOnce`, `evalOnPage`, `captureMenuOpen`), `page-measure.test.ts`, `page-measure.d.mts`, `review-variants.mjs`, both rendered-review subroutines, the intake, and blepsis `cdp-core.mjs` (`evalStr`, `pressKeyStr`) at `39a9b86a` (2026-10-20). I also ran a local probe on the real page-measure + blepsis + managed-Chromium stack (2026-10-21, temp script, deleted; results quoted below).

## Q1. Element identity for the walk

### 1. Pick: (a) page-held `WeakSet` under a `Symbol.for` key on `window`
Reference equality is element identity, which is exactly what the destination asks for. Two same-label links are two objects and both record. A wrap or cycle back to the same object reads as already seen and stops. It mutates no DOM node, attribute, style or layout, so what later `measureOnce` evals read (contrast leaf text, animations, root-absolute refs, `[data-section]` structure, body text, hidden elements) cannot change. A symbol-keyed slot is also invisible to `Object.keys`, `for…in`, `JSON.stringify` and every DOM query those evals run. `Symbol.for` (the global registry) is required because each Tab step is a separate `Runtime.evaluate` string; a fresh `Symbol()` per eval would never find the previous slot. Cost: one setup eval before the loop (install a fresh state object), a rewritten per-Tab eval returning the desc plus a new/stay/return kind (see Q3), and one cleanup eval after the loop that deletes the slot. No blepsis change, no `.d.mts` change (`focus_order: unknown[]`, entries stay `{tag, id, text}`), no consumer change (`review-variants.mjs` copies the array through).

### 2. Rejected
- (b) Index in `document.getElementsByTagName('*')`: identity becomes position, not the element. Any DOM insertion, removal, move or rerender between presses (focus-opened menus, hydration, lazy content) shifts indexes, so a real return can read as new and run to the cap, and a replacement node at the same index can read as a return and stop early. It fixes the reported static page and is the smallest diff, but it swaps one wrong-identity failure for another, rarer one.
- (c) CDP `backendNodeId` via a new blepsis op: true node identity, but blepsis has no `DOM.describeNode` today and `evalStr` runs `Runtime.evaluate` with `returnByValue: true`, so it cannot hand back an object id to describe. This means a new blepsis op (plus serve dispatch), a new entry in page-measure's `SERVE_OPS`, a raised minimum blepsis version for every consumer, and two-repo release coordination. It buys nothing over reference equality inside one document, and for a top-frame `document.activeElement` it still returns the iframe or shadow host, so Q3 is unchanged.

### 3. Evidence
- operator, brief locks and INTAKE.md destination/expected behaviour, 2026-10-21: continue until focus returns to a visited element or the stated bound; entries stay `{tag, id, text}`.
- practitioner, INTAKE.md (report #355 from `MDConsultingNY/see-beyond-beauty`), 2026-10-21: stop key `tag|id|text` breaks at the second same-label link; the index key was only a local workaround on a static satellite page.
- better-than-training, `.claude/skills/_shared/libraries/page-measure.mjs` at `fe67110ec`, 2026-10-21: `measureFocusOrder` keeps `seen` node-side and only ever receives `{tag, id, text}` from `EXPR_FOCUS_DESC`; `measureOnce` runs all later evals on the same page after the walk, then a JS-off reload.
- better-than-training, `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` at `39a9b86a`, 2026-10-20: `evalStr` is `Runtime.evaluate` with `returnByValue: true`; `pressKeyStr` is CDP `Input.dispatchKeyEvent` keyDown/keyUp; no `describeNode` anywhere.
- practitioner, my local probe, 2026-10-21: current `measurePage` on `Read more / Read more / CTA / Last` returns `focus_order: [{"tag":"a","id":null,"text":"Read more"}]` only.
- model-knowledge, 2026-10-21: `WeakSet` membership is object-reference equality and does not keep removed nodes alive (developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakSet); top-document `activeElement` is retargeted to the host for shadow trees and to the `iframe` element for frames (developer.mozilla.org/en-US/docs/Web/API/Document/activeElement).

### 4. Pitfalls, and what removes each
- Stale slot from the page or an earlier walk on the same tab corrupts `seen`. Removed by installing fresh state in a setup eval at walk start, not lazy creation on first use.
- Later measurements or the caller's `beforeScriptOff` evidence hook observe the slot. Removed by deleting the symbol slot in a cleanup eval after the loop; the JS-off reload in `measureOnce` also clears it. Residual risk before cleanup is nil for the built-in evals, which read only DOM, attributes and computed styles.
- Page scripts use the same `Symbol.for` string. Removed in practice by a namespaced key such as `tamdoma.pageMeasure.focusWalk.v1`; setup overwrites and cleanup deletes only during this short walk.
- Keeping the last element for Q3 holds one strong reference to a possibly detached node. Removed by the same cleanup; the walk is at most 20 presses.
- Page JS between `press_key` and the eval moves focus or replaces the focused node. A replacement node correctly counts as new, and the 20 cap bounds any loop this creates. This two-op race exists in the current code and is not widened.
- A page with a frozen `window` makes the setup assignment fail. Not removable cheaply; the eval error surfaces as a measurement failure (blepsis throws on exception details) instead of silently wrong identity. Accepted, expected to be vanishingly rare on generated review pages.
- Identity fields leak into evidence. Removed by constructing the `{tag, id, text}` desc separately inside the per-Tab return and pushing only that object node-side; the proof test asserts exact entry objects.

### 5. Questions the fork does not ask
- Past the last control, headless Chromium puts focus on `document.body` (see "Past the last element" below), and `EXPR_FOCUS_DESC` only nulls `document.documentElement`, so today's walk records a spurious `{tag:"body", text:<page text>}` entry before wrap-to-first stops it. Should body count as walk end (recommended: treat `e === document.body` like the null case), and is fixing that inside this chart's scope?
- For open shadow roots and same-origin frames the walk could dive (`shadowRoot.activeElement`, `contentDocument.activeElement`) and record the real inner control instead of the host. Worth doing here, or left as host-level evidence as today?

## Q2. The 20-Tab cap

### 1. Pick: (a) no change; 20 stays the stated bound, off route
The intake complaint is an early stop after a few presses caused by wrong identity, not a walk that ran out of budget. The lock names the bound as a legitimate stop. Changing the number fixes no part of #355. Cost: zero diff. Accepted cost: pages with more than 20 sequential focus stops still return truncated evidence, exactly as before this issue.

### 2. Rejected
- (b) Raise the cap: no evidence in the intake that 20 is the wrong number. Every extra step is two more blepsis ops per width measured, more scroll and focus drift before the post-walk evals and caller evidence hooks, and more time on every page that currently stops by cycling. It also delays the identity fix behind a tuning debate with no data to tune from.
- (c) Add a hit-the-cap field: a new evidence field has to be threaded through `MeasuredPage` in `page-measure.d.mts`, the explicit field-by-field copy in `review-variants.mjs`, and the reviewer instructions in both rendered-review subroutines, or it is silently dropped (`review-variants.mjs` builds its JSON by naming each field). That is a contract change the destination does not require. Note the information is already partly there: an order of length exactly 20 hit the cap, though only a reader of the code knows that today.

### 3. Evidence
- operator, brief locks, 2026-10-21: stops at a return "or at its stated bound"; the cap change is listed as off route in option (a)'s own wording.
- practitioner, INTAKE.md (#355), 2026-10-21: capture "stopped after a few Tab presses" on repeated labels; no complaint about total depth.
- better-than-training, `page-measure.mjs` at `fe67110ec`, 2026-10-21: cap is the literal `i < 20` loop in `measureFocusOrder`; `review-variants.mjs` at the same commit copies `focus_order` by name and only checks `length < 2` in its self-check fixtures; the subroutines only fail on empty or not-reaching-controls.

### 4. Pitfalls, and what removes each
- After the identity fix, more walks will legitimately reach 20, so silent truncation at the cap becomes more common and a reviewer can read a 20-entry order as complete. Nothing on this route removes it; it is the accepted residual of keeping (a). If that bites in practice, (c) is the follow-up, filed with a real page as evidence.
- Q3 "stay" presses and iframe interiors eat the same 20-press budget, so controls after a long embed can still be missed. Bounded by the cap itself, not removable without reopening this question.

### 5. Questions the fork does not ask
- Does anyone have data on how many focusable elements real satellite or variant pages carry, or a case where a required CTA sat past stop 20 and the review passed it wrongly? Without that, any new number is a guess.
- Should the cap count Tab presses (today's loop iterations) or recorded entries? They diverge once Q3 skips stays.

## Q3. Same element on two presses in a row

### 1. Pick: skip and keep pressing to the cap (do not record, do not stop)
A consecutive repeat of `document.activeElement` is not proof of a return to a visited element. From the top document, focus moving inside a cross-origin iframe or a shadow root reports the same host element on every press, so stopping there repeats the #355 failure at host level and loses every control after the embed or component. My probe shows both cases reach the following `After` link two presses later. The failure costs are asymmetric: if the element truly is stuck, keeping on wastes at most the remaining presses to 20 and the recorded order is unchanged, while stopping on a traversing host silently truncates evidence and can produce a false "not reaching the controls" P1 in both review subroutines. Cost: the per-Tab eval must distinguish three outcomes page-side (new element, same as last press, return to an earlier element), because node-side code cannot infer consecutiveness from descs that collide. Only a non-consecutive repeat stops the walk, and stay presses count toward the 20 cap.

### 2. Rejected
- Stop as at a return: loses all controls after any iframe with 2 or more internal stops, any multi-control shadow component (open or closed), and treats host retargeting as a focus cycle. Directly recreates the reported defect for embedded content, which satellite pages commonly carry (maps, video, forms).

### 3. Evidence
- practitioner, my local probe on the real stack, 2026-10-21: cross-origin iframe page (`Before`, iframe with buttons `F1/F2`, `After`) yields per-Tab top-document actives `A(Before), IFRAME, IFRAME, A(After), BODY, A(Before), …`; open-shadow page yields `A(Before), X-HOST` (inner `S1`), `X-HOST` (inner `S2`), `A(After), BODY, …`. In both, stopping at the second host report drops `After`.
- better-than-training, both rendered-review subroutines at `fe67110ec`, 2026-10-21 (`rendered-satellite-review.md`, `rendered-variant-review.md`): `focus_order` "not reaching the page's controls / the CTAs" is a P1 fail, so a false early stop is a false fail, not just missing data.
- model-knowledge, 2026-10-21: sequential focus navigation enters a frame or shadow tree, walks its internal order, then exits to the next element in the outer order; `activeElement` retargeting to the host is specified behaviour, not a browser quirk.

### 4. Pitfalls, and what removes each
- A genuinely stuck element (single focusable, or a keydown handler that swallows Tab or refocuses itself) now burns all 20 presses instead of stopping at press 2. Removed as a correctness issue by the cap: bounded extra ops, identical recorded order.
- Node-side inference of "consecutive" from repeated descs is unsound because two different same-label elements share a desc. Removed by computing the three-state outcome inside the page eval, where reference identity and the previous element are both available.
- A focus trap cycling between 2 or more elements must still stop. It does: the first repeat there is non-consecutive, which keeps today's return stop.
- Repeated Tab presses can re-trigger page keydown handlers on a stuck element. Bounded at 20 total presses, the same exposure as any long page today.

### 5. Questions the fork does not ask
- Should the walk try to tell a traversing host from a stuck plain element (for example only skipping for `iframe` or shadow hosts)? Closed shadow roots expose no `shadowRoot`, so this cannot cover all hosts; is the simpler uniform skip acceptable given the bounded waste?
- Same-origin frames and open shadow roots could be dived for the real inner element (Q1, part 5), which would make most consecutive-host cases disappear. Is that wanted now or later?

## Done-criterion proof with the existing fixture and runner

`measureFocusOrder` is not exported, so prove it through `measurePage` on the same pattern `page-measure.test.ts` already uses (`launchIsolatedBrowser()` plus `serveStatic(root, null)` plus a written HTML file, real headless Chromium, 120s test timeout). Add one test in that file:

1. Serve a page with `<a href="#a">Read more</a> <a href="#b">Read more</a> <button>CTA</button> <a href="#c">Last</a>` (two same-label links, no ids, then more controls).
2. `const m = await pageMeasure.measurePage(browser, url, 1440)`.
3. Assert `m.focus_order.slice(0, 4)` equals `[{tag:"a",id:null,text:"Read more"}, {tag:"a",id:null,text:"Read more"}, {tag:"button",id:null,text:"CTA"}, {tag:"a",id:null,text:"Last"}]`, and that no second `CTA` entry appears (the wrap to the first link stopped the walk). Today this asserts red: the current code returns one entry (probe above). Slicing keeps the test independent of the open body-entry question in Q1 part 5; if body becomes walk end, assert the exact 4.
4. For Q3, in the same test and browser launch, serve the cross-origin embed page (two `serveStatic` origins, `Before`, iframe with two buttons, `After`) and assert the order contains `Before`, one `iframe` entry, then `After`.

Run only this test instead of the whole heavy file: `bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts --test-name-pattern "focus order"`.

## Past the last element in headless Chromium

From the probe (managed Chromium via blepsis `press_key`, 2026-10-21): after the last focusable, one more Tab sets `document.activeElement` to `document.body`, and the next Tab wraps to the first focusable element. There is no stop on browser UI visible to the page and `activeElement` never became `document.documentElement` or null. Consequences: the current `desc === null` break never fires at end of page; the walk stops one press after body, when the wrapped first element repeats (or at the cap), and today it records the body as an entry on the way (Q1, part 5).

## Live or outside calls

None needed. The decision is settled by the two repos' code and the local probe on the repo's own browser stack. Option (c) is the only one needing work outside this repo (a new blepsis op), which is a reason against it, not a call to make now.

# Fork notes brief: focus-walk-identity (slot C)

You are consultant slot C for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/focus-order-identity/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/focus-order-identity/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (report #355 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/focus-order-identity/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main fe67110ec): .claude/skills/_shared/libraries/page-measure.mjs (`measureFocusOrder`, `EXPR_FOCUS_DESC`, `measureOnce`, `evalOnPage`, `captureMenuOpen`), its tests .claude/skills/_shared/libraries/page-measure.test.ts (the nav-chrome synthetic fixture test launches real headless Chromium), consumers of `focus_order` (.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs, .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md and rendered-variant-review.md, .claude/skills/_shared/libraries/page-measure.d.mts); blepsis eval and press_key at /home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs (`evalStr`, `pressKeyStr`).
- Locks: the destination: the rendered-review focus-order capture continues past different elements that share tag, id and text, and stops only when focus returns to an element already visited or at its stated bound. Evidence entries stay `{tag, id, text}`.

## Fork

Q1. How does `measureFocusOrder` tell two focused elements apart, so different elements sharing tag, id and text keep the walk going while a real return to a visited element stops it, without changing what later measurements in `measureOnce` read? Options seen so far: (a) a page-held `WeakSet` of visited elements under a `Symbol.for` key on `window`, checked and filled inside the per-Tab eval; (b) the element's index in `document.getElementsByTagName('*')`, the consumer's local patch; (c) the CDP node id (`DOM.describeNode` `backendNodeId`) through a new blepsis op.

Q2. Does the 20-Tab cap change? Options: (a) no, it stays the walk's stated bound and is off route; (b) raise it; (c) keep it and add a field saying the walk hit the cap.

Q3. When the same element is focused on two presses in a row (focus inside a cross-origin iframe or a shadow root reports the host, or a Tab that does not move focus), does the walk stop as at a return, or skip and keep pressing to the cap?

## Task

Write blind notes per question (Q1-Q3) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say how the done-criterion is proven with the repo's existing test fixture and runner (a page with two same-label links and no id, then more controls), what headless Chromium does when Tab passes the last focusable element, and whether anything needs a live or outside call. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/focus-order-identity/slots/focus-walk-identity-C.md

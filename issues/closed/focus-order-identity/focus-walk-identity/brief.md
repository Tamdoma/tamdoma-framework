# Brief: focus-walk-identity

## What

`measureFocusOrder` in `.claude/skills/_shared/libraries/page-measure.mjs` stops comparing `tag|id|text` labels. A setup eval installs a fresh `WeakSet` on `window` under `Symbol.for('tamdoma.pageMeasure.focusWalk')`, together with the element focused on the previous press. Each per-Tab eval returns the existing `{tag, id, text}` descriptor and a page-side verdict. A new element is recorded. The same element as on the previous press is skipped and the walk continues. An earlier element ends the walk before recording. A cleanup eval deletes the key after the loop. The 20-Tab-press bound, the `null` stop, the `document.body` entry and the `{tag, id, text}` entry shape stay as at main.

## Why

Tamdoma/tamdoma-framework#355: on pages with two focusable elements sharing tag, id and text, such as two "Read more" links with no id, the walk treated the second as a focus cycle and stopped. Rendered review then judged a truncated `focus_order` and could miss later focus defects, or fail a page as "not reaching the controls". The same false stop happens at a cross-origin iframe or shadow host, which the top document reports on consecutive presses while focus moves inside it.

## Done-criteria

1. On a served page holding a link, two links with the same text and no id, a button, an input and a third same-text link, `measurePage` returns a `focus_order` that lists all six controls once each in Tab order, each entry exactly `{tag, id, text}`, followed by the `body` entry as at main, and no control appears twice. Red on the base, which returns two entries.
2. On a served page with a link, a cross-origin iframe holding two buttons, a link, an open shadow host holding two buttons and a final link, `focus_order` holds the iframe once and the shadow host once and reaches both links after them. Red on the base.
3. On a served page with 25 focusable links with distinct text, `focus_order` holds exactly the first 20 links in order.
4. After the walk on the criterion 1 page, a `beforeScriptOff` evidence hook observes that `window` has no `Symbol.for('tamdoma.pageMeasure.focusWalk')` property and that `document.body.innerHTML` equals its value read before the walk by an `afterScreenshot` hook.
5. When focus returns to an element recorded earlier in the walk, the walk stops before that press is recorded, even when the element shares tag, id and text with another recorded element. Criterion 1's wrap to the first link shows this, and a page whose first control is the only focusable element yields exactly one control entry followed by at most the `body` entry.

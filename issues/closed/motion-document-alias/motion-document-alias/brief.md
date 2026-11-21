# Brief: motion-document-alias

## What

The motion vocabulary check treats a binding declared `const` and initialized directly from the unbound global `document`, with neither name shadowed, as `document` when it finds the reveal driver's `querySelectorAll`, in both analysis passes (`unwrapQuery` callers including `extractObserverContract`). `let`, `var`, reassigned or shadowed aliases and `window.document` / `globalThis.document` stay unrecognized.

## Why

mockups-finalize failed the motion check on a variant whose reveal script did `const d = document; d.querySelectorAll(...)`, which works in the browser; the designer had to rewrite it (Tamdoma/tamdoma-framework#737).

## Done-criteria

1. A mockup whose reveal script reads `const d = document; d.querySelectorAll('[data-animate]')` passes the motion check (today `MOTION_HIDE_WITHOUT_DRIVER`, charting-proofs P2). Proof: a motion-vocabulary corpus case in the library's fixture verification, red first.
2. An observer source written with `const d = document; d.querySelectorAll('[data-animate]')` yields the same observer contract selector as the literal form (today the selector is dropped, charting-proofs P2b). Proof: the leaf's own test on `extractObserverContract`, red first.
3. A reassigned `let` alias still fails; an outer-scope `const` alias used inside a nested function passes; the existing shadowed-parameter case still fails. Proof: corpus cases in the same verification.

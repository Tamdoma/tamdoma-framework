# Brief: purchase-capture

## What
The existing client-voice-spine capture scripts gain one ecommerce product case. A disposable `ecommerce-website` fixture project (`has_ecommerce: true`) holds product records with a pack count, a storage range and a bundle with a separately shipped item, plus inventory, IA and wireframes. The case runs real prep, then the batch writer on the product pages, then website copy review, and keeps every artifact. The case accepts supplied product-record variants, including a missing record or a missing fact, and has a prep-only mode that keeps prep's actual response and artifacts without dispatching the writer. Review can also run on a supplied planted page variant, as `capture-review.ts` plants today (B rebuttal P1-P2, B F1).

## Why
purchase-facts needs real prep, writer and review sessions on product records, and no product leaf may extend proof machinery to prove itself (standing design line 10). No runner on main does this: `capture-local.ts` is fixed to `local-business-website` with `has_ecommerce: false` (`capture-website.ts:110`, `:241`), `capture-website.ts` has no ecommerce case (`:92`), and `capture-review.ts` reviews a saved local-business recording (`:146`, `:160`).

## Done-criteria
1. The ecommerce case runs alone, and every existing case runs unchanged.
2. A run keeps the product records, handoffs, unit specs, pages before and after review, the review log, each session's argv and transcript, the observed child tier and cost.
3. A supplied record variant reaches real prep, and in prep-only mode the run ends after prep with its response and artifacts kept and no writer launched.
4. A planted page variant reaches the real review stage in place of the written page.
5. Broken case: a fixture missing its product inventory file fails the case by name before any launch (B F1).
6. Today's verdict is recorded with revision, date and command: which of the three facts reached each page.

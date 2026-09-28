# page-record-shape rebuttal: C

The QJ correction is right and my D9 was wrong. `generate-sitemap.ts:431` seeds every sitemap with a `home` page at `/` and `:539` requires exactly one.

QK. Keep the link on a rank item, on one top-N page per review site. A site has one `target_city` (`network-plan.ts:198`) and one ranking per geography, so every top-N page on the site ranks the client first (`build-providers.ts:156-171`). The planner marks one top-N page as the client-link page, picked with `hashOrder` over the site's top-N slugs, and only that page's #1 item links the client website. On the other top-N pages the #1 item is plain text under QM-A, or links the client's review page on the site under QM-B, so the QJ line "only the client is linked from the rank list item" holds on every list. A homepage body link would give up QJ, and a link on every top-N page would break the one-link-per-site rule from client-link-rule Q1.

One disagreement with QM as recorded. The B position "the rest plain text" still leaves #78 unless the list is cut at `generate-sitemap.ts:489` to the reviewed slice from `:447`. That cut belongs to QM-A as much as to QM-B.

One disagreement with QN. `network-plan.ts:307-312` places an appended page under the modulo parent, so the record shape needs the same group match there. The merged text says so but leaves out that the idea itself must carry the group, since ideas have no subject today.

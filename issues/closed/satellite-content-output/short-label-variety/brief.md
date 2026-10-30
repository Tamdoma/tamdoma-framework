# Brief: short-label-variety

## What

Chrome label fields (`nav_labels:*`, `not_found.return_link`) count as cross-site repeats at any word count; prose chrome fields and `menu_label` keep the 4-or-more-word floor. One field-aware predicate exported from `test-audit-satellite-network/scripts/chrome-repeat.ts` serves content verify (`write-satellite-content/scripts/dedupe-chrome.ts`, which loses its own copy) and the audit. The chrome writer's Label rules state the same rule.

## Why

#475: the instruction and both filters exempt strings under four words, so every writer picks the conventional label and all five sites read "About". The operator wants these labels to vary so the network is harder to fingerprint. Menu-label variety is held back (chart Off route): the fixture network's recorded chrome repeats "Menu" on all four sites, and refusing it needs a paid re-recording the operator must approve.

## Done-criteria

1. Content verify over two sites whose about nav label (or `not_found.return_link`) is the same short string emits a `chrome_copy_repeat` item for the affected site naming both fields; on the base commit it emits none.
2. Two sites sharing a prose chrome field or `menu_label` under four words emit no item; a repeated prose string of four or more words still emits one.
3. The same label used twice on one site is not a finding, and a read-only peer site is never the one the item is attributed to.
4. Across ten sites whose label fields are all distinct, content verify emits no `chrome_copy_repeat` item; when one label repeats between two of the ten, it emits an item for that pair only.
5. The network audit halts `CHROME_COPY_REPEAT` for two pooled sites sharing a short label field and passes when the labels differ; package sites stay skipped by the audit and are covered by content verify.
6. `bun run test:satellite-fixture-network` passes.
7. The chrome writer's Label rules state that label fields never repeat across a network's sites at any length while prose fields and the menu label keep the four-word rule, and that a network of N sites needs N distinct destination-true labels per route meaning.

# Brief: context-page-cut

## What

The shared context pager never starts a page body after page 1 with a newline: it cuts only at a newline that is not followed by another newline. When no such cut fits the page budget, the existing `line-over-page` fit refusal applies. The delivery checker stays byte-exact and the page and fingerprint format is unchanged.

## Why

Tamdoma/tamdoma-framework#457: a pooled batch slot received its full context but was blocked as a non-acceptable hard break `CONTEXT_DELIVERY_FAILED ... joined-body mismatch`, because one page body began with `\n`, the host drops a leading newline from each skill shell output, and the checker reconstructs bodies byte-exactly. A plain re-dispatch fails again.

## Done-criteria

1. A context text with a blank line straddling a page cut paginates with no body after page 1 starting with `\n`, the bodies re-join to the exact text, and delivery classification of those pages with each page's leading newlines stripped (the reported host transform) passes. Shown red on the base.
2. A delivery whose body bytes were altered, or with a page missing, is still classified incomplete.
3. A text whose only cut within budget would leave a page body starting with `\n` gets the `line-over-page` fit refusal before dispatch, not a paginated result.

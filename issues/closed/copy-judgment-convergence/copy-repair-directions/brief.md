# Brief: copy-repair-directions

## What

The copy verdict written by the verify session carries, for each page a `cross_site_copy_review` repair routes to, a direction: a concrete structure that page should use and the shapes it must avoid, written against the current passages each judged pass. `write-satellite-content/scripts/verify-network.ts` requires a non-empty direction exactly for each page it routes a copy repair to in that run (none for residual or unrouted findings), rejects a verdict missing one as COPY_VERDICT_INVALID, and puts the page's direction into that page's repair item. `subroutines/phases/verify.md` (Verdict step) asks the judge for directions, and `subroutines/targeted/repair-paragraphs.md` tells the page writer to follow its direction in the site's own voice. One writer per page stays as today.

## Why

GitHub Tamdoma/tamdoma-framework#505: parallel per-site writers each see the colliding peer passages but not one another's replacements and get the same instruction to differ, so independent rewrites landed on new shared shapes ("Reading on <topic>", "Questions to ask about …") that the next judged pass flagged. Distinct per-page targets from the one session that sees the whole collision group remove that common instruction without moving page ownership, site voice or evidence binding away from the page writer.

## Done-criteria

1. A findings verdict that omits the direction for a page a copy repair routes to is rejected as COPY_VERDICT_INVALID naming the page; a verdict with a direction for every routed page is accepted, and a finding member that receives no repair needs none.
2. Each routed `cross_site_copy_review` repair item for a page carries that page's direction text verbatim, beside the existing colliding-passage detail.
3. The verify procedure's Verdict step and the paragraphs repair subroutine state the direction contract: the judge writes a distinct structure and shapes to avoid per routed page, and the page writer follows it in the site's own voice.

Proof: `bun run test:satellite-content`, run directly by the implementer with hand-written verdict fixtures; merge verify runs it again. Direction quality from a real judge is not proven by this leaf.

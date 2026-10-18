# Media identity

## Question
Q1: A reviewed assignment carries a repo-relative `source_identity`, while the publisher keys bundle files by bundle-relative `delivered_path`, so the lookup halts (#286). Where do the two forms meet?
- (a) The assignment writes the bundle-relative form (A's map).
- (b) The publisher normalizes both into one contained identity (B's map).

## Findings
- `image-slot-assignment.ts:337` writes `decl.fill` verbatim, and `site-media-publisher.ts:334` keys by `delivered_path`. The same mismatch reaches closure (`:350`), planned identity (`:370`), lookup (`:390`) and rewrite (`:596`) (B).
- `image-slot-assignment.ts:332` drops a reviewed slot silently when its bytes are missing (A), and `:411` accepts a CUSTOM `media_path` without a manifest entry, so nothing later catches the drop (B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md) R2.

1. Option (b): the publisher normalizes the assignment identity and the bundle's delivered path into one contained identity, applied to closure, lookup, dedupe and rewrite, and keeps the source identity for the published map and data rewrite (B, A adopts: the composition's identity contract stays as it is and no bundle-root knowledge moves upstream).
2. The byte and assigned-hash checks stay (`site-media-publisher.ts:367`, `:394`). There is no basename or hash-only join (B).
3. A nonempty reviewed CUSTOM fill whose bytes are missing is a named failure with page, section, slot and source path. Template placeholders and unfilled slots keep their existing paths (`:175`, `:182`, `:186`, `:294`, `:341`) (A, scoped by B R2).
4. Rejected: option (a), a basename join and a hash-only join.

Dissent: none open.

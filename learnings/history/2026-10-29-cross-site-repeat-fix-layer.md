# Pick the cross-site repeat layer that sees the field and converges

## Case

Tamdoma/tamdoma-framework#504 (2026-10-29): 9 of 10 satellite about pages opened with the same `## Why this site exists`. Charting first picked a judge-side fix (delete the "A markdown heading" exemption from `cross-site-copy-rule.md` and verify.md step 2). Seed #505, pulled at the pre-handoff checkpoint, then showed the model copy judge already flagging heading shapes and its repair entries rising 39, 96, 101 over judged runs, while floor-only runs fell 49 to 2.

## Evidence

- `write-satellite-content/scripts/verify-network.ts` `rawPageSentences` reads paragraph tokens only, so headings never reach the deterministic `repeatFindings` floor; `collectPageCopy` serializes headings only for the model judge.
- The judge reads the whole network afresh each pass and every repair stales its bound verdict.
- Chart: issues/chart/archetype-templates/forks/heading-repeats.md (identical heading text moved to a deterministic `cross_site_heading_repeat` floor finding).

## Learning

Before choosing where a cross-site repeat is fixed, check which layer actually receives the field (deterministic floor or model judge) and whether that layer's repair loop converges. Exact repeats belong on the deterministic floor; widening a model judge's mandate adds work to a loop that may not settle.

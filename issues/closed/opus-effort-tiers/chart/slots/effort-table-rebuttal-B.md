## D1 · W3 incorrectly makes later evaluation a condition of high effort

The merged recommendation says “nothing above medium at ship” and defers all high comparisons (`effort-table-merged.md:21`). My recommendation permits shipping high when a pre-ship comparison demonstrates a meaningful gain (`effort-table-B.md:58,67`). Its alternative is unmeasured high, not measured high before release. The merge also mislabels W4 as newly narrowed to departures when B already required measurement specifically for non-medium assignments (`effort-table-B.md:67`).

**Correction:** medium is the starting value. Low or high may ship after the corresponding paired evaluation passes. Defer unmeasured promotions, not all promotions. If A wants to postpone high comparisons regardless of available evidence, preserve that as A's separate option rather than attributing it to both.

## D2 · W4 drops evidence needed to interpret its paired check

`effort-table-merged.md:25` specifies quality criteria but omits effective model/effort verification and latency/token/cost results. Without those, two differently labelled trials can run at the same effort, or low can preserve quality while costing more through repairs. B explicitly required these records and failure reporting (`effort-table-B.md:70-72`). The current slot renderer strips worker frontmatter (`.claude/skills/_shared/scripts/inject-context.ts:227-238`), so this is a present execution problem. [Claude Code model configuration](https://code.claude.com/docs/en/model-config), read 2026-09-23, also documents environment overrides and policy caps.

**Correction:** require repeated trials, evidence of the effective model/effort, completed outcomes and failures, and elapsed time plus tokens/cost including repairs. Keep the implementation of effort propagation in slot-execution, but require the measurement path to demonstrate the intended tiers before its results justify assignments. F6's repeated-trial finding should remain part of W4's acceptance conditions.

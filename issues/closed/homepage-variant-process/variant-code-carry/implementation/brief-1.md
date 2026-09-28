# Brief 1: components extraction + schemas + construction

## 1. Goal

Implement plan D1, D2, D3 and the component-construction part of D4: extraction carries variant code, contracts gain both schemas, construction writes `_variant-code/` + `_motion-record.json` and makes Tailwind optional.

## 2. Numbered acceptance criteria

1. `section-extraction.md` Step 1 extracts inline `<style>`/`<script>` blocks, local `assets/*.css|js|mjs` and external deps; record table gains `code` (selectors) and `motion` (motion-record entry); per-script kind/order/deps/selectors/init/cleanup and rebase listing are specified.
2. `contracts.md` gains `variant-code-v1` and `motion-record-v1` schemas after the `_component-map.json` schema, before `## Validation Criteria`, matching design Interfaces exactly.
3. `component-construction.md` writes `_variant-code/manifest.json`, `styles/`, `scripts/`, `_motion-record.json` beside `_component-map.json`, copy-not-rewrite, keeps `data-animate`/`data-delay`, no component-level reveal observer.
4. Tailwind optional: Step 1 builds Tailwind config only when variant uses Tailwind; Steps 2-4 apply Tailwind or carried CSS; Utility Gate halts `STYLING_UNRESOLVED` when neither; engine-tier mandates at 92 and 111 removed.
5. `bun run skills:scan` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/skills/design-create-components/subroutines/analysis/section-extraction.md` (Step 1 ~64-69, table 75-87)
- `.claude/skills/design-create-components/kit/contracts.md` (150-240)
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` (46, 64-72, 89-111, 133, 178-193, 206, 212)
- Copy pattern: existing `_component-map.json` schema block style in contracts.md.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- section-extraction.md: extend Step 1 bullet list; add `code`, `motion` rows to record table; add per-script rules (kind classic|module, document order, init, cleanup, selectors, rebase list).
- contracts.md: insert both schemas. Manifest: `{"schema":"variant-code-v1","variant":..,"styles":[{file,order,selectors}],"scripts":[{file,kind,order,init,cleanup,selectors}],"dependencies":[{url,kind,before:[file]}],"rebased_urls":[{from,to}]}`. Motion record: `{"schema":"motion-record-v1","variant":..,"sections":{"<id>":{"description","scenarios":[{id,target,actions:[{type,args}],observe:[{property,start,end}],tolerance,status}]}}}}`, status in automated|reviewer-approved|untested, action type in scroll|hover|click|focus|touch|wait.
- component-construction.md: Step 1 conditional Tailwind config; Steps 2-4 dual path; gate rewrite with `HALT: STYLING_UNRESOLVED`; outputs table gains new files; validation checklist gains carry items.

## 5. Do-not, reasons and exceptions

- Do not touch lines 71-72 (fonts), components whole-skill-default 141, refine Step 6.1: they belong to client-font-delivery; editing them causes merge conflicts. Exception: none.
- Do not change `_component-map.json` schema itself: downstream verifiers pin it. Exception: none.
- Do not invent new HALT literals beyond `STYLING_UNRESOLVED`: the design fixes the contract. Exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: font lines off-limits (sibling leaf owns them); map schema frozen (verifier-pinned); no new literals (contract fixed); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Edit section-extraction.md (criterion 1).
2. Edit contracts.md schemas (criterion 2).
3. Edit component-construction.md (criteria 3, 4).
4. Run `bun run skills:scan`, `bun run contracts:verify` (criterion 5).
Advisory size: 3 files, under 14 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste skills:scan + contracts:verify + section 7 output. No e2e artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Page Copy — Slot C Rebuttal

Disagreements only, addressing D1–D4 from `page-copy-merged.md`.

## D1: Duplicate H1 cannot stop at `meta-plan-summary.js`

Stopping at `meta-plan-summary.js` (A, B) fails in two concrete ways:

1. **Breaks `bun test` immediately.** `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (`checkMetaContentCoverageSpec`, asserted by `.claude/skills/test-verify/test/spec-contracts.test.ts`) extracts every `META_*` code pushed in `meta-plan-summary.js` (`emittedMetaCodes`) and fails if any code lacks both a FAIL row and a Repairs row in `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`. Adding `META_PLAN_H1_DUPLICATE` (and `META_PLAN_H1_MISSING`) to `meta-plan-summary.js` without parity rows in `meta-content-coverage.md` breaks the contract test.
2. **Enforces nothing at planning exit.** `meta-plan-summary.js` (`main`) prints JSON and always exits `0`; `plan_violations` is data only. The P5 exit-1 gate is `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` (`routeFaults` / `check`, invoked by `test-audit-technical-seo/SKILL.md` § Final Verification). Without `SEO_PLAN_H1_DUPLICATE` in `check-seo-plan.ts`, exact duplicate H1s pass P5.

**Consequence:** Land all three together: `meta-plan-summary.js` + `check-seo-plan.ts` (`SKILL.md` fault list) + `meta-content-coverage.md` parity rows.

## D2: Family rule belongs in one shared home, not three `"H1 (P4)"` copies

Putting the family-variation rule inside `"H1 (P4)"` (A, B) duplicates it across three subroutines (`planning/meta-tag-generation.md`, `planning/ecommerce-meta-tag-generation.md`, `planning/national-meta-tag-generation.md`, dispatched by `phases/whole-skill-planning.md` § P2-P4), violating signpost `1a` and inviting drift across local, national, and ecommerce scopes.

**Evidence:** `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` is already a declared kit file in `test-audit-technical-seo/SKILL.md` (`kit.planning-meta-mapping`), already referenced by all three planning subroutines, and already holds the single `## Title Tag Guidelines Applied` and `## Meta Description Guidelines Applied` sections.

**Consequence:** Put one `## H1 Guidelines Applied` section in `kit/planning-meta-mapping-template.md` and replace the three duplicated `### H1 (P4)` bodies with a short pointer (keeping only outcome-page wording in `meta-tag-generation.md`).

## D3: Drop `Template` grouping, keep deterministic family evidence

B's X3 probe is right: `Template` in Buffalo's mapping collapses 17 towns under `HOME` and mixes hubs with 76 geo pages under `SERVICE-LOCATION`, so `h1_by_template` groups by the wrong key. I drop `Template` as the grouping key.

**Disagreement with "none" (A):** Without a script-grouped listing, a planner writing 100+ routes has no compact family view to audit itself. `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` already runs under `bun` with `--plan <page-plan.yaml>` and imports both `readPagePlan` (`arch-create-ia/scripts/ia-plan.ts`) and `parseMetaMapping` (`meta-mapping.js`); emitting a non-deciding `h1_by_family` listing grouped by `page_role` + service/parent gives zero-verdict evidence for large families at ~15 LOC (no `node`-vs-`.ts` bridge needed).

## D4: Keep #844 as its own leaf, `blocked-by` #722

B's M3 finding shows a real semantic conflict: unlanded `writer-follows-spec` `#722` writes pointer-copy wording (*"points to the parent page for the rest"*) into `writer-brief.md` § 7.

**Disagreement with folding `#844` into `#722`:** `#844` owns the 14 unit-file link-block deletions (`write-content/subroutines/units/*.md`), `kit/contracts.md`, and `kit/templates.md` subhead rewording — far beyond `#722`'s scope — and folding hides `#844` inside another chart.

**Consequence:** Keep `#844` as a leaf in `website-at-source`, `blocked-by` `#722` (real semantic dependency on the parent-page rule, not mere file overlap), so `#844` rewords `#722`'s line once landed and avoids re-introducing pointer copy.

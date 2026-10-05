# Probe 6a result: repaired arch-create-ia rewrite (slot C)

Done 2026-10-05 on worktree `proto-ia-repair` (HEAD `debdc6494` + `rewrite.patch` + repairs). Patch: `slots/probe-repair.patch` (28 files, 776 insertions, 2,371 deletions vs HEAD). Nothing committed.

## 1. Numbers (JavaScript string length)

| Scope | HEAD | Prototype | Repaired | Cut vs HEAD |
|---|---|---|---|---|
| Whole skill (35 files) | 173,591 | 135,049 | 147,331 | 15.1% |
| Route default | 37,659 | 29,442 | 30,863 | 18.0% |
| Route ecommerce | 67,561 | 47,984 | 54,143 | 19.9% |
| Route national-brand | 71,434 | 51,937 | 58,468 | 18.2% |
| Route targeted | 63,103 | 43,444 | 49,087 | 22.2% |

- N1 The repair gave back 12,282 characters. The cut fell from 22.2% to 15.1%. It is under the 20% lock on the whole skill and on three of four routes.
- N2 Routes were rendered with `inject-context.ts arch-create-ia <handoff> <route>` and handoff `{"objective":"measure"}`, at HEAD and in the worktree. The prototype column matches `sizes-after.tsv` exactly. The HEAD column is 989 to 1,678 characters higher than `sizes-before.tsv`. I did not find the cause. All three columns here use one method.
- N3 Moved text: 64 characters (one line now also in `kit/contracts.md`). No saving comes from moving text between files.
- N4 1,461 characters of every route's saving come from tables removed from `kit/quickref.md` and `kit/contracts.md` because `SKILL.md` holds the same tables (prototype U5). `SKILL.md` is loaded by the host, not by `inject-context.ts`. The saving is real only while every run loads `SKILL.md`.
- N5 The default route is 30,863. It is over the 30,000 line used in `report.md`.

Per file (changed files only; the 5 architecture templates, `targeted/apply-change.md` and `scripts/.gitkeep` are unchanged):

| File | HEAD | Prototype | Repaired | Cut |
|---|---|---|---|---|
| SKILL.md | 17,167 | 15,827 | 15,882 | 7.5% |
| kit/contracts.md | 5,273 | 4,550 | 4,581 | 13.1% |
| kit/process-ecommerce-addon.md | 3,301 | 2,747 | 2,831 | 14.2% |
| kit/process-ecommerce.md | 7,163 | 6,276 | 6,329 | 11.6% |
| kit/process-local.md | 6,480 | 4,908 | 4,908 | 24.3% |
| kit/process-national.md | 6,501 | 5,874 | 5,874 | 9.6% |
| kit/quickref.md | 4,112 | 3,343 | 3,343 | 18.7% |
| libraries/content-hub-guide.md | 8,796 | 4,908 | 6,542 | 25.6% |
| libraries/ecommerce-ia-guide.md | 10,113 | 6,157 | 7,715 | 23.7% |
| libraries/geo-hierarchy-guide.md | 2,275 | 1,861 | 1,868 | 17.9% |
| libraries/industry-page-guide.md | 8,315 | 6,027 | 6,799 | 18.2% |
| libraries/location-page-guide.md | 1,784 | 1,481 | 1,481 | 17.0% |
| libraries/national-keyword-guide.md | 7,102 | 5,541 | 6,264 | 11.8% |
| libraries/product-page-guide.md | 11,240 | 6,998 | 7,916 | 29.6% |
| subroutines/detection/business-model.md | 3,668 | 2,768 | 3,081 | 16.0% |
| subroutines/detection/business-scope.md | 4,843 | 3,700 | 4,279 | 11.6% |
| subroutines/detection/business-type.md | 2,246 | 1,980 | 2,174 | 3.2% |
| subroutines/detection/ecommerce-model.md | 3,864 | 3,048 | 3,377 | 12.6% |
| subroutines/mapping/buying-guides.md | 4,509 | 3,570 | 4,043 | 10.3% |
| subroutines/mapping/commerce-pages.md | 3,563 | 2,167 | 2,979 | 16.4% |
| subroutines/mapping/content-hub.md | 5,314 | 3,565 | 4,158 | 21.8% |
| subroutines/mapping/industry-verticals.md | 4,318 | 3,220 | 3,683 | 14.7% |
| subroutines/mapping/plb-locations.md | 3,240 | 2,182 | 2,396 | 26.0% |
| subroutines/mapping/product-catalog.md | 4,405 | 3,106 | 3,875 | 12.0% |
| subroutines/mapping/sab-service-areas.md | 3,844 | 2,790 | 3,075 | 20.0% |
| subroutines/mapping/solution-hierarchy.md | 3,970 | 2,911 | 3,644 | 8.2% |
| subroutines/output/site-tree-diagram.md | 8,092 | 6,379 | 6,781 | 16.2% |
| subroutines/structure/url-design.md | 4,239 | 3,311 | 3,599 | 15.1% |

## 2. Audit findings restored

All of F1-F30 and F35-F40 are restored. Paths are under `.claude/skills/arch-create-ia/`.

| Finding | Restored in | What came back |
|---|---|---|
| F1 | kit/process-ecommerce-addon.md | "Optional, and only if catalog > 30 products" |
| F2 | kit/process-ecommerce.md | "Product URLs are accessible and follow the chosen pattern" |
| F3, F4 | libraries/content-hub-guide.md | "also called hub-and-spoke", the four SEO reasons |
| F5 | libraries/content-hub-guide.md | third URL examples for nested and flat |
| F6 | libraries/content-hub-guide.md | priority reasons, "higher = more traffic potential", "URL does not show the relationship" |
| F7, F8 | libraries/ecommerce-ia-guide.md | "often rank better than individual product pages for generic keywords", "signals breadth to search engines" |
| F9, F10 | libraries/ecommerce-ia-guide.md | three breadcrumb reasons, pagination trade-offs |
| F38, F39 | libraries/ecommerce-ia-guide.md | `/shoes/?color=red` example, cross-sell linking reason |
| F11 | libraries/industry-page-guide.md | "Outdated or inaccurate data damages credibility" |
| F26 | libraries/industry-page-guide.md | creation criteria back to source wording, added "any" and "Do not create" removed |
| F12, F13 | libraries/national-keyword-guide.md | "without a brand name", "the other loses visibility" |
| F14, F15 | libraries/product-page-guide.md | description structure with key benefit, "allow quantity adjustment before adding" |
| F16, F17, F18 | libraries/product-page-guide.md | "Horizontal carousel" twice, schema example values, "can trigger" |
| F36, F37 | libraries/product-page-guide.md | H1 length reason, "so search can index it", variant canonical rule |
| F27, F40 | libraries/content-hub-guide.md | directional link wording, link example with named pages |
| F19 | subroutines/detection/business-model.md | "Revenue model analyzed" in the verify step |
| F20, F28 | subroutines/mapping/product-catalog.md | "without creating duplicate URLs". Percentages and ranges are illustrations again, "Avoid" instead of "Never let" |
| F21, F22, F23 | subroutines/mapping/solution-hierarchy.md | 4+ features rule, full sub-page URLs, ">70% overlap" merge rule |
| F24 | subroutines/output/site-tree-diagram.md | "exclude the hub itself" in algorithm step 2 |
| F25 | all 14 changed subroutines | `## Validation` with "Before returning, verify:" and every original predicate, shortened |
| F29, F35 | subroutines/mapping/commerce-pages.md | "Recommended: `noindex`", per-page index reasons |
| F30 | subroutines/mapping/content-hub.md | "Cadence recommendation" |

Extra restorations found while re-checking hunks the audit marked preserved:

- E1 `SKILL.md`: "**Blocking prerequisite:**" label, Step 1 item 2 source wording, prototype's added "(Steps 0 to 1)" removed.
- E2 `kit/contracts.md`: "(TOP PRIORITY)" back on the Local PLB and SAB rows only. The prototype's added sentence applied it to all rows. "must clearly mark". "whether or not category hubs exist".
- E3 `libraries/ecommerce-ia-guide.md`: MECE expansion and both definitions, "Avoid both extremes", funnel and buying-guide purpose lines.
- E4 `libraries/national-keyword-guide.md`: five keyword type definitions, "Exactly one", "on different days", B2B and B2C focus sentences.
- E5 `libraries/industry-page-guide.md`: section purposes for sections 2-7, "Every industry page should include".
- E6 `libraries/content-hub-guide.md`: "not exhaustive", "Recommended:" on pillar and spoke counts, "non-negotiable", mistakes-table reasons.
- E7 `subroutines/detection/business-scope.md`: scope definitions and the `has_ecommerce` reasoning column.
- E8 `subroutines/mapping/*`: step names 3a-3d in commerce-pages, "must" in content-hub, industry-verticals and product-catalog, Wrong/Right wording in sab-service-areas.
- E9 `subroutines/structure/url-design.md`: error literal `Duplicate URLs: <comma-separated list>`.
- E10 `kit/process-ecommerce-addon.md`: "Insert Shop into the existing navigation at an appropriate position".

## 3. Not restored, and why

Nothing was unrestorable. These stay cut because they hold no proposition:

- K1 Schematic ASCII diagrams with placeholder labels only (pillar-spoke sketch, "Category A/B/C" tree).
- K2 JSON and JavaScript punctuation where every value and rule is kept in a table or sentence.
- K3 Heading labels and repeated column labels.
- K4 The kit copies of the classification and routing tables (prototype U5, see N4). One local line about contact-page scope stays.

Source contradictions C1-C8 are unchanged from the source.

## 4. Tests

The worktree has no `node_modules`, and installing there would edit outside `.claude/skills/arch-create-ia/`. I ran the set in a scratch clone of HEAD with `probe-repair.patch` applied. `diff -r` showed its skill folder identical to the worktree. The clone is deleted.

| Test | Result |
|---|---|
| `bun run hooks:verify` | pass, exit 0. selftest 2044/0, parity 17/0, verify-libraries pass, mojibake pass, image-prop-wiring pass |
| Six tests (`bun test --isolate ./.claude/hooks/tests/{inject-context,handoff-resolver,parallel-execution-mandate,write-lane-reachability,skill-effort-pins,user-phase-gate}.test.ts`) | pass, 197/0 |
| `bun run test:content-quality` | pass, 68/0 |
| `bun run contracts:verify` | pass ("contracts: ok", same warnings as an unrelated skill has at HEAD) |
| `bun run skills:scan` | pass, compliant=92, failures=0 |
| `bun run sections:scan` | pass, violations=0 |
| Ready-core slug source | `SKILL.md` Classification rules table is byte-identical to HEAD |

- T1 These tests also passed on the prototype with 36 findings open. A pass here does not show that no fact is lost. It shows only that no parser or contract broke.

## 5. Result

A rewrite of arch-create-ia that keeps every proposition saves 15.1% of the skill and 18-22% per route. The 20% lock is not reachable on this skill under rule 1a without removing content.

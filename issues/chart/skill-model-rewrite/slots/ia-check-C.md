# Slot C: IA checker shape (round 2, 1a)

Read 2026-10-05 at main `852bf22ef`. Disagreements only. Paths are under `.claude/skills/arch-create-ia/` unless they start with another folder.

## 1. Disagreements

- I1 "Every pageType is in the registry" cannot be scripted yet. The skill has three pageType forms.
  - `kit/contracts.md:135-137` allows `CUSTOM`, `SECONDARY`, or the row's TYPE.
  - `subroutines/output/site-tree-diagram.md:59` uses the TYPE form (`SERVICE-AREA | SERVICE-AREA`).
  - All five templates use a third form: `location-page`, `service-page`, `solution-page` (`kit/architecture-template-service-area-business.md:39-42`, 31 rows across the five files).
  - `SKILL.md:300` calls named types "Project-defined".
  This is a new contradiction for K4. A strict rule fails HEAD before-runs or passes them by chance. Recommended: until K4 picks a side, accept the union (`CUSTOM`, `SECONDARY`, the row's TYPE, or a lowercase `*-page` slug) and print which form each run used.
- I2 "No page is its own child" is not a separate rule. In a rendered tree a line cannot be its own child. The F24 fault (hub lists itself) shows up as one URL on two lines. "URLs unique" covers it. A parent-prefix rule is also not exact: the skill's own example puts `/case-studies/acme-corp/` under `/resources/` and `/compare/...` under `/guides/` (`site-tree-diagram.md:101,124`).
- I3 "For the detected scope" needs a source. The deliverable frontmatter holds `business-type:` with five values (`kit/architecture-template-*.md:4`), which maps to scope. `has_ecommerce` is not written to the deliverable, and with the addon the allowed types are two registries joined (`SKILL.md:275-277`). Recommended: scope from the frontmatter, `has_ecommerce` from the handoff inputs, and fail if either is missing.
- I4 The category rule needs an input the tree does not hold. A category hub and a service are both `/services/<slug>/` (`kit/process-local.md:25-26`). The exact form: local scope, `category_hub_pages = false`, no row under `/services/` has TYPE `CUSTOM` (`kit/process-local.md:35,146`). The checker must read `category_hub_pages` from the handoff inputs.
- I5 URL depth is exact only as a maximum. Local: 2, and 3 only for `SERVICE-LOCATION` and `SERVICE-AREA-COMBO`. National: 4. E-commerce: 5 (`kit/contracts.md:72-74`). The "Standard Pages" column is not checkable ("deep resource hierarchies"). C6 and C7 touch e-commerce only.
- I6 Slug format is exact for half its lines. Scriptable: lowercase, hyphens, no underscores (`kit/contracts.md:95-96`). Not scriptable: "no trailing numbers unless meaningful", "no stop words unless necessary", "match URL to page title intent" (`:96-98`). These are bullets, not a table, so the checker cites the lines.
- I7 Tree parsing is exact for: five pipe-separated columns (`kit/contracts.md:130,159`), the branch characters (`:154-156`), one root with URL `/` and TYPE `HOME` (`site-tree-diagram.md:169`). Not exact: "proper spacing" and "align vertically" (`:157-158`). The keyword form (quoted, or `-`) comes from examples only (`site-tree-diagram.md:105`). The tree's location is the first fenced block under `## Page Hierarchy`, which is template text (`kit/architecture-template-service-area-business.md:34-36`). That heading becomes protected text (K3).
- I8 Keep emoji out, as proposed. The skill's own examples break the legend: `📄 About` with TYPE `CUSTOM` (`site-tree-diagram.md:64`), `📂 About` in the template (`kit/architecture-template-service-area-business.md:43`).
- I9 The navigation companion has no path and no rule in the proposal. `SKILL.md:329` does not name the file. The blueprint says `[project]-navigation.md` (`workspaces/website/blueprints/local-business-website.md:653`). The kits say `navigation.md` (`kit/process-local.md:131`). One exact rule exists: every URL in the navigation file is in the tree (`kit/process-local.md:138`). Recommended: pass the companion path as an argument and check that one rule, or leave the companion out.
- I10 "Rules read from the skill at run time" lets the rewrite change its own judge. If the rewrite drops a registry row, the after-run checker stops knowing the type. Recommended: both before-runs and after-runs are judged with the tables from the before commit. The checker must also fail when a table parses to zero rows. `render-ready-core.ts:56-58` shows the silent version of this fault.
- I11 "Run on the HEAD skill first": main moved from `debdc6494` to `852bf22ef`. `SKILL.md` now has nine `--page` inject lines. The `SKILL.md:329` reference is correct on main, and `probe-repair.patch` still applies (`git apply --check` clean). The leaf must name its base commit.
- I12 "One fixture before/after pair" proves one rule fires. Recommended: one passing tree and one failing tree that breaks every rule once, with the test asserting each finding code. Same cost.
- I13 The script needs a `package.json` entry inside `framework:verify`. The map found two orphan verifiers with no script entry (E7).

## 2. Rules not exact enough to script

| Rule in the proposal | Status |
|---|---|
| Tree parses | Exact for columns, branch characters, root. Not for alignment (I7) |
| URLs unique | Exact |
| No page its own child | Redundant with unique URLs (I2) |
| TYPE in registry | Exact, given scope and `has_ecommerce` (I3) |
| pageType in registry | Not exact until K4 decides (I1) |
| Slug format | Half exact (I6) |
| URL depth | Exact as a maximum only (I5) |
| Category rule | Exact only with the handoff input, local scope only (I4) |

## 3. Smallest real input for 3+3

- R1 Route `default`. It is the smallest route (37,659 characters at `debdc6494`) and holds five subroutines.
- R2 Business: one SAB, 2 service areas, 3 services, in the shape of the trace seed (`workflow/scripts/run-batch-lane-trace.ts:168-178`). Expected tree: about 12 rows.
- R3 Handoff inputs: `category_hub_pages: false`, `has_ecommerce: false`. Leave `business_type` unset so `detection/business-type` runs.
- R4 The business file must hold every field Step 0 and Step 1 need. A missing field makes the skill ask the user, and a print-mode run cannot answer.
- R5 Not reached by this input: PLB, the `ecommerce`, `national-brand` and `targeted` routes, C6 and C7. The 4a audit is the only check for those.

## 4. Result

The checker is buildable for six rules: tree columns, unique URLs, TYPE registry, slug characters, maximum depth, category hubs. The pageType rule waits for a K4 decision on the three forms in I1. Judge both sides with the before-commit tables (I10).

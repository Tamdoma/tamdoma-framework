# Brief U2: write-content extract-unit-specs — TYPE + URL/slug mapping

## 1. Goal

Apply C10 to the unit-type mapping in `extract-unit-specs.md`: pages are identified by the IA `TYPE` column plus URL or slug, never by TYPE alone or by the old lowercase `*-page` tokens. Plan decision D3, D5.

## 2. Acceptance criteria

1. The Step 4 table (:599–620) is rebuilt with a renamed first column `IA TYPE` plus a `URL or slug` column; each row maps to exactly one `unit_type`, `Subroutine` and `Scope`.
2. URL-keyed rows bind before TYPE-keyed rows, so About, contact, privacy, terms, pricing and case-study pages each map to exactly one `unit_type` regardless of whether the IA template assigned the page TYPE `CUSTOM` or `SECONDARY`.
3. After edits, no lowercase `*-page`-style token remains as a mapping key: `grep -nE '\| *(homepage|about|contact|service-\*|location-\*|service-area-\*|privacy|terms|solution-\*|industry-\*|resource-\*|blog-\*|case-study-\*|pricing|product-\*|category-\*|buying-guide-\*|guide-\*|comparison-\*|vs-\*|cart|checkout|account|wishlist|order-\*) *\|' .claude/skills/write-content/subroutines/prep/extract-unit-specs.md` returns zero matches inside the Step 4 table region.
4. The sentence introducing the table documents that the first column reads the IA `TYPE` value and the second column is the page URL or slug.
5. Prose keyed to the old tokens — the `output_relpath` paragraph (`resource-*`/`blog-*`) and the hybrid-projects note (`service-*`, `product-*`) — uses the new keys.
6. Step 1's "Page types (service, location, core, legal)" bullet is aligned to the new identification (TYPE plus URL/slug).
7. Scan record per D5: other contradiction rows found in the owned file are listed in the return as seeds, not fixed (except rows inside the owned Step-4 table scope, which are fixed).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/pagetype-forms/plan.md` — D3, D5
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — whole file; Step 4 at :599–622
- `.claude/skills/arch-create-ia/kit/contracts.md` :12–49 — the TYPE registry, authoritative enum: HOME, CUSTOM, LOCATION, SERVICE-AREA, SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO, SECONDARY, SOLUTION, INDUSTRY, RESOURCE, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL.
- The five `architecture-template-*.md` files under `arch-create-ia/kit/` — ground truth for which TYPE each page carries (About/Contact are `SECONDARY` in b2b/b2c/ecommerce, `CUSTOM` in plb/sab; pricing is `CUSTOM`; cart/checkout/account are `FUNCTIONAL`; case studies are `RESOURCE`).
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

Owned path: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` only.

Required table rows (IA TYPE | URL or slug | unit_type | Subroutine | Scope). URL-keyed rows first; the intro states URL rows bind before TYPE rows:

| IA TYPE | URL or slug | unit_type | Subroutine | Scope |
|---|---|---|---|---|
| HOME | `/` | core-homepage | units/core-homepage | All |
| any | `/about/` | core-about | units/core-about | All |
| any | `/contact/` | core-contact | units/core-contact | All |
| SECONDARY (or CUSTOM in local templates) | `/privacy/`, `/terms/` | legal-page | units/legal-page | All |
| any | `/pricing/` | core-pricing | units/core-pricing | National |
| SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO | — | service-page | units/service-page | Local |
| LOCATION, SERVICE-AREA | — | location-page | units/location-page | Local |
| SOLUTION | — | solution-page | units/solution-page | National |
| INDUSTRY | — | industry-page | units/industry-page | National |
| RESOURCE | `/case-studies/*` | case-study-page | units/case-study-page | National |
| RESOURCE | other | resource-page | units/resource-page | National |
| PRODUCT | — | product-page | units/product-page | Ecommerce |
| CATEGORY, COLLECTION | — | category-page | units/category-page | Ecommerce |
| BUYING-GUIDE | — | buying-guide | units/buying-guide | Ecommerce |
| COMPARISON | — | comparison-page | units/comparison-page | Ecommerce |
| FUNCTIONAL | — | commerce-functional | units/commerce-functional | Ecommerce |

(The intro text should make explicit that "any" URL-keyed rows bind by URL so they work under both TYPE assignments the templates use. Keep the existing `unit_type`/subroutine vocabulary unchanged — it is the units/ contract, not the IA contract.)

No shared test resource. No prerequisite units.

## 5. Do-not, reasons, exceptions

- Do not touch the trigger sentence at ~:198 (`service-detail`/`industry-detail` in Step 2.6c) — that is owned by the local-coverage-trigger leaf, not this one. Exception: none.
- Do not edit any other file — the unit_type vocabulary and subroutine paths (`units/service-page` etc.) are the downstream contract and stay. Exception: a revised brief from A.
- Do not change the Step 7 summary labels, spec templates or legal-source steps — only the mapping table, its intro sentence, the output_relpath/hybrid prose and the Step 1 bullet are in scope. Exception: a revised brief.
- Do not add tests or fixtures — prose-only fix.
- Return a mismatch with evidence if the live file differs from the cited line ranges so the mapping cannot be applied as specified.
- Restated: line ~:198 and other files are excluded because they belong to other leaves/contracts; unchanged surfaces stay unchanged. The only exception is a revised brief from A.

## 6. Ordered steps

1. Grep the file for the old mapping keys (the criterion-3 pattern); paste base output.
2. Scan the owned file for other contradiction rows (D5); record findings.
3. Rewrite the Step 4 table per section 4, including the intro sentence documenting the two identification columns and URL-first binding.
4. Update the `output_relpath` paragraph and hybrid-projects note to TYPE-based keys; update the Step 1 bullet.
5. Run criterion 3's grep and eyeball `git diff` for the owned file; paste output.
6. Commit as one fix commit, e.g. `fix: write-content maps IA pages by TYPE plus URL or slug`.

Advisory size: 1 file, ~10 turns.

## 7. Commands

```bash
export AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76
bun run hooks:parity && bun run contracts:verify
```

Run the command's own exit status; do not pipe through grep/head before judging pass/fail.

## 8. Done-when, evidence, report

All seven acceptance criteria pass with pasted grep/diff output and the changed-tests command exits 0. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>

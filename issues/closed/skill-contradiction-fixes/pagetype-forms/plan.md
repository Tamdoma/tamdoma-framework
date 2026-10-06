# Plan: pagetype-forms

Apply the settled C10 decision (debate off; planned directly from brief/design).

## Decisions

- **D1 — arch-create-ia pageType form.** `kit/contracts.md` "pageType Values" + classification rules and `SKILL.md` Step 3.5 already encode the target form (`CUSTOM`, `SECONDARY`, uppercase TYPE). Leave both byte-stable. Only the 31 lowercase cells in the `pageType` column of the five `architecture-template-*.md` change, each to that row's TYPE: `solution-page`→`SOLUTION`, `industry-page`→`INDUSTRY`, `resource-page`→`RESOURCE`, `case-study-page`→`RESOURCE`, `location-page`→`LOCATION` (PLB) / `SERVICE-AREA` (SAB), `service-page`→`SERVICE`, `product-page`→`PRODUCT`, `category-page`→`CATEGORY` or `COLLECTION`, `buying-guide`→`BUYING-GUIDE`, `comparison-page`→`COMPARISON`, `commerce-functional`→`FUNCTIONAL` (ecommerce rows 55–57, TYPE FUNCTIONAL).
- **D2 — Root file keyed by url `/`, not a TYPE field.** The page-assembly `pages[]` handoff row carries only `{slug, url, pageType}` (`handoff-schema.md:386`); TYPE is absent and the handoff format is locked. The TYPE HOME page is definitionally the row at url `/` (contracts.md: HOME = root page "/"), so the strategy gate keys `src/pages/index.astro` on `url == "/"` and every other row on `pageType`. Adding a TYPE field to the handoff is rejected: locked format, and the signal is already derivable.
- **D3 — write-content identifies pages by TYPE + URL/slug.** Rewrite the Step 4 table (`extract-unit-specs.md:599–620`): rename `IA Page Type` → `IA TYPE`, add a `URL or slug` column. URL-keyed rows (`/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/pricing/`, `/cart/`, `/checkout/`, `/account/`, `/wishlist/`, `/order-*`, `/case-studies/*`) bind before TYPE-keyed rows so each named page maps to exactly one `unit_type` regardless of whether the template assigns `CUSTOM` or `SECONDARY` to About/Contact. TYPE rows: `SERVICE`|`SERVICE-LOCATION`|`SERVICE-AREA-COMBO`→`service-page`, `LOCATION`|`SERVICE-AREA`→`location-page`, `SOLUTION`→`solution-page`, `INDUSTRY`→`industry-page`, `RESOURCE`→`resource-page` (with `/case-studies/*`→`case-study-page`), `PRODUCT`→`product-page`, `CATEGORY`|`COLLECTION`→`category-page`, `BUYING-GUIDE`→`buying-guide`, `COMPARISON`→`comparison-page`, `FUNCTIONAL`→`commerce-functional`. Prose keyed to old tokens (`service-*`, `product-*`, `resource-*`/`blog-*` in the hybrid note and `output_relpath` paragraph) is updated to the new keys. `unit_id`/unit_type vocabulary unchanged.
- **D4 — page-assembly gate edit.** Replace the `HOME` row in the strategy table (`page-assembly.md:129–141`) with a url `/` → `src/pages/index.astro` row; the remaining rows stay keyed by `pageType` (`CUSTOM`, `SECONDARY`, named template type → dynamic route). Reword the gate intro to say pages are classified by url and pageType; adjust the checklist item to list url + pageType per page. Frontmatter/`description:` text stays byte-stable (scope 4a; "branches on pageType" remains true).
- **D5 — Scan first, fixes only.** Per standing design each unit scans its owned files for extra contradiction/stale/wrong-fact rows before editing. Evidenced rows found in owned files are fixed in the same fix commit with row records in the implementation report; everything else is recorded as a seed, not fixed. Recorded note: PLB/SAB templates assign TYPE `CUSTOM` to About/Contact while B2B/B2C/ecommerce and the contracts.md emoji legend use `SECONDARY` — a TYPE-column contradiction outside C10 scope; record it, do not fix. D3's URL-first rows keep write-content correct either way.
- **D6 — No test or fixture edits.** All changes are prose in skill docs. `render-ready-core.ts` parses `arch-create-ia/SKILL.md`'s classification table, which is untouched. The K4 two-direction test proof does not apply; proof is the row record plus the named checks not regressing.
- **D7 — No worse than base.** Run the proof commands once at base before edits and again at head; record both results. A check already red at base is reported, not fixed.

## Read-first

1. `issues/open/skill-contradiction-fixes/pagetype-forms/brief.md`, `design.md`
2. `.claude/skills/arch-create-ia/kit/contracts.md` (TYPE registry :12–49; pageType contract :128–141)
3. `.claude/skills/arch-create-ia/SKILL.md` Step 3.5 (:293–316 — parsed by `render-ready-core.ts`; do not edit)
4. `.claude/skills/arch-create-ia/kit/architecture-template-{b2b,b2c,ecommerce,physical-location-business,service-area-business}.md`
5. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 4 :599–622; line 198 trigger is excluded — owned by local-coverage-trigger)
6. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (gate :125–141, branch heading :175)
7. `.claude/workflow/orchestrator/handoff-schema.md` :386 (pages[] row shape — unchanged)
8. Consumers already on the target form: `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md:51–65`, `.claude/skills/design-create-components/kit/contracts.md:83,113–127`
9. `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (why SKILL.md stays byte-stable)

## Interfaces needed

None new. pageType keeps {`CUSTOM`, `SECONDARY`, uppercase TYPE}; IA page identity is (TYPE, url/slug); `pages[]` rows keep `{slug, url, pageType}`.

## Waves

One wave, three units. Disjoint owned paths, no shared test resource, no dependencies.

### Wave 1

**U1 — arch-create-ia templates.** Owns `.claude/skills/arch-create-ia/kit/architecture-template-b2b.md`, `-b2c.md`, `-ecommerce.md`, `-physical-location-business.md`, `-service-area-business.md`. Scan owned files first (D5). Replace the 31 lowercase `*-page` cells in the pageType column per D1; keep TYPE, URL, keyword columns byte-identical.

**U2 — write-content mapping.** Owns `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. Scan first. Rebuild the Step 4 table per D3 (renamed `IA TYPE` column + `URL or slug` column), update the hybrid-note and `output_relpath` paragraph to the new keys, and align the Step 1 "Page types" bullet. Do not touch the line 198 trigger sentence.

**U3 — dev-build-astro strategy gate.** Owns `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`. Scan first. Apply D4: url `/` row → `src/pages/index.astro`, pageType-keyed rows for the rest, `HOME` removed as a pageType value, gate intro and checklist updated.

## Docs affected

Agent docs edited: the three files above (one line each as listed). Human docs: none. `handoff-schema.md`, `site-tree-diagram.md`, `quickref.md`, blueprints: no change (none enumerate the lowercase values).

## Verification

| Done-criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. templates/contracts use only `CUSTOM`/`SECONDARY`/uppercase TYPE | `grep -nE '\| *[a-z]+(-[a-z]+)+ *\| *"' .claude/skills/arch-create-ia/kit/architecture-template-*.md` → zero matches; `grep -c` of corrected cells confirms 31 rows flipped to the row TYPE | a missed lowercase `*-page` pageType cell | seconds | any template edit |
| 1. `HOME`/`CUSTOM`, `SERVICE`/`SERVICE` pairing | `grep -n 'HOME \| CUSTOM' -r kit/architecture-template-*` and row-by-row TYPE=pageType check on `SERVICE` rows (`\| SERVICE \| SERVICE \|`) | wrong token substituted | seconds | any template edit |
| 2. TYPE+URL/slug mapping, renamed column | `grep -nE '\| *(homepage|about|contact|service-\*|location-\*|service-area-\*|privacy|terms|solution-\*|industry-\*|resource-\*|blog-\*|case-study-\*|pricing|product-\*|category-\*|buying-guide-\*|guide-\*|comparison-\*|vs-\*|cart|checkout|account|wishlist|order-\*) *\|' extract-unit-specs.md` → zero in the table; `grep -n 'IA TYPE'` header present; About/contact/privacy/terms/pricing/case-study each resolve to one row | stale lowercase key left in the mapping table | seconds | any Step-4 edit |
| 3. root by url, rest by pageType, no `HOME` pageType row | `grep -nE '\| *HOME *\|' page-assembly.md` → zero; `src/pages/index.astro` row keyed on `/` present | HOME surviving as a pageType value | seconds | any gate edit |
| All. checks not worse than base | `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest` and `bun run test:ecommerce-coverage && bun run test:canonical-section-coherence && bun run test:extract-template-family` at base and head | any regression in destination blocking checks | minutes | before implementation phase close |

Fast leaf; no restart boundaries needed. No credentials are named by the design; `akrogon status` shows no `Missing:` lines, so no operator blocker.

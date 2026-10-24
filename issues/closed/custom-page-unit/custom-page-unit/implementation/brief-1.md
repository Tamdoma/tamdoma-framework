# Sub-brief U1: map-unit-types.ts + Step 4 replacement

## 1. Goal

Move the Step 4 unit-type mapping out of prose into `.claude/skills/write-content/scripts/map-unit-types.ts`, add the `CUSTOM` → `custom-page` mapping and the `UNMAPPED_IA_PAGE` refusal. Plan decisions D1 (script interface), D2 (Step 4 replacement), D3 (new spec fields for custom-page), D9 (SECONDARY refusal; `/shop/` maps to custom-page ignoring wireframes). Leaf criteria C1, C2.

## 2. Acceptance criteria

- `bun .claude/skills/write-content/scripts/map-unit-types.ts <ia_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]`:
  - stdout on every run: YAML `pages:` list, one entry per parsed IA page row with keys `unit_id`, `route`, `type`, `unit_type`, `output_relpath`, `page_title`, `has_child_pages`. `unit_type`/`output_relpath`/`page_title`/`has_child_pages` are `null` on unmatched rows.
  - exit 0 when every row maps; exit 1 when any row maps to nothing, with one stderr line per unmatched row: `UNMAPPED_IA_PAGE <page name> | <TYPE> | <route> | <scope>`. Mapped rows still print on stdout.
  - exit 2 with usage text on missing arguments.
- `unit_id` = last non-empty route segment (`/services/injectables/` → `injectables`), `homepage` for `/`.
- `has_child_pages` = true when any other parsed row's route is a strict path descendant of this row's route (route-prefix on segments, not tree indentation).
- `page_title` = the IA Page Name with tree-drawing characters and a leading emoji stripped, verbatim otherwise.
- `extract-unit-specs.md` Step 4 contains `map-unit-types.ts`, `UNMAPPED_IA_PAGE`, no `| IA TYPE |` table, no `| core-homepage | units/core-homepage |` line; the script call text sits between `### Step 4:` and `### Step 5:`. Keep a one-line semantics statement: URL-keyed rows bind before TYPE-keyed rows. A nonzero exit is `HALT: UNMAPPED_IA_PAGE` forwarding the script's stderr, before any spec, manifest, link map or batch-assignment write.
- Step 3 spec template gains, for `unit_type: custom-page` only: `inputs.page_title` (script value), `inputs.has_child_pages` (boolean), `inputs.sections: null`. Step 2.6 gains a line that custom-page units skip the wireframe section lookup. Step 2.6d's render-ready unit list gains `custom-page`.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/custom-page-unit/.claude/skills/write-content/scripts/allocate-area-facts.ts` — CLI pattern to clone (arg resolution, coded error, exit codes, `import.meta.main`)
- `extract-unit-specs.md` Step 4 (lines ~692–717, the full table below), Step 3 (~320+), Step 2.6, 2.6b, 2.6d
- `custom-page-unit-u1/.claude/hooks/tests/map-unit-types.test.ts` — exact contract under test
- `.claude/skills/arch-create-ia/kit/architecture-template-*.md` `## Page Hierarchy` code blocks — real rows the script parses
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

The Step 4 table to port verbatim into the script:

| IA TYPE | URL or slug | unit_type | Subroutine | Scope |
| HOME | `/` | core-homepage | units/core-homepage | All |
| any | `/about/` | core-about | units/core-about | All |
| any | `/contact/` | core-contact | units/core-contact | All |
| any | `/privacy/`, `/terms/` | legal-page | units/legal-page | All |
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

New row: `CUSTOM` | — | custom-page | units/custom-page | All (applies to CUSTOM rows no URL-keyed row claims, every scope).

`output_relpath` dirs: `core-pages/` for core-homepage/core-about/core-contact; `legal-pages/`; `service-pages/`; `location-pages/`; `solution-pages/`; `industry-pages/`; `resource-pages/`; `case-study-pages/`; `pricing-pages/`; `product-pages/`; `category-pages/`; `buying-guides/`; `comparison-pages/`; `commerce-functional/`; new `custom-pages/` for custom-page.

Hybrid (`--has-ecommerce` on LOCAL/NATIONAL): union the Ecommerce TYPE rows onto the primary scope. NATIONAL scope arg → National rows; LOCAL → Local; ECOMMERCE → Ecommerce. Scope "All" rows apply everywhere. `/pricing/` is National-only: in a LOCAL run it falls to TYPE matching (its template TYPE decides; if the TYPE also has no local mapping it is unmatched → refused).

IA row parsing (same regex family as the test's `templateRows`): inside `## Page Hierarchy` code blocks and flat `## Page Inventory` `- ` lists, rows are `[tree-chars][emoji] Name | /url/ | TYPE | pageType | "kw"`. Strip leading `[\s│├└─-]+`, split `|`, trim; field 1 must start `/`. Strip a leading emoji (`\p{Extended_Pictographic}`) from the name. Parse every row the file lists; do not require a specific heading to appear (the fixture IA uses `## Page Inventory`, templates use `## Page Hierarchy` code blocks — handle both shapes by scanning table-ish lines under either section; if neither exists, scan all `|`-rows after the first heading).

The `<scope>` in the stderr refusal line is the scope argument passed (LOCAL/NATIONAL/ECOMMERCE).

## 4. Change list and needed interfaces

- New file: `.claude/skills/write-content/scripts/map-unit-types.ts` — clone `allocate-area-facts.ts` structure (shebang, `resolveRepoPathField`, coded error class, main guard). Emit YAML via `yaml` or `js-yaml` already in deps (check what allocate-area-facts.ts and package.json use; the test parses stdout with `js-yaml` so any valid YAML object with `pages:` works — safest: use the same lib the repo's scripts use).
- Edit: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Step 4 rewrite, Step 3 custom-page additions, Step 2.6 skip line, Step 2.6d list.
- Chunks that must land first: none (wave 1). Owned paths: the two files above only — touch nothing else. Shared test resource: `map-unit-types.test.ts` is owned by A's plan tests; you run it, never edit it.

## 5. Do-not

- Do not edit any test file. A red or wrong planned test is a mismatch returned to A, never a test fix.
- Do not add mappings for other unmatched TYPEs (SECONDARY rows like `/careers/` `/help/` are the refusal class, by design).
- Do not leave any copy of the mapping table in prose (design 3a: the script is the one owner).
- Do not read wireframes or resolve sections in the script — it outputs the mapping only.
- Do not widen scope: no refactor of allocate-area-facts.ts, no new exports, no changes outside the owned files. Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `allocate-area-facts.ts`, the test file, one template's hierarchy block, and the fixture IA at `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md`.
2. Write `map-unit-types.ts` (new file ~250 lines max; keep it boring: parse rows → classify → print YAML / refusal).
3. Run `bun .claude/skills/write-content/scripts/map-unit-types.ts` (no args) → exit 2.
4. Rewrite Step 4 in `extract-unit-specs.md`; patch Step 3, 2.6, 2.6d.
5. Run the targeted commands in §7 until green.

Size: ~2 files, under 40 turns.

## 7. Commands

Keep every run through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-map-tests -- bun test ./.claude/hooks/tests/map-unit-types.test.ts`
- `akrogon run-check --name u1-step4-docs -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'Step 4'`
- `akrogon run-check --name u1-spec-fields -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'spec fields'`
- `akrogon run-check --name u1-26d -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts -t 'render-ready'`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

(`-t` matches substrings; run exactly as written with the `./` prefix.) Tests asserting `units/custom-page` file/manifests or kit docs are U2's — do not run or repair those.

## 8. Done-when

All §7 commands exit 0 in your worktree; commit your chunk on top of the worktree HEAD (one commit, message `feat(custom-page-unit): map-unit-types script and Step 4 replacement`) and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and check-line results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

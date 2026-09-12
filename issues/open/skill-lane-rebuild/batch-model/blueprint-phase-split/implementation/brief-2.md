# Brief 2: three website blueprints

## 1. Goal

Convert `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` to the route model and split their batch-backed parallelizable phases (plan D1, D3, D6, D8, D9).

## 2. Acceptance criteria

1. In each file, `content-writing-execution` becomes `content-writing-prep` (write-content, `route: prep`, `scope: prep` — the prep phase already exists, only its route is added) / `content-writing` (write-batch, `parallelizable: true`, `scope: execution`) / `content-writing-finalize` (write-content, `route: finalize`, `scope: finalize`).
2. `composition-maps` becomes `composition-maps-prep` (design-create-compositions, `route: prep`) / `composition-maps` (design-compose-batch, `parallelizable: true`) / `composition-maps-finalize` (design-create-compositions, `route: finalize`).
3. `development-data-extraction` becomes `development-data-extraction-prep` (dev-build-astro, `route: data-extraction-prep`, `scope: data-extraction-prep`) / `development-data-extraction` (dev-extract-batch, `parallelizable: true`, `scope: data-extraction`) / `development-data-extraction-finalize` (dev-build-astro, `route: data-extraction-finalize`, `scope: data-extraction-finalize`). `development-component-build` keeps `parallel-with: development-data-extraction` and sits adjacent to the exec phase.
4. `development-page-assembly` becomes the same triple with `page-assembly-prep`/`page-assembly-finalize` routes and scopes; exec skill `dev-assemble-batch`, `parallelizable: true`, `scope: page-assembly`. national-brand and ecommerce gain `parallelizable: true` on the exec phase (it was missing; the phase is batch-backed).
5. `repairs_with` per plan D6: `content-writing-verify`→`write-batch`, `content-quality-check`→`write-batch`, `composition-maps-impeccable-audit`→`design-compose-batch`, `development-foundation-verify`→`dev-extract-batch`, `development-render-verify`→`dev-assemble-batch`.
6. Every remaining `subroutines:` key converts to `route:` or drops per this table (all three files):
   - `information-architecture`: local→drop (default route identical); national→`national-brand`; ecommerce→`ecommerce`
   - `seo-planning`: local→`planning-local`; national→`planning-national`; ecommerce→`planning-ecommerce`
   - `content-writing-verify`, `content-quality-check`→`writing`
   - all `*-impeccable-audit`→drop (default)
   - `mockups`→`variant-planner`; `mockups-content-verify`→`mockup-content`; `mockups-refine`→`mockup-refine`
   - `lens-client-review`→drop; `site-client-review`→`site-review`
   - `design-components`: local→drop (its subs equal default); national/ecommerce→`prep`
   - `analytics-config`→`plan`; `analytics-apply-preflight`→`preflight`; `analytics-apply-execute`→`execute`
   - `development-foundation-verify`→`foundation`; `development-render-verify`→`render`
   - `seo-validation`: local→`validation-local`; national→`validation-national`; ecommerce→`validation-ecommerce`
   - `deployment-prep`→`prep`; `deployment-bringup`→`bring-up`; `deployment-go-live`→`go-live`; `url-indexing`→`index-from-sitemap`
7. `development-render-verify` in national-brand and ecommerce keeps `parallelizable: true` (plan D2 — no batch skill for test-verify).
8. All prose, phase tables, and contract-table references to renamed phases updated: `content-writing-execution`→`content-writing` where it names the exec phase; contract rows whose `produced_by`/`consumed_by`/`blocks_at_target` name a split phase point at the triple member that actually produces/consumes (prep produces for the exec phase; finalize produces for downstream consumers; consumers of a split phase's output name the finalize phase).
9. Zero `subroutines:` keys remain in the three files.

## 3. Read-first list

- `../plan.md` — D1–D10, step 8–10 detail
- `.claude/workspaces/website/blueprints/local-business-website.md` — the reference file; its contract table (~line 1380+) is the densest
- `.claude/workflow/scripts/contracts-verify.ts` — `checkParallelBarrierRows` requires paired `deterministic-deliverable-verification` barrier rows for `parallel-with` phases; keep `development-data-extraction`/`development-component-build` rows naming the exec phase
- `.claude/skills/dev-build-astro/SKILL.md` routes (after brief-1 lands) for the new route names

## 4. Change list

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Frontmatter phase lists plus every body reference: workflow diagrams, phase tables, handoff tables, contract tables, checkpoint lists.

## 5. Do-not

- Do not split `development-component-build` or `development-render-verify` — no batch skill exists (plan D2/L1).
- Do not touch `technical-seo-fix.md` (brief-3 owns it).
- Do not add `repairs_with` to phases not listed in criterion 5.
- Do not change checkpoint flags, actor fields, or `extension_points`.
- Do not invent new contract rows; repoint existing ones. If a row's phase name is ambiguous after the split, prefer the finalize phase for consumers and the prep phase for producers-into-exec.
- Mismatch rule: if a contract row cannot be honestly repointed, return a mismatch naming the row.

Reasons: minimal diff, no scope creep; exception is a revised brief from B.

## 6. Ordered steps

1. local-business-website frontmatter phases (criteria 1–7, 9).
2. local-business-website body references (criterion 8).
3. national-brand-website frontmatter + body.
4. ecommerce-website frontmatter + body.
5. Run section 7 commands; `contracts:verify` exercises the contract tables — repair any finding in these three files.

Advisory size: 3 large files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf`

## 8. Done-when, evidence and report

Criteria 1–9 hold; commands exit 0 or failures are confined to files owned by later briefs (report verbatim).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# One Point of Change for Step Selection & Loading — Slot C

Base checked: `origin/main` (`49106eb475`). Read-only; no paid calls.

## 1. Places Edited Today (Count)

- **Add 1 new step to an existing route = 5–6 edits:** (1) create `subroutines/<partition>/<name>.md`; (2) add ID to `SKILL.md` `routes:<route>`; (3) add row to `SKILL.md` `## Subroutines` catalog table (`scan-skill-shape.ts:442-472`); (4) add entry to `SKILL.md` `context_loading.targets.subroutines` (if library-bearing); (5) regenerate `.claude/hooks/tests/context-loading-coverage.md` (`scan-context-loading.ts:243`); (6) update `batch.units`/`batch.repairs` if batch-dispatched (`context-build.ts:193-217`, 11 batch skills) or catalog test (`custom-page-registration.test.ts:32`).
- **Add 1 new route = 4–8 edits:** above edits for any new step + new `routes:<name>` entry + `route:` line in 1–3 blueprints (219 `route:` lines across 13 blueprints; website trio repeats identical phases until `lean-website-blueprint` merges them).

## 2. Comparing the Four Designs (Live Counts)

Python scan on `origin/main`: **48 routed skills, 238 routes** (165 single-step, 69 multi-step, 4 empty); **99 of 333 unique routed subroutines (29.7%) appear in >1 route** (up to 4 routes, e.g., `arch-extract-competition-data` `output/write-report` & `search/read-google`, `test-verify` `verify/render-coverage`).

| Design | Add step / Add route | 99 shared steps (29.7%) | Batch skills (11) | Catalog table | Consumer blueprints (7a) |
|---|---|---|---|---|---|
| **(a) Route = folder** (`subroutines/<route>/01-*.md`, no `routes:`) | 1 / 2 | **Breaks:** forces ~130+ duplicate step files or symlinks | **Breaks:** `batch.units` picks single steps, not folders | Gone | Safe if folder = old route name, but copied steps drift |
| **(b) Blueprint lists steps** (no `routes:`) | 2–4 (each blueprint) / 1 | Shared by path, but step list copied across blueprints | Still needs `batch.units`/`repairs` | Gone | **Breaks 7a:** renaming/splitting a step breaks consumer blueprints |
| **(c) Libraries inline in `SKILL.md` `routes:`** (no headers) | 2 / 2 | **Drifts:** copies same step's libraries 2–4x across routes | **Breaks:** batch skills never read `routes:` | Delete | Safe (route names stay) |
| **(d) 3a stripped (`routes:` + step `libraries:`, NO list 2, NO catalog)** | **1 edit for step/libs; 2 to wire a brand-new step; 2 for new route** | **Zero duplication:** step owns its libraries once | **Works natively:** `context-build.ts:180-185` reads step header | **Delete** | **100% safe:** old route names stay; old `context_loading` warns until removal |

## 3. Pick, Deletions & The One Failure Point

- **Pick: `(d)` stripped — `routes:` in `SKILL.md` + `libraries:` in the step file, deleting BOTH list 2 and the `## Subroutines` catalog table.** Why: step internals (behavior + libraries) and route composition (which steps run in what order) are two genuinely different facts whenever 29.7% of steps are shared. Separating them gives **one place of change per fact**: edit a step or its libraries -> 1 file (covers all routes + batch skills); reorder a route -> 1 `SKILL.md` block; change a phase -> 1 blueprint `route:` line.
- **What it deletes:**
  1. `context_loading` (list 2) in 20 `SKILL.md` files, `scan-context-loading.ts` (263L), `context-loading-coverage.md`, `package.json:210` (`hooks:verify-libraries`), and `skill-registry.ts:526-558`.
  2. The dead `## Subroutines` catalog table in 48 `SKILL.md` files + `parseCatalogTable`/`checkCatalogPresence`/`checkIdSurjection` (`scan-skill-shape.ts:377-473`) + catalog-table steps in `meta-update-skill-subroutines/subroutines/updater/skill-table.md`.
- **One point of failure:** `.claude/skills/_shared/scripts/context-build.ts` (checked across all routes at `verify` and at dispatch) emits one clear refusal naming the broken link (`<skill> <route>/<step>: missing step`, `invalid frontmatter`, or `missing library <path>`).

## 4. The 10 `!` Inject Lines & Catalog Table

- **Catalog table:** **Delete, do not generate.** `git grep parseCatalogTable origin/main` proves **zero runtime code reads it** (`scan-skill-shape.ts:377-473` is its only reader); it existed for omitted-route local planning (`skill-shape-contract.md:25`), which `context-build.ts:157-172` already refuses.
- **10 `!` inject lines (`_template/SKILL.md:141-150`, 792 lines across 78 skills):** **Cannot collapse to 1 line yet** because Claude Code truncates/persists single `!` stdout past ~30K chars (`context-pages.ts:7-8`: `PAGE_SIZE = 28000`; `context-delivery.ts:3-5`), and **64 of 238 routes** exceed 28 KB today (`max = 225.3 KB` on `dev-build-astro:default`). Do **not** build a generator (adds machinery); copy once from `_template/SKILL.md` (zero edits when adding steps!), and lower `PAGE_COUNT` from 10 -> 3–4 (or 1) after `lean-skill-text`/`lean-batch-context` shrink routes.

## 5. Fit With Operator Rules (`signposts 4a`)

- **Exact fit:** Zero new machinery or generators; **deletes** two duplicate tables (list 2 + catalog) and two scanners (`scan-context-loading.ts` + catalog checks). The only check remaining is pure objective file-existence + valid-YAML parsing in `context-build.ts`.

## Research

- **AWS Architecture Blog**, *"How MHK built a HIPAA-eligible agentic AI solution on Amazon Bedrock"*, **2026-09-30**, `https://aws.amazon.com/blogs/architecture/how-mhk-built-a-hipaa-eligible-agentic-ai-solution-on-amazon-bedrock/`:
  > "The Workflow Engine Controller determines what needs to happen and in what order, while LLM processing agents execute individual steps. This separation lets agent processing scale independently from workflow logic, and it makes the workflow the single source of truth while agents operate only on specific, actionable steps."
  - Mirrors keeping step order in one boundary (`routes:`) while each step file owns its own execution text and `libraries:`.

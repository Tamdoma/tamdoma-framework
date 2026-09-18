# Brief 2: migration engine + subroutine + environment-check + gates

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration`

## 1. Goal

Build the version-migration transaction: a mechanical engine script, its registered subroutine doc, the environment-check rewiring, and the `astro check` gate. Plan decisions D4, D5, D6, D7. Unit 1 has landed `kit/astro-baseline.mjs` (`ASTRO_BASELINE`) and `kit/pattern-package.json` — read them first.

## 2. Acceptance criteria

1. `scripts/migrate-to-baseline.js` (node, stdlib + Playwright resolved from the framework repo's devDependencies) runs the transaction on `<output_path>`:
   a. **Preflight (read-only):** `node --version` >= 22.12; resolved astro version from package.json/lockfile; inspects every shape it would change — package.json scripts, astro.config sitemap-finalizer + site blocks, layout router markers, content config `z` import, `experimental.csp`. Unrecognized shape → exit non-zero naming the file, before any edit. No usable `scripts.build` → halt naming package.json (baseline capture impossible).
   b. **Baseline capture:** copies the project to a temp dir (excluding node_modules/dist/.git), installs, builds unchanged, captures route list, sitemap URL set, and one analytics observation per navigation where configured (Playwright against the copy's own server; counts transport hits per navigation; `skipped` when no analytics markers). Build failure → `MIGRATION_ORIGIN_UNBUILDABLE` naming the build error.
   c. **Migrate on the copy, idempotent steps:** script enforcement (merge missing `dev`/`preview`, never overwrite existing keys), sitemap-finalizer migration + site-URL migration (same recognition logic as environment-check 3B/3C, applied on the copy), router removal per mpa-generation (ViewTransitions/ClientRouter import + emission + `transition:*` attrs + `astro:page-load` bridge → DOMContentLoaded init / pageshow-persisted re-run / pagehide teardown), `z` import split to `astro/zod`, `experimental.csp` → stable key (per unit 1's verified shape), dependency bump to `ASTRO_BASELINE` + `engines.node`. Already-at-or-above baseline → validate, never downgrade, still apply needed structural steps.
   d. **Candidate build + compare:** builds the copy, serves it, compares route list, sitemap URL set, structural form check (form fields/action structure parity — delivery unverified), and the analytics observation (same per-navigation count as baseline).
   e. **Output:** on full pass writes `migration_report` JSON {preflight, baseline, steps applied, comparison, result: applied|halted, routing note "routing changed to multi-page"} plus a unified patch (origin→copy) and the new lockfile to a report dir. On any failure the real project is byte-unchanged. `--apply` flag applies the patch+lockfile to the real project; default is dry-run emitting the artifacts.
2. `subroutines/phases/version-migration.md` exists with frontmatter matching sibling phase docs (name `phases/version-migration`, parent_skill, inputs `output_path` required, outputs `migration_report`) and documents the transaction, halt codes (`MIGRATION_ORIGIN_UNBUILDABLE`, preflight unrecognized-shape halt naming the file), and the reviewed-patch apply step.
3. `dev-build-astro/SKILL.md`: subroutine table row for `phases/version-migration` (inputs `output_path`, outputs `migration_report`) and a `context_loading.targets.subroutines` entry (libraries: csp-security-guide, content-collections-guide). Not added to `routes:` — it is entered from environment-check.
4. `subroutines/phases/environment-check.md`: on the existing-project branch (package.json with `astro` dep + `astro.config.mjs` present), enter `phases/version-migration` before Step 2B/3B/3C; those steps are stated as moved inside the transaction and no longer run in place on existing projects. Step 2B keeps its fresh-project clause. Step 4 decision logic unchanged.
5. `subroutines/phases/verification-gates.md`: Gate 3 commands block gains `npx astro check` before `npm run build`, on the baseline toolchain; zero unclosed-tag errors required.
6. `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.
7. Engine smoke: run the engine against a scratch copy of `test/mpa-navigation/` (already on baseline after unit 4 — if unit 4 hasn't landed, construct a minimal scratch project on astro 5.x with a router-bearing layout) and paste the emitted `migration_report` showing preflight → baseline → steps → comparison → result.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-currency/astro-baseline-migration/plan.md` (D4-D7, implementation notes)
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs`, `kit/pattern-package.json` (unit 1 output)
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` (Step 2B :63-76, 3B :84-91, 3C :93-100 — the recognition logic to reuse)
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` (Gate 3 :212+, commands block)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (target MPA shape), `kit/pattern-astro-config-template.mjs`, `kit/pattern-content.config.template.ts`, `kit/pattern-sitemap-finalizer.cjs`, `kit/pattern-site-url.cjs`
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (server + Playwright pattern to reuse)
- `.claude/skills/dev-build-astro/SKILL.md` (table :394+, context_loading :179+)
- `implement-issue/ponytail.md` (skill folder)

## 4. Change list and needed interfaces

New files: `scripts/migrate-to-baseline.js`, `subroutines/phases/version-migration.md`. Edited files: `SKILL.md`, `subroutines/phases/environment-check.md`, `subroutines/phases/verification-gates.md`.

Interfaces: engine CLI `node scripts/migrate-to-baseline.js <project_path> [--apply] [--report-dir <dir>]`; exit 0 pass, non-zero halt with code on stderr/stdout. `ASTRO_BASELINE` imported from `../kit/astro-baseline.mjs`. Playwright imported from the framework repo's `@playwright/test` (root devDependency) — capture the real binding at module top if needed.

## 5. Do-not, reasons and exceptions

- Do not touch `test/` fixtures or root `package.json` — units 3-4 own those.
- Do not add the subroutine to `routes:` — it is entered from environment-check, not route-dispatched; adding it to a route would change dispatch semantics.
- Do not write a recovery path for unbuildable origins — locked design: halt-and-restore, `MIGRATION_ORIGIN_UNBUILDABLE`.
- Do not let the engine mutate the real project before full pass — byte-unchanged-on-failure is the core guarantee; all edits happen on the temp copy.
- Do not downgrade a project at/above baseline — validate and apply only needed structural steps.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions protect the transaction guarantee and unit boundaries.

## 6. Ordered steps

1. Read unit 1's `ASTRO_BASELINE` + manifest template; read environment-check 3B/3C recognition logic. (All criteria)
2. Write `scripts/migrate-to-baseline.js` — preflight, copy, baseline build+capture, migrate steps, candidate build+compare, report+patch emit, `--apply`. (Criterion 1)
3. Write `subroutines/phases/version-migration.md`. (Criterion 2)
4. Register in `SKILL.md` (table row + context_loading entry). (Criterion 3)
5. Rewire `environment-check.md` existing-project branch. (Criterion 4)
6. Add `astro check` to `verification-gates.md` Gate 3. (Criterion 5)
7. Smoke the engine on a scratch project; paste `migration_report`. (Criterion 7)
8. Run the commands below; paste results. (Criterion 6)

Advisory size: ~5 files (one large new script), under 60 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria met; parity + contracts green; pasted `migration_report` from the smoke run showing the full transaction.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

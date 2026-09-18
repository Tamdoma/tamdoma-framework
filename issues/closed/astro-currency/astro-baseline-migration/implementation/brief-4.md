# Brief 4: mpa-navigation fixture to baseline + astro check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration`

## 1. Goal

Move the materialized-kit fixture `test/mpa-navigation/` and the root devDependencies onto the 7.3.3 baseline, and add the `astro check` step proving zero unclosed-tag errors. Plan decision D9. Units 1-3 have landed — read `kit/astro-baseline.mjs` and `kit/pattern-package.json` first.

## 2. Acceptance criteria

1. `test/mpa-navigation/package.json` deps match the baseline manifest: astro 7.3.3, @astrojs/sitemap 3.7.4, plus @astrojs/check 0.9.10 + typescript 6.0.3 (needed for `astro check`); `@playwright/test` stays 1.63.0; `scripts.check` = `astro check` added.
2. Root `package.json` devDependencies: `astro` → `^7.3.3`, `@astrojs/sitemap` → `^3.7.4` (or exact, matching how the fixture resolves); `@astrojs/check` + `typescript` added if the fixture's `bun install` needs them hoisted — verify by running it.
3. `test/mpa-navigation/bun.lock` regenerated via `bun install` in the fixture dir; root `bun.lock` regenerated if root package.json changed.
4. `test/mpa-navigation/run.js` gains an `astro check` step after `astro build` asserting zero errors (unclosed-tag errors specifically must be zero; fail the run on any error).
5. `bun run test:mpa-navigation` green end to end on 7.3.3: build, `astro check`, serve, Playwright spec, all gates.
6. `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify` pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-currency/astro-baseline-migration/plan.md` (D9, implementation notes)
- `.claude/skills/dev-build-astro/kit/{astro-baseline.mjs,pattern-package.json}` (unit 1)
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — `package.json`, `run.js`, `astro.config.mjs`, `src/`, `e2e/mpa.spec.ts`
- Root `package.json` (:37-49 scripts, devDependencies)
- `implement-issue/ponytail.md` (skill folder)

## 4. Change list and needed interfaces

Edited: `test/mpa-navigation/package.json`, `test/mpa-navigation/bun.lock`, `test/mpa-navigation/run.js`, root `package.json`, root `bun.lock`. Possibly `test/mpa-navigation/astro.config.mjs` or `src/` files if 7.3.3 surfaces drift (e.g., config keys renamed) — fix only what the build/check actually reports.

## 5. Do-not, reasons and exceptions

- Do not touch kit templates, `scripts/migrate-to-baseline.js`, `test/version-migration/`, or subroutine docs — other units own them.
- Do not weaken the Playwright spec or drop gates to get green — a real 7.3.3 incompatibility is a mismatch return with evidence, not a silent workaround.
- Do not change `@playwright/test` from 1.63.0 — pinned to installed browsers.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions keep the fixture an honest materialization of the kit on the baseline.

## 6. Ordered steps

1. Update fixture + root package.json to baseline; `bun install` both; regenerate lockfiles. (Criteria 1-3)
2. Run `bunx astro build` in the fixture; fix only reported drift. (Criterion 5)
3. Add the `astro check` step to `run.js`. (Criterion 4)
4. Run `bun run test:mpa-navigation` until green; paste output. (Criterion 5)
5. Run the commands below; paste results. (Criterion 6)

Advisory size: ~5 files, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration
bun run test:mpa-navigation
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria met; pasted `test:mpa-navigation` output showing build + `astro check` (zero errors) + Playwright + gates green on 7.3.3.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

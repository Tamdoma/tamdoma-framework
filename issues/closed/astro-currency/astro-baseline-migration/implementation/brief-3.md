# Brief 3: version-migration fixtures + CI runner

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration`

## 1. Goal

Five origin fixtures under `test/version-migration/` plus a `run.js` CI runner proving the migration route end to end. Plan decision D8. Units 1-2 have landed: `kit/astro-baseline.mjs`, `kit/pattern-package.json`, `scripts/migrate-to-baseline.js`, `subroutines/phases/version-migration.md` — read them first.

## 2. Acceptance criteria

1. `test/version-migration/origin-astro5/`: builds standalone on astro 5.x (`bun install && bunx astro build` green); router-bearing layout (`<ViewTransitions />` or equivalent for the installed 5.x), content config with `z` from `astro:content`, `experimental.csp` in astro.config, minimal Analytics component emitting a `googletagmanager.com/gtag/js?id=` request per navigation (consent-granted default), committed lockfile. **Site constraint (verified by unit 2):** the placeholder `site: 'https://[your-domain].com'` cannot build on 5.x or 6.4.7 (invalid URL), and a literal URL halts the engine's preflight as unrecognized — so buildable fixtures must use `site: resolveSiteUrl(...)` with a byte-equal `site-url.cjs` copy from `kit/pattern-site-url.cjs` (migrated state; the engine sets `SITE` for builds). The site-URL migration step is then a no-op on these fixtures — acceptable; it is covered by the engine's own transform checks.
2. `test/version-migration/origin-astro6/`: builds standalone on astro 6.4.7 with a working layout; verify against the installed 6.4.7 whether `ViewTransitions` still exists (deprecated) or `ClientRouter` is the marker — use whichever the version actually accepts; same `resolveSiteUrl` site constraint; `experimental.csp` only if 6.4.7 still accepts it (verify — `security.csp` is stable since 6.0; if experimental errors, drop it from this fixture and note it); committed lockfile.
3. `test/version-migration/origin-missing-scripts/`: package.json with `astro` dep but no usable `scripts.build` → engine halts in preflight naming package.json; fixture byte-identical after the run.
4. `test/version-migration/origin-half-upgraded/`: astro dependency bumped toward baseline but router still present in the layout → `MIGRATION_ORIGIN_UNBUILDABLE`; fixture untouched.
5. `test/version-migration/origin-unrecognized-config/`: an authored astro.config shape the preflight does not recognize → halt naming the file; fixture untouched.
6. `test/version-migration/run.js` (mpa-navigation `run.js` precedent): for each fixture, snapshot the tree (file list + hashes), invoke `scripts/migrate-to-baseline.js`, assert the expected outcome — two origins produce `result: applied` reports with route/sitemap/form comparisons passing, the analytics observation non-skipped with per-navigation hit parity, and the "routing changed to multi-page" note; three negatives produce the named halt and byte-identical trees. Prints PASS/FAIL per fixture, exit non-zero on any failure.
7. Root `package.json` gains `"test:version-migration": "node .claude/skills/dev-build-astro/test/version-migration/run.js"`.
8. `bun run test:version-migration` green; `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify` pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-currency/astro-baseline-migration/plan.md` (D8, implementation notes)
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (unit 2 — its CLI, halt codes, report shape)
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — `run.js` (orchestrator pattern), `package.json`, `astro.config.mjs`, `src/` (fixture shape to copy), `e2e/mpa.spec.ts` (measurement pattern)
- `.claude/skills/dev-build-astro/kit/{pattern-astro-config-template.mjs,pattern-layout-template.astro,pattern-package.json,astro-baseline.mjs}`
- `implement-issue/ponytail.md` (skill folder)

## 4. Change list and needed interfaces

New dir `test/version-migration/` with five fixture subdirs + `run.js`. Edited: root `package.json` (one script line).

Interfaces: engine CLI `node scripts/migrate-to-baseline.js <project_path> [--report-dir <dir>]`; `migration_report` JSON `result: applied|halted` + halt code. Fixtures install their own deps on demand via `bun install` (mpa-navigation precedent); Playwright resolves from the framework repo root, not per-fixture.

## 5. Do-not, reasons and exceptions

- Do not modify `scripts/migrate-to-baseline.js`, subroutine docs, `SKILL.md`, or kit files — units 1-2 own them; a defect found there is a mismatch return with evidence, not a local fix.
- Do not share node_modules or lockfiles between fixtures — each is an independent origin.
- Do not weaken halt assertions to substring/exit-code-only checks — byte-identity is the criterion; snapshot and compare.
- Do not install Playwright inside fixtures — it resolves from the framework repo's devDependencies.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions keep the engine contract honest and fixtures independent.

## 6. Ordered steps

1. Read the engine's CLI/report contract and the mpa-navigation fixture shape. (All criteria)
2. Verify astro 6.4.7's router marker (`npm view astro@6.4.7` / scratch install): does `astro:transitions` still export `ViewTransitions` or only `ClientRouter`? Record the answer. (Criterion 2)
3. Build `origin-astro5/` and `origin-astro6/`; confirm each builds standalone before wiring the runner. (Criteria 1, 2)
4. Build the three negative fixtures. (Criteria 3-5)
5. Write `run.js` with snapshot/hash byte-identity assertions and per-fixture expected outcomes. (Criterion 6)
6. Add the root script; run `bun run test:version-migration` until green; paste output. (Criteria 6-8)
7. Run the commands below; paste results. (Criterion 8)

Advisory size: ~6 fixture dirs + runner + root package.json, under 60 turns. Fixture installs are network-bound; budget accordingly.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration
bun run test:version-migration
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria met; `bun run test:version-migration` green with pasted output showing two applied migrations and three byte-identical halts; parity + contracts green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

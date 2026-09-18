# Brief 1: kit baseline + version statements

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration`

## 1. Goal

Record the tested Astro 7.3.3 baseline in the dev-build-astro kit and bring every version-stating surface current. Plan decisions D1, D2, D3.

## 2. Acceptance criteria

1. `kit/astro-baseline.mjs` exports `ASTRO_BASELINE` (named export) with exact versions: `astro: '7.3.3'`, `svelte: '9.0.1'`, `svelteFramework: '5.57.0'`, `sitemap: '3.7.4'`, `sharp: '0.35.4'`, `tailwindcss: '4.3.3'`, `tailwindcssVite: '4.3.3'`, `check: '0.9.10'`, `typescript: '6.0.3'`, `nodeEngine: '>=22.12.0'`. (Key names are your choice; values are fixed.)
2. `kit/pattern-package.json` is a valid package.json template: `type: module`; `scripts` = `dev`/`build`/`preview`/`check` (`"check": "astro check"`); `dependencies` = astro, @astrojs/svelte, svelte, @astrojs/sitemap, sharp, tailwindcss, @tailwindcss/vite at the D1 versions; `devDependencies` = @astrojs/check, typescript; `engines.node = '>=22.12.0'`. `kit/README.md` gains an entry for both new files.
3. `kit/pattern-astro-config-template.mjs`: header `(v5.x)` updated to the baseline; the `experimental: { csp: ... }` block (:115-122) replaced by the stable CSP config key **as verified against astro@7.3.3's published type definitions** (install astro@7.3.3 in a scratch dir and read its config types — do not guess the key shape; if no stable key exists, remove the experimental block and note it in the report).
4. `kit/pattern-content.config.template.ts`: `z` imported from `astro/zod` (verify the export exists in astro@7.3.3); `defineCollection` stays on `astro:content`. Header comment updated.
5. `libraries/csp-security-guide.md`: both `experimental.csp` examples (:7-48) rewritten to the verified stable key; "Astro 5.9+" wording updated.
6. `libraries/testing-setup.md`: `node-version: 20` → `22` at :309 and :319.
7. `libraries/content-collections-guide.md`: `z` import → `astro/zod` (:13); `src/content/config.ts` → `src/content.config.ts` (:11); any other `z`-from-`astro:content` occurrences in the file fixed.
8. `libraries/islands-patterns.md`: "Server Islands (Astro 5.x)" (:103) → baseline wording.
9. `subroutines/phases/whole-skill-default.md`: Phase 2 setup writes `package.json` from `kit/pattern-package.json` (replacing ad-hoc dependency installs where they conflict); docs lookup `version:` (:228) pins to the kit baseline constant instead of "installed astro version or latest"; the `npm install tailwindcss @tailwindcss/vite` line (:750) references the manifest template versions.
10. `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-currency/astro-baseline-migration/plan.md` (D1-D3, implementation notes)
- `.claude/skills/dev-build-astro/kit/{pattern-astro-config-template.mjs,pattern-content.config.template.ts,pattern-package.json(new),astro-baseline.mjs(new),README.md}`
- `.claude/skills/dev-build-astro/libraries/{csp-security-guide,testing-setup,content-collections-guide,islands-patterns}.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (:223-260, :750)
- `implement-issue/ponytail.md` (skill folder)

## 4. Change list and needed interfaces

New files: `kit/astro-baseline.mjs`, `kit/pattern-package.json`. Edited files: `kit/README.md`, `kit/pattern-astro-config-template.mjs`, `kit/pattern-content.config.template.ts`, `libraries/csp-security-guide.md`, `libraries/testing-setup.md`, `libraries/content-collections-guide.md`, `libraries/islands-patterns.md`, `subroutines/phases/whole-skill-default.md`.

Interface produced for later units: `ASTRO_BASELINE` named export consumed by `scripts/migrate-to-baseline.js` (unit 2) and by docs-lookup-points (`version_source: file:`).

## 5. Do-not, reasons and exceptions

- Do not touch `subroutines/phases/environment-check.md`, `verification-gates.md`, `version-migration.md`, `scripts/`, `test/`, `SKILL.md`, or root `package.json` — units 2-4 own those.
- Do not use `^`/`~` ranges or `latest` in the manifest template — the baseline is exact-pinned by locked decision.
- Do not invent the stable CSP key shape — verify against installed astro@7.3.3 types. If verification contradicts this brief, return a mismatch with evidence instead of guessing.
- Do not add svelte to `dependencies` under a different assumption — @astrojs/svelte@9.0.1 peer-requires `svelte@^5.43.6` and `typescript@^5.3.3||^6.0.0`; both must be present.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist to keep unit boundaries clean and the baseline exact; violating them silently breaks later units.

## 6. Ordered steps

1. Scratch-verify: `npm pack astro@7.3.3` or install into a temp dir; read its config type definitions for the stable CSP key and confirm `astro/zod` is exported. Record findings. (Criteria 3, 4)
2. Write `kit/astro-baseline.mjs` + `kit/pattern-package.json`; update `kit/README.md`. (Criteria 1, 2)
3. Update `pattern-astro-config-template.mjs` and `pattern-content.config.template.ts`. (Criteria 3, 4)
4. Update the four libraries. (Criteria 5-8)
5. Update `whole-skill-default.md` Phase 2 + docs lookup + tailwind line. (Criterion 9)
6. Run the commands below; paste results. (Criterion 10)

Advisory size: ~10 files, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-baseline-migration
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria met; parity + contracts green; the verified CSP key shape and `astro/zod` confirmation pasted in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Plan: astro-baseline-migration

Debate off (`debate: "no"`); synthesized directly from brief + locked design. Prerequisite astro-mpa-generation is closed and merged (MPA layout, Check 23, `test/mpa-navigation/` fixture + `run.js` precedent).

## Read first

- `issues/open/astro-currency/astro-baseline-migration/brief.md`, `design.md`
- `.claude/skills/dev-build-astro/SKILL.md` — subroutine table (:394+), `context_loading.targets.subroutines` (:179+), routes (:338+)
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — Step 2B (:63-76), Step 3B (:84-91), Step 3C (:93-100), Step 4 decision table (:102+)
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` — Gate 3 (:212+), commands block
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 2 setup (:233-260), docs lookup (:223-231), tailwind install (:750)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — header (:2), experimental CSP (:115-122)
- `.claude/skills/dev-build-astro/kit/pattern-content.config.template.ts` — `z` import (:15), loaders (:23-26)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — MPA listener contract (post-mpa-generation)
- `.claude/skills/dev-build-astro/libraries/{csp-security-guide,testing-setup,content-collections-guide,islands-patterns}.md`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — fixture shape, `run.js` orchestrator, `e2e/mpa.spec.ts` measurement pattern
- `.claude/skills/_shared/scripts/inject-context.ts` — `subroutineFile()` resolution (:188-194)
- `issues/closed/astro-mpa-default/astro-mpa-generation/plan.md` — D1 listener contract, criterion 5 measurement definition
- `issues/open/docs-grounding/docs-lookup-points/design.md` — baseline constant consumption (`version_source: file:`)

## Decisions

- **D1 — Baseline constant.** New `kit/astro-baseline.mjs` exports `ASTRO_BASELINE` (named export): `{ astro: '7.3.3', svelte, sitemap, sharp, tailwindcss, tailwindcssVite, check, typescript, nodeEngine: '>=22.12.0' }`. Exact pinned versions for all packages; implementer fills integration versions from the tested 7.3.3 install, not `latest`. This is the single version source; every other surface reads or restates it.
- **D2 — Manifest template.** New `kit/pattern-package.json`: `type: module`, `scripts` {dev/build/preview/check}, `dependencies` {astro, @astrojs/svelte, @astrojs/sitemap, sharp, tailwindcss, @tailwindcss/vite} at D1 versions, `devDependencies` {@astrojs/check, typescript}, `engines.node: '>=22.12.0'`. `kit/README.md` gains an entry. `whole-skill-default.md` Phase 2 writes package.json from this template instead of ad-hoc installs; docs lookup (:228) pins `version:` to the baseline constant.
- **D3 — Kit currency.** `pattern-astro-config-template.mjs`: header `(v5.x)` → baseline; `experimental.csp` block → stable top-level `csp` key per the updated CSP guide. `pattern-content.config.template.ts`: `z` from `astro/zod` (split from `defineCollection` which stays on `astro:content`). `libraries/csp-security-guide.md`: stable `csp` config replaces `experimental.csp` in both examples (:7-48). `libraries/testing-setup.md`: `node-version: 20` → `22` (:309, :319). `libraries/content-collections-guide.md`: `z` import → `astro/zod`, `src/content/config.ts` → `src/content.config.ts` (:11-13). `libraries/islands-patterns.md`: "Server Islands (Astro 5.x)" → baseline wording (:103).
- **D4 — version-migration subroutine.** New `subroutines/phases/version-migration.md`, inputs `output_path`, outputs `migration_report` {preflight, baseline, comparison, applied|halted, routing note}. Registered in SKILL.md: subroutine table row, `context_loading.targets.subroutines` entry (libraries: csp-security-guide, content-collections-guide). Not added to `routes:` — it is entered from environment-check, same as other non-route subroutines; `inject-context.ts` resolves it by name.
- **D5 — Migration engine.** New `scripts/migrate-to-baseline.js` (node, no deps) implements the transaction mechanically so the subroutine is executable and CI-testable: (1) preflight — `node --version` >= 22.12, resolved astro version, inspect every shape it would change (package.json scripts, astro.config sitemap/site blocks, layout router markers, content config `z` import, `experimental.csp`); halt naming the file on unrecognized shape, before any edit; (2) copy project to a temp dir, `bun install`, build unchanged, capture route list + sitemap URL set + one analytics observation per navigation where configured (Playwright against own server, mpa-generation criterion 5 semantics); unbuildable copy → halt `MIGRATION_ORIGIN_UNBUILDABLE` naming the build error; (3) apply idempotent steps on the copy: script enforcement (2B), sitemap finalizer + site-URL migrations (3B/3C recognition logic), router removal per mpa-generation D1/D2, `z` import split, `experimental.csp` → stable `csp`, dependency bump to `ASTRO_BASELINE`, engines.node; already-at-or-above baseline → validate, never downgrade, still apply needed structural steps; (4) build the copy, serve it, compare routes + sitemap URL set + structural form check (delivery unverified) + analytics observation; (5) on full pass emit `migration_report` + a reviewed patch (diff origin→copy) and the new lockfile; on any failure the real project is byte-unchanged. Report states routing changed to multi-page (criterion 5).
- **D6 — environment-check rewiring.** On the existing-project branch (`package.json` with `astro` dep + `astro.config.mjs` present), enter `phases/version-migration` before Step 2B/3B/3C; those steps move inside the transaction (D5 step 3) and no longer run in place. Step 2B keeps its fresh-project clause (scripts written at creation from D2 template). Step 4 decision logic unchanged; a halted migration surfaces the halt code and the real project is untouched.
- **D7 — verification-gates `astro check`.** Gate 3 commands block gains `npx astro check` before `npm run build`, on the baseline toolchain; the check script comes from the D2 manifest (`"check": "astro check"`). Zero unclosed-tag errors required on the materialized kit.
- **D8 — Fixtures + CI runner.** New `test/version-migration/` with `run.js` (mpa-navigation precedent) and five fixtures: `origin-astro5/` (5.x, router-bearing layout, builds standalone), `origin-astro6/` (6.4.7, working layout, builds standalone), `origin-missing-scripts/` (no dev/build/preview scripts → preflight halt, byte-identical after), `origin-half-upgraded/` (astro bumped, router still present → `MIGRATION_ORIGIN_UNBUILDABLE`, untouched), `origin-unrecognized-config/` (authored config shape preflight doesn't recognize → halt naming the file, untouched). Origin fixtures carry an Analytics component + consent config so the observation comparison runs. Each fixture has its own package.json + committed lockfile; `run.js` installs on demand like mpa-navigation. Root `package.json` gains `test:version-migration`.
- **D9 — mpa-navigation fixture to baseline.** `test/mpa-navigation/package.json` and root `package.json` astro/@astrojs/sitemap devDeps bump to the D1 baseline; `bun.lock` regenerated; `run.js` gains an `astro check` step asserting zero unclosed-tag errors (criterion 4 evidence on the materialized kit).

## Acceptance criteria (per brief)

1. `kit/` records the baseline: `pattern-package.json` exact versions + `engines.node >=22.12.0`; config template, content config (`z` from `astro/zod`), csp-security-guide (stable key), testing-setup (Node 22) current; `ASTRO_BASELINE` exported by name from `kit/astro-baseline.mjs`.
2. `version-migration.md` registered in SKILL.md (table + context_loading) so `inject-context.ts` resolves it; environment-check enters it before 2B/3B/3C on the existing-project branch; transaction semantics per D5 including `MIGRATION_ORIGIN_UNBUILDABLE`, no-downgrade validation, and byte-unchanged-on-failure.
3. Five fixtures behave per D8: two origins build standalone and pass the route in CI; three negative fixtures halt with the named outcome and stay byte-identical.
4. `verification-gates.md` runs `astro check` + build on the baseline; zero v7 unclosed-tag errors on the materialized kit (mpa-navigation fixture).
5. Run output states routing changed to multi-page; `bun run hooks:parity && bun run contracts:verify` pass.

## Verification

- `bun run test:version-migration` — all five fixtures: two migrations pass with comparison reports, three halts verified byte-identical
- `bun run test:mpa-navigation` — passes on the 7.3.3 baseline including the new `astro check` step
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount` — still green
- `bun run hooks:parity && bun run contracts:verify`
- `bun install` after root package.json changes; fixture lockfiles committed

## Open limitation

The migration engine's shape recognition covers the shapes named in the brief (scripts, sitemap/site blocks, router markers, `z` import, `experimental.csp`); a consumer project carrying any other authored config shape halts by design — widening recognition is a later leaf, not a fallback. Whether Astro 6.4.7 still ships `ViewTransitions` (deprecated) vs removed is verified against the installed package during implementation; the 6.4.7 fixture's layout uses whichever router marker that version actually accepts.

## Dependencies

Blocked-by astro-mpa-generation — closed. docs-lookup-points consumes `ASTRO_BASELINE` (its own leaf; this plan only fixes the export name and file).

## Implementation notes (2026-09-18)

Constraints discovered during synthesis grounding, refining D1/D5/D8:

- Resolved baseline versions (npm registry, 2026-09-18): astro 7.3.3, @astrojs/svelte 9.0.1, @astrojs/sitemap 3.7.4, sharp 0.35.4, tailwindcss 4.3.3, @tailwindcss/vite 4.3.3, @astrojs/check 0.9.10, typescript 6.0.3 (@astrojs/check peers ^5||^6), svelte 5.57.0 (@astrojs/svelte peers svelte ^5.43.6 — svelte must be a direct dependency in the manifest template).
- The stable CSP config key shape and the `astro/zod` export must be verified against the installed astro@7.3.3 type definitions, not guessed — install it in a scratch dir or read the published package types.
- Preflight interpretation (criterion 3): a package.json with no usable `scripts.build` halts preflight naming package.json — baseline capture is impossible without a build entry. Script enforcement inside the transaction merges missing `dev`/`preview` keys when `build` exists; it never overwrites existing keys.
- The engine resolves Playwright from the framework repo's devDependencies (root package.json already carries @playwright/test 1.63.0); fixtures do not each install Playwright.
- Analytics observation "where configured": fixtures carry a minimal gtag/js loader with a test measurement ID and consent-granted default; the observation counts transport hits per navigation. Projects without analytics markers skip the observation (report records `skipped`).

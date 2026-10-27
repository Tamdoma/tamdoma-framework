# Design: committed-production-site

## Binding decisions, verbatim

### Fresh-clone SITE source

Source: issues/chart/astro-config-site-loading/forks/fresh-clone-site-source.md


2026-10-27, operator: "1a | 2a"

Q1 (1a): commit a URL-only `.env.production` (`SITE=<canonical URL>`). Setup writes it from the handoff `site_url` instead of writing SITE to the gitignored `.env`. Process SITE and CF_PAGES_URL keep precedence; no source still halts `SITE_URL_MISSING`; helper bytes unchanged. Binding avoidance mechanisms: a check rejects any key other than SITE in `.env.production`; `.env.production` is whitelisted in `pattern-gitignore`; the migrator writes the file only from an approved canonical value and never from its injected localhost, otherwise the halt stays. Accepted costs: a domain change edits one committed line; existing sites gain the file at their next upgrade when the value is supplied. Foreclosed: halt with remedy message, `.env.development` fallback, deriving the URL from repo metadata.

Q2 (2a): static previews use the production canonical URL, which the committed file supplies with no deploy-code change. Accepted cost: preview sitemaps and canonicals name the production host. Before handoff the door checks whether static Workers preview URLs are served noindex. Foreclosed: deferring previews.

Door check recorded for Q2 (2026-10-27): `_shared/libraries/csp/scripts/write-policy.ts` writes the `https://:version.:subdomain.workers.dev/*` rule with `X-Robots-Tag: noindex` into every static site's `public/_headers` (`WORKERS_DEV_RULE`). Probe P-headers (2026-10-16, `issues/chart/workers-deploy-run/forks/headers-owner.md`) observed it on the workers.dev host and on a version URL. Static previews on `*.workers.dev` are therefore noindex. This leaf adds no indexing work.

### Existing-site upgrade

Source: issues/chart/astro-config-site-loading/forks/existing-site-upgrade.md


2026-10-27, operator: "2a - that's through admin-factory-update skill, right?"

Migrator rewrites automatically, idempotent, refusing unrecognized shapes. Operator question answered in the round reply: factory update delivers the migrator, the next dev-build-astro run on the site applies it. Downstream repos are not edited by this chart. Foreclosed: detection-only with hand edits.

Applies here only to the migrator's `.env.production` write: it is idempotent, it is delivered by factory update and applied on the next dev-build-astro run, and downstream repos are not edited.

### Check strictness

Excluded from this leaf. config-helper-require owns the helper-loading analyzer. The non-SITE key check here is a separate rule from the fresh-clone decision.

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

How it applies here:
- This is new behavior. Each criterion shows one deliberate break turning its test red. For example, drop the gitignore whitelist line and criterion 1 goes red under the preceding broad `.env*` rule. Under the kit file alone, `.env.production` is already unignored today. (B,C) Remove `.env.production` and criterion 2's build halts.
- Criteria 2 and 6 need a real production-mode `astro build` of a temp tracked-file clone, because only that shows the committed file reaching `Astro.site`. The precedence cases in criterion 3 may instead call the installed Vite `loadEnv` plus the unchanged `site-url.cjs`, which runs the actual precedence code. (A,B) Do not reuse `test:mpa-navigation` or `test:version-migration` as is: both inject `SITE: 'http://localhost'`, and process SITE outranks the file. Follow the scrubbed pattern in `dev-cf-workers-deploy/test/emdash-build-site.test.ts`. (C) The fresh-clone case uses a temporary git repo inside the test, which standing design does not count as machinery.
- When building the no-SITE red case, control every production env file Vite reads (`.env`, `.env.local`, `.env.production`, `.env.production.local`) and scrub process SITE and CF_PAGES_URL. This mirrors `emdash-build-site.test.ts`'s `envFilesIn` guard.
- Criteria 1, 4 and 5 use the cheapest boundary: `git check-ignore` in a temp repo, the architecture check over fixtures, and the migrator over origins.
- No outside calls, no grants, no live runs.

## Leaf architecture

Owned surfaces, all under `.claude/skills/dev-build-astro/` unless named otherwise:

- `kit/pattern-gitignore`: add `!.env.production` beside `!.env.development`, under a comment that says it holds URL-only config. Its current patterns do not ignore `.env.production`, but the whitelist is the binding guard against a broader site pattern.
- `kit/pattern-env.example`, `kit/README.md` (the env table and the Multi-Environment URL Strategy tier 3 and workflow lines), `subroutines/phases/setup.md` (the `.env` write instruction and the tree listing), `SKILL.md` frontmatter `site_url` description and the same "written to <output_path>/.env as SITE" description in `subroutines/analytics/{apply-config,gtm,consent-lifecycle,ga4-direct}.md`, `subroutines/phases/{team-data-integration,build-verify,whole-skill-default}.md`, `subroutines/targeted/{failing-checks,missing-fields,rendered-review}.md`, and `subroutines/phases/post-build-gate.md` ("the build supplies SITE through `.env` from the handoff `site_url`"). (B,C) Find them with `grep -rn "\.env" .claude/skills/dev-build-astro --include=*.md`; this list is the review's count, not a contract. These docs describe `.env.production` as the committed production source. `.env.development` stays the dev source.
- Architecture checks (`scripts/lib/architecture/`, run by `verify-astro-architecture.js` and the post-build gate): a rule that fails when `<project>/.env.production` exists and holds any key other than SITE. An absent file passes, because process SITE stays a valid source.
  - Open for the plan: which check file hosts the rule and its finding text. `site-url-check.js` is the natural home, since it already owns SITE resolution.
- `scripts/migrate-to-baseline.js`: gains an input carrying the approved canonical URL. With it, the migrator writes `.env.production` holding exactly `SITE=<url>` and leaves an existing identical file unchanged.
  - Open for the plan: an existing `.env.production` with a different SITE or extra keys. Halt or rewrite? The binding decision fixes only "never from its injected localhost, otherwise the halt stays".
  - `defaultSiteEnv` (`SITE: 'http://localhost'` for its own capture builds) stays a process-env injection for builds and never reaches a file.
  - Open for the plan: the input's flag name and validation (https URL, no path).
- `subroutines/phases/version-migration.md` (its **Input** section) and the `SKILL.md` Subroutines row for `phases/version-migration`: both gain the optional `site_url` input. (B) The phase passes the handoff `site_url` to the migrator when it is present. The dev-build-astro `site_url` input is declared at `SKILL.md` frontmatter. When absent, it says the file is not written and the site keeps halting until SITE is supplied.

Consumers relying on changed state:
- `site-url.cjs` (bytes unchanged) reads file SITE from `loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '')` in the config templates. Vite's `loadEnv` reads `.env.production` in production mode, and mode files win over `.env`. No helper change is needed.
- `cast-draft-changelog/scripts/derive-canonical.ts` already reads `.env.production` before `.env`. It gains a populated source and needs no change.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` keeps setting SITE on the production trigger. Process SITE wins, so the trigger value and the file must agree. Both come from the canonical host. No deploy-code change, per Q2.

Exclusions:
- EmDash conversion (`dev-build-emdash/scripts/write-profile.ts`) edits the static project in place. It neither writes nor deletes env files, and `export.ts` `computeWrittenPaths` lists only what conversion writes. So a site that has `.env.production` before conversion keeps it. The EmDash template resolves SITE through the same `loadEnv` call, so criterion 6 needs no EmDash code change. If a test shows otherwise, the fix is in this leaf. (A,B)
- Held disagreement (B vs A): EmDash sites converted before this leaf, which have no `.env.production`, are not given one here. B: the fresh-clone lock does not exclude EmDash, so this leaves a gap. A: no EmDash upgrade path carries an approved canonical value today, and adding one would be new scope. Their deploy builds keep getting SITE from the build triggers (`deploy-core.ts`), and a fresh-clone local build halts with the real `SITE_URL_MISSING`. The door reports this to the operator as possible new intake.
- Helper bytes, resolution order and the `SITE_URL_MISSING` halt stay unchanged.
- Helper loading (`createRequire`) is owned by config-helper-require, which this leaf is blocked by.
- Downstream repos are not edited. Each site gains the file at its next dev-build-astro run when the canonical value is supplied.
- No noindex or deploy-trigger work. The door check above records that preview noindex already exists.
- Nothing under `issues/`.

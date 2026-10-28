# Review A — committed-production-site (initial, blind)

Base: `022d40cf15ac530c38067dde918be9600bbf799d`
Reviewed head: `0b22b21f8` (diff `022d40cf1..0b22b21f8`, 5 commits incl.
trailer-only `0b22b21f8`)

## Scope checked

- `site-url-check.js`: env rule parses `.env.production` only when present;
  `SITE=`/`export SITE=` accepted, all else appends a finding; message is
  `SITE_ENV_FOREIGN_KEY` for env-only failures, `SITE_URL_PAIR_STALE` when
  pair findings coexist — matches plan D1 verbatim.
- `verify-astro-architecture.js`: three `env-*` self-test cases added with
  `copyHelper: true`, matching the fixtures' bound configs.
- `migrate-to-baseline.js`: `--site-url` validated to bare https origin
  (`MIGRATION_USAGE`), `classifyEnvProduction` absent/migrated/unrecognized,
  preflight refusal only under the flag, `stepEnvProduction` exported and
  registered; writes ride temp-copy → `buildPatch` → `--apply`; matches D2–D4.
- `pattern-gitignore`: `!.env.production` whitelist line + comment.
- Doc diff (20 files): `setup.md` writes `.env.production` holding
  `SITE=<site_url>` and no `.env` write; `SKILL.md` frontmatter +
  version-migration row; `version-migration.md` gains `site_url` input,
  `[--site-url <url>]` invocation, halt note; `environment-check.md` passes
  `site_url` when the handoff carries it; `post-build-gate.md` row fixed;
  10 stale-claim files reworded; `kit/README.md`/`pattern-env.example`
  teach `.env.production` as committed source; template + `kit-config.mjs`
  comment byte-equal (mpa-navigation drift check green, see below).
- Frozen-path citations: `Test-Change:` trailers present on `4b0ac2d71`
  (emdash-build-site.test.ts), `c495e9f00` (kit-config.mjs), `0b22b21f8`
  (package.json). All recorded frozen paths accounted for.

## Live-surface checks

- No `AREA.md` in the diff; none affected.
- Doc sweep outside the leaf: `grep` across `dev-cf-workers-deploy`,
  `dev-build-emdash`, `_shared` finds no surviving "SITE to `.env`" claim —
  the changed docs are the only stale surface, all updated.
- Design exclusions honored: `site-url.cjs` bytes untouched, resolution
  order untouched, `deploy-core.ts` untouched, no `issues/` files on branch.
- `preflight` signature change is internal (main is the only caller);
  version-migration regression run green (`check
  version-migration-regression: 0`, worker log
  `check-version-migration-regression-1793118399692-636025.log`).

## Evidence

- `check pick1-committed-env: 0` (`check-pick1-committed-env-…664031.log`):
  C1 whitelist, C2 real clone + canonical sitemap, C3 precedence probes.
- `check pick2-site-url-env: 0`, `check pick2-self-test: 0` (logs
  `…667483.log`, `…667622.log`): C4 foreign-key/bare-line/SITE-only.
- `check pick3-migration: 0` (`check-pick3-migration-…668670.log`): C5
  step, flag validation, preflight refusal, applied transaction + idempotent
  rerun, no `SITE=http://localhost` in applied tree.
- `check c6-emdash-clone: 0` (`check-c6-emdash-clone-…679506.log`): C6
  EmDash fresh clone builds with canonical SITE.
- `check mpa-navigation: 0` (`check-mpa-navigation-…686870.log`): C3 halt
  leg (`SITE_URL_MISSING` asserted in the log) + kit-config drift check.
- `check cheap: 0` (`check-cheap-…693492.log`); `akrogon verify` on
  `99a8d09b0` → green receipt.
- Planning-era reds recorded under `implementation/` match what the diff
  fixes; no red rerun outstanding on this head.

## Findings

None at the Fix bar.

Nits: none worth recording — the one borderline item (mode-isolation of
`.env.development` under `loadEnv('production')`) is behavior the criterion
would already catch via the fixture's missing dev file (a regression turns
the build `SITE_URL_MISSING` red), so no test gap.

## Verdict

ready

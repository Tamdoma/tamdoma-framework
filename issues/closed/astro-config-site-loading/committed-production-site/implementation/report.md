# Implement report — committed-production-site

Wave 1, three delegated units (subagents mode). Worker worktrees `-u1..u3`
created detached at `4b0ac2d71`, commits cherry-picked serially onto the
lane, worktrees removed. Lane tree clean; no issues/ files on the branch.

Base: `022d40cf15ac530c38067dde918be9600bbf799d` (AKROGON_BASE after the
opening refresh rebased the test commit onto `origin/main`). Head:
`99a8d09b05e4a53a00cace17c64ddb573ea36fa0`.

Refresh history: test commit `2e9f5b123` rebased `b64d897ba` → `022d40cf1`
(new head `4b0ac2d71`, package.json auto-merged with `--isolate` lines).
Implement-end refresh: no upstream move, base and head unchanged.

## Changed files and reasons

### Commit `c495e9f00` — U1 docs+gitignore (criteria 1, 2, 7)
- `.claude/skills/dev-build-astro/kit/pattern-gitignore` — `!.env.production`
  whitelist line + comment.
- `.claude/skills/dev-build-astro/kit/pattern-env.example`,
  `kit/README.md` — `.env.production` documented as committed SITE source.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md`,
  `SKILL.md`, `subroutines/phases/version-migration.md`,
  `subroutines/phases/environment-check.md`,
  `subroutines/phases/post-build-gate.md` — `site_url` writes
  `.env.production`; version-migration gains `[--site-url <url>]` docs.
- 10 stale-claim docs (`subroutines/analytics/{apply-config,consent-lifecycle,
  ga4-direct,gtm}.md`, `subroutines/phases/{build-verify,team-data-integration,
  whole-skill-default}.md`, `subroutines/targeted/{failing-checks,
  missing-fields,rendered-review}.md`) — `.env` → `.env.production` SITE
  write descriptions.
- `kit/pattern-astro-config-template.mjs` +
  `test/mpa-navigation/kit-config.mjs` — tier-3 comment names
  `.env.production (committed build-provided)`, byte-equal.
  `Test-Change:` trailer carried on the commit for the kit-config mirror.

### Commit `dbce9b5c9` — U2 architecture check (criterion 4)
- `scripts/lib/architecture/site-url-check.js` — `.env.production` rule:
  blank/`#` lines skipped, `SITE=`/`export SITE=` allowed, anything else
  appends a finding; `SITE_ENV_FOREIGN_KEY` message,
  `SITE_URL_PAIR_STALE` wins when pair findings coexist.
- `scripts/verify-astro-architecture.js` — `runSiteUrlSelfTest` gains the
  three `env-*` fixture cases.

### Commit `99a8d09b0` — U3 migrator (criterion 5)
- `scripts/migrate-to-baseline.js` — `--site-url` flag (https, origin-only
  validation → `MIGRATION_USAGE`), `classifyEnvProduction`
  (absent/migrated/unrecognized), preflight refusal under the flag
  (`PREFLIGHT_UNRECOGNIZED_SHAPE` on `.env.production`), exported
  `stepEnvProduction` registered as `steps.envProduction`, usage comment.

## Commands run with results

All logs under `implementation/`, cited by `check <label>: <exit> <path>`.

- Worker U1 (in `-u1` worktree): `bun test committed-site-env.test.mjs
  -t 'whitelists'` → `check brief1-whitelists: 0
  check-brief1-whitelists-1793118207881-601268.log`; `-t 'criterion 2'` →
  `check brief1-criterion2: 0
  check-brief1-criterion2-1793118219836-603819.log`; `-t 'criterion 7'` →
  `check brief1-criterion7b: 0
  check-brief1-criterion7b-1793118215794-603158.log` (first attempt red on
  the literal "The build writes .env", fixed by rewording env.example).
- Worker U2 (in `-u2`): `bun test site-url-env.test.mjs` →
  `check site-url-env: 0 check-site-url-env-1793118161816-590662.log`;
  `--self-test-site-url` → `check site-url-self-test: 0
  check-site-url-self-test-1793118162010-590757.log`.
- Worker U3 (in `-u3`): `bun test committed-site-env-migration.test.mjs
  -t stepEnvProduction|site-url validation|preflight|applied migration` →
  `check env-prod-step|site-url-validation|env-prod-preflight|
  env-prod-apply: 0` (logs
  `check-env-prod-step-1793118298060-623120.log`,
  `check-site-url-validation-1793118301891-624276.log`,
  `check-env-prod-preflight-1793118305317-625598.log`,
  `check-env-prod-apply-1793118330634-626933.log`);
  `version-migration/run.js` regression → `check
  version-migration-regression: 0
  check-version-migration-regression-1793118399692-636025.log`.
- Lane, after pick 1: `bun test committed-site-env.test.mjs` →
  `check pick1-committed-env: 0
  check-pick1-committed-env-1793118435353-664031.log` (all 5 tests,
  including the C2 clone build).
- Lane, after pick 2: `check pick2-site-url-env: 0`,
  `check pick2-self-test: 0` (logs
  `check-pick2-site-url-env-1793118444932-667483.log`,
  `check-pick2-self-test-1793118445121-667622.log`).
- Lane, after pick 3: `check pick3-migration: 0`
  (`check-pick3-migration-1793118467482-668670.log`).
- Criterion 6: `bun test emdash-build-site.test.ts -t 'fresh clone'` →
  `check c6-emdash-clone: 0`
  (`check-c6-emdash-clone-1793118504929-679506.log`, ~13 s — clone keeps
  `.env.production`, EmDash build resolves canonical SITE).
- Criterion 3 halt leg: `node mpa-navigation/run.js` →
  `check mpa-navigation: 0`
  (`check-mpa-navigation-1793118520193-686870.log`; log carries the
  unset-SITE `SITE_URL_MISSING` build assertion and the kit-config drift
  check over the edited `kit-config.mjs`).
- checks: printed `cheap` command → `check cheap: 0`
  (`check-cheap-1793118542995-693492.log`, wall ~2.5 min).
- `akrogon verify` on `99a8d09b0` → `verify leaf
  99a8d09b05e4a53a00cace17c64ddb573ea36fa0: green` (fresh-checkout
  receipt; wall ~2.5 min).

## Criterion mapping

- C1: `pick1-committed-env` whitelists test green on lane (c495e9f00+).
- C2: same run, clone gate + canonical sitemap locs green on lane.
- C3: precedence probes green in `pick1-committed-env`; `SITE_URL_MISSING`
  halt leg green in `mpa-navigation`.
- C4: `pick2-site-url-env` + `pick2-self-test` green.
- C5: `pick3-migration` (all four tests) green.
- C6: `c6-emdash-clone` green.
- C7: criterion-7 tests green inside `pick1-committed-env`.

## Known limitations

- `--site-url` repeated takes the last value (same semantics as
  `--report-dir`); no duplicate-flag check.
- Refusal detail names the canonical URL and file only; no content diff.
- EmDash sites converted before this leaf still lack `.env.production`
  (held disagreement recorded in design; deploy triggers supply SITE).

## Unverified criteria

None. All seven criterion proofs green on the committed head.

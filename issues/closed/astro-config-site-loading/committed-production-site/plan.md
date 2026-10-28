# Plan: committed-production-site

Kit sites commit a URL-only `.env.production` holding `SITE=<canonical>`. The
build-side mechanics already exist (Vite `loadEnv` reads `.env.production` in
production mode, `site-url.cjs` bytes and precedence stay unchanged); the leaf
adds the whitelist line, the SITE-only architecture check, the migrator's
`--site-url` input, and the doc updates that teach the new source.

## Decisions

- **D1 — Rule host.** The `.env.production` SITE-only rule lives inside
  `checkSiteUrl` in `scripts/lib/architecture/site-url-check.js` (design's
  named home; it already owns SITE resolution). When
  `<project>/.env.production` exists, every non-empty, non-`#` line must
  assign a key that equals `SITE` (`KEY=` or `export KEY=`, any value,
  including empty); anything else appends a
  `{file: '.env.production', line: 1, detail: '<key or text> — .env.production
  may hold only SITE (committed URL-only file)'}` finding and the result goes
  `ok: false` with message `SITE_ENV_FOREIGN_KEY: .env.production may hold
  only the SITE key`. An absent file passes (process SITE stays valid). The
  env rule appends to the existing pair findings; `SITE_URL_PAIR_STALE` stays
  the message while a pair violation is present.
- **D2 — Migrator input.** `migrate-to-baseline.js` gains `--site-url
  <value>` (value-arg style, matching `--report-dir`). Validation:
  `new URL(v)`, `protocol === 'https:'`, `username/password` empty,
  `pathname === '/'`, `search/hash` empty — else `MIGRATION_USAGE` naming the
  flag. Written value is `url.origin`; the file holds `SITE=<origin>\n`
  exactly.
- **D3 — Existing-shape refusal.** When `--site-url` is supplied, preflight
  classifies an existing `.env.production`: `migrated` (byte-equal to
  `SITE=<origin>\n`), `absent`, else `PREFLIGHT_UNRECOGNIZED_SHAPE` naming
  `.env.production`. Without `--site-url` the file is ignored entirely (the
  architecture check owns it). `stepEnvProduction(projectDir, canonicalUrl)`
  re-runs the same classifier and refuses the same shapes, so a caller that
  skips preflight still refuses; on `absent`/`migrated` it writes (or
  reports `applied: false`). The binding decision fixes only "never from the
  injected localhost, otherwise the halt stays" — rewriting a foreign value
  silently was the alternate and is refused.
- **D4 — Step registration.** `steps.envProduction` runs in the migrate
  block; `report.steps.envProduction` records `{applied, note}`. Writes land
  on the temp copy, so `buildPatch`/`--apply` emit and apply the file
  through the same reviewed-patch path as every other step. `defaultSiteEnv`
  (`SITE: 'http://localhost'` on capture builds) stays process-env only; the
  criterion-5 test asserts no file in the applied tree contains
  `SITE=http://localhost`.
- **D5 — Fresh-clone proof.** The criterion-2 test clones a fixture's
  tracked files through `git init/add/commit/clone` in a temp repo whose
  `.gitignore` is `.env*` followed by `pattern-gitignore`; `.env.production`
  survives only when the whitelist admits it. It then installs and runs a
  production `astro build` with `SITE`, `CF_PAGES_URL` unset and
  `NODE_ENV=production` pinned, and asserts every `dist/sitemap.xml` `<loc>`
  starts with the canonical URL. NODE_ENV must be pinned: `bun test` leaks
  `NODE_ENV=test`, and loadEnv would read `.env.test*` instead. Child probes
  run `bun --no-env-file`: Bun auto-loads `.env*` into `process.env`, which
  would hide the file-vs-process split the precedence cases prove.
- **D6 — Check wiring.** `runSiteUrlSelfTest` gains the three new
  `site-url-fixtures/env-*` cases with the copyHelper flag; the fixture
  directories carry `astro.config.mjs` plus the `.env.production` content so
  `cpSync` materializes each shape.
- **D7 — Doc surface.** The `site_url` doc rewrite covers
  `kit/pattern-env.example`, `kit/README.md` (env table, tier-3 row,
  workflow line), `subroutines/phases/setup.md` (frontmatter + Input row +
  tree + the `.env` write instruction → write `.env.production` holding
  `SITE=<site_url>`, drop the `.env` write), `SKILL.md` frontmatter
  `site_url` description, the 11 remaining files naming
  `written to <output_path>/.env as SITE` (the criterion-7 grep list:
  `subroutines/analytics/{apply-config,consent-lifecycle,ga4-direct,gtm}.md`,
  `subroutines/phases/{build-verify,team-data-integration,whole-skill-default}.md`,
  `subroutines/targeted/{failing-checks,missing-fields,rendered-review}.md`),
  `subroutines/phases/post-build-gate.md` (`SITE` through `.env.production`),
  `subroutines/phases/version-migration.md` (Input gains `site_url`,
  invocation line gains `[--site-url <url>]`, the not-written note) and
  `SKILL.md`'s version-migration catalog row (`output_path, site_url`).
  `subroutines/phases/environment-check.md` notes the existing-project
  branch passes `site_url` to version-migration when the handoff carries it.
- **D8 — Template comment.** `kit/pattern-astro-config-template.mjs`'s
  `.env (build-provided)` comment becomes `.env.production (committed
  build-provided)`, and `test/mpa-navigation/kit-config.mjs` (byte-copy,
  drift-checked by `run.js`) is updated byte-for-byte to match.

## Read first

- `brief.md`, `design.md` (leaf folder) — locked decisions, exclusions.
- `kit/pattern-gitignore`, `kit/pattern-env.example`, `kit/README.md:205-250`
  — env file story being changed.
- `kit/pattern-site-url.cjs`, `kit/pattern-astro-config-template.mjs:43-50`
  — resolution order and helper bytes (unchanged; check them against any
  edit).
- `scripts/lib/architecture/site-url-check.js` + `test/site-url-fixtures/` +
  `verify-astro-architecture.js` `runSiteUrlSelfTest` — check and harness
  shape to mirror.
- `scripts/migrate-to-baseline.js` — `parseArgs`, `preflight`, step
  registration and halt helpers; `test/version-migration/run.js` for
  report-shape consumers.
- `subroutines/phases/setup.md`, `subroutines/phases/version-migration.md`,
  `subroutines/phases/environment-check.md`, `SKILL.md` — input contracts.
- `learnings/LESSONS.md` — reviewed; mechanism-level lessons noted: env-pinned
  fixtures must use `process.chdir`-style pins not env juggling (applied:
  the test's env is deleted/scrubbed per spawn, never mutated on the parent),
  `bun test` path args need a `./` prefix (applied in `test:committed-site-env`),
  spawned fixture scripts need exec bits (n/a — no new shims),
  `git` scratch outside repos (`createFixtureRoot` asserts this; the
  temp-repo clone lives under `os.tmpdir()`).

## Interfaces

- `checkSiteUrl(projectPath)` → `{ok, files, message}` — gains the
  `.env.production` rule (D1); signature unchanged; exported already.
- `stepEnvProduction(projectDir, canonicalSiteUrlOrNull)` → `{applied, note}` —
  new exported step (D3); `canonicalSiteUrlOrNull === null` means no-op.
- `migrate-to-baseline.js <project> [--apply] [--report-dir <dir>]
  [--site-url <canonical>]` — new flag (D2); `report.steps.envProduction`
  gains a member (existing `checkPositive`/`checkNoop` iterate steps by name,
  so their assertions keep working).
- `verify-astro-architecture.js --self-test-site-url` — gains three env
  fixture cases (D6).
- `phases/version-migration` input `site_url` (optional) → `--site-url`;
  when absent the migrator writes no `.env.production` and the site keeps
  halting `SITE_URL_MISSING` until SITE is supplied (design text).

## Waves

Wave 1 — three units; owned paths are disjoint, no shared test resource, no
cross-unit dependency. No unit uses a live fixture, account or test site
beyond the temp clones it creates, and none must land before another.

| Unit | Owns | Shared test resource | Lands after | Criterion |
|------|------|---------------------|-------------|-----------|
| U1 docs+gitignore | `kit/pattern-gitignore`, `kit/pattern-env.example`, `kit/README.md`, `kit/pattern-astro-config-template.mjs` (comment only), `test/mpa-navigation/kit-config.mjs` (matching comment byte), `SKILL.md`, `subroutines/phases/{setup,version-migration,environment-check,post-build-gate,build-verify,team-data-integration,whole-skill-default}.md`, `subroutines/analytics/{apply-config,consent-lifecycle,ga4-direct,gtm}.md`, `subroutines/targeted/{failing-checks,missing-fields,rendered-review}.md` | none | — | 1, 2(clone gate), 7 |
| U2 arch check | `scripts/lib/architecture/site-url-check.js`, `scripts/verify-astro-architecture.js` (self-test cases only) | none | — | 4 |
| U3 migrator | `scripts/migrate-to-baseline.js` | none | — | 5 |

Serial-solo is not triggered (three units share wave 1).

Restart boundaries: the multi-minute proofs rerun per test via
`bun test <file> -t '<pattern>'` (criterion 2, criterion 5's apply case,
criterion 6), so a stalled or killed run restarts at one test, not the
suite. The `--apply` transaction itself is the restart boundary for C5:
a rerun is idempotent by construction (temp copy, reviewed patch).

## Verification (criterion → observation)

- **C1** — test `committed-site-env.test.mjs > whitelists`: temp git repo
  with `.env*` + `pattern-gitignore`; `git check-ignore .env.production`
  exits non-zero (unignored) while `.env`, `.env.local`,
  `.env.production.local` are ignored. Deliberate break: drop
  `!.env.production` → `.env.production` reported ignored.
  Command: `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'whitelists'` (seconds). Rerun when `kit/pattern-gitignore` changes.
  Red at planning: `check-c1-red-confirm-1793117444315-4011013.log` —
  `git check-ignore` reported `.env.production` ignored under `.env*`.
- **C2** — test `committed-site-env.test.mjs > criterion 2`: the clone
  ceremony + install + `bunx astro build` (scrubbed, `NODE_ENV=production`);
  every `dist/sitemap.xml` `<loc>` starts `https://canonical-fixture.example`.
  Boundary: real clone → real Vite `loadEnv` → `Astro.site`. Deliberate
  break: `.env.production` not tracked → the build halts
  `SITE_URL_MISSING` (observed live in `check-c2-c3-green-probe-...3920632.log`,
  where the missing `!` line dropped the file and the build emitted exactly
  `SITE_URL_MISSING`). Command: `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'criterion 2'` (minutes: fixture install ~2s warm, build ~4s). Rerun when the kit config/env contract or the fixture changes.
  Red at planning: `check-c2-red-confirm-1793117445151-4011094.log` —
  `.env.production` absent from the clone under the broad ignore rule.
  Green-path probe (temporary `!` edit, discarded): `check-c2-debug3-1793117144918-3959877.log` — full pass.
- **C3** — same test file: `bun --no-env-file .probe.mjs` inside the clone
  calls installed `vite.loadEnv` + real `site-url.cjs`: process SITE wins,
  then `CF_PAGES_URL`, then the file; a gitignored `.env` never shadows the
  committed mode file. Build-level halt for the no-source case is already
  proven by `test:mpa-navigation`'s unset-SITE `bunx astro build` asserting
  `SITE_URL_MISSING` in output (existing `checks` evidence; no new command
  needed). Rerun when resolution order or the helper changes.
  Precedence probes pass at base (helper bytes unchanged, per design);
  `check-c2-debug3-1793117144918-3959877.log` records them green.
- **C4** — test `site-url-env.test.mjs`: `checkSiteUrl` over the three
  `site-url-fixtures/env-*` projects; the `--self-test-site-url` harness
  mirrors them (D6). Deliberate break: skip the env rule → `env-foreign-key`
  and `env-bare-line` pass when they must fail.
  Command: `bun test ./.claude/skills/dev-build-astro/test/site-url-env.test.mjs`
  and `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url` (seconds). Rerun when `site-url-check.js` or the fixtures change.
  Red at planning: `check-c4-site-url-env-1793116864133-3908929.log` —
  `ok: true` on `env-foreign-key` and `env-bare-line`.
- **C5** — test `committed-site-env-migration.test.mjs`: `stepEnvProduction`
  writes `SITE=<canonical>\n`, no-ops on rerun, no-op without a URL;
  invalid `--site-url` values exit `MIGRATION_USAGE`; existing
  `SITE=https://other…` and `OTHER=1` files halt
  `PREFLIGHT_UNRECOGNIZED_SHAPE`; one `--apply --site-url` transaction
  proves the file materializes and no file in the applied tree holds
  `SITE=http://localhost`; a second apply reports `applied: false`.
  Command: `bun test ./.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs` (minutes: the apply case runs the real transaction). Rerun when `migrate-to-baseline.js` changes.
  Red at planning: `check-c5-step-validation-1793116871597-3911267.log`
  (`stepEnvProduction is not a function`) and
  `check-c5-preflight-apply-1793116886884-3913201.log`
  (`MIGRATION_USAGE: unknown flag --site-url`).
- **C6** — test `emdash-build-site.test.ts > fresh clone`: `computeWrittenPaths`
  excludes `.env.production`; the EmDash fixture's clone (same broad-ignore
  + kit gitignore ceremony) keeps `.env.production`; `bun run build`
  (scrubbed, `NODE_ENV=production`) succeeds and the project-root
  `.build-published.json` record carries `site: <canonical>` (the same
  record the built root's `.build-origin.json` holds). Command:
  `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts -t 'fresh clone'` (minutes: install + EmDash build). Rerun when `write-profile.ts`, `export.ts`, or the EmDash config template changes.
  Red at planning: `check-c6-emdash-clone-1793116901097-3914989.log` —
  `.env.production` absent from the clone. Green-path probe under the
  temporary whitelist (discarded): `check-c6-green-probe2-1793117407164-4001980.log`.
- **C7** — test `committed-site-env.test.mjs > criterion 7`: `setup.md`
  contains `.env.production` and no `.env as SITE` instruction; no
  `dev-build-astro` markdown names `written to …/.env as SITE` (the grep
  list); `kit/README.md` and `kit/pattern-env.example` describe
  `.env.production` as the committed production source.
  Command: `bun test ./.claude/skills/dev-build-astro/test/committed-site-env.test.mjs -t 'criterion 7'` (seconds). Rerun when any skill doc changes.
  Red at planning: `check-c7-docs-1793116881117-3912496.log` — 15 files
  with the stale `.env` claim (13 named in the grep list plus README and
  env.example assertions failing); README/env.example lack `.env.production`.

No new proof machinery: git, bun, node, and the existing runners
(`bun test`, `--self-test-site-url`, `mpa-navigation`'s run.js) are all
present. The temporary git repo inside criterion-2/6 tests is a scratch
fixture, not machinery (standing-design note). The tests are already
committed on the leaf branch (`2e9f5b123`) before any product code.

## Docs affected

Agent docs (one line each): `kit/README.md`, `kit/pattern-env.example`,
`subroutines/phases/{setup,version-migration,environment-check,post-build-gate,build-verify,team-data-integration,whole-skill-default}.md`,
`subroutines/analytics/{apply-config,consent-lifecycle,ga4-direct,gtm}.md`,
`subroutines/targeted/{failing-checks,missing-fields,rendered-review}.md`,
`SKILL.md` (frontmatter + version-migration catalog row),
`kit/pattern-astro-config-template.mjs` and
`test/mpa-navigation/kit-config.mjs` (comment, kept byte-equal),
`kit/pattern-gitignore`. Human docs: none (no `docs/` tree edit; README
stays under `kit/`).

## Conditions traced beside decisions

- C2's "no other env file setting SITE": the clone asserts `envFilesIn` is
  exactly `['.env.production']`; `.env`/`.env.local` cannot be tracked
  (the `.env*` rule) and the test writes a shadow `.env` to prove mode-file
  precedence instead of trusting the guard alone.
- C3's order: the probe reads `process.env` and `loadEnv` output separately;
  `bun --no-env-file` keeps Bun's own env-file injection out of
  `process.env`, else `fileEnv.SITE` and `processEnv.SITE` collapse and the
  order proof is meaningless (caught live in `check-c2-debug2-…3955078.log`
  where `psite` echoed the file value).
- C5's "never writes its build-time localhost SITE into any file":
  `defaultSiteEnv` only injects process env into `installAndBuild`'s
  children; the apply test scans every applied file for
  `SITE=http://localhost`, catching any future write-through.
- C5's "rewrites automatically, idempotent": rerun reports `applied: false`
  and the file's bytes stay `SITE=<canonical>\n`; foreign shapes are
  refused rather than silently normalized (D3).
- C7's negative: the grep asserts *absence* of every stale-claim shape the
  diff removes, not just the new wording's presence.

## Blockers

None. `config-helper-require` merged 2026-10-27 (createRequire helper
loading landed); no env values, grants or outside calls are required.

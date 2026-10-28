# Brief 3 — migrate-to-baseline --site-url + stepEnvProduction (criterion 5)

## 1. Goal

The baseline migrator writes the committed `.env.production` for existing
sites only from an approved canonical URL passed as `--site-url`, refuses
foreign `.env.production` shapes, and stays a complete no-op on the file
without the flag. Plan decisions D2, D3, D4; criterion 5.

## 2. Numbered acceptance criteria

- C5a (step, committed test): `engine.stepEnvProduction(dir, url)` returns
  `{applied: true}` and writes `.env.production` holding exactly
  `SITE=<url>\n`; rerun returns `{applied: false}` with bytes unchanged;
  `stepEnvProduction(dir, null)` returns `{applied: false}` and writes
  nothing; an existing file holding `SITE=<other>` or `SITE=<same>` plus
  another key throws `/PREFLIGHT_UNRECOGNIZED_SHAPE/`.
- C5b (flag validation, committed test): `node migrate-to-baseline.js
  <path> --site-url <bad>` exits non-zero with `MIGRATION_USAGE` in stderr
  for `http://insecure.example`, `https://canonical.example/path`,
  `not-a-url`.
- C5c (preflight, committed test): a fixture project whose `.env.production`
  holds `SITE=https://other.example` or `OTHER=1`, run with `--site-url
  <canonical>`, exits non-zero with `PREFLIGHT_UNRECOGNIZED_SHAPE` and
  `.env.production` in stderr.
- C5d (full apply, committed test): `--apply --site-url <canonical>
  --report-dir <dir>` exits 0, writes `.env.production` = `SITE=<canonical>\n`,
  `report.steps.envProduction.applied === true`, no file in the applied
  tree contains `SITE=http://localhost`, and a rerun reports
  `applied === false` with bytes unchanged.
- Planned tests are committed and red (`stepEnvProduction is not a
  function`; `MIGRATION_USAGE: unknown flag --site-url`). A planned test
  that stays red or is wrong is a mismatch — return it, never edit the test.

## 3. Read-first list

- `scripts/migrate-to-baseline.js` — `parseArgs` (~line 50), `fail`
  (~line 41), `preflight` (~line 371), `defaultSiteEnv` (~line 820), the
  migrate block (~line 1140), `module.exports` (~line 1215), usage comment
  (~line 11)
- `test/committed-site-env-migration.test.mjs` (the assertions; read-only)
- `test/version-migration/run.js` (how reports/steps are consumed)
- `kit/pattern-site-url.cjs` (context only; frozen)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `scripts/migrate-to-baseline.js` only.

1. `parseArgs`: accept `--site-url <value>` (value-arg style, like
   `--report-dir`). Validate immediately: `new URL(v)` must parse,
   `protocol === 'https:'`, `username`/`password` empty, `pathname === '/'`,
   `search`/`hash` empty — otherwise `fail('MIGRATION_USAGE', null, '...'
   naming --site-url)`. Store the canonical string as `url.origin`
   (strips trailing slash); `args.siteUrl`, default `null`.
2. Shape classifier for `.env.production` (shared by preflight and the
   step): `absent` when missing; `migrated` when bytes equal
   `SITE=<origin>\n`; otherwise `unrecognized`. When `--site-url` is given
   and the real project file is `unrecognized`, preflight
   `fail('PREFLIGHT_UNRECOGNIZED_SHAPE', '.env.production', <detail>)`.
   Without `--site-url` the file is not classified at all (the
   architecture check owns it). `OTHER=1` alone is `unrecognized` too —
   refusal covers any content besides the exact canonical file.
3. `function stepEnvProduction(projectDir, canonicalSiteUrl)` — exported.
   `canonicalSiteUrl === null` → `{applied: false, note: 'no site URL
   supplied'}`. Otherwise classify the file in `projectDir`; on
   `unrecognized` `fail('PREFLIGHT_UNRECOGNIZED_SHAPE', '.env.production',
   ...)`; on `migrated` return `{applied: false, note: ...}`; on `absent`
   write `SITE=<origin>\n` and return `{applied: true, note: ...}`.
4. Register in the migrate block: `steps.envProduction =
   stepEnvProduction(tmp, args.siteUrl)` so `report.steps.envProduction`
   appears and the write rides the existing temp-copy → `buildPatch` →
   `--apply` path (dry-run emits it into `migration.patch`; apply writes it).
5. Update the usage comment to `[--site-url <canonical>]` and `parseArgs`'s
   value-missing message pattern to match `--report-dir needs a value`.
6. `defaultSiteEnv` stays a pure process-env injection — never write
   `SITE=http://localhost` to any file (committed test scans the applied
   tree for it).

Interfaces: CJS module, `module.exports.stepEnvProduction` added; report
shape gains `steps.envProduction` (existing `checkPositive`/`checkNoop`
iterate steps generically — keep `{applied, note}` shape).

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures — locked; a red or wrong planned test is a
  returned mismatch.
- Do not classify or touch `.env.production` when `--site-url` is absent —
  the file stays ignored by the migrator (design: "otherwise the halt
  stays").
- Do not rewrite foreign `.env.production` content silently — refusal is
  the binding behavior (D3); only `absent` and byte-equal `migrated`
  proceed.
- Do not change step ordering, capture, compare, or `defaultSiteEnv`
  injection — only the new step and flag.
- Do not touch docs, gitignore, or `site-url-check.js` — other units own
  them.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing the change.

Restated: flag + classifier + one step in one file; everything else
returns a mismatch.

## 6. Ordered steps

1. Add `--site-url` parsing and validation to `parseArgs` (C5b).
2. Add the `.env.production` shape classifier; wire preflight refusal
   under `--site-url` (C5c).
3. Add `stepEnvProduction`, export it, register `steps.envProduction` (C5a, C5d).
4. Update the usage comment.
5. Run section-7 commands; commit only your chunk (one commit).

Advisory size: 1 file, under ~25 turns.

## 7. Commands

Install deps first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs -t 'stepEnvProduction'` (seconds)
- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs -t 'site-url validation'` (seconds)
- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs -t 'preflight'` (~2 min: fixture install + baseline capture)
- `bun test ./.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs -t 'applied migration'` (minutes: full `--apply` transaction twice — plan for ~10 min, test timeout is 600s)
- `node .claude/skills/dev-build-astro/test/version-migration/run.js` (regression on existing migrator tests; run once before commit — minutes)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite
the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when all commands exit 0 on your commit. No `Test-Change:` trailer
needed (your file is not a test path under akrogon's rule).

Report these fill-in lines (equivalent wording fine):

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

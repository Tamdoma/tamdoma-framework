## Return 2: csp-spine pair conversion (plan U2)

Commit: 54a5920aaba66f80b2c1a63bcc0e507abeeaa980
`test(copyfile-install): csp-spine installs into a per-run fresh root`

Changed files and reasons:
- `.claude/hooks/tests/csp-spine.test.ts` — `FIXTURES` now `fx.fixtureDir` from
  `createFixtureRoot(SOURCE, { installs: ['site'] })` at module scope;
  `ensureFixtureSiteInstalled` (incl. skip-if-node_modules / dangling-symlink
  block), `SITE_GENERATED` and its afterAll rm loop deleted; `afterAll` calls
  `fx.dispose()`; stage-4 header doc updated.
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` — same
  rebind (`FIXTURES = fx.fixtureDir`, installs `['site']`); explicit
  `bun install --frozen-lockfile` in `buildFixtureSite()` deleted (helper
  installs with `--backend=copyfile --frozen-lockfile` since `site/bun.lock`
  ships); `SITE_GENERATED`/`cleanSite()` deleted, both cleanup sites call
  `fx.dispose()`; `SCRATCH`/`EVIDENCE` unchanged at `ROOT/.temp/csp-live-proof`.

Tests run:
- `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` → 18 pass, 0 fail
  (1035 ms).
- `find .claude/hooks/tests/fixtures/csp-spine -name node_modules` → no output.
- `git status --porcelain .claude/hooks/tests/fixtures/csp-spine` → only the
  tracked edit `M .../scripts/live-worker-proof.ts` pre-commit; empty after.
- `bun build live-worker-proof.ts --target=bun --outdir=$(mktemp -d)` → fails on
  dependency resolution: `Could not resolve "chromium-bidi/lib/cjs/bidiMapper/
  BidiMapper"` from `node_modules/playwright-core/lib/coreBundle.js` (reached via
  the `runPrep` → deploy-core import chain). Verified identical failure on the
  unmodified HEAD file — pre-existing environment gap, not this change. The
  same build with `--external '*'` transpiles the entry cleanly
  (`live-worker-proof.js 15.56 KB, 1 module`), satisfying the AC4 syntax check.
- Changed-test command (brief §7): `flock ... bun install --frozen-lockfile` +
  `bun run hooks:parity` (23 pass, 0 fail) + `bun run contracts:verify`
  (`contracts: ok`; warnings about test-audit-backlink-portfolio outputs_written
  are pre-existing).

Known limitations:
- `createFixtureRoot` runs at module scope, so `live-worker-proof.ts` installs
  the site deps even when invoked without `--deploy` (a copyfile install of the
  tiny fixture, ~seconds warm). Required since `FIXTURES`-derived constants are
  module-level.
- `capture.json` written by a live run lands in the disposed copy's
  `recordings/stage-8/`; the durable copy is `.temp/csp-live-proof/evidence/
  capture.json`. Committed tree stays byte-clean per AC2. Header doc updated.
- Live half of live-worker-proof not run (needs Cloudflare credentials; brief
  §5 forbids).

Unverified criteria: none — AC1-3 verified by outputs above; AC4 verified by the
`--external '*'` transpile (bare `bun build` blocked by a pre-existing missing
transitive dep at HEAD, noted as mismatch evidence above).

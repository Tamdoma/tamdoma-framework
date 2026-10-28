# Review A — launcher-ready

Base: `022d40cf15ac530c38067dde918be9600bbf799d`. Reviewed head:
`d3106276b` (7 code commits + 1 trailer-only commit). Diff: 22 files,
+229/−404.

## Findings

Nit N1 — `startEndHub` outer catch removes `prepared.root` after
`launchHub` rejects, which already removes it inside
`test/helpers/offer-hub-end.ts`. Both calls use `force: true`, so the
second is a no-op today, and `captureSite`/route-check failures still
need the outer catch for the case where `launchHub` succeeded. Deferred:
no consequence today; promoting it would need a real failure where the
double-remove changes an outcome.

Nit N2 — `spawn`-throw path (e.g. missing `bunx`) leaves
`.emdash/wrangler.local.jsonc` behind since the config is removed only
on non-zero `exited`. No consequence today (the config is rewritten on
the next start; a missing `bunx` fails every path equally); the
concrete source would need `Bun.spawn` throwing synchronously in a
real environment, which I did not reproduce.

Nit N3 — `as never` on `WebAuthn.addCredential`'s credential arg in
`client-acceptance.test.ts` papers over a real playwright Credential
type error that predates this leaf (the file is in no configured
typecheck list; the leaf's own sweep surfaced it). Type-only, no
runtime change; the file's own green run (3 pass) exercises the path.
A fix to the underlying type would be `pnpm`/`playwright` surface
work, deferred.

## Base-red record

`bun test --isolate .claude/skills/dev-build-emdash/test/import.test.ts`
fails on head `d3106276b` and identically on base `022d40cf1`:
`beforeAll`'s `write-profile` run exits 2 (`expect(exitCode).toBe(0)`
→ 2 at import.test.ts:99 head / :114 base) — fixture lacks
`--composition-maps`, the chart-door-noted base-red. Not caused by
this leaf's diff (the file's only change there is `pollOrigin`
deletion downstream of `beforeAll`; the failing step runs before it).
Recorded: head run `check-import-1793118467963-674229.log`; base run
reproduced directly on the `022d40cf1` checkout. The other door-noted
base-reds sit in files this leaf does not touch. Intake resolved by
the operator: no GitHub filing — defect charted as leaf
`emdash-base-red/emdash-test-contracts` (brief criterion 1 passes
`--composition-maps` to the content and import fixture
`write-profile` calls); merging at time of this pass.

## Evidence

- `git diff 022d40cf1...HEAD` read in full: launcher awaits
  `proc.exited`, failure path removes the config then throws naming
  command/project/origin/exit/`.astro/dev.log`; `host` defaults
  `127.0.0.1` and feeds `origin`, `vars.EMDASH_SITE_URL`, `SITE` env
  and `EMDASH_SITE_URL` env from one string; spawn binds
  `--host 127.0.0.1` regardless.
- Every deleted `pollOrigin`/`waitForOrigin`/`waitFor200`/inline
  deadline loop verified gone; no residual references
  (`GATE_STARTUP_TIMEOUT`, `waitForOrigin`, `startLocalhostEmDash`
  grep all clean).
- `startEndHub` writes `variants.ts`, `disclaimer.astro`,
  `privacy.astro` into `prepared.projectDir` before `launchHub`;
  one-shot 200 checks per added route; `captureSite` retained.
- Both e2e `Bun.spawn` shims attach `exited` resolving on `exit` with
  `code ?? 1`; kit spec's `() => true` startup waits deleted; the
  content-checking `pollUntil` in `dev-build-emdash/e2e.spec.ts`
  beforeAll retained per criterion 3.
- Live files + `live-probe.ts` deletion-only; `waitReady` gone.
- spine.ts `startLocalEmDash({ ..., host: "localhost" })` replaces the
  deleted `startLocalhostEmDash` copy; WebAuthn `localhost` comment
  kept.
- Doc pages checked (`kit/README.md`, `kit/quickref.md`,
  `emdash-runtime-guide.md`): each still describes the live behavior
  accurately (writes `.emdash/wrangler.local.jsonc`, runs `astro dev`,
  `EMDASH_SITE_URL` = local origin). No documented behavior claim
  contradicted. No `AREA.md` files exist in the diff's directories.
- Check logs: every planned criterion proof green on head —
  kit-local-dev (8/8, incl. live listen + dead-start rejection),
  end-offer (64), client-acceptance (3), e2e-kit (16), e2e-conv (3),
  fill-local, crawl-compare, route-fidelity, add-offer (27),
  add-offer-publish (23), all four tsc sweeps, no-startup-waits grep,
  local-dev-copy `cmp` 0. `akrogon verify` green on `b542dd961`;
  `d3106276b` adds only a commit message.
- `Test-Change:` trailers present for every changed test-matched file,
  including the byte-synced test-site copy (`d3106276b`).

## Verdict

`nits`

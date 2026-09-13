# Review A: site-identity-input

Base: 7e08439ca36c5556af144e1f16444f9591fad6b6
Reviewed head: 39bcb6cf6 (feat(site-identity-input): require site_url on satellite build handoff, halt on missing site URL)

## Verification evidence

- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` — 12 pass, 0 fail
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — 50 pass, 0 fail
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url` — PASS (all three fixtures)
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings only)
- `bun run hooks:typecheck` — clean

## Decision check

- D1: `site_url` required on `phases/whole-skill-default`, optional on `SKILL.md`. Confirmed `per-site-build` maps to `dev-build-astro` with no route (test-satellite-network-blueprint.ts:60), so `resolveRouteEntries` resolves `default` → `phases/whole-skill-default` and `resolveEffectiveInputManifest` flatMaps the subroutine manifest. Negative test in handoff-resolver.test.ts proves `Missing required input: site_url` blocks.
- D2: `site_url` = `https://${domain.name}` from `sites[].domain`; both halts implemented and tested across null/empty/deferred variants.
- D3: builder signature `(ledger, siteId, siteRoot)`, resolver `resolveDevBuildAstroHandoffInputs`, CLI branch via `handoffInputResolvers` map. CLI output asserted byte-equal to builder output.
- D4: `kit/pattern-site-url.cjs` exports `resolveSiteUrl(processEnv, fileEnv)` — two-arg signature, not the plan's single merged `env`. This is more correct: the plan's `{ ...loadEnv(...), ...process.env }` merge would let file `SITE` shadow `process.env.CF_PAGES_URL`, inverting the documented precedence. Implementation preserves SITE → CF_PAGES_URL → file SITE.
- D5: `whole-skill-default` Phase 2 writes `.env` with `SITE=<site_url>`; `pattern-gitignore` already ignores `.env` (verified lines 3-5).
- D6: `environment-check.md` Step 3C mirrors 3B: placeholder → helper call + byte-equal helper copy; unrecognized `site:` halts `SITE_URL_MIGRATION_REQUIRED`.
- D7: `phase-input-map.json` `per-site-build` unchanged (verified).
- D8: `SiteLedgerDomain` matches `domain_state` schema exactly (mode/name/status enums, `additionalProperties: false`).

## Acceptance criteria

1. `DevBuildAstroHandoffInputs.site_url` required, resolved from ledger `domain.name`, CLI emits it — verified by test.
2. Template has no placeholder fallback; absent URL throws `astro-config: SITE_URL_MISSING` — verified in `pattern-site-url.cjs` and template diff.
3. Handoff without `site_url` fails `validateHandoffSchema`; fixture chain `.env` → `resolveSiteUrl` → sitemap locs carries `https://site-1.example` — verified by test.

## Findings

### Nits

- N1 — `site-url-check.js` verifies `site: resolveSiteUrl(` via regex but does not check the `import resolveSiteUrl from './site-url.cjs'` line, unlike the mirrored `sitemap-finalizer-check.js` which asserts `hasExactImport`. A config calling `resolveSiteUrl` without importing it passes the check and crashes at config load. The failure surfaces loudly at build time, so impact is limited, but the check is weaker than its sibling.
- N2 — `resolveSiteUrl` signature is `(processEnv, fileEnv)`, not the plan's `(env)` with a pre-merged object. The deviation is correct (preserves precedence) but the plan's Interfaces section was not updated to match.

## Verdict

nits

## Merge rebase conflict (2026-09-13)

Rebase onto `origin/main` `48f4dcf0ec3df895bda22a7b31f184a48cd7c6b9` conflicts in three files; rebase left unfinished for B:

- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — upstream `main()` now derives `siteRoot` via `siteArtifactRoot(networkId, siteId)` and drops the `<site-root>` CLI arg; our branch added the `dev-build-astro-handoff-inputs` resolver branch keyed on the old 4-arg signature. Resolution must keep the resolver map but drop `siteRoot` from argv and call `siteArtifactRoot` for both commands; the runbook phase-11 row and tests must match the new arity.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — same arity change in the CLI spawn assertion.
- `package.json` — `framework:verify:core` chain line and `test:site-url` script both touched upstream.

Post-rebase: refresh `AKROGON_BASE` from `akrogon config`, rerun all `checks` commands, then push `HEAD:main` fast-forward only.

Note: the rebase was aborted because `akrogon phase` refuses a dirty worktree; B must redo `git fetch origin && git rebase origin/main` and resolve the three conflicts above.

## Re-check after check.fix (round 1)

Rebase baseline: `693fc1329` (merge-base with origin/main). Reviewed head: `fb5c1e6a8`.

Repair verified:
- `orchestrator-wrapper.ts` `main()` keeps the resolver map and adopts upstream's `siteArtifactRoot(networkId, siteId)` derivation; both commands now take `<network-id> <site-id>`; runbook rows 8 and 11 match the new arity.
- `orchestrator-wrapper.test.ts` CLI spawn updated to 3-arg form; `siteArtifactRoot` used for builder calls.
- N1 repaired: `site-url-check.js` now asserts the `import resolveSiteUrl from './site-url.cjs'` line; new `missing-import` fixture wired into `--self-test-site-url`.

Evidence on rebased head:
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` — 12 pass, 0 fail
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — 50 pass, 0 fail
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 268 pass, 0 fail
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url` — PASS (4 fixtures incl. missing-import)
- `AKROGON_BASE=693fc1329 bun run hooks:parity` — 13 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings)
- `bun run hooks:typecheck` — clean
- `bun run hooks:selftest` — 1328 pass, 0 fail

Note: running `handoff-resolver.test.ts` and `validate-handoff-schema.test.ts` in one `bun test` invocation fails 12 tests on both this head and clean base `693fc1329` — pre-existing cross-file pollution, not introduced by this diff.

New nit:
- N3 — `package.json` line 86 carries `framework:verify:core` and `generate:deps` on one line after conflict resolution; valid JSON, cosmetic only.

Earlier findings: N1 resolved; N2 (plan Interfaces lists single-arg `resolveSiteUrl(env)`, implementation is two-arg) stands as a nit.

Re-check verdict: nits

# Brief U4: write-profile and build-seed (emdash-conversion)

## 1. Goal

Implement `scripts/write-profile.ts` (brief C2) and `scripts/build-seed.ts` (brief C3) with real runs on the fixture and negative fixtures per code. Plan decisions: D1, D8 (report committed writes for `written_paths`), D11 (consume the export). Plan IN3 included here.

## 2. Numbered acceptance criteria

1. `write-profile.ts --project <path> --deploy-config <path> --analytics-config <path>` on a scratch fixture copy: copies kit `emdash/` patterns (astro config, `src/worker.ts`, `src/middleware.ts`, layout, home route, one entry route per routable collection, 404 route, both sitemap routes, plus offer routes when `--offer-slug` is set); merges `EMDASH_BASELINE` into `package.json` (from `kit/astro-baseline.mjs`) and runs `bun install`; fills `siteName` from base layout `siteTitle`, `logo`/`favicon` from `/images/brand/`, `footerLabel` from the registry-named env via `readSecret`, `from` as `cms@<sender domain>` from `resolveEmdashAccount(registry, config)`; writes `src/emdash/security-headers.json` via imported `loadAnalyticsHeaders`; rewrites chrome components from `src/data/shared/*.json` imports to layout-passed props; moves `dist/` to `dist-static/`; appends `.emdash/`, `dist-static/`, `dist-emdash/` to `.gitignore`; prints no env value (test asserts stdout holds neither test value).
2. Env names come only from the registry, never derived from `account_label`; a test uses a label that does not match the variable prefix (e.g. `tamdoma-primary` vs `TAMDOMA_` test vars).
3. Negative fixtures fail with `ENV_MISSING` (names the variable, not the value), `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS` (unknown `src/data` import outside product/category routes), `MIDDLEWARE_EXISTS` (hand-written `src/middleware.ts`), one fixture per code.
4. `build-seed.ts --project <path> --composition-maps <path> [--redirect-map <path>] [--offer-slug <slug>]` on the converted scratch copy writes `seed/seed.json` (setup mode: collections, block types, settings; no content, redirects, menus) and `.emdash/seed.json` (fill mode: everything), `src/emdash/block-registry.ts`, `src/emdash/static-routes.json` (product/category routes from `.page-map.json`), `src/emdash/worker-redirects.json` (file-like sources + off-site targets only), `.emdash/media-plan.json` (no `$media` in seeds). Collections/blocks/fields come from `mapSectionsToSchema`; labels from `labels/<lang>.json` by `<html lang>`; blog only when the IA has one; products/categories never included. Both seeds pass kit `checkSeed` in their mode and `bunx emdash seed --validate` run with cwd at the project.
5. `lib/markdown-roundtrip.ts` wraps `markdownToPortableText`/`portableTextToMarkdown` from root `emdash/client`; root `package.json` gains exact devDependency `emdash: 1.0.1` (plus lock update) with a test asserting it equals `EMDASH_BASELINE.emdash`. Round-trip unit tests cover multi-line paragraphs, a table, non-ASCII text, a nested list; `LOSSY_MARKDOWN` fires when `portableTextToMarkdown` differs from normalized source.
6. Negative fixtures fail with `SEED_OPTION_NOT_STRING`, `IMAGE_TOO_LARGE` (over 20 MB), `REDIRECT_LOOP`, `REDIRECT_CHAIN`, `REDIRECT_DUPLICATE_SOURCE`, `LOSSY_MARKDOWN`, `METADATA_IN_CONTENT` (past the boundary in `_shared/constants/metadata-boundary.json`), `BLOCK_RENDERER_MISSING`, `ROLE_UNMAPPED`, one fixture per code. A redirect fixture proves file-like + off-site rows land in `worker-redirects.json` and none in the seed.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Landed U2 lib (`scripts/lib/`) and U3 fixture + helpers + report (copy exact input paths from the U3 report)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-*` (copy targets), `kit/astro-baseline.mjs` (`EMDASH_BASELINE`)
- `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts` (`checkSeed(seed, mode, registry): SeedIssue[]`, `SeedMode = setup|fill`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (`resolveEmdashAccount(registry, config)` returns `{senderDomain, workerSecretEnvs}`)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`readSecret(envVar): {ok, value|envVar}`)

## 4. Change list and needed interfaces

Owned paths: `scripts/write-profile.ts`, `scripts/build-seed.ts`, `scripts/lib/markdown-roundtrip.ts`, `package.json` + `bun.lock`, `test/write-profile.test.ts`, `test/build-seed.test.ts`, `test/markdown-roundtrip.test.ts`, `test/negative/` dirs for C2/C3 codes only.
Landed prerequisites: U1 (registration), U2 (lib), U3 (fixture). Consumed output: U3 report fixture paths; U2 lib signatures.
Binding facts: `from` local part is `cms@`; `SecretRead` is `{ok:true,value}|{ok:false,envVar,remediation}`; `EmDashSeed`/`SeedMode` types live in `verify-emdash-seed.ts`; seed validate runs as project-local `emdash` (cwd = project); `.emdash/seed.json` wins locally by EmDash lookup order and is never committed.

## 5. Do-not, reasons and exceptions

- Do not copy `checkSeed` rules; call kit `checkSeed` and map its issue codes to failure codes. Exception: none.
- Do not write or edit the deployed `wrangler.jsonc`; conversion never touches deploy config. Exception: none.
- Do not start a dev server or call EmDash REST here; fill-local owns live runs. Exception: none.
- Do not edit the fixture in place; copy to scratch per IN4. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: call checkSeed, no wrangler edits, no live server, scratch copies only; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read U2/U3 reports, kit patterns, `checkSeed`, `resolveEmdashAccount` (all criteria).
2. Add root `emdash@1.0.1` exact + drift test + round-trip tests first, then `lib/markdown-roundtrip.ts` (C5).
3. write-profile tests first (happy path on scratch copy + 4 negatives + no-value-printed + no-label-derivation); implement (C1-C3).
4. build-seed tests first (happy path incl. landing offer-slug case + 9 negatives + redirect-split proof); implement (C4, C6).
5. Run `bun test` on owned paths plus the section 7 command.
Advisory size: about 12 files plus negatives, under 40 turns.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results and the section 7 command. Commit only owned paths; return the commit ID. Report the committed files each script writes (feeds `written_paths`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

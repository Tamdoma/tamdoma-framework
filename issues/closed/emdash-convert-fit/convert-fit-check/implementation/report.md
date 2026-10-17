# Implementation report: convert-fit-check

Base: 1f2201deabfb746929853efb5d92e1fd97a48330 (rebased from 35ac65ec at pass start; refresh after waves clean).
Head: 81c93055ed9f50a6917c78107295c2f7f278cb29.

## Commits

- `4cf93298c` test: planned red tests + 9 negative fixture folders (plan.synthesis pass).
- `8763a57b3` feat: `lib/convert-shared.ts` + `lib/convert-fit.ts` (collector), `build-seed.ts` loader imports moved, `deploy-core.ts` `formsYamlPathForConfig` export. Worker commit `4c322f930`, cherry-picked clean.
- `62199d177` feat: `write-profile.ts` collector call before `resetStepRecords`, `--composition-maps`, dead guards removed, `.emdash/written-hashes.json` ledger; `spine.ts` argv; `convert.md` flag + fit-check paragraph + finding-code fix table. Worker commit `6bfebe62`, cherry-picked clean.
- `2d5956728` feat: `launch-core.ts` `compositionMapsDir` input, collector call before the deploy-config write, `--composition-maps` CLI flag restricted to `--preflight`; `launch-preflight.md` + `SKILL.md` doc lines; `route-cli.test.ts` three preflight call sites. Worker commit `09801ec7`, cherry-picked clean.
- `81c93055e` test: `baseArgs`/inline F2 argv arrays gain `--composition-maps`; `convert-fit.test.ts` helper passes flag + `env` passthrough. A's planned-test call-shape fix (trailer on commit).

## Changed files and reasons

- `scripts/lib/convert-fit.ts` (new): `collectConvertFitFindings`, 17 finding codes, read-only, never throws for a checkable condition.
- `scripts/lib/convert-shared.ts` (new): moved helpers (write-profile scan/rewrite + build-seed composition loaders), `predictedWritePaths`, written-hashes ledger.
- `scripts/write-profile.ts`: collector gate `CONVERT_UNFIT` first; helpers imported from convert-shared; `CodedError` from offer-content; hash ledger write.
- `scripts/launch-core.ts`: `RunLaunchPreflightInput.compositionMapsDir`; findings thrown as `LAUNCH_PREFLIGHT_FAILED` before the deploy-config write.
- `scripts/spine.ts`: write-profile argv gains `--composition-maps inputs/composition-maps`.
- `scripts/build-seed.ts`: loaders imported from convert-shared, behavior unchanged.
- `dev-cf-workers-deploy/scripts/deploy-core.ts`: `formsYamlPathForConfig(configPath)` export; `formsYamlPathFor` delegates (dirname² derivation equals the old specRoot+workspace join for the real layout).
- `subroutines/convert.md`, `subroutines/launch/launch-preflight.md`, `SKILL.md`: new inputs, fit check description, per-code fix table in convert.md.
- Tests: `write-profile.test.ts` (11 new cases + helpers + flag at 3 call sites), `launch-preflight.test.ts` (fit-check case + fixture field), `route-cli.test.ts` (3 call sites), `convert-fit.test.ts` (new, 2 unit cases), `test/negative/write-profile/` 9 fixture folders.

## Proof results (all on head 81c93055e)

- AC1 `check ac1-multi-refusal: 0` — both unfit cases: exit 1, all four codes, tree hash unchanged, steps.jsonl keeps prior record + one failure record.
- AC2 `check ac2-preflight: 0` — `LAUNCH_PREFLIGHT_FAILED` lists findings; config + evidence dir unchanged.
- AC3 `check ac3-alias: 0` — `DATA_IMPORT_REMAINS` (resolved alias, file+specifier) and `ALIAS_UNRESOLVED` both fire; base revision exited 0.
- AC4 `check ac4-config: 0` + `check ac4-uploads: 0` — extras named (mdx/node/vite-plugin-inspect), unreadable integrations, `WORKER_UPLOADS` names fixture-uploads.
- AC5 `check ac5-replaced: 0` + `check ac5-chrome: 0` — `REPLACED_FILE_EXTRA` (BaseLayout/CartDrawer), `CHROME_DATA_OUTSIDE_REWRITE` (PromoBar).
- AC6 `check ac6-roles: 0` — `ROLE_UNMAPPED` (mega-banner) + `BLOCK_RENDERER_MISSING` (comp-no-such-file) before any write.
- AC7 `check ac7-unit: 0` + `check ac7-drift: 0` — clean fixture `[]`, converted rerun `[]`, edited generated file → `GENERATED_FILE_CHANGED`.
- AC8 `check ac8-docs: 0` — flag and finding-code fix table present in both route docs.
- `akrogon verify` → `verify leaf 81c93055e: green` (checks: cheap). merge_checks run at merge per the rule.

## Wall time

- `bun test write-profile.test.ts` full file: ~24 s.
- `spine` conversion stage test (worker): 16.2 s.
- `akrogon verify`: minutes; receipt `check-cheap-1792140411044-2849439.log`.

## Worker returns

- sa-1 (U1 libs): clean; reported `deploy-core` upload test timeout is pre-existing machine slowness (red on pristine file too). `predictedWritePaths` adds `family/[slug].astro` even when the family lacks the route — only widens the skip set, harmless.
- sa-2 (U2 write-profile): clean; flagged two planned-test call sites missing the new flag (fixed by A in `81c93055e`) and convert-fit.test.ts missing env passthrough (same commit).
- sa-3 (U3 preflight): clean; convert.md fix table referenced cross-wave.

## Known limitations

- `.emdash/written-hashes.json` exists only for conversions run by this revision or later; pre-revision conversions rerun without the drift check (plan limitation, kept).
- `faviconSrc` relies on the collector's guarantee (`find(...) as string` cast in write-profile).
- Double findings on one line are by design: `PromoBar` yields `DATA_IMPORT_REMAINS` + `CHROME_DATA_OUTSIDE_REWRITE`.

## Unverified criteria

None.

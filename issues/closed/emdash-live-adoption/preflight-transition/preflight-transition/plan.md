# Plan: preflight-transition

Debate: off (`debate: "no"`). Direct synthesis from the brief and the locked design.

## Decisions

- D1: `runLaunchPreflight` never writes `deploy.yaml`. Delete the `nextConfig` construction and `writeFile(deployConfigPath, dumpYaml(...))` at `launch-core.ts:232-239`. Evidence keeps every existing field; `runtime` reports `config.worker.runtime ?? "static"` and `reviewMode` reports `config.review.mode` or is omitted when no review block exists. The import guard is untouched: `runLaunch` still passes `runtime: "emdash"` to prep itself (`launch-core.ts:599`), so a rerun after a failed conversion still halts and a rerun after prep still passes.
- D2: The review override gates on the `emdash` block already computed in `projectConfigFromPrep` (`deploy-core.ts:437`), not on a re-read of `handoff.inputs.runtime`. The block exists iff the EmDash branch is active, so the flag is the single source of truth. (Answers the design's open question.)
- D3: In `projectConfigFromPrep`, replace `...(preserved.review === undefined ? {} : { review: preserved.review })` with `...(preserved.review === undefined ? {} : { review: emdash === undefined ? preserved.review : { ...preserved.review, mode: "off" as const } })`. `on` becomes `off`; `off` stays `off`; every other review field (`wrapper_path`, `build_evidence_path`, `probe_evidence_path`) is kept by the spread; an absent review block stays absent. Prep's single `writeYamlAtomic` schema-validated write is unchanged.
- D4: `PROJECT_DEPLOY_OWNED_REGIONS.review.writers` gains `"prep"` (owner stays `review_deploy`; writers become `["review_deploy", "go_live", "prep"]`). The manifest is the declared ownership record; prep now mutates one field in the region, so the record must name it.
- D5: The `UPLOAD_SCOPE_UNSUPPORTED` halt text at `deploy-core.ts:391` is corrected: the state it describes is now written by prep, not launch-preflight.
- D6: `WORKER_UPLOADS` fix text becomes "keep the static runtime until a supported path keeps old upload links working" (no remove-the-bucket advice), matching the form-uploads lock. The `FORMS_DECLARED` fix is out of scope.
- D7: No config rollback after prep is added (brief: not promised). `add-offer.ts`'s `worker.runtime` read and every `worker.runtime: emdash` consumer keep working because prep writes it before bring_up/import.

## Read-first paths

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (`runLaunchPreflight` `:135-258`, header doc `:1-26`, handoff `:579-600`)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep` `:426-499`, `assertUploadScope` `:377-395`, `runPrep` `:2142-2240`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig.review` `:123-128`, `PROJECT_DEPLOY_OWNED_REGIONS` `:148-197`)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`uploadFindings` `:601-632`)
- Tests: `dev-build-emdash/test/launch-preflight.test.ts`, `dev-build-emdash/test/route-cli.test.ts`, `dev-build-emdash/test/convert-fit.test.ts`, `dev-cf-workers-deploy/test/deploy-core.test.ts` (emdash prep describe `:5789+`, manifest test `:1251+`)

## Checklist and waves

Three units, disjoint owned paths, no shared test resource, no ordering dependency — one wave of 3.

### U1 — launch-core + launch docs
Paths: `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md`.

- Remove the deploy-config write (D1); report `config.worker.runtime ?? "static"` and `config.review?.mode` in `preflight.json`.
- Update the file docstring (`:1-26`): preflight writes `preflight.json` only.
- `launch-preflight.md:49`: replace "writes `worker.runtime: emdash` into the deploy config" with the truth: the deploy config is untouched; `preflight.json` reports the unchanged config's runtime and review mode.

### U2 — prep review override + ownership manifest
Paths: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`.

- Apply D3 and D4.
- Apply D5 (halt text).
- `emit-deploy-config.md` emdash note and `SKILL.md:284`: add "writes `worker.runtime: emdash` and turns a preserved `review.mode` to `off`".

### U3 — fit finding text
Paths: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts`, `.claude/skills/dev-build-emdash/subroutines/convert.md`.

- Apply D6.
- `convert.md:83` WORKER_UPLOADS row: same new fix text.

## Done-criteria → verification

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | Passing preflight leaves deploy.yaml byte-identical; `preflight.json` writes; callback URL prints; secrets redacted; `runtime`/`reviewMode` report unchanged config | `launch-preflight.test.ts` AC3 tests snapshot deploy.yaml bytes before `runLaunchPreflight` and assert identical after, plus `preflight.json` content checks incl. `runtime`/`reviewMode`; `route-cli.test.ts` preflight test asserts `evidence.runtime === "static"` | `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts` | seconds | any launch-core.ts change |
| 2 | Conversion failing after passing preflight leaves deploy.yaml byte-identical | New launch-preflight test: byte snapshot → passing preflight → `applyUnfitBreaks` → spawned `write-profile` exits 1 `CONVERT_UNFIT` → byte compare. Boundary: real preflight + real converter entry point on the fixture | same file as #1 | seconds | launch-core.ts or write-profile fit-stage change |
| 3 | Emdash prep writes `runtime: emdash`, review on→off keeping other fields, off stays off, absent stays absent; static prep unchanged | New `deploy-core.test.ts` test: seed review `{mode, wrapper_path, probe_evidence_path}` after static prep, rewrite handoff `runtime: "emdash"`, run prep, assert `review.mode === "off"` with other fields equal; parametrized on/off/absent. Static side already proven byte-identical by the `static parity` describe | `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | minutes | deploy-core.ts or contracts.ts change |
| 4 | Import guard halts on verified launch.json + non-emdash runtime, passes after prep set it | Existing "AC1 import guard" test (rewrites deploy.yaml `worker.runtime: emdash` in-test, mirroring prep's write); unchanged behavior | same file as #1 | seconds | launch-core.ts change |
| 5 | `WORKER_UPLOADS` fix text no longer advises bucket removal | New `convert-fit.test.ts` test: apply `WORKER_UPLOADS` negative overlay, run `collectConvertFitFindings`, assert fix contains "keep the static runtime" and not "remove" | `bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | seconds | convert-fit.ts change |

Existing-test updates (same commit as new tests, `Test-Change:` trailers):
- `launch-preflight.test.ts` AC3 pair: write assertions → byte-identity assertions; add `preflight.json.runtime`/`reviewMode` assertions.
- `route-cli.test.ts` preflight success: `evidence["runtime"]` `"emdash"` → `"static"`.
- `deploy-core.test.ts` owned-region manifest `toEqual`: review writers add `"prep"`.

Docs affected: `launch-preflight.md:49`, `convert.md:83`, `emit-deploy-config.md` last line, `dev-cf-workers-deploy/SKILL.md:284`, `UPLOAD_SCOPE_UNSUPPORTED` halt text (`deploy-core.ts:391`). No agent docs affected.

## Red runs recorded at synthesis

- `check c1-c4-preflight: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-live-adoption/preflight-transition/preflight-transition/implementation/check-c1-c4-preflight-1792289771393-2185304.log` — criteria 1+2 red as designed: AC3 both, plus the failed-conversion byte test, all failing on `+ runtime: emdash` in deploy.yaml / `runtime: "emdash"` in preflight.json. Import guard test green.
- `check c1-route-cli: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-live-adoption/preflight-transition/preflight-transition/implementation/check-c1-route-cli-1792289778554-2189508.log` — criterion 1 route-cli leg red: `runtime` "static" expected, "emdash" written.
- `check c3-prep-review: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-live-adoption/preflight-transition/preflight-transition/implementation/check-c3-prep-review-1792289821694-2195460.log` — criterion 3 red: preserved review `{mode: "on"}` stays "on" through emdash prep.
- `check c4-manifest: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-live-adoption/preflight-transition/preflight-transition/implementation/check-c4-manifest-1792289823435-2214818.log` — ownership manifest red: expected `writers` to include "prep".
- `check c5-fit-fix: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-live-adoption/preflight-transition/preflight-transition/implementation/check-c5-fit-fix-1792289786249-2190671.log` — criterion 5 red: fix text still advises removing the bucket.

## Baseline repairs (committed before the leaf's own tests could run green)

The dev-build-emdash suites were red at base; commit `2b99aa172` (Oct-16) homogenized locations heroes to `comp-hero` in the composition maps only, and the same-era writers missed three contract updates.

- R1: fixture + fixture-simple-banner locations route and entry-data components renamed `comp-hero-location` → `comp-hero`, deleted `comp-hero-location.astro` from both fixtures. The project-global hero-key fork check (`ROLE_COMPONENT_FORK`) and the `entryComponents` allowlist (`REPLACED_FILE_EXTRA`) disagree while map and route name different components; the Oct-16 commit's own message says the fixture keeps one hero component per registry key. `fixture-structure.test.ts` drops the deleted name.
- R2: `fixture/build-origin.cjs` and `fixture-simple-banner/build-origin.cjs` resynced to `pattern-build-origin.cjs` (`format`/`trailing_slash`), the byte-copy `65368452c` missed.
- R3: `crawl-compare.ts`'s `.build-origin.json` mirror gains `format: "file"`, `trailing_slash: "never"`; the record+pointer pair must mirror the writer contract `65368452c` set, and `readUrlPolicy` halts `SITEMAP_ORIGIN_MALFORMED` without them (verified live: `run-gates` 16 pass/1 fail → 17 pass/0 fail).
- R4: `verify-href-gate.js` `frontmatterPrerendered` gains `allowReturnOutsideFunction`: EmDash entry routes return a Response at top level and the gate aborted its entire scan on `BABEL_PARSER_SYNTAX_ERROR` (`href-gate: ok` after).
- R5: write-profile call sites in `simple-banner.test.ts`, `crawl-compare.test.ts`, `client-acceptance.test.ts`, `e2e.spec.ts` gain the required `--composition-maps` the Oct-16 commit added to `profileArgs` and every other caller but missed here.

Commits: `32995d8be` (tests + fixtures, Test-Change trailers), `f2c3b2c36` (R3+R4 product repairs).

## Deliberate breaks for review

- Restore the preflight deploy.yaml write → criteria 1 and 2 red.
- Drop the review override in prep → criterion 3 red.

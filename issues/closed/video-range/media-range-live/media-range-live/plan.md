# Plan: media-range-live

Debate off (`debate: "no"`): direct synthesis from brief + locked design. No `Open for the plan:` items in the design.

## Decisions

- **D1 One pass, five versions, serial-solo.** The whole product is a live proof: one Bun script deploys one `probe-<YYYYMMDD>-mediarange-<n>` Worker through five sequential versions (assets-only, review-on probe, review-off probe, upload probe, planted 200-for-Range), runs the request matrix and checker, deletes, reads absence. Exactly the grant's 5-deploy allowance. The standing design's extra deliberate break (a sixth, reduced-pattern deploy) is outside that allowance and is recorded as an unproven extra, not run.
- **D2 Probe entry wraps the kit entry; kit files are never edited.** For each worker config the script writes a generated `probe-<config>.mjs` entry that imports the deployed-unchanged kit entry by absolute path, delegates `fetch`, and adds two headers: `x-probe-worker: 1` on every response, and `x-probe-assets-cache: <json array>` containing the `cf-cache-status` value (or `null`) of every `env.ASSETS.fetch` the kit made for that request, in order, via a wrapped `{ ...env, ASSETS: { fetch: wrapped } }`. The planted version uses its own dumb entry (`return env.ASSETS.fetch(request)`), no probe wrapper.
- **D3 Cold coverage comes from per-case paths plus per-deploy unique assets.** Every case in every config fetches its own MP4 path once, then a warm repeat: `media/<config>/<case>/intro-clip.mp4` (4 configs x 5 GET-able cases x 624,577 B ≈ 12.5 MB, under the 25 MiB asset limit). HEAD cases reuse no path; each gets its own copy too. Readiness polls only per-config sentinel text files (`sentinel-<config>.txt`, unique content `ok:<config>:<nonce>`), never a case path. `cf-cache-status` is recorded on client responses and inside `x-probe-assets-cache`; a case's first request is cold only when its first recorded ASSETS fetch shows `MISS`. If no MISS is observed anywhere, criterion 4 is not passed (recorded limit per design).
- **D4 Checker runs against a temp committed repo.** `checkMediaRange(projectRoot, commitSha, baseUrl, phase)` halts `MEDIA_RANGE_FAILED`. It needs `git ls-tree <sha> -- public/` to find `public/media/...` files. The script builds a scratch git repo (mkdtemp, `git -c user.email/user.name commit`) whose `public/` tree mirrors the deployed site (same per-case MP4 copies, sentinels, HTML). It runs after each config's request cases (the checker starts with a full GET). Assert: pass on review-off, `DeployHalt` with `code === "MEDIA_RANGE_FAILED"` on assets-only (standing-design deliberate break) and on the planted version (criterion 5).
- **D5 Review-on stages `lens-review-worker.mjs` beside `review-csp-contract.ts`.** The kit wrapper imports `./review-csp-contract.ts`, which lives at `integrations/lens/review-csp-contract.ts` (the installed layout puts both files adjacent). The script copies both into the scratch dir and deploys the staged wrapper; the deploy itself proves the exact kit bytes reach the edge. `media-worker.mjs` and `upload-worker.mjs` + `upload-settings.json` are referenced/staged unchanged in the same way.
- **D6 Env and wrangler via existing pin paths.** Credentials come from `bun --env-file=<framework main checkout>/.env` (names `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`; verified present). The main checkout path is resolved at runtime via `git rev-parse --path-format=absolute --git-common-dir` → dirname, so nothing hardcodes a machine path. Wrangler runs as `bun x wrangler@<pin>` with the pin read from `data/wrangler-version.txt` (4.143.1); env `CLOUDFLARE_ACCOUNT_ID`/`CLOUDFLARE_API_TOKEN`/`WRANGLER_SEND_METRICS=false`; account id redacted from all kept output.
- **D7 Report is a JSON file the script writes and the test asserts.** Default `test/live/out/report-<ts>.json` (gitignored under `test/live/scratch/` + `out/`), overridable with `--report <path>` so the leaf's implementation report can consume it. Script exits non-zero on any failed criterion or unconfirmed absence. Criterion 1 reports `pass` | `deviated` (a 206 baseline is recorded and the run continues; `deviated` does not fail the run).
- **D8 Typecheck coverage.** Add the two new `.ts` files to the `skills:typecheck` file list in `package.json` (the list is explicit, not globbed).

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `checkMediaRange` (export, ~:1351), `MEDIA_ROUTE_PATTERNS` use sites, `MEDIA_KIT_FILES`/`UPLOAD_KIT_FILES`, `assertStaticReviewOffConfig`, upload `run_worker_first` composition (~:592, :3441).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `DeployHalt`, `HaltCode`, `MEDIA_RANGE_FAILED`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — wrangler spawn env contract (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`), version assert shape.
- `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` — `serveMediaRange`, `MEDIA_ROUTE_PATTERNS`, `isMediaPath`; the delegated handler under test.
- `.claude/skills/dev-cf-workers-deploy/kit/{media-worker,lens-review-worker,upload-worker}.mjs`, `upload-settings.json`, `integrations/lens/review-csp-contract.ts` — unchanged entries the probe wraps.
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` — pin 4.143.1.
- `issues/chart/video-range/slots/media-range-probe.ts` (main checkout) — proven probe shape: pre-absence read, deploy per version, readiness poll, finally-block delete + 404/10007 absence read.
- `.claude/hooks/tests/fixtures/mockup-video/delivery/assets/videos/tour/intro-clip-f91f0815.mp4` — the 624,577-byte fixture.
- `.gitignore` — `node_modules/`, `.env*` already ignored; add `test/live/scratch/`, `test/live/out/`.

## Needed interfaces

- `checkMediaRange(projectRoot: string, commitSha: string, baseUrl: string, phase: string, fetchImpl?)` → `MediaCheckEvidence` | throws `DeployHalt` (`error.code === "MEDIA_RANGE_FAILED"`).
- CF REST `GET https://api.cloudflare.com/client/v4/accounts/<id>/workers/scripts/<name>` with `Authorization: Bearer <token>` → 404 with `errors[].code === 10007` when absent.
- `wrangler deploy --config <file>` / `wrangler delete --name <n> --force` under `bun x wrangler@4.143.1`.
- `git rev-parse --path-format=absolute --git-common-dir` → main checkout root for `.env`.

## File/criterion checklist

### U1 (wave 1 — only unit; serial-solo: A implements directly)

- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts` — the proof script (D1–D7).
- `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` — bun:test file; spawns the script via `bun --env-file=<main>/.env` and asserts exit 0 + per-criterion report verdicts. **Committed first, shown red.**
- `.claude/skills/dev-cf-workers-deploy/test/live/README.md` — run instructions, grant bounds, env names, output shape.
- `package.json` — `skills:typecheck` gains the two `.ts` paths.
- `.gitignore` — `test/live/scratch/`, `test/live/out/`.
- Shared test resource: the Cloudflare account tamdoma-primary under grant G3b (one live deploy pass; no other unit may touch it).
- Docs: `test/live/README.md` is the only doc added; no agent or human doc changes otherwise.

## Request matrix per config

Cases: `range-bounded` `bytes=0-1023`, `range-open` `bytes=1000-`, `range-suffix` `bytes=-500`, `range-unsat` `bytes=99999999-` (expect 416 `bytes */624577`), `get-full` no Range (expect 200 + `Accept-Ranges: bytes`), `head-range` HEAD `bytes=0-1023`, `head-full` HEAD no Range. Every GET case hits its own MP4 path cold, then warm-repeat. Markers: media must carry `x-probe-worker` in all worker configs; `/` and `/about/` marker positive only in review-on, absent in review-off and upload. Assertions: 206 + exact `Content-Range` + byte-equal fixture slice for satisfiable ranges; 416 content-range for unsatisfiable; 200 for `get-full`; HEAD asserts status + headers + empty body; `cf-cache-status` and ordered ASSETS fetch cache values recorded.

## Criterion proofs (one test file, one live pass)

| # | Test + command | Observation | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `media-range-live.test.ts` → `akrogon run-check --name 'live-pass' -- bun test .claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` | Report `criteria.c1`: every baseline case status 200 + no `Content-Range` (`pass`) or `deviated` with recorded rows. Boundary: live edge response vs fixture. Catches: assets baseline changed underneath the story. | minutes (≈2–8 min bounded by 24x5s readiness/config) | any rerun of the leaf or a new baseline assumption |
| 2 | same test, same run | `criteria.c2`: per config × case expected status/`Content-Range`/byte equality vs fixture slice; 416 carries `bytes */624577`; HEAD bodies empty. Catches: handler slicing, content-range math, HEAD semantics at the real edge. | same run | handler or kit change; flaky first-run MISS→HIT differences are recorded, not failures |
| 3 | same | `criteria.c3`: `x-probe-worker` presence map (media present all worker configs; HTML present only review-on). Catches: `run_worker_first` pattern acceptance and media-only routing. | same run | pattern-list or entry change |
| 4 | same | `criteria.c4`: first-request rows joined with `x-probe-assets-cache[0]`; `MISS` observed → cold claimed for those cases, else `cold coverage unproven` and the criterion reports `fail`. `cf-cache-status` recorded as probabilistic limit. Catches: silent warm-everything masking cold defects. | same run | none short of a new pass; probabilistic per edge state |
| 5 | same | `criteria.c5`: `checkMediaRange` resolves on review-off with `status: "checked"`; throws `DeployHalt` code `MEDIA_RANGE_FAILED` on assets-only and planted versions. Catches: a checker that would pass a 200-for-Range edge. | same run | checker change in `deploy-core.ts` |
| 6 | same | `criteria.c6`: after `wrangler delete`, authenticated script GET → 404 + code 10007, recorded with script name. Catches: retained probe Worker. | same run | any pass failure leaves this criterion re-runnable on its own |

The new test is committed red before product code. Red run: the script file does not exist → `bun` exits 1 (`Module not found`/script error), recorded below.

## Red run record

- `live-pass` (red, observed): `bun test ./.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` → exit 1, `error: Module not found ".../test/live/media-range-live.ts"` inside the spawned script before any deploy (`check live-pass: 1 .../check-live-pass-1792325451759-2768783.log`). Command requires the `./` path prefix (bare-path filter matches no test files).

Note: criterion proofs all share the single live pass (one grant pass = five deploys); the rerun trigger for any single criterion is the whole test.

## Blockers / env

- None: `akrogon status` reports no `Missing:` lines; both credential names verified resolvable via `--env-file` (`check envfile-sanity: 0`).
- Grant bounds honored: 5 deploys ≤ 5; one Worker at a time; delete + 404/10007 on success and failure; no other account surface touched. A leftover Worker after cleanup is reported as a blocker with its name and error per the grant stop line.

## Limits recorded

- Cold coverage is claimed only for cases whose first ASSETS fetch recorded `MISS`; `cf-cache-status` is probabilistic.
- The planted version and assets-only config prove checker failure on full-200 responses; the reduced-pattern deliberate break is out of grant (6th deploy) and unproven here.
- iOS playback is not claimed.

## Implementation notes (2026-10-18)

- `test:cf-workers-deploy` ran `bun test` over the whole `test/` directory, which would discover `test/live/*.test.ts` and attempt a real deploy inside `akrogon verify`. The script now lists the non-live test files explicitly, matching `test:cf-pages-deploy`'s shape; `test/live/README.md` records the exclusion. Refines D7/D8 scope: `package.json` gains that one script change plus the typecheck listing.
- Typecheck coverage: new `.ts` files were added to `test:migrate-deploy-workers:typecheck` (which already typechecks `deploy-core.ts` with `--resolveJsonModule`) rather than `skills:typecheck`, whose flag set lacks `resolveJsonModule` and would fail on `deploy-core.ts`'s schema imports.
- `MEDIA_ROUTE_PATTERNS` is imported from the staged byte-identical `media-range.mjs` at runtime (single source, no literal to drift, no `.mjs` typecheck problem).
- Scratch (site, staged entries, wrangler configs, checker repo) lives in `mkdtemp(os.tmpdir())` and is removed in `finally`; only the report lands under `test/live/out/` by default.
- Sentinel file contents carry a per-pass nonce (`ok:<config>:<nonce>`) so a warm cached sentinel can't falsely prove a new version is live.
- `bun test` requires the `./` prefix for a file argument (observed on the red run; recorded above).
- `bun x wrangler@4.143.1` resolves the pin from the global cache, independent of cwd or a nested package.json.

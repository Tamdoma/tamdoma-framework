# Worker brief 1 — upload render + review-off proof (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-deploy-config-u1` (all edits and commits there). You are implementing wave-1 unit U1 of leaf `upload-deploy-config`. U2 owns `scripts/libraries/r2-lifecycle.ts` and `admin-emdash-fleet` — disjoint paths, lands in parallel.

## 1. Goal

Render upload fields into `wrangler.jsonc` on create (`wranglerConfigFromProject`) and go-live/attach (`wranglerGoLiveConfigFromProject`) when `projectHasUploads(config)`; keep review renders byte-plain; add the upload review-off assertion + `static_config_proof` variant. Plan decisions D1, D2, D3, D10. Done-criteria DC1, DC2.

## 2. Acceptance criteria

1. Upload site's committed `wrangler.jsonc` after prep carries `main: "upload-worker.mjs"`, `assets.binding: "ASSETS"`, `assets.run_worker_first: ["/_uploads", "/_uploads/*"]`, `r2_buckets: [{ binding: "UPLOADS", bucket_name }]` (bucket from `config.worker.uploads.bucket_name`), and three `ratelimits` entries whose `name`s are `UPLOAD_IP_LIMIT`, `UPLOAD_SITE_LIMIT`, `DOWNLOAD_IP_LIMIT` with `namespace_id`/`simple.{limit,period}` from `kit/upload-settings.json` (`911101`/`911102`/`911103`, `10`/`30`/`120`, `period: "60 seconds"`... verify the settings JSON shape; `simple.period` in wrangler is a string like `"60s"` — check what wrangler accepts by reading `kit/upload-settings.json` first; the test asserts only the recorded shape in `uploadWorkerFields` at `test/deploy-core.test.ts:9050`-ish — match it exactly).
2. `wranglerReviewConfigFromProject` output for the same `ProjectDeployConfig` with and without `worker.uploads` deep-equals — byte-identical, no `main` swap, no upload fields.
3. `runGoLive`'s committed `wrangler.jsonc` (the domain-attach render at `wranglerConfigPath`) carries the same upload fields beside `routes` and `workers_dev`.
4. `runGoLive` review-off (`review.mode: "on"` before) writes the same upload `wrangler.jsonc` and emits `workers-review-off.json` with `static_config_proof: { main: "upload-worker.mjs", run_worker_first: ["/_uploads", "/_uploads/*"], r2_binding: "UPLOADS", ratelimit_bindings: [3 bindings] }`, still validating against `data/deploy-log.schema.json`.
5. New exported `assertStaticUploadReviewOffConfig(candidate)` throws `DeployHalt` code `REVIEW_MODE_ACTIVE` when any upload field is missing/mismatched; valid candidate returns.

## 3. Read-first list

- `scripts/deploy-core.ts` in your worktree — `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `wranglerReviewConfigFromProject` (~`:740-800`, post-rebase lines moved; grep for the names), `staticReviewOffConfig` + `assertStaticReviewOffConfig` + `proveReviewOffDeployment` (~`:2900-3050`), `projectHasUploads` + `assertUploadKitWorkingBytes`/`HeadBytes` (~`:500-560`), local types `WranglerStaticAssetsConfig`/`WranglerGoLiveConfig`/`WranglerStaticReviewOffCandidate` (~`:97-130`).
- `kit/upload-settings.json` — source of `uploadPath` (`/_uploads`), `downloadPrefix` (`/_uploads/`), `r2Binding` (`UPLOADS`), `rateLimits` object, `retentionDays` (30). Import it as a module in deploy-core.ts the same way schema JSONs are already imported (grep `from "../data/` at the top of deploy-core.ts).
- `scripts/libraries/contracts.ts` — `ReviewOffEvidence` (`:585`±).
- `data/deploy-log.schema.json` — `static_config_proof` alternative schema `:19-27`.
- `test/deploy-core.test.ts` — `uploadWorkerFields` literal and `uploadReviewOffCandidate()` helper around `:8950-9060`; the new `describe("upload deploy config")` cases `:9079-9200` (only the first five tests are yours).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own:

1. `scripts/deploy-core.ts`:
   - Add `UploadKitSettings` local type; import `../kit/upload-settings.json` (check the existing JSON import convention — `import ... from "../data/deploy-log.schema.json"` style).
   - Extend `WranglerStaticAssetsConfig` and `WranglerGoLiveConfig` with optional `main?: string`, `r2_buckets?: Array<{ binding: string; bucket_name: string }>`, `ratelimits?: Array<{ name: string; namespace_id: number; simple: { limit: number; period: number } }>`. Extend `WranglerStaticReviewOffCandidate` the same way.
   - In `wranglerConfigFromProject` and `wranglerGoLiveConfigFromProject`: after the shared renderer produces the config object, `if (projectHasUploads(config))` spread in `main`, `assets: { ...assets, binding: "ASSETS", run_worker_first: [settings.uploadPath, settings.downloadPrefix + "*"] }`, `r2_buckets`, `ratelimits` (map the settings `rateLimits` object to wrangler array shape, preserving `binding`→`name`, `namespaceId`→`namespace_id`, `limit`, `period`).
   - `wranglerReviewConfigFromProject`: keep it building the base inline via `renderWorkersStaticAssetsConfig` (same args as the upload-aware path), so it stays upload-agnostic.
   - `staticReviewOffConfig` (~`assertStaticReviewOffConfig` caller): branch on `projectHasUploads(config)` — plain keeps `assertStaticReviewOffConfig`; upload calls `assertStaticUploadReviewOffConfig`.
   - `proveReviewOffDeployment` `static_config_proof` write: plain sites keep `{ main_absent: true, assets_binding_absent: true }`; upload sites emit `{ main, run_worker_first, r2_binding, ratelimit_bindings }` computed from settings (not read back from the config).
2. `scripts/libraries/contracts.ts`: `ReviewOffEvidence.static_config_proof` gains union member `{ main: string; run_worker_first: string[]; r2_binding: string; ratelimit_bindings: string[] }`.
3. `data/deploy-log.schema.json`: `static_config_proof` gains a second `anyOf`/`oneOf` alternative matching that object (string for `main`, `string[]` for `run_worker_first`, string `r2_binding`, `string[]` `ratelimit_bindings`).

Interfaces other units rely on (export them):

```ts
export const assertStaticUploadReviewOffConfig: (candidate: WranglerStaticReviewOffCandidate) => void;
export type WranglerUploadFields = { main?: string; r2_buckets?: ...; ratelimits?: ... }; // optional; may inline into the two config types
export const uploadKitSettings: UploadKitSettings; // or a private const; U4 needs uploadPath/downloadPrefix/r2Binding/rateLimits/retentionDays — export the settings object or the type + a getter it can import
```

U4 (wave 2) needs `settings.retentionDays`, `uploadPath`, `downloadPrefix`, `types.dxf` — expose the settings const from deploy-core.ts (export) or a tiny exported helper; pick the smallest export that serves both units. Say in your report which export you added so A can re-export if U4 needs it elsewhere.

## 5. Do-not, reasons and exceptions

- Do NOT edit `test/deploy-core.test.ts` or any test — planned tests are A's; a red test stays a mismatch return, not a fix.
- Do NOT change `_shared/libraries/cf-workers-deploy/index.ts` or call it with upload args — the shared renderer is frozen.
- Do NOT add probe, bucket, or halt-code logic — that's U4 (wave 2), it consumes `ensureR2Rule` and your render output.
- Do NOT touch `admin-emdash-fleet` — that's U2's lane.
- Do NOT widen `ReviewOffEvidence` other than the `static_config_proof` union member; plain-site shape is locked.
- Mismatch instead of scope change: if a red test contradicts this brief (e.g. the `ratelimits` shape or `run_worker_first` values differ from `uploadWorkerFields` in the test), return the mismatch with the test's literal expectation pasted — the test literal wins.
- Exception: a one-line test-fix is never yours; all mismatch corrections come back through A.

Restated: tests are locked, the shared renderer is frozen, fleet is U2's, probe/bucket is U4's; return mismatches, never expand scope.

## 6. Ordered steps

1. Read `test/deploy-core.test.ts:8950-9200` (`uploadWorkerFields`, `uploadReviewOffCandidate`, your five tests) and `kit/upload-settings.json`. AC note: the tests are the truth — write code to satisfy exactly what they assert.
2. `contracts.ts` + `deploy-log.schema.json` union member (AC4).
3. `deploy-core.ts` types + `UploadKitSettings` + kit JSON import + the two renderers' overlay (AC1, AC3).
4. `wranglerReviewConfigFromProject` keeps inline base (AC2 — may already be correct; verify the byte-identical test passes).
5. `assertStaticUploadReviewOffConfig` + `staticReviewOffConfig` branch + `proveReviewOffDeployment` proof write (AC4, AC5).
6. Run the commands in §7; all five should go green, plus `review render ... byte-identical` and the byte-identical join/scope tests must stay green.

Size: ~3 files, under ~40 turns.

## 7. Commands

```bash
# install deps once in your worktree (locked, required before bun test):
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'

# your tests:
akrogon run-check --name "u1-render" -- bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "prep emits the upload render|byte-identical|go-live committed wrangler.jsonc carries upload|review-off of an upload site|assertStaticUploadReviewOffConfig"

# regression (must stay green):
akrogon run-check --name "u1-regression" -- bun test --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "review render|run_worker_first|scope"

# typecheck the files you touched:
akrogon run-check --name "u1-typecheck" -- bun x tsc --noEmit --project .claude/skills/dev-cf-workers-deploy/tsconfig.json 2>&1 | tail -20 || true
# if the repo has hooks:typecheck instead, use: akrogon run-check --name "u1-typecheck" -- bun run hooks:typecheck
```

Cite each `check <label>: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when: the five named tests pass, the regression tests pass, typecheck is clean, and your commits (only the three files) are on the worktree HEAD with the commit IDs returned. Every command output is kept only through `akrogon run-check`; cite the printed `check` lines.

Fill these four lines verbatim:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

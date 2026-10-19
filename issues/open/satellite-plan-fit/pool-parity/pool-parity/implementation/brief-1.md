# Worker brief 1: parity gate in build-pools.ts (plan U1, D1–D8)

## 1. Goal

Implement pool-parity plan decisions D1–D8 in `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `build-pools` fails exactly when `network-plan`'s draws would fail on the same pools. Build mode validates the candidate files through `previewSiteDraws` plus the dilutor-eligibility gate before any write; `--check` validates the frozen files through the same gate. EMPTY and no-write results stay.

## 2. Numbered acceptance criteria

1. `--check` on a frozen network whose eligibility artifact is absent prints `MISSING dilutor-eligibility.json` on stdout and exits 4 (fresh run). `STALE <axis>` / `INVALID <detail>` for bound-hash drift / loader rejection, also exit 4 on stdout.
2. `--check` on frozen pools whose preview draw fails exits 1 with stderr `HALT: POOL_DRAWS_FAILED: <site_id>: <CODE> <detail> [need <n>] [have <n>]`; sites after the first failed draw appear as `<site_id>: blocked`; per-site `independent_failures` appear as `<site_id>: independent: <code> <detail>`.
3. `--check` on a bound eligibility file where pages have `eligible.length < dilutor_counts[slug]` exits 1 with stderr `HALT: POOL_FIT_SHORTAGE: <site_id>/<slug>: subject <subject> need <count> candidates <eligible>`, one line per shortage.
4. Build mode runs the same parity gate on a scratch materialization of the candidate files before writing; a candidate failing the gate halts exit 1 and writes nothing under `outputDir`.
5. `preview.status === 'uncertified'` halts `POOL_DRAWS_UNCERTIFIED` naming `missing_inputs`. An update-mode ledger (has `update_cycles`) skips the eligibility gate, matching `network-plan.ts` `!updateRun`.
6. EMPTY (exit 3, stdout `EMPTY\n`), usage (exit 2) and `OK <n> files pass` (exit 0) stay.
7. `main` becomes `async` returning `Promise<number>`; the `import.meta.main` tail does `process.exit(await main(...))` like `dilutor-fit.ts` does.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — owned surface: `runCheck` `:689`, `main` `:772`, writes `:810`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `DrawPreview`, `SiteDrawResult` (`status`, `failure`, `independent_failures`, `dilutor_shortage`, `dilutor_counts`, `sitemap`, `appended`), `previewPoolPaths`.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `loadDilutorEligibility`, `staleAxis`, `eligibleBySlug`, `pagesHash`, `configHash`; `ArtifactLoadStop` from `../../_shared/libraries/artifact-contract`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `:680-750` — halt order to mirror (missing_inputs → run_failures → failed draw → fit gate).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `:221-267` — `INSUFFICIENT_AUTHORITIES` fields (site_id, page, subject, need, candidates).
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput` for the artifact-root/ledger-path convention and the async `main` pattern.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` only. The leaf test file `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` already exists and defines the contract — do not edit it.

Changes (from plan D1–D8):

- Add imports: `mkdtempSync`, `rmSync`, `copyFileSync` (or `cpSync`), `tmpdir`, `previewSiteDraws`, `loadDilutorEligibility`, `staleAxis`, `eligibleBySlug`, `pagesHash`, `configHash`, `ArtifactLoadStop`, `NetworkLedger` type, `dirname` already imported.
- `NetworkConfig` gains nothing; the preview config is normalized at the call: `{ dilutor_count_range: {min:0,max:0}, per_site_overrides: [], ...config }` cast to the preview's config type. `config_hash` is `configHash(configRaw)` over the raw parsed object — keep the raw parse result, not the validated subset, for hashing.
- New `parityGate(args: { configRaw: unknown; outputDir: string; artifactRoot: string; ledgerPath: string; stdout; }): Promise<number>` returning 0 (pass), or throwing `HaltError` for exit-1 halts, or returning 4 with the verdict already printed for fit evidence. Compose it from `previewSiteDraws`; compute update mode from the loaded ledger's `update_cycles`; eligibility path is `join(outputDir, 'dilutor-eligibility.json')` read from the REAL output dir (frozen) or — in build mode — the real `outputDir` too (a binding artifact means the same bound inputs); expected fit = `{ configHash: configHash(configRaw), pagesHash: pagesHash(preview.sites), citationsSha256: sha256(citationsBytes) }` where citationsBytes is the frozen `citations.json` (`--check`) or the built candidate bytes written into scratch (build mode); per-page shortage compares `site.dilutor_counts[page.slug]` against `eligibleBySlug(file).get(site.site_id + '/' + page.slug)?.length ?? 0` over `site.sitemap.pages`; subject is `page.subject ?? page.display_title`.
- Build mode: after the existing pre-write gates (`checkPoolFile` loop, expected `POOL_COUNT_INSUFFICIENT` loop, `assertPoolsSmellClean`), materialize `scratch = mkdtempSync(join(tmpdir(),'pool-parity-'))`, write every `files` entry to `join(scratch,'00-network',relative(outputDir,file.path))` via `stableJsonForHash(file.body)` (the exact committed byte form), copy `join(outputDir,'providers.json')` to `<scratch>/00-network/providers.json` when it exists, run `parityGate` with `artifactRoot = scratch`, `rmSync` the scratch in `finally`, then proceed to the real write loop only on pass.
- `--check`: `runCheck` becomes async; after `assertPoolsSmellClean`, run `parityGate` with `artifactRoot = dirname(outputDir)`; on pass print `OK <n> files pass` and return 0.
- `main` becomes `async`, `await`s `runCheck` and the parity gate; `HaltError` catch unchanged.
- Draw-report order: `preview.missing_inputs` (uncertified → `POOL_DRAWS_UNCERTIFIED`) → `run_failures` → per-site `independent_failures` + first `status==='failed'` + later `blocked` → fit gate → shortages. All exit-1 lines go through `HaltError` so stderr carries `HALT: <CODE>: <detail>`.

## 5. Do-not, reasons and exceptions

- Do not edit `site-draws.ts`, `dilutor-contract.ts`, `network-plan.ts`, `generate-sitemap.ts`, schemas, or `GROUP_MINIMUMS` — sibling leaves own them and the design excludes them. Exception: none; a blocking gap returns as a mismatch.
- Do not edit `pool-parity.test.ts` or any test file — planned tests are A's. A red test with correct code returns a mismatch.
- Do not add new CLI flags or rename existing exit codes 0–3 — the contract is D7.
- Do not widen the `NetworkConfig` validation — D2 normalizes for the preview only; requiring new config fields would reject real configs build-pools currently accepts and drift `configHash`/seeds.
- Do not write `.env` files or add dependencies.
- Do not commit changes outside `.claude/skills/arch-discover-providers/scripts/build-pools.ts`.

Restating: return a mismatch with evidence instead of changing scope, interfaces or tests; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read `build-pools.ts` fully, then `site-draws.ts`'s exported types and `previewSiteDraws` body.
2. Add imports and the `parityGate` helper (acceptance 1–5, 7).
3. Wire `runCheck` → async + parityGate on `dirname(outputDir)` (acceptance 1–3, 6).
4. Wire build mode → scratch materialization + parityGate before the write loop (acceptance 4).
5. Flip `main` to async and the tail to `process.exit(await main(...))` (acceptance 7).
6. Run `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — all five tests must pass.
7. Commit on the detached HEAD: `fix: validate pools through the shared draw preview and fit gate` (or similar). Do not touch test files, so no `Test-Change` trailer needed for this unit.

Advisory size: 1 file, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — the leaf's criterion tests; must go from 4-fail to all-pass.
- Do NOT run `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — its callers adapt in unit 2 (it will show red until then; that is expected, not yours to fix).
- Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All five `pool-parity.test.ts` tests pass; the script compiles (`bun build-pools.ts --help`-equivalent usage error still exits 2); EMPTY still exits 3. Commit id returned with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

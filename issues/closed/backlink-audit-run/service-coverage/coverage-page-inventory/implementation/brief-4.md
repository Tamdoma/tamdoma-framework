# Brief U4: spine replay machinery for the seeded technical pack

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u4
Leaf: coverage-page-inventory. Plan decision D9 plus the dated Implementation notes (pack recorded tokenized, not rebuilt).

## 1. Goal

Wire the spine recording/replay so the coverage stage runs for real on a seeded slice-host technical pack carrying a real `page_inventory`: a one-shot pack writer, `capture-audit.ts` seeding, and `replay.ts` restore + marks pre-overlay. Criterion 8's spine test (`coverage stage runs for real on the recorded pack and replayed unclear marks`, already committed red) must be able to pass once the recordings are re-captured in wave 3 — this unit lands the machinery, not the recordings.

## 2. Acceptance criteria

- `scripts/build-slice-technical-pack.ts` exists under the spine fixture dir and writes a deterministic pack for host `fixture-heating.test`.
- `capture-audit.ts` seeds the pack into the consumer, binds `technical_pack` and `cluster_taxonomy_source: "analyst"` in the seeded manifest, and records `tech-pack/findings.json` tokenized.
- `replay.ts` restores the recorded pack and overlays the recorded unclear-marks file before coverage runs.
- The existing spine test file compiles and runs; the new coverage-stage test stays red only because recordings are pre-recapture (its red reason must be missing `tech-pack` recording content or the old recorded manifest, not a code error in your machinery).

## 3. Read-first

- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — `seedRun`, `overlayOutput`, `DETERMINISTIC_OWNED`, `PRE_OVERLAY_OWNED`, `RECORDING_ROOT`.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — `seedRun`, `recordRun`, `snapshot` mechanics, `copyTokenized`, handoff comment about missing `technical_pack`.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — helpers `spineThroughOverlay` (:110), `runCoverage` (:105), `seedRun` usage, the new test at ~:289-318 and the comment at :88-90.
- `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts` — real mapper; `--manifest-path --findings-path`.
- `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` — recorded export (425 rows, host `page-inventory-ref-test`).
- `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts` — entry the stage runs (post-U1: reads `manifest.technical_pack` binding).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns:
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` (new)
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (seed + record changes)
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` (restore changes)
- `package.json` `skills:typecheck` file list: add the new script path.

### build-slice-technical-pack.ts

Signature: `bun <script> <workspaceRoot>`.

1. Copy `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` into `<workspaceRoot>/.temp/slice-tech-pack/crawl/` (fs.cpSync recursive).
2. Host-rewrite the copy to the slice host `fixture-heating.test`: in the copied `manifest.json` set `site`/`site_slug`/`site_url` fields as present to `https://fixture-heating.test/` and `fixture-heating.test`; in `raw/internal_all.csv` replace the host substring `page-inventory-ref-test` with `fixture-heating.test` (plain string replace across the file text).
3. Write `<workspaceRoot>/.temp/slice-tech-pack/findings.json` = `{ "findings": [], "provenance": { "target_host": "fixture-heating.test" } }` (2-space JSON + trailing newline).
4. Run the real mapper: `bun .claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts --manifest-path <crawl>/manifest.json --findings-path <findings.json>` (spawnSync, propagate non-zero).
5. Copy the findings to `<workspaceRoot>/.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test/findings.json`.
6. Print `{ pack_root, findings_sha256 }` (sha256 over the delivered file).

`page_inventory.crawl_root` inside the delivered findings embeds the workspace-absolute crawl path — that is expected; tokenization handles it at record/replay.

### capture-audit.ts

In `seedRun` (or a new `seedTechPack` called from `capture` before snapshot):
- Run `build-slice-technical-pack.ts <consumer.root>` (spawnSync `bun`); record `{pack_root, findings_sha256}`.
- Mutate the seeded manifest: `manifest.technical_pack = { root: ".spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test", findings_sha256, target_host: "fixture-heating.test" }`; `manifest.cluster_taxonomy_source = "analyst"`; also `manifest.target_site_tokens.cluster_taxonomy` — inspect the pull-slice manifest first; if `cluster_taxonomy` is absent or not a plain object mapping, add one covering the slice's clusters (check `cluster.csv`/`normalized_label` semantics by reading the pull-slice fixture manifest — choose keys matching the analyst style; a minimal valid mapping is acceptable, e.g. the slice's own service tokens grouped).
- In `recordRun`/capture: after the session, `copyTokenized(<consumer pack dir>/findings.json, <RECORDING_DIR>/tech-pack/findings.json, consumer.root)` — `pack_root` is relative to consumer root.
- Update the stale comment block in the handoff (`The seeded manifest records no technical_pack...`) to describe the seeded binding, and add `shared_pack_root` to `verified_inputs`/`inputs` ONLY if the orchestrator consumes it — check what `inputs` the `analysis` route consumes for `shared_pack_root` in `subroutines/phases/whole-skill-analysis.md` step 10 (it reads `manifest.technical_pack` from the manifest; if inputs aren't consumed by the stage doc, leave inputs unchanged).
- In the verification section, assert `analysis/coverage-unclear-marks.json` exists in the run dir post-session (the rewritten stage doc instructs always writing it, `[]` allowed); add `"coverage-unclear-marks.json"` context to the transcript token list if the stage doc names the file.

### replay.ts

- New export `seedTechPack(workspaceRoot: string)`: if `<RECORDING_ROOT>/tech-pack/findings.json` exists, write it to `<workspaceRoot>/.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test/findings.json` with `<consumer>` tokens restored to `workspaceRoot`, and recompute sha256 asserting it equals the seeded manifest's `technical_pack.findings_sha256` — call it from `seedRun` after the input overlay so callers get it free.
- The seeded input manifest will already carry `technical_pack` (recorded input). 
- Marks replay: `seedRun` additionally overlays `output/analysis/coverage-unclear-marks.json` into `runRoot/analysis/` when that file exists in the recording (it is agent-written stage input consumed mid-stage; overlay before `runCoverage` like `disavow-legit-marks` semantics). Implement as a second pass in `seedRun` or an explicit `seedUnclearMarks(runRoot, workspaceRoot)` export called by `seedRun`.

Note: `analysis/coverage-unclear-marks.json` must NOT be in `DETERMINISTIC_OWNED` (it's agent-written, overlaid). Check it isn't listed; add it nowhere — it lives under `agentOutputs()` naturally via outputFiles.

## 5. Do-not

- Do not edit `.claude/hooks/tests/backlink-audit-spine.test.ts` or any test file; do not write or re-capture recordings (that's wave 3).
- Do not change `seedRun`'s return shape or the `inputFiles`/`outputFiles` contract.
- Do not touch `capture-review.ts`, skill scripts, or subroutine docs.
- The seeded manifest is recorded input — set `cluster_taxonomy_source` only if you also seed a `cluster_taxonomy` the coverage entry can resolve (see above).

## 6. Ordered steps (~3 files + package.json, ~15 turns)

1. Write `build-slice-technical-pack.ts`; run it against a `mktemp -d` workspace and verify the pack lands and `page_inventory.pages` carries slice-host addresses.
2. Patch `replay.ts` (`seedTechPack` + marks overlay inside `seedRun`).
3. Patch `capture-audit.ts` (seed + manifest mutation + tech-pack record + marks existence assert + stale comment).
4. Add the script to `skills:typecheck` in package.json.
5. Typecheck the changed/new files: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun <files>`.
6. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — expect the coverage-stage test red on missing `tech-pack` recording (or seedRun failing on absent recording dir = acceptable red) and the coverage-baseline test green iff U2 already landed; if run-diff lacks `coverage_baseline` it stays red — not yours to fix.
7. Commit `feat(backlink): ...`.

## 7. Commands

- `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts $(mktemp -d)` — smoke.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`
- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

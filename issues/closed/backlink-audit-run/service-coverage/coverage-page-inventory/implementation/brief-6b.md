# Brief U6b: replay seeding repair + capture driver deliverable_dir

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u6r
Leaf: coverage-page-inventory. Repair of wave-3 evidence.

## 1. Goal

Fix the two replay-machinery gaps the re-captured recordings exposed and the U5 driver bug that blocked the target-resolution capture, then run the blocked capture and commit its recording.

## 2. Acceptance criteria

- `seedRun2` (run-2 replay) restores the analysis-second tech-pack and overlays its `coverage-unclear-marks.json` before `runCoverage`.
- The stale assertion `expect(existsSync(join(root, ".spec"))).toBe(false)` (test line ~692) is corrected: `seedTechPack` legitimately creates `.spec/shared/deliverables/seo/technical-seo-audit/...` during seeding, so the assertion must target the promotion destination — the `.spec` root check is replaced by (or narrowed to) the backlink-portfolio-audit pack dir (`packDir(root)`), whose absence is already asserted one line up; the minimal honest fix is deleting the `.spec` line since `packDir(root)` absence is the destination check. Justify either choice in the commit trailer.
- `kit/fixtures/recordings/coverage-page-inventory/capture.ts`: `deliverable_dir` widened to `seo/<site>` (`SITE_REL`) so it covers the route's `target-vocabulary.template.yaml` output candidate — the `output-parity-mismatch` refusal disappears.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` fully green (38 pass).
- `recordings/coverage-page-inventory/target-resolution/` recorded by the fixed driver and committed.

## 3. Read-first

- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` :115-175 — `seedTechPack`/`seedUnclearMarks` hardcode `RECORDING_ROOT`+`RUN_ID`; parameterize them (optional `recordingRoot`/`runId` args or `*From` helpers) so `seedRun2` can restore `REC2`'s `tech-pack/` (`recordings/analysis-second/tech-pack/findings.json` exists) and marks (`output/analysis/coverage-unclear-marks.json` exists there).
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — `seedRun2` :446-455 (add pack restore + marks overlay), assertion :692, constants `REC2` :417, `RUN_ID_2` :421, `REC2_SCRIPT_OWNED` :425.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` :291 — `deliverable_dir: RUN_REL` → `SITE_REL`.

## 4. Change list

Owns:
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts`
- `.claude/hooks/tests/backlink-audit-spine.test.ts` (harness wiring + one stale assertion — `Test-Change:` trailer per changed path in the commit's final trailer block, one unwrapped line each, citing: "run-2 replay must restore the recorded tech-pack and marks (seedRun parity) — machinery defect shown by recordings/analysis-second red diff test" and for the .spec line "assertion predates the seeded tech pack which legitimately creates .spec/; destination absence is already asserted via packDir")
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` (deliverable_dir)
- All files under `recordings/coverage-page-inventory/target-resolution/` (new; each gets a `Test-Change:` trailer line in the capture commit)

## 5. Do-not

- No other test edits. No product code edits.
- One capture attempt for target-resolution after the fix; if it fails again return with the evidence (hook-capture jsons, transcript tail).

## 6. Ordered steps (~4 edits + 1 capture, ~12 turns)

1. Parameterize `replay.ts` seeding (minimal diff; keep `seedRun` behavior identical for RECORDING_ROOT/RUN_ID).
2. `seedRun2`: call the parameterized pack+marks seeders for REC2/RUN_ID_2 after the input copy.
3. Fix the :692 assertion.
4. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` → expect 38/38.
5. Fix driver `deliverable_dir`; run `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` (foreground timeout 600 or nohup+log). Assert the recording's output manifest carries `cluster_taxonomy_source: "analyst"` (the driver self-checks this too).
6. Two commits: (a) machinery+test repair (`fix(backlink): replay run-2 tech-pack and marks; widen stage capture deliverable_dir` + Test-Change trailers for replay.ts, backlink-audit-spine.test.ts, capture.ts), (b) the recording commit with per-file Test-Change trailers.

## 7. Commands

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`
- `bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts`
- `bun install --frozen-lockfile --backend=copyfile` if node_modules absent.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

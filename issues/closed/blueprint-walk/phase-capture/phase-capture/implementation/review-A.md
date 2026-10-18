# Review A: phase-capture

Base: `4df23a318952ac59dec0a1922c55e7e4eec6666c`. Reviewed head: `a9747063b` (leaf commits `20f68bca9`..`a9747063b`, diff = `4df23a318..HEAD`).

## Verification evidence

- `check phase-capture-machinery: 0` — 3 tests pass on the recorded tree; reran after rebase at `check review-spotcheck: 0` (10 pass with capture-failure-layouts), implementation/check-review-spotcheck-1792273227509-2309020.log.
- `check capture-failure-mode: 0`, `check client-voice-spine: 0` (135 tests), `check landing-writer-tests: 0` (18 tests) — all pass on the recorded head per report receipts.
- `akrogon verify` — `verify leaf d3d52634788dcc7ba5a2b62a0c2bc6ffe332cfe7: green` (cheap receipt 0). Head `a9747063b` differs only by three trailer-only `--allow-empty` commits; code identical.
- `check capture-prep-missing: 0` — recorded `landing/prep-missing/`: `draft-report.json` status MISSING naming `wireframe_path`, `stop.json`, `operator-values.json`, no `session.json`, meta `sessions: []` + `stopped` block.
- `check capture-research: 0` — recorded `landing/research/`: `draft-report.json` RESOLVED, real `write-research-voc` session (371 s, `$1.48`, captures, transcript), `handoff.json` bytes-equal to `artifacts/.../orchestrator/handoffs/landing-research-info-gathering-research-001.json` (verified in `phase-capture.test.ts`), meta carries `capture_command`, `source_revision`, `recorded_at`, `session_id`, `blueprint`, `phase`, `operator_values`.
- `bun run hooks:typecheck` — clean.
- AREA.md review: `.claude/workflow/AREA.md` names no per-file lib scripts; no documented behavior changed, no dead pointers introduced. `landing/happy` untouched by the diff (old recordings replayable).

## Judgment against plan/brief

D1–D10 implemented as planned: one `captureStage` entry in `phase-capture.ts`, real resolver `draft` CLI inside the consumer (`spawnBun`, `env=consumer.env`), operator values only through `--overlay`, launch gated on `report.status === 'RESOLVED'` exactly (AMBIGUOUS ranked before MISSING is handled correctly), stopped stages record `draft-report.json`/`operator-values.json`/`stop.json`. Generic helpers moved and re-exported; `capture-shared` keeps its driver-prefixed `fail`/`log` via shadowing local declarations. `session-trace.ts` writes `result-<session_id>.json` — a real fix of the empty-result defect the old tee produced since 40ebcc105; capture copy loops in sibling drivers select by dispatch-named prefixes so the new file cannot leak into recordings. The two test corrections (import depth, async `await`, MISSING-case `voc_research_path`/`output_path` seeds) are committed separately and match the brief's shape rules.

Done-criteria: (1) research session recorded through the resolver draft — `landing/research/`; (2) MISSING stop before launch naming `wireframe_path` — `landing/prep-missing/` + two machinery cases; (3) required keys only from draft or overlay — asserted by provenance test (`allSourced`) and recorded `draft-report.json`/`operator-values.json`; (4) existing recordings/replays keep results — 135-test suite green, `landing/happy` untouched.

## Findings

No Fixes.

### Nits

- **N1 — `REPLAY_TEST_RELS` duplicated.** `capture-landing.ts` re-declares a local `REPLAY_TEST_RELS` instead of importing the constant from `capture-shared.ts` (kept there for other drivers). The local copy omits `website-rewrite.test.ts`, matching old behavior. Consequence today: none; future drift between the two lists is the only cost. Would promote to Fix if a fifth test file is added to the shared list and landing's cleanup silently stops stripping it.
- **N2 — Re-running `happy`/`stop`/`neutral`/`no-voc`/`no-voc-approved` today overwrites their committed recordings with `copy-prep`-stopped shapes.** `writeRecording` replaces the case dir, and on this base every `copy-prep` draft is MISSING on `wireframe_path`. The doc header says so, and `landing-copy-sequence` owns the producer fix, so nothing is lost that git cannot restore. Consequence today: an accidental `--case happy` run degrades replay evidence until re-recorded. Would promote to Fix if a done-criterion required those cases replayable from a fresh capture on this base — it does not.
- **N3 — `report.md` command strings are not the literal commands run.** "Commands and results" writes e.g. `bun test ./.claude/hooks/tests/phase-capture.test.ts` where the actual run was `akrogon run-check --name <name> -- bun <cmd>`, and the plan names `akrogon run-check --name 'capture-prep-missing' -- bun ...`. Receipts cited alongside prove the real commands ran, so verification is unaffected. Would promote to Fix if a receipt were missing or a cited command were unverifiable.
- **N4 — `capture-research.ts` still carries its own dead stdout tee.** Its recorded `claude-result.json` will be empty until it adopts `claudeResultFor` or `runSession`. Out of the leaf's scope by design exclusion (sibling drivers untouched), documented in the report; noted so the next research re-capture does not misread the empty file as a session-trace regression.

## Verdict

`nits`

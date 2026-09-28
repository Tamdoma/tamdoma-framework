# Review B: batch-lane-trace (check.review)

Base: `d45be551ada54b2d95f87196f4ef8e0b94f25254`
Reviewed head: `2a46abcbd`
Mode: blind initial review; peer review not read.

No AREA.md in the diff. No documented behavior changed: no live doc under `.claude/` or `docs/` claims early-stop, fork-wait, slot-scratch or overlap behavior (grep hits are issues/ history only), so D10 holds.

## Verification evidence

- Re-ran checker on the recorded receipt at unchanged HEAD: `{"pass":true,"failure":null}`, exit 0.
- Receipt inspection: `label live`, 8 sessions x 1 dispatch, gates pass/fail/pass, mutated repairs exactly `["trace-svc01-loc1"]`, `pinned_tier` opus-5-5/medium with frontmatter `source`, 5 slot events with recomputed `max(dispatch) < min(stop)` over 19:22:56..19:25:41Z, `source_revision` equals live HEAD, mutation hashes present.
- `artifact_sha256` has 23 entries with zero `/logs/` and zero `report.*` paths (see Fix F1).
- Slot occupancy is keyed `session_id + ':' + slot` (`hook-state-tracking.ts`), confirming the recorded D4 deviation rationale (cross-session runs are contention-free by construction).
- Test files spawn real checkers/hooks (no mocks of units under test); 13 named checker tests each carry their failure name literally.
- Checksums: the 5 leaf entries verify against `generateChecksum`; diff otherwise untouched.
- Q19/Q20 respected: the brief-4 hook change alters drain timing only, no allow/block rule.

## Findings

### F1 (Fix, cites C4): receipt binds no logs and no gate reports

C4 requires the receipt to bind records to "handoffs, logs and gate artifacts". The receipt binds handoffs, transcripts and repairs envelopes, but no worker log, gate log, `report.json`/`report.md`, or clean/rerun gate handoff appears in `artifact_sha256` (verified: 23 entries, none under `/logs/`, none `report.*`). Brief-3 section 4 explicitly required hashing "worker logs, gate logs and all report.json/report.md files"; the worker dropped it. Post-hoc edits to logs or reports are undetectable by the checker.

Repair (trace script only, no checker change needed since it already verifies every map entry): add worker logs (each batch/repair handoff's `outputs.log_path` plus prep/finalize logs), gate logs, all three `report.json`/`report.md` pairs, and the clean/rerun gate handoff JSONs to `artifact_sha256`. In the same edit: replace the silent `.filter(existsSync)` on `artifactPaths` with a loud failure naming the missing file (a filtered-out log would otherwise leave a silent gap), and read files as raw buffers in trace `sha256File` like the checker does (utf8-text reads diverge from the checker's digests on any invalid-utf8 byte).

### N1 (Nit): checker would pass a never-written unit

Coverage compares handoff assignment against manifest ids, and the gate only judges files present on disk, so a unit with no file passes: handoff union matches, clean gate passes on the remaining files. The live receipt is genuinely 40/40 (finalize log), so this is latent. Suggest asserting manifest all-`complete` or clean-gate file count equals manifest unit count.

### N2 (Nit): launcher sessions inherit operator env unscrubbed

`launchSkillSession` spreads `process.env` without removing `CLAUDE_CODE_EFFORT_LEVEL`/`TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` (the trace's own `runBun` scrubs them). A leaked effort override could force children off-pin and fail loudly mid-run. Suggest the trace driver delete the three vars from its own `process.env` at startup; do not change the shared helper's inheritance.

### N3 (Nit): `checkChildTier` signature drifts from the design block

Design shows `(record, transcriptPath: string, expected)`; the lib takes `(record, {path, entries}, expected)`. Behavior and purpose are preserved and both in-leaf callers agree, but the satellite live-replay consumer will meet the object form, not the verbatim one.

### N4 (Nit): record the `-p` serialization finding as a lesson

Trial evidence proved `claude -p` 2.1.280 executes one turn's Skill calls sequentially, which reframes the standing fork-concurrency lesson's scope. Any future single-session multi-dispatch harness will hit it; it deserves one active line plus a history file.

## Accepted deviations

- Brief-4 hook fix (shared fork-completion wait): minimal, verbatim relocation, regression-tested, production-verified 8/8. Sanctioned by operator Q6.
- Brief-5 multi-session execution: honest response to verified host serialization; brief/design never mandated single-session fan-out; overlap genuinely measured. Pool contention unexercised (stated cost).

## Verdict

`fix` (F1 only; N1-N4 are non-blocking).

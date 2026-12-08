# Plan: satellite-content-trim-area

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md` (proof-order line, model-choice line).
- `docs/reference-index.md` → `.claude/skills/AREA.md` for the area's layout.
- `learnings/LESSONS.md` — active mechanisms that bind this leaf: `bun test <path>` needs a `./` prefix or it runs zero tests green (2026-09-13); `bun test -t` joins titles with a plain space and a non-matching filter yields 0 pass 0 fail (2026-12-05); never signal a process outside this leaf's own runs — a foreign wedged run is recorded as hang evidence and waited on (2026-12-06).
- `issues/verify-runs.jsonl` for the flag-C failing-title derivation; the merged `satellite-content-test-audit` leaf folder (`issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/`) for the already-executed X1/X2 case deletions and the landed `Test-Change` trailer format.
- `package.json` lines 144-145 (`test:satellite-content`, `test:drip-cadence`) and the `framework:verify:rest-b` lane token at line 200.

## Gap decisions

- D1 — "Area clauses" in the brief means this design's `## Leaf architecture` section (Owned, Shared fixture rule, Order, Exclusions) plus the inlined P1-P11 protections table. Reason: the re-handoff record says the retired audits' area clauses were carried into every part, and this section is what was carried. Rejected: consulting the retired audit briefs — they are superseded and their content is what was inlined here.
- D2 — The leaf's base file list is re-enumerated live at implement start; the design's 38-file list is a snapshot of main 49106eb475 from before `satellite-content-test-audit` merged. A listed file absent from the live base is recorded `gone`. Reason: criterion 1 scopes itself to files "still present on the leaf's base" and defines `gone` for exactly this case. Rejected: treating the snapshot as frozen — it would silently drop the audit's deletions. Live check at planning: all 38 files still present; the audit deleted cases inside them, not whole files, so `gone` currently applies to no file but the enumeration still runs.
- D3 — R-flagged files (`chrome-gate` R1, `phase-close` R1) take the keep-rule verdict first; the flaky-cause fix happens only for an R file that survives the keep rule. Reason: criterion 3's own order is "deleted, or the flaky cause fixed", and fixing a flake in a file about to be deleted is wasted work. Rejected: fix-first ordering — it inverts the criterion and spends cause-fix effort on files with no keep reason.
- D4 — A test-data folder read by tests of several leaves is trimmed only if assigned to this leaf (none is in this design); where no leaf's design assigns it, it is left untrimmed and recorded in `implementation/report.md` with its readers named for `verify-collapse`. Any folder this leaf does trim is proven by a run over every surviving tracked reader — cross-leaf readers included — giving the same result before and after, per the shared fixture rule. Rejected: trimming shared folders here anyway — sibling trim leaves run in parallel and the rule exists so two leaves never edit one shared file.
- D5 — The `Test-Change` lines are generated mechanically by a throwaway script (scratch path, never committed), one line per deleted or modified file citing its verdict, in the landed format precedent of `satellite-content-test-audit` (`Test-Change: <path> <verdict> — <leaf>: <summary>`). Rejected: committing a generator script — the leaf owns only its listed test surface plus the named exceptions, and akrogon's phase machinery already enforces the trailer's presence regardless of how it was produced.
- D6 — One plant record per distinct planted defect; the record names every deleted risk-area case that guarded that defect, so each such case has one plant record as criterion 2 requires. Rejected: one plant per deleted case — identical re-plants of the same defect against the same catcher add no evidence, only cost.

## Criteria proofs

### C1 — per-file end state in `implementation/report.md`

Proof form: recorded run for the mechanical half; the reviewing seat's reading for the verdict half. No kept test can hold this — it is a fact about the leaf's own lifecycle file, which the model-choice line assigns to the reviewing seat with no case; no step or new file is an objective check of anything beyond what the run already shows.

- Observation: one end-of-leaf shell sweep (recorded through `akrogon run-check`) cross-checking the enumerated base file list against `implementation/report.md` rows — exactly one row per file, each carrying one of the four states and a non-blank reason or keeper name. The verdicts' correctness (right keep reason, right redundancy call) is the implementing model's choice, read by the reviewing seat from the same table with its reasons; unmatched-verify-runs titles listed there per criterion 4.
- Size: the sweep runs in seconds; the read takes minutes.
- Rerun trigger: none — merge-time artifact, never rerun after.

### C2 — plant records for risk-area deletes; P1-P11 cases kept

Proof form: recorded run. Earlier forms do not hold: no kept test exists today that turns red under these defects in a scratch worktree as a kept artifact of this leaf — the plant run is itself the proof the criterion names, so the first form holds and nothing permanent is added.

- Observation: per distinct defect (D6), one scratch-worktree plant with the named catcher red under it, run through `akrogon run-check`, log paths and plant table in `implementation/report.md`; the P1-P11 keeping half is the reviewing seat's read of the diff and the surviving protection cases.
- Size: minutes per plant; count unknown until verdicts settle (unknown total).
- Rerun trigger: none — the record stands; redo only if review rejects a plant's causal fit.

### C3 — R files judged first

Proof form: recorded run. A deletion verdict's evidence is the green run of the surviving suite without the file; a cause fix's evidence is the failure shown under the forced cause and gone after, kept as the record. No permanent test: the design's own interpretation line says a fixed flaky cause keeps its red-before/green-after run as the record and adds no new test file.

- Observation: `implementation/report.md` rows for `chrome-gate` and `phase-close` carrying either the delete verdict with its sweep evidence or the cause-fix pair of run-check logs (red under forced cause, green after), plus the diagnostic naming the cause in test, helper or product source.
- Size: minutes for deletion evidence; unknown for a cause fix (diagnosis-bound).
- Rerun trigger: a fixed file reruns inside `verify` on every merge; flaky rescues are tracked separately under the SD3 seed, not by this leaf.

### C4 — protected cases unchanged

Proof form: recorded run plus the reviewing seat's read of the diff. No test form can hold for "stays unchanged" — it is a fact about the leaf's diff, not a behavior a test observes; the green run proves the survivors still pass, the diff read proves they were not touched.

- Observation: one `akrogon run-check` green run over the surviving protected cases (spine dependencies present in this area, flag-C cases from `batch-sentinel-instruction` and `direction-instructions` plus any titles derived from `issues/verify-runs.jsonl` at implement start, unmatched titles listed) using `./`-prefixed paths and exact titles copied from output; the diff showing no alteration except a recorded cause fix is read by the reviewing seat.
- Size: minutes.
- Rerun trigger: these survivors rerun inside `verify` on every merge.

### C5 — area sweep

Proof form: recorded run. The permanent forms are explicitly assigned elsewhere: the 512 KB `cheap` check lands in `verify-collapse` after the trims (fixtures fork 3a), so no step or file is added here — this leaf's proof is the one-time recorded evidence.

- Observation: (a) the verdict table in `implementation/report.md` covering every test-data folder, fixture file, custom runner, `run-*-proof.ts` runner and `package.json` line under the area clauses and area folders, read by the reviewing seat; (b) for each deletion, the run over every surviving tracked reader giving the same result before and after, kept as run-check logs; (c) the size sweep (`git ls-files` with sizes over 524288 bytes under `fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/` scoped to the area) in a run-check log, with any survivor over 512 KB reported to `verify-collapse` naming its waiting reader. Note: `verify-network.test.ts` at 10370 lines is test source, not test data — outside the size rule per the leaf-review correction.
- Size: seconds for the size sweep; unknown for reader runs (browser or server tests in this area can take minutes each; `test:satellite-content` is one aggregated lane).
- Rerun trigger: none — the permanent size check is `verify-collapse`'s.

### C6 — grouped commits with recorded scope

Proof form: none of the test forms hold — this is a fact about the leaf's commit structure, read by the reviewing seat.

- Observation: `git log` of the leaf branch showing one commit per coherent group in the design's order (R files, then often-changed-never-red, then the rest), each touching only finished files, beside `implementation/report.md`'s per-group scope record.
- Size: minutes to read.
- Rerun trigger: none.

### C7 — counts in the report

Proof form: reviewing seat's reading; no test form holds for a count table in a lifecycle file.

- Observation: the counts block in `implementation/report.md` — files, cases, fixtures and script lines deleted, kept and trimmed — cross-read against the per-file rows and the `Test-Change` trailers.
- Size: minutes.
- Rerun trigger: none.

### C8 — `Test-Change` per deleted or modified file

Proof form: existing lifecycle machinery plus the reviewing seat's reading. Akrogon's phase move refuses an added, modified or deleted test file no trailer names (`src/phase.ts`, readiness proof `Test-Change trailer demand`), so a missing line blocks the leaf mechanically; no repo test could observe more than that gate already does.

- Observation: the leaf-branch commit messages carrying one `Test-Change: <path> <verdict>` line per deleted or modified file, generated per D5 with the generator invocation recorded in `implementation/report.md`; completeness enforced by the phase-move gate and read by the reviewing seat.
- Size: minutes.
- Rerun trigger: none.

## Docs

No agent or human doc is affected: planning greps found no reference to this area's test paths in `docs/`, `.claude/guides/`, or the two skills' own markdown, and the leaf deletes tests, fixtures and script lines only. Implementation re-greps before each file deletion; any reference found is outside the leaf's editable surface and is recorded in `implementation/report.md` for the reviewer instead of edited.

## Red run

Red run: none. This leaf adds no test file, no step and no product behavior — its product is deletions, trims and records, and every criterion's proof is a recorded run produced during implementation (plant runs, deletion-evidence runs, sweep runs) or the reviewing seat's reading of `implementation/report.md`, the diff and the commit trailers. Nothing exists at planning time whose red could be shown.

# Plan: shared-workflow-trim-area

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md` (proof-order line, model-choice line).
- `docs/reference-index.md` → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` for the area layout.
- `learnings/LESSONS.md` — active mechanisms that bind this leaf: `bun test <path>` needs a `./` prefix or it runs zero tests green (2026-09-13); `bun test -t` joins titles with a plain space and a non-matching filter yields 0 pass 0 fail (2026-12-05); never signal a process outside this leaf's own runs — a foreign wedged run is recorded as hang evidence and waited on (2026-12-06); never trim `test.each` arrays with span-cutting tools blind to the invocation shape, and every bulk trim ends with a structural scan plus per-file test-count reconciliation because green cannot see dead code (2026-12-06); a no-reader judgment must include custom runners and follow directory aliases, confirmed with unchanged consuming commands on the actual changed input set (2026-12-06); fixture-trim output comparison must cover the inputs actually changed, not only untouched survivors (2026-12-06); a folder root in a proof command can reach live tests — inspect what the command reaches against this leaf's grants before replacing an explicit lane (2026-12-06).
- `issues/verify-runs.jsonl` for the flag-C failing-title derivation and the rerun-rescue evidence behind the R1 flag on `disavow-build.test.ts`; the merged sibling plans (`deploy-trim-area` plan.md in this same folder group) for the settled conventions: throwaway `Test-Change` generator, per-defect plant records, reader-run comparison form.
- `package.json` script lines that reach this leaf's files (rows include `test:browser-owner`, `test:route-verdicts`, `test:technical-page-inventory`, `test:form-delivery`, `test:recording-replay`, `test:ahrefs-client`, `test:ahrefs-env-runner`, `test:backlink-*`, `test:markdown-leak-walker`, `test:satellite-content`, `validators:verify-mockup-coverage-fixtures`, `test:file-route`, `test:landing-census`, `test:wireframe-reader`, `test:stop-census`, plus the lane tokens in `framework:verify:cheap` and `framework:verify:rest-*`).

## Gap decisions

- D1 — "Area clauses" in the brief means this design's `## Leaf architecture` section (Owned, Shared fixture rule, Order, Exclusions), the inlined `### Area clauses` block and the inlined P1-P11 protections table. Reason: the re-handoff record says the retired audits' area clauses were carried into every part, and these sections are what was carried. Rejected: consulting the retired `shared-workflow-test-audit` brief — superseded; its content is what was inlined here.
- D2 — The leaf's base file list is re-enumerated live at implement start; the design's 95-file list is a snapshot of main 49106eb475 from before `technical-seo-spine` merged. A listed file absent from the live base is recorded `gone`. Reason: criterion 1 scopes itself to files "still present on the leaf's base" and defines `gone` for exactly this case. Rejected: treating the snapshot as frozen — it would silently drop upstream deletions. Live check at planning: all 95 listed files are present on the current base (origin/main d8ba154f3d); the enumeration still runs in full at implement start.
- D3 — The R-flagged file (`disavow-build.test.ts` R1) takes the keep-rule verdict first; the flaky-cause fix happens only if the file survives the keep rule. Reason: criterion 3's own order is "deleted, or the flaky cause fixed", and fixing a flake in a file about to be deleted is wasted work. Rejected: fix-first ordering — it inverts the criterion and spends cause-fix effort on a file with no keep reason.
- D4 — The `Test-Change` lines are generated mechanically by a throwaway script (scratch path, never committed), one unwrapped line per deleted or modified file citing its verdict, in the landed format precedent `Test-Change: <path> implementation/report.md <verdict>` used by the merged trim leaves. Rejected: committing a generator script — the leaf owns only its listed test surface plus the named exceptions, and akrogon's phase machinery already enforces the trailer's presence regardless of how it was produced.
- D5 — One plant record per distinct planted defect; the record names every deleted risk-area case that guarded that defect, so each such case has one plant record as criterion 2 requires. Rejected: one plant per deleted case — identical re-plants of the same defect against the same catcher add no evidence, only cost. In this area the risk surfaces are sparser than deploy's but present (outside service contracts: ahrefs-client, cf-transport, Formspark, DataForSEO-adjacent backlink pulls; secrets: secret-env `collect-all` under P1), so the plant set is decided per verdict group, not per file.
- D6 — `ingest-recording.test.ts` is judged per case here, but the technical-SEO fixture tree (`test-audit-technical-seo/kit/fixtures/` and `.claude/hooks/tests/fixtures/technical-seo-crawl/`) is never trimmed by this leaf: the area clauses assign it to `technical-seo-spine`, which has merged with that trim already done. Rejected: re-trimming it under this leaf — violates the assigned-owner shared-fixture rule and double-handles one folder.
- D7 — Only the three assigned shared fixture folders are trim candidates here (`.claude/hooks/tests/fixtures/declared-surfaces/`, `shape-inline-trace/`, `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/`). No-reader judgments follow the 2026-12-06 lessons: custom runners and directory aliases count as readers, and every deletion or trim is proven by the unchanged consuming commands over every surviving tracked reader giving the same result before and after on the inputs actually changed. Oversized transcripts in these folders (declared-surfaces composer 662 KB and components 1005 KB, shape-inline-trace 896 KB, coverage-unavailable-guard whole-skill-analysis 816 KB on the base) trim under fixtures-fork 1a's compact tool-event rule where their readers stay green; a file over 512 KB that cannot be trimmed with every reader passing is reported to `verify-collapse` naming its waiting reader. Rejected: trimming the other big transcripts this area's owned tests touch (`internal-gate-function` 875/706 KB, `context-delivery` 913 KB, `unit-outcome` rendered-review transcripts) — they are read by tests outside this leaf (`internal-gate-function.test.ts`, `context-delivery.test.ts`, `unit-outcome-spine.test.ts`) and are assigned nowhere here, so they stay for whichever leaf owns them or for `verify-collapse`'s exception list.
- D8 — A `run-*-proof.ts` runner goes only when no kept recording's stamp names it as its capture command and no kept test imports it. `run-apply-change-proof.ts` stays by the design's own clause regardless of this leaf's verdict on `apply-change-proof.test.ts`, because the walk-control replay `apply-change-recordings.test.ts` (excluded, outside this leaf) imports it. Live planning check: recording stamps in the base name `run-internal-gate-function-proof` (internal-gate-function fixtures), `run-excluded-worker-proof` (outcome-spine stage-7), `run-residue-triage-proof` and `run-unit-outcome-proof` (residue-triage-proof and unit-outcome rendered-review fixtures) as capture commands; the stamp-reading per runner is redone against the final kept set at implement time. Rejected: judging runners before their recording consumers' verdicts settle — the capture-command dependency is only knowable after the kept set is fixed.
- D9 — `session-trace-argv.test.ts` stays outside the trim verdicts as a step-bench dependency: the area clause pins it, and the keep-rule list protects the step-bench dependencies as a class. Its owning script lines are untouched. Rejected: judging it per case like the rest of the list — the clause is a locked keep.
- D10 — The flag-C regression-catch derivation runs at implement start: failing case titles from `issues/verify-runs.jsonl` command logs matched to owned files (script failures from their logs), plus leaf records pairing a named defect with a failing probe. A mere filename mention in a log is not a catch — only titles under a failing `(fail)`/`✗` verdict count. Live planning scan: `disavow-build`, `sitemap-membership`, `ingest-spider-findings` and thirteen other owned filenames appear in red logs mostly through sibling leaves' full-file runs; the title-level derivation at implement start decides which, if any, hold flag-C cases. Unmatched titles are listed in `implementation/report.md` for the reviewer per criterion 4. Rejected: skipping the derivation on the strength of the file list's single C flag (`satellite-live-replay-cases.test.ts`) — the criterion names the derivation, not the snapshot.
- D11 — The three double-run lines (`validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:satellite-network-blueprint`) are excluded as `hook-lane-trim-area`'s. None of them names any of this leaf's 95 files at planning time, so the exclusion costs this leaf nothing; if the implement-time enumeration finds one reaching an owned file, the line still stays for `hook-lane-trim-area` and only the file verdict is recorded here. Rejected: giving those lines sweep verdicts here — the design's exclusion is explicit.
- D12 — Live-effect or live-reaching tests in the owned list are judged under the same keep rule with no fresh live call made for planning or proof; nothing in `readiness.yaml` grants a live call for this leaf (`grants: []`, `inputs: []`). Rejected: a live smoke as evidence — the 2026-12-06 directory-proof lesson binds: a proof command's reach is inspected against the leaf's grants before it runs.

## Criteria proofs

### C1 — per-file end state in `implementation/report.md`

Proof form: recorded run for the mechanical half; the reviewing seat's reading for the verdict half. No kept test can hold this — it is a fact about the leaf's own lifecycle file, which the model-choice line assigns to the reviewing seat with no case; no step or new file is an objective check of anything beyond what the run already shows.

- Observation: one end-of-leaf shell sweep (recorded through `akrogon run-check`) cross-checking the enumerated base file list against `implementation/report.md` rows — exactly one row per file, each carrying one of the four states (deleted, kept with named keep reason, kept and trimmed with per-case reasons, gone) and a non-blank reason or keeper name. The verdicts' correctness is the implementing model's choice, read by the reviewing seat from the same table with its reasons.
- Size: the sweep runs in seconds; the read takes minutes.
- Rerun trigger: none — merge-time artifact, never rerun after.

### C2 — plant records for risk-area deletes; P1-P11 cases kept

Proof form: recorded run. The plant run is itself the proof the criterion names, so the first form holds and nothing permanent is added: no kept test exists today that turns red under these defects in a scratch worktree as a kept artifact of this leaf.

- Observation: per distinct defect (D5), one scratch-worktree plant with the named catcher red under it, run through `akrogon run-check`, log paths and plant table in `implementation/report.md`; the P1-P11 keeping half (in this area chiefly P1 secret-env validators beside `collect-all.test.ts`, P8 worker bounds in hook-area tests where present) is the reviewing seat's read of the diff and the surviving refusing and allowing cases.
- Size: minutes per plant; count unknown until verdicts settle (unknown total).
- Rerun trigger: none — the record stands; redo only if review rejects a plant's causal fit.

### C3 — R files judged first

Proof form: recorded run. A deletion verdict's evidence is the green run of the surviving lane without the file; a cause fix's evidence is the failure shown under the forced cause and gone after, kept as the record, with no new test file per the design's interpretation line (a fixed flaky cause keeps its red-before/green-after run as the record).

- Observation: the `implementation/report.md` row for `disavow-build.test.ts` carrying either the delete verdict with its sweep evidence or the cause-fix pair of run-check logs (red under forced cause, green after) plus the diagnostic naming the cause in test, helper or product source; the rerun-rescue evidence behind the R1 flag quoted from the verify logs.
- Size: minutes for deletion evidence; unknown for a cause fix (diagnosis-bound).
- Rerun trigger: a fixed or kept file reruns inside `verify` on every merge; flaky rescues are tracked under the SD3 seed, not by this leaf.

### C4 — protected cases unchanged

Proof form: recorded run plus the reviewing seat's read of the diff. No test form can hold for "stays unchanged" — it is a fact about the leaf's diff, not a behavior a test observes; the green run proves the survivors still pass, the diff read proves they were not touched except by a recorded cause fix.

- Observation: one `akrogon run-check` green run over the surviving protected cases present in this area — the flag-C cases of `satellite-live-replay-cases.test.ts` and any title-level catches the D10 derivation finds — using `./`-prefixed paths and exact titles copied from output, beside the unchanged-diff read by the reviewing seat; unmatched verify-runs titles listed in `implementation/report.md`. Kept end-to-end spines and the renderer sweep have no test files in this leaf's list; the step-bench dependency (`session-trace-argv.test.ts`, D9) and the walk-control replays (excluded files) are untouched by construction and shown so in the diff.
- Size: minutes.
- Rerun trigger: these survivors rerun inside `verify` on every merge.

### C5 — area sweep

Proof form: recorded run. The permanent forms are explicitly assigned elsewhere: the 512 KB `cheap` check lands in `verify-collapse` after the trims (fixtures fork 3a), so no step or file is added here — this leaf's proof is the one-time recorded evidence.

- Observation: (a) the verdict table in `implementation/report.md` covering every test-data folder, fixture file, custom runner, `run-*-proof.ts` runner and `package.json` line under the area clauses and in the area's folders — including the Formspark runner `run-formspark-build-wiring-proof.ts`, its unwired `check-formspark-*.test.ts` files, `lib/formspark-proof-cleanup.ts` and the unwired Playwright specs under `_shared/subroutines/validation/fixtures/formspark` judged under the cut rule per kept-set 2a, and `removal-pins.test.ts` judged as a file like any other — read by the reviewing seat; (b) for each fixture deletion or trim in the assigned folders (D7), the run over every surviving tracked reader (custom runners included) giving the same result before and after on the changed inputs, kept as run-check logs; (c) the size sweep (`git ls-files` with sizes over 524288 bytes under `fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/` scoped to the assigned folders and the area) in a run-check log, with any survivor over 512 KB reported to `verify-collapse` naming its waiting reader. Before any `package.json` line goes, tracked tests are grepped for its name; a reader in another leaf's list means the line stays for `verify-collapse`.
- Size: seconds for the size sweep; unknown for reader runs (several are aggregated lanes or transcript replays).
- Rerun trigger: none — the permanent size check is `verify-collapse`'s.

### C6 — grouped commits with recorded scope

Proof form: none of the test forms hold — this is a fact about the leaf's commit structure, read by the reviewing seat.

- Observation: `git log` of the leaf branch showing one commit per coherent group in the design's order (R files, then files changed five or more times in 30 days and never red, then the rest), each touching only finished files, beside `implementation/report.md`'s per-group scope record.
- Size: minutes to read.
- Rerun trigger: none.

### C7 — counts in the report

Proof form: reviewing seat's reading; no test form holds for a count table in a lifecycle file.

- Observation: the counts block in `implementation/report.md` — files, cases, fixtures and script lines deleted, kept and trimmed — cross-read against the per-file rows and the `Test-Change` trailers.
- Size: minutes.
- Rerun trigger: none.

### C8 — `Test-Change` per deleted or modified file

Proof form: existing lifecycle machinery plus the reviewing seat's reading. Akrogon's phase move refuses a modified or deleted test file no trailer names (`src/phase.ts`, readiness proof `Test-Change trailer demand`), so a missing line blocks the leaf mechanically; no repo test could observe more than that gate already does.

- Observation: the leaf-branch commit messages carrying one single-line `Test-Change: <path> <verdict>` entry per deleted or modified file, generated per D4 with the generator invocation recorded in `implementation/report.md`; completeness enforced by the phase-move gate and read by the reviewing seat.
- Size: minutes.
- Rerun trigger: none.

## Plan-decision condition check

Each plan decision was checked against the conditions its criterion locks. No case is added: the violations a decision could reach are already guarded by existing lifecycle machinery or cannot occur by construction, and at planning time no violating edit exists to show red — the violations live in implementation behavior, not in any artifact written at planning.

- D1, D2, D3, D9, D10, D11, D12 (interpretation and order decisions) cannot reach any locked condition: they decide reading, ordering and scope, and the criteria lock only end states re-checked at the end of the leaf (C1's sweep, C4's diff read, C5's verdict table).
- D4 (Test-Change generator) can reach C8's condition only by emitting a wrong or missing line — already guarded: akrogon's phase move refuses a leaf head whose modified or deleted test files lack trailers (readiness proof `Test-Change trailer demand`), and the reviewing seat reads the lines. No additional case.
- D5 (per-defect plants) can reach C2's condition "one plant record per deleted risk-area case" only by a grouping that hides a case — guarded by construction: the plant table in `implementation/report.md` names every deleted risk-area case beside its defect, and C1's sweep plus the reviewing seat's read of that table is the check. No additional case.
- D6, D7 (fixture ownership) can reach C5's "every reader same result before and after" only through a missed reader — guarded by the proof command itself, which runs every surviving tracked reader including custom runners (2026-12-06 lesson) over the changed inputs; a missed reader not in that run is exactly what the command enumerates. No additional case.
- D8 (runner capture-command rule) can reach no criterion condition: it restates the design's own D4 correction verbatim.

## Docs

No agent or human doc is affected: planning greps over `docs/`, `.claude/guides/` and `.claude/agents/` found no reference to this leaf's test paths or area test names. Implementation re-greps before each file deletion and each `package.json` line removal; any reference found is outside the leaf's editable surface and is recorded in `implementation/report.md` for the reviewer instead of edited.

## Red run

Red run: none. This leaf adds no test file, no step and no product behavior — its product is deletions, trims and records, and every criterion's proof is a recorded run produced during implementation (plant runs, deletion-evidence runs, reader and sweep runs) or the reviewing seat's reading of `implementation/report.md`, the diff and the commit trailers. Nothing exists at planning time whose red could be shown.

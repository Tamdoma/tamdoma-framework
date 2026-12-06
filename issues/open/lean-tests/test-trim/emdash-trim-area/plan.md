# Plan: emdash-trim-area

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md` (proof-order line, model-choice line).
- `docs/reference-index.md` → `.claude/skills/AREA.md` for the area layout.
- `learnings/LESSONS.md` — active mechanisms that bind this leaf: `bun test <path>` needs a `./` prefix or it runs zero tests green (2026-09-13); hidden-directory test paths need the same `./` prefix (2026-10-03); `bun test -t` joins describe and test titles with a plain space and a non-matching filter yields 0 pass 0 fail — copy exact titles from output and confirm nonzero pass counts (2026-12-05); `Test-Change:` trailers parse only as single lines in the final trailer block — one line per touched file, never wrapped (2026-10-24); `NODE_ENV=test` leaks into spawned builds and emits dev-shaped bytes — delete or override it in spawn env for any build compared against production artifacts (2026-12-01, relevant to R-file flake diagnosis in the build-heavy conversion files).
- `issues/verify-runs.jsonl` **in the main checkout** `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl` — it is untracked, so it does not exist inside this leaf's worktree; read it there for the flag-C failing-title derivation (205 emdash mentions exist).
- The merged sibling `satellite-content-trim-area` implementation (`issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/report.md`) for the landed report-row shape, plant-record format and `Test-Change` trailer format.
- `package.json` lines 22, 24, 57, 59, 65-67 and the lane tokens in `framework:verify:core` (line 194), `framework:verify:rest-a` (198), `framework:verify:rest-d` (237), `framework:core-lane-a` (195).
- `.claude/hooks/tests/verify-aliases.test.ts` and `.claude/hooks/tests/rerun-named-failures.test.ts` — hook-lane tests that pin emdash script names and lane membership (B A-5 readers).

## Gap decisions

- D1 — The leaf's base file list is re-enumerated live at implement start; the design's 97-file list is a snapshot of main 49106eb475. A listed file absent from the live base is recorded `gone`. Reason: criterion 1 scopes itself to files "still present on the leaf's base" and defines `gone` for exactly this case. Rejected: treating the snapshot as frozen — upstream leaves may land deletions first. Live check at planning: all 97 files present on the base, so `gone` currently applies to none, but the enumeration still runs.
- D2 — R-flagged files are keep-rule-judged first; the cause fix happens only for an R file whose cases survive the keep rule. Reason: criterion 3's own order is "deleted, or the flaky cause fixed", and fixing a flake in a file about to be deleted is wasted work. Rejected: fix-first ordering — it inverts the criterion and spends cause-fix effort on files with no keep reason. `spine.test.ts` (R2) and the flag-C catching cases are protected, so their only verdicts are keep/cause-fix.
- D3 — `spine.test.ts` is recorded `kept` (kept end-to-end spine) and is not trimmed per case in this leaf; only a recorded cause fix may touch it. Reason: criterion 4 protects kept spines "unchanged except a recorded cause fix", the leaf exclusions assign kept spines to their own leaves, and no emdash spine leaf exists in the kept-spines handoff — so no per-case trim of the spine happens anywhere in this chart. Rejected: trimming it here under criterion 1 — that contradicts criterion 4's "stays unchanged" for the same file.
- D4 — Deleting a file referenced by a `package.json` script line that also runs files owned by other leaves removes only that file's dead path token from the line; the line itself stays for `verify-collapse` per B A-5 (hook-lane tests `verify-aliases.test.ts` and `rerun-named-failures.test.ts` read the script names). Reason: `test:cf-workers-deploy` enumerates files individually — 2 of 11 owned by this leaf, 9 by `deploy-trim-area` — so it is a shared line no trim leaf owns, and a dead token is exactly the redundancy criterion 5 sweeps. Probe at planning (bun 1.4.5, /tmp scratch): `bun test` exits 1 when an explicit path has no match *and nothing else matches*, but silently tolerates a dead token while surviving tokens still match — so the lane never goes red mid-handoff, and `verify-collapse` rewires what survives. Rejected: deleting the whole line when this leaf's files go (breaks `deploy-trim-area`'s nine files); leaving dead tokens (fails criterion 5's thoroughness).
- D5 — A test-data folder read by tests of several leaves is trimmed only if assigned to this leaf; this design assigns none explicitly, so ownership is established by the design's own rule — "the fixtures they alone read" — by grepping readers at implement time. A folder with readers outside this leaf's list is left untrimmed and recorded in `implementation/report.md` with its readers named for `verify-collapse`. Any folder this leaf does trim is proven by a run over every surviving tracked reader — cross-leaf readers included — giving the same result before and after, per the shared fixture rule. Rejected: trimming shared folders anyway — sibling trim leaves run in parallel and the rule exists so two leaves never edit one shared file.
- D6 — One plant record per distinct planted defect; the record names every deleted risk-area case that guarded that defect, so each such case has one plant record as criterion 2 requires. Backup/restore (`backup-site`, `backup-store`, `restore-drill`, `run-backup`), fleet health and deploy-adjacent files are the candidates whose deletes hit login/access, money/spend, data loss or outside-service contracts. Rejected: one plant per deleted case — identical re-plants of the same defect against the same catcher add no evidence, only cost.
- D7 — The 20 MB `gallery-1.jpg` run-time clause is already satisfied on the base: every tracked copy (`test/fixture`, `test/fixture-root-routes` both `dist` and `public`, and the emdash-kit site copy) is 290 bytes — the conversion the clause asked for already happened. Its verdict in the sweep is therefore a plain small-fixture judgment under the keep rule, not a conversion task. Rejected: re-converting — there is nothing left to convert.

## Criteria proofs

### C1 — per-file end state in `implementation/report.md`

Proof form: recorded run for the mechanical half; the reviewing seat's reading for the verdict half. No kept test can hold this — it is a fact about the leaf's own lifecycle file, which the model-choice line assigns to the reviewing seat with no case; no step or new test file is an objective check of anything beyond what the sweep already shows.

- Observation: one end-of-leaf shell sweep (recorded through `akrogon run-check`) cross-checking the enumerated base file list (D1) against `implementation/report.md` rows — exactly one row per file, each carrying one of the four states (deleted / kept with named 1a keep reason / kept and trimmed with per-case removal reasons / gone) and non-blank reason text. The verdicts' correctness (right keep reason, right redundancy call with its named surviving case) is the implementing model's choice, read by the reviewing seat from the same table.
- Size: the sweep runs in seconds; the read takes minutes.
- Rerun trigger: none — merge-time artifact, never rerun after.

### C2 — plant records for risk-area deletes; P1-P11 refusing and allowing cases kept

Proof form: recorded run. Earlier forms do not hold: no permanent test of this leaf can stand in — the plant run is itself the evidence the criterion names, executed once in a scratch worktree and discarded; a kept-test step or new file would re-prove after merge what the criterion asks to be shown at the delete, and proof order prefers the recorded run. The surviving catcher named in each plant record is itself a kept test that stays in verify.

- Observation: per distinct defect (D6), one scratch-worktree plant with the named catcher red under it, run through `akrogon run-check`, log paths and plant table in `implementation/report.md`. The P1-P11 keeping half (deploy-target confirmations, purchase approvals, write-scope refusals surfaced in fleet/deploy-adjacent files) is the reviewing seat's read of the diff and the surviving protection cases.
- Size: minutes per plant; count unknown until verdicts settle.
- Rerun trigger: none — the record stands; redo only if review rejects a plant's causal fit.

### C3 — R files judged first: deleted, or flaky cause fixed

Proof form: recorded run. A deletion verdict's evidence is the green lane run without the file; a cause fix's evidence is the failure shown under the forced cause and gone after, kept as the record. No permanent test: the design's own interpretation line says a fixed flaky cause keeps its red-before/green-after run as the record and adds no new test file, and proof-order forms two and three cannot apply to a file the leaf may delete.

- Observation: `implementation/report.md` rows for `local-dev-deadline` (R1 C), `local-dev` (R1), `add-offer-sitemap` (R7 C), `client-acceptance` (R1), `crawl-compare` (R1), `route-fidelity` (R2), `spine` (R2), `static-parity` (R5) — each carrying either the delete verdict with its lane-green evidence, or the cause-fix pair of run-check logs (red under the forced cause, green after) plus the diagnosis naming the cause in the owning test, helper or product source.
- Size: minutes for deletion evidence; unknown for a cause fix (diagnosis-bound; the conversion lane is browser- and build-heavy).
- Rerun trigger: a fixed file reruns inside `verify` on every merge.

### C4 — protected cases unchanged

Proof form: recorded run plus the reviewing seat's read of the diff. No test form can hold for "stays unchanged" — it is a fact about the leaf's diff, not a behavior a test observes; the green run proves the survivors still pass, the diff read proves they were not touched.

- Observation: one `akrogon run-check` green run over the surviving protected cases — the spine file whole, flag-C catching cases with exact titles copied from output (nonzero pass counts confirmed per the filter-joiner lesson) and `./`-prefixed paths — plus the diff showing no alteration of protected cases except a recorded cause fix, read by the reviewing seat. Unmatched titles from the `verify-runs.jsonl` derivation (including leaf-record pairs, e.g. render check.fix defect-probe records) are listed in `implementation/report.md` for the reviewer. Step-bench dependencies, walk-control replays and the renderer sweep are noted absent from this area at implement start by grep, or named where found.
- Size: minutes.
- Rerun trigger: these survivors rerun inside `verify` on every merge.

### C5 — area sweep: fixtures, runners, script lines, 512 KB bound

Proof form: recorded run. The permanent forms are explicitly assigned elsewhere: the 512 KB `cheap` check lands in `verify-collapse` after the trims (fixtures fork 3a), so no step or file is added here — this leaf's proof is the one-time recorded evidence. Proof machinery already exists at the base: `git`/`find` sweeps and the lane scripts are direct invocations, so no new machinery is needed.

- Observation: (a) the verdict table in `implementation/report.md` covering every test-data folder and fixture file of the area (`dev-build-emdash/test/fixture*`, `fixtures/`, `recordings/`, `landing/`, `negative/`, `preload/`, `live/`, `gates/fixtures/`, emdash-kit `site/` and `negative/`, admin-emdash-fleet `fixtures/` and helpers), every custom runner (`spine.ts`, `run-acceptance.ts`, `run-upgrade.ts`, `run-gates.ts` and the other `dev-build-emdash/scripts/run-*` entries, `live-probe.ts`, `unit-runtime-proof.ts`, helpers under `test/helpers/`), every `run-*-proof.ts` runner, and every `package.json` line under the area clauses and area folders (`test:e2e:emdash-kit`, `test:e2e:emdash-conversion`, `test:emdash-fleet`, `test:emdash-kit`, `test:emdash-conversion`, `spine:emdash`, `test:cf-workers-deploy` per D4), read by the reviewing seat; (b) for each fixture deletion or trim, the run over every surviving tracked reader giving the same result before and after, kept as run-check logs (D5); (c) the size sweep over tracked test-data files scoped to the area (`git ls-files` with byte sizes under `fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/` paths of the area folders, test source and `issues/` excluded per the leaf-review correction) in a run-check log, any survivor over 512 KB reported to `verify-collapse` with its waiting reader named.
- Size: seconds for the size sweep; minutes to unknown for reader runs (browser, server and build tests in this area are the slow kind; `test:emdash-conversion` is one aggregated lane).
- Rerun trigger: none — the permanent size check is `verify-collapse`'s.

### C6 — grouped commits with recorded scope

Proof form: none of the test forms hold — this is a fact about the leaf's commit structure, read by the reviewing seat.

- Observation: `git log` of the leaf branch showing one commit per coherent group in the design's order (R files, then files changed five or more times in 30 days and never red, then the rest), each touching only finished files, beside `implementation/report.md`'s per-group scope record.
- Size: minutes to read.
- Rerun trigger: none.

### C7 — counts in the report

Proof form: reviewing seat's reading; no test form holds for a count table in a lifecycle file. A script-computed count has no one-right-answer check beyond what the per-file rows already show, so the counts are evidence the reviewer cross-reads, not a tested value.

- Observation: the counts block in `implementation/report.md` — files, cases, fixtures and script lines deleted, kept and trimmed — cross-read against the per-file rows and the `Test-Change` trailers.
- Size: minutes.
- Rerun trigger: none.

### C8 — `Test-Change` per deleted or modified test file

Proof form: existing lifecycle machinery plus the reviewing seat's reading. Akrogon's phase move refuses a modified or deleted test file no trailer names (`src/phase.ts`), so a missing line blocks the leaf mechanically; no repo test could observe more than that gate already does.

- Observation: the leaf-branch commit messages carrying one `Test-Change: <exact path> <verdict>` line per deleted or modified file — single lines in the final trailer block per the trailer lesson — generated by a throwaway script (scratch path, never committed) whose invocation is recorded in `implementation/report.md`; completeness enforced by the phase-move gate and read by the reviewing seat.
- Size: minutes.
- Rerun trigger: none.

## Docs

No agent or human doc is affected: planning greps of `docs/`, `.claude/guides/`, `.claude/agents/` and the four area skills' own markdown found no reference to the area's test paths (the only hits are inside the product scripts and recordings the tests exercise, which are not docs). Implementation re-greps before each file deletion; any reference found later is outside the leaf's editable surface and is recorded in `implementation/report.md` for the reviewer instead of edited.

## Red run

Red run: none. This leaf adds no test file, no step and no product behavior — its product is deletions, trims and records, and every criterion's proof is a recorded run produced during implementation (plant runs, deletion-evidence runs, sweep runs) or the reviewing seat's reading of `implementation/report.md`, the diff and the commit trailers. Nothing exists at planning time whose red could be shown, and under `implement: inline` no violation proof is made at planning.

## Implementation notes

- 2026-12-06, door (A, t4vv), issues/chart/lean-tests/forks/emdash-c3-dependency.md Taken: the serial area lanes (`verify-area-lanes`, `verify-area-collapse`) are not a proof input for C3. Meet C3 for the boot-flake family inside this leaf, per brief.md:15: delete each R file under the cut rule, or force its cause red and fix it in the owning test, helper or product source, gone after under the same forcing. Redo F4 causal choices, F5 and F7 per review-B.md.
- 2026-12-06, door (A, t4vv), issues/chart/lean-tests/forks/emdash-c3-dependency.md "Follow-up: F4 loop" Taken, operator words "that's a dumb test. ... Resolve it immediately. ... These dumb tests shouldn't even exist!": delete the case `openAdminSession two-session signCount proof` (`client-acceptance.test.ts:391`) with a Test-Change trailer citing this note. Name `first-boot.test.ts` "signed-in leak on bad passkey via real openAdminSession" as the surviving login catcher in the report. The operator waives criterion 2's plant record and any forced-red proof for this case. Drop the uncommitted `timeout: 120000` edits in `setup-claim.playwright.ts` and `admin-session.ts`. F4 closes on this delete. B checks only that the case is gone, the trailer is present, the edits are dropped and cheap is green, with no lane rerun.


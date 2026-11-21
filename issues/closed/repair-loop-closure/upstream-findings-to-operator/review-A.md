# Review A: upstream-findings-to-operator

Base: `63828a52f399bd44c004c629c3e7df91b89a3ca4` (post-refresh base after sibling leaf merged)
Reviewed head: `971477edfdf294d9bcd336ed95f514fcf3c35a5f`
Diff: `22e56b392d` (tests) + `46a33567a2` (Step 4 text) + `971477edfd` (gate print)

## Verification evidence

- `akrogon verify` on `971477edfd`: green (implement report; receipt quoted there).
- `check leaf-tests-final: 0 implementation/check-leaf-tests-final-1795205080860-2605515.log` — 79 pass across the three touched test files on the reviewed head.
- `check leaf-typecheck: 0 implementation/check-leaf-typecheck-1795205089851-2607378.log`.
- Criterion reds recorded at planning: `check-criterion2-print-red-…-2299943.log` (3 fail pre-implementation), `check-criterion3-emit-red-…-2304990.log` + restored `check-criterion3-emit-green-…-2313923.log`.
- No rerun by this seat: nothing changed since those runs; no missing evidence or specific concern.

## Findings

### Criterion 1 — Step 4 text

Diff read against lock #779 D2/D3 and corrections Q3: redirect paragraph sits between the per-producer binding bullets and the `producer_output_dir` paragraph; states resolve-then-`producer: operator`, update in `site-review.json` before verdict; evidence names original producer, resolved `unit_id`/`path`, admitting phase (`content-writing`/`composition-maps` — verified against `ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md` phase tables); lanes match the corrected shape (apply-change → finalize/audit phases → rewrite steps 3–5 on `content_files`-resolved extraction ids, no page assembly); unbound disposition cites the rendering file; sanction alternative stated; emitted shape (kind, ids, `producer_output_dir`, `items`, reads.repair copies) matches emit's `checkFinding`/`mapFindings` contract. `dev-assemble-batch` bullet, verdict bullet, 404/finalize paragraph untouched. Conforms.

### Criterion 2 — disposition print

`accept()` inside `checkGateRule` prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>:<receipt-abs>` once per bound-envelope entry at both accept sites (normal and retired-scope). Every pre-`found` path returns a refusal string before the print; a live-repairs refusal returns before `accept()` — print only on rule pass, print only to stdout, no write. `advanceFromChecked` reads only slot membership, so the cohort `cohort-waiting` result is unchanged; the triage-refusal case still prints at gate-pass per the criterion's literal reading. Four cases green on the reviewed head.

### Criterion 3 — emit boundary

`gate-repairs.ts` zero diff vs base; the adapter case asserts verbatim `operator_dispositions` and `repairs[]` exclusion on pass and fail verdicts. Predicate unchanged (D8); reviewer-side producer setting is the re-record leaf's.

### Docs / AREA.md / tests audit

- No `AREA.md` in the diff. Changed behavior documented: `finished-site-review.md` is the changed doc itself; `parallel.md` §4 already describes operator-envelope disposition printing; no doc claims advance-phase's stdout shape — no documented behavior contradicts the diff.
- Report runs match `plan.md` commands; planned tests ran on the reviewed head after the rebase; no test skipped/filtered/disabled; `Test-Change:` trailers present on the test commit.
- Grant count: zero (no paid/live operations); consistent with no `check-*` paid logs.

### Fixes

None.

### Nits

- N1: the sentence "Update the finding's producer in `site-review.json` before computing the final verdict" now appears twice — in the new redirect paragraph and in the unchanged unbound paragraph. Redundant but consistent; the redirect sentence also carries the post-redirect consequence. Deferred: no wrong instruction, no wrong behavior today; a Fix only if the duplication produces contradictory reads.
- N2: `decide()` gains a stdout side effect inside `checkGateRule` where refusals return strings. Chosen because the criterion requires the print at gate-pass including under later cohort/refusal results; a `ProgressionOutcome` carrier would print the same lines later in `main()` and drop the refusal/cohort cases the criterion's reading covers. No alternative behavior lost.

## Verdict

ready

# Plan: ia-thin-band

Apply the operator's merge bands (3+ shared merge, 0-1 keep, else model) to pairs whose reads are thin (under `thin_real_competitors_below` real competitors). `cityBand` computes the real shared count for every read pair, including thin ones; the `thin` band stops existing in the merge decision. The `isThin` flag stays for `selection.thin`, `suggestions_due` and `expectedTitles`. A thin pair shares at most 2 pages, so the only reachable change is shared-2 moving keep→model.

Scope authority: `brief.md` done-criteria 1-3; `design.md` lines V8 P15 (keep bands, stop thin forcing keep in the merge decision only; settings key and title-suggestion `isThin` use stay) and S9 (compute the real shared count for thin reads, own the band test in `ia-spine.test.ts`). No conflict between brief and design. No `Open for the plan:` questions in the design.

## Read-first paths

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — owned; `cityBand` (line ~213) forces `band: 'thin', shared: 0` at line 221; `Band` union line 190; `pairOf` keep list line 232; `isThin` line 186 (kept).
- `.claude/hooks/tests/ia-spine.test.ts` — owned test; `[ia-c3]` band test at line ~2434, `handInputs`/`HandReadSpec` harness ~2255, local `Band` type line 2196.
- `.claude/skills/arch-research-keywords/data/settings.yaml` — `merge_bands` (lines 24-30); the `thin_real_competitors_below` key and its "cannot reach the merge band" line stay (a thin pair shares at most 2 pages, so it still cannot merge).
- `.claude/skills/arch-create-ia/scripts/keyword-research.ts` — the typed `merge_bands` setting (`model_decides_shared` exists already); unchanged.
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts` — CLI printing the selection; unchanged.
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` — the model-pair record: "A `model` pair is your decision: write it and its reason under Handoff Notes **Decisions**" (line 36). Unchanged; criterion 2's record target.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` — stage 4 layout and re-record triggers; `merge_bands` is already a listed trigger, so no README line changes.
- Recording inputs read by the audit and replay: `fixtures/ia-spine/{phrases,reads,ia}/<case>/run/` for `buffalo`, `national`, `ecommerce`.
- `issues/chart/framework-proxy-gates/forks/signposts.md` W1/W2, `forks/widened.md` V8 P15, `forks/map-merged.md` S9 — design parents; `learnings/LESSONS.md` (no matching lesson; none written).

## Decisions

- D1 `cityBand`: delete the thin early-return (`if (isThin(...) || ...) return { band: 'thin', shared: 0 }`). The `pagesOf`/`shared`/band assignment lines below it run for every pair with both reads, thin included. Order stays: unread → city_phrase → shared-count bands.
- D2 `Band` union drops `'thin'`: `'merge' | 'keep' | 'model' | 'unread' | 'city_phrase'`. `pairOf`'s keep list becomes `['unread', 'city_phrase', 'keep']`. `Pair.reason` for a computed keep stays `'keep'`; a pair decided on shared counts keeps `reason: 'shared'` only for merge/model. No consumer reads `band === 'thin'` (searched `arch-create-ia` + `arch-create-wireframe`; `selection.thin` and `suggestions_due` use `isThin`, unchanged).
- D3 Kept unchanged: `isThin`, `thin_real_competitors_below` (settings.yaml value and source line), `selection.thin`, `suggestions_due`'s `thin` reason, `expectedTitles`'s thin branch, `checkSuggestions`, `mergeProblems`, `servicesOfPage`/`levelOf` sharing rules. Reason: V8 P15 scope — merge decision only.
- D4 Test change in `ia-spine.test.ts` `[ia-c3]` (already written, red-shown): the `thin` case asserts `decision: 'model', reason: 'shared'`, `band === 'model' && shared === 2` per city; new `thinOne` (1 shared under a thin read) asserts `decision: 'keep', reason: 'keep'`, `shared === 1`; new `thinNone` (0 shared, both reads thin) asserts `shared === 0`. Local `Band` type drops `'thin'`. Hand-written input builder unchanged.
- D5 No recording is patched or re-recorded. Planning audit (below): every recorded thin pair in buffalo, national and ecommerce has shared 0; decisions are unchanged keep, so the replay is unaffected. The report names that `pairs[].cities[].band`/`shared`/`reason` for thin pairs is a model-facing input to the IA session that changes (a recorded thin pair prints `keep`/`0`/`keep` instead of `thin`/`0`/`thin` — same decision, different printed band and reason), per standing-design's recorded-output rule; never re-recorded under this leaf.
- D6 Serial-solo: one unit owns `ia-plan.ts` and the band test; every wave holds one unit, so A implements per implement-issue's serial-solo rule.
- D7 Credentials: none. `akrogon status` shows `env_names: []` and no `Missing:` lines; the design names no variable.
- D8 Commit shape: the test edit commits on the leaf branch before the product edit, as one `test:` commit carrying `Test-Change:` trailer (existing test file gains cases). Product edit follows in its own commit.

## Waves

| Wave | Unit | Owns | Shared test resource | Needs |
|---|---|---|---|---|
| 1 | U1 | `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, `.claude/hooks/tests/ia-spine.test.ts` | none | — |

One unit in one wave → serial-solo run, no workers.

Doc checklist: no agent or human doc is affected — `local-pages.md` already defines the model-pair record, SKILL.md describes pairs as merge/keep/model, and the fixture README already names `merge_bands` a re-record trigger.

## Done-criterion verification

### Criterion 1 — thin pair: 2 shared → model, 0-1 shared → keep

Proof: own test at the `plan-pages.ts` boundary (the ia-plan script boundary). Test: `[ia-c3]` in `ia-spine.test.ts` (edited per D4).
Command: `akrogon run-check --name ia-c3-bands -- bun test --isolate --test-name-pattern "ia-c3" ./.claude/hooks/tests/ia-spine.test.ts`.
Observes: the real boundary — `plan-pages.ts` selection YAML over hand-written reads/marks at `handInputs`. Product failure it catches: thin pair forced keep (`decision: keep`, `reason: 'thin'`, `shared: 0` where 2 pages are shared). Size: seconds (~0.2s measured). Rerun trigger: any edit to `ia-plan.ts` band code or the test.

Fail-first evidence (recorded at planning, before the product edit): `check plan-red-thin-bands: 1 …/check-plan-red-thin-bands-1794951430496-4033595.log` — received `decision: "keep", reason: "thin", band: "thin", shared: 0` against expected `model`/`shared`/`shared: 2`. The same run shows red on `shared === 2` (received 0), covering the "real count is computed" condition. Intended red, never compared.

Checked conditions for D1/D2 (each reachable violation gets a case in the same test, red shown in the same log):

- 2 shared under thin → model: `thin` case (red shown).
- shared holds the real count for thin pairs: `shared === 2`/`=== 1`/`=== 0` per city (red shown on `thin`; `thinOne`/`thinNone` exercise the 1/0 ends).
- 0-1 shared under thin → keep with keep reason: `thinOne`, `thinNone` (red shown).
- Non-thin bands unchanged: existing `at(...)` one-shared/two-shared asserts (kept; an existing test already proves the main result and stays green).
- `isThin` still feeds title suggestions: `[ia-c6]` asserts `why` includes `thin` and the thin first-title rule — existing test, stays green; D3 makes the violation unreachable (code untouched).
- `unread`/`city_phrase` still outrank shared bands: first `[ia-c3]` test asserts both on hand inputs — existing, stays green.
- A thin pair still cannot reach merge: traced — a thin read has ≤2 competitor results, so `shared ≤ 2 < merge_min_shared 3`; no band can produce merge. The settings source line stays true.

### Criterion 2 — the IA session records the model pair's choice and reason where it already does

Model-choice criterion (standing-design's model-choice reading: the choice itself takes no test). The record exists: `local-pages.md` line 36 and SKILL.md's Final Step require every merge and `model` pair and its reason under Handoff Notes **Decisions**.
Proof (corrected at check.fix for review-B F1): function checks on the record at the `check-page-plan.ts` boundary — the deliverable validator the IA session and the architecture audit run. `decisionProblems` in `ia-plan.ts` reports `DECISION_MISSING` for every merge/model pair with no Decisions bullet naming both services and a reason; `[ia-thin-band-c2]` proves a fabricated model-pair deliverable passes with the record and is refused without it or with a names-only line. The choice itself is never compared. Reviewing seat reads: `fixtures/ia-spine/ia/buffalo/run/{ia.md,log.md}` Decisions sections — existing recordings, no new run. Unproven: the model's merge/keep choice on a thin-2 pair — no recording holds one (audit below), and no paid call is granted.
Command: `akrogon run-check --name ia-thin-band-c2 -- bun test --isolate --test-name-pattern "ia-thin-band-c2" ./.claude/hooks/tests/ia-spine.test.ts`; full coverage in `akrogon run-check --name ia-spine-replay -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`. Size: seconds. Rerun trigger: `ia-plan.ts` `decisionProblems`, `check-page-plan.ts`, `local-pages.md`/SKILL.md record contract, or the test changes.

### Criterion 3 — committed IA recordings still replay

Planning audit of every recorded thin pair (computed with `readInputs` + the same `competitorIndexes`/`isThin`/`resultPage` logic): `check thin-shared-audit: 0 …/check-thin-shared-audit-1794951336807-4032302.log` — buffalo 9 thin pairs (all through `sanborn--flea-exterminator`, comps 2), national 7, ecommerce 5; every one has shared 0. No recorded thin pair has 2 shared → no recorded decision changes → the replay passes unchanged; the operator-blocker re-record path is not taken. The implementing seat states this line verbatim in `implementation/report.md`.

Proof at implement end: `akrogon run-check --name ia-spine-replay -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` run directly on the finished leaf before merge handoff and named in the report (D G2; the suite is outside `checks: cheap`). Observes: every `[ia-c*]`/`[ev-*]`/`[wf-*]` assertion over the committed recordings — the product failure caught is a recorded decision or plan entry that the new band computation would flip. Size: minutes (110 tests, ~seconds each at last proof: 110 pass 0 fail at revision 5de547004a). Rerun trigger: `ia-plan.ts`, the test file, or any fixture under `fixtures/ia-spine/` changes.

No `merge_checks` or whole-suite requirement added beyond the brief; `checks.cheap` runs at merge as configured.

## Implementation notes

- 2026-11-17 (check.fix, review-B F1): criterion 2's function check lands in `checkPagePlan` as `decisionProblems` (`DECISION_MISSING`), the smallest point where every deliverable variant is validated — the IA session's own rerun, the targeted route's rerun and the architecture audit. The prior proof mapping credited `[ia-c1]`, which never asserted a decision record; corrected in the criterion 2 block above. `[ia-c1]` continues to check merges and keep agreement against the recorded page-plan.
- 2026-11-17 (check.fix, review-B re-check F1/F2): `decisionProblems` is structural only — bullet presence plus nonblank after stripping service names, field labels and the decision words `keep|merge|merged|model|band`; indented continuation lines count toward their bullet. The reason's adequacy is the reviewing agent's read on the artifact, not a prose-parse heuristic.

## Blockers

None. No missing credential, no human-only step, no paid grant needed.

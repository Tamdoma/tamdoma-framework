# Brief 7: spine family-map consumes_shape repair + finalize re-capture (leaf composition-contract-by-prop)

## 1. Goal

Repair the composition-spine fixture component map so Gate 4.7 (component shape membership, landed upstream 2026-11-24) can pass, then re-capture the finalize recording so its evidence shows a passing finalize run instead of the fixture-caused HALT. The worker of brief-4 found: the fresh finalize recording HALTED at Gate 4.7 `COMPONENT_SHAPE_UNDECLARED` because `fixtures/composition-spine/family/component-library/_component-map.json` declares no `consumes_shape` on any entry. That halt is correct behavior for a broken fixture — the fixture is repaired, never the gate.

## 2. Numbered acceptance criteria

1. `family/component-library/_component-map.json` declares correct `consumes_shape` arrays. Authoritative role inventory, verified from the compositions and the fresh finalize notes:
   - `comp-section-content`: `["body-prose", "list-items"]` (roles used: body-prose on home/hero, service/service-body, service/service-extras; list-items on home/services)
   - `comp-section-stats`: `["stats"]`
   - `comp-section-cta`: `["cta"]`
   - `comp-hero-service`: `["hero"]` (it is shape-required by `source: "content"`; no section binds to it in the fixture compositions, but the map sweep requires a non-empty list — `hero` is the public role token for a hero component, matching the declared-surfaces recorded output where `comp-hero-home` carries `["hero"]`)
   - `comp-header-main`, `comp-footer-main`: NO `consumes_shape` — they are shape-optional (category chrome, source chrome, no comp-section-/comp-block- prefix); adding one would be wrong.
2. Free verification BEFORE the paid re-capture: run `bun .claude/skills/design-create-compositions/scripts/check-section-shape-membership.js` against the staged composition inputs the finalize session consumes. How: read `capture-finalize.ts` to see what it stages — then replicate: a temp dir with `custom/home.json` from `finalize-inputs/custom` and `templates/` from `recordings/stage-2/output/templates`, and run the script with the repaired map. It must exit without `COMPONENT_SHAPE_UNDECLARED`/`COMPONENT_SHAPE_MISMATCH` halts. This is the free reproduction required before any paid relaunch.
3. `capture-finalize.ts` exits 0; the fresh `recordings/finalize/` shows a passing run (read `output/_composition-notes.md`: no HALT at any gate, `All candidate bindings pass: YES`, the vocabulary manifest exists).
4. `bun test ./.claude/hooks/tests/composition-spine.test.ts` at the end: every failure you find that traces to test expectations written against the OLD recordings (prose pins, literal content strings, the plan-shape pin) is a MISMATCH you return verbatim with the fresh values — you never edit the test file.
5. No other stage is re-captured: stage-2, stage-10, write-content, planner, compose, landing all stay as committed (the map change does not reach their behavior — Gate 4.7 runs only in finalize).

## 3. Read-first list

- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 4.7 (~line 199-214)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` `componentRequiresShape` + `SHAPE_OPTIONAL_CATEGORIES` (~line 465-498)
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json` — the recorded producer output showing the canonical consumes_shape form
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` — the staging order
- `.claude/hooks/tests/fixtures/composition-spine/recordings/finalize/output/_composition-notes.md` — the HALT evidence
- ponytail guidance: smallest correct diff.

## 4. Hard rules

1. `capture-finalize.ts` runs through `akrogon run-check --name u7-capture-finalize -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts`, timeout at least 1200 s. One launch only; a red capture is not relaunched without a free reproduction of the cause. Cite the `check` line.
2. Worktree must be clean and committed before the capture starts.
3. Never run `git stash`. Never hand-patch recording output. Never edit any `.test.ts` file or test expectation.
4. Before the capture: `pgrep -af 'capture-finalize|capture-landing'` must print nothing owned by you (other lanes' unrelated processes may exist — do not touch them, do not report them as blockers unless they are finalize/landing captures).
5. No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits, no stash, no hand-patching, free verification before the paid re-capture, mismatch over improvisation.

## 6. Ordered steps

1. Read the files in section 3.
2. Edit `family/component-library/_component-map.json`: add the four `consumes_shape` arrays exactly as criterion 1 specifies. Commit: `fix(spine-fixture): component map declares consumes_shape for Gate 4.7` with trailer `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/_component-map.json composition-contract-by-prop: the fixture predates Gate 4.7 (landed upstream 2026-11-24 in 6b36825456); entries lacking consumes_shape correctly HALT a fresh finalize session — fixture repaired to the shape the recorded design-create-components producer output shows, per leaf criterion 5's re-record requirement`.
3. Free verification per criterion 2. Paste the script output in your report.
4. Re-capture finalize. Commit `recordings/finalize/`: `capture: composition-spine finalize re-recording after fixture repair` with the Test-Change trailer for the recording tree (re-recorded because the first capture's evidence is a fixture-caused HALT, not a passing run).
5. Read the fresh `_composition-notes.md`; confirm no HALT.
6. Run `akrogon run-check --name u7-spine-replay -- bun test ./.claude/hooks/tests/composition-spine.test.ts` (timeout 600 s). Collect every failure with its fresh expected-vs-actual values; those that are old-recording pins are mismatch evidence.
7. Report.

Advisory size: 2-3 commits, under 50 turns.

## 7. Commands

Exactly the run-check invocations above plus the free verification command.

## 8. Done-when, evidence and report

Criteria 1-3 green; criterion 4 failures enumerated as mismatch with exact fresh values. Commits cited with check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# leaves-B (blind note)

Paths: `DBA` = `.claude/skills/dev-build-astro`, `DBE` = `.claude/skills/dev-build-emdash`, `TT` = `issues/open/lean-tests/test-trim`.

## Picks

- Q1: (a), plus L0 `astro-bench-job` (F7). Diffs stay small, and each shared file gets one order (F1 to F5).
- Q2: (c). Scoped-verify L1 and L2 allow no recurring build. A plant is a fast deterministic test.
- Q3 lean-tests: (b), narrowed. Each leaf edits the tests of the checks it cuts in the same diff, because merge verify fails otherwise (`DBA/test/lighthouse-floor.test.ts:161` pins the gate entry). It follows the cut-heavy wiring rule: an emptied script line becomes `true`, no lane line is edited (`TT/cut-heavy-astro-deploy/design.md:267`). Every leaf is blocked by `heavy-out` only, except L3 (F11). The cut-heavy leaves get a door note: a file one of these leaves deleted is recorded as gone and owes no replacement.
- Q3 lean-skill-text: these leaves first. It has no map yet (`issues/chart/lean-skill-text/CHART.md:5`), so waiting has no end.
- Q3 inside: L3 before L4, yes. L4 owns survivor registration, yes. L1 unblocked, no (F10). Add L1 → L2 → L4 (F1) and L2, L4, L5 → L6 (F2).

## Findings

Same files, two leaves:
- F1 `DBA/verification-gates.json`: L1 deletes `:396-415`. L2 removes `page-assembly-finalize` from 20 route arrays, including `:401`, `:151` and `:93`. L4 edits `:86` and `:147`. Order L1, L2, L4.
- F2 `DBA/subroutines/phases/whole-skill-default.md`: L2 (`:602-606`, `:801`, `:1283`), L4 (`:1291`, `:1300`), L5 (`:607`), then L6 deletes it. L6 goes last.
- F3 `post-build-gate.md`: L1 (`:116`, `:228`, `:305-308`), L2 (`:175`, `:245`, `:255`). `DBA/SKILL.md`: L2 (`:299-302`, `:474`, `:478`), L6 (`:264-265`, `:387`). F1 and F2 orders cover both.
- F4 `pre-page-gate.md:65` (0.8 floor) shadows the architecture gate called at `:80,83`. Move this row from L2 to L4.
- F5 `DBE/verification-gates.json`: L3 rebinds all 17 entries, L4 edits `:211-217` and `:260`. Both also edit `DBA/test/emdash-kit/queries.test.ts:8-16`. L3 before L4 covers it.

Taken work no leaf owns:
- F6 Stops Q4 direct deletes (checks 5, 6, 7 at `DBA/scripts/lib/architecture/structure-checks.js:258-264`, check 14, the warn lines, the re-read at `verify-astro-architecture.js:1446`). L4 names only what the table removes. Give them to L4.
- F7 The bench job. `.claude/scoreboard/bench.ts:60-85` has three jobs and none is `build-verify`. L0 adds it and runs "before" at a pinned base sha, so no leaf waits.
- F8 Stops Q2 small compare-step tests for kept browser gates. Cut-heavy replaces only P-row and risk-area catchers (`TT/cut-heavy-astro-deploy/brief.md:18`). Parity and first-paint go to L2, motion to L4.
- F9 Runs Q3 last item. `--coverage-log` (`DBA/scripts/check-extracted-entries.js:1281`) validates the record L5 cuts, so L5 owns it. EmDash launch checks (`DBE/SKILL.md:162-164`) go to L3. `site-media-publisher.ts check` stays with L2.

Missing blocked-by edges:
- F10 L1 touches lines `heavy-out` is changing: `package.json:129` and the test file (`TT/heavy-out/implementation/heavy-list.json:250,1373`). `heavy-out` is in check.repair (`TT/heavy-out/state.yaml:2`).
- F11 L3 is blocked by `cut-heavy-emdash`. `run-gates.ts` is called by `DBE/scripts/spine.ts:205-207` and by heavy tests (`heavy-list.json:926,942,990`), all of which that leaf deletes.
- F12 Tests of cut checks also sit under `.claude/hooks/tests/`, owned by `cut-heavy-hooks-shared`: `verification-gates.test.ts:185`, `gate-route-binding-live-list.test.ts:158`, `fidelity-role-source.test.ts:26`, `parallel-execution-mandate.test.ts:299`. It gets the same door note.
- F13 L2 and L4 edit scripts whose `--self-test` mode `cut-heavy-astro-deploy` strips (`package.json:192`, `:182`). They leave those blocks alone.

## Wrong facts

- W1 Runs Taken Q2 calls `spine.ts` a kept spine. Scoped-verify Taken Q1 removes it, and `TT/cut-heavy-emdash/brief.md:16` deletes it. `run-gates.ts` then has one product caller, `DBE/subroutines/convert.md:149`, so no spine adapter is needed.
- W2 Stops Taken Q2 says the chart owns `analyzeAstroSource` and pitch keeps `analyzeMockupHtml`. Pitch calls `analyzeAstroSource` (`.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js:32`), and both functions have the same body (`.claude/skills/_shared/libraries/motion-vocabulary/index.js:970-976`). The chart owns only the two gate entries.
- W3 Fork Q3 says two cut-heavy leaves own every test of these checks. A third leaf owns the hook tests (F12).

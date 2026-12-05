# Review A: csp-embed-notes (initial, blind)

Base reviewed: `c2340677dfa7315656de672843f18b6ce7808846` (origin/main, = AKROGON_BASE). Head reviewed: `8ca0e66d85d6a1ce37428870992ae106dab40e05`. Diff: 4 commits, 18 files, +599/-136.

## Verification evidence reviewed

- `implementation/report.md` runs every command `plan.md` names on the final head: `final-compiler` 46/46, `final-headers-freshness` 6/6, `final-freshness-gate` 3/3, `final-csp-spine` 20/20, `final-materialization` 17/17, `final-one-gate-path` 8/8, `final-live-list` 20/20, `final-replay` 5/5, `final-input-sources` 14/14, plus adjacent `final-headers-region`/`final-entry-docs`/both typechecks. `akrogon verify` green on the reviewed head (`verify leaf 8ca0e66d85…: green`). No skips, filters or runner-config changes found in the diff. No paid sessions anywhere — the paid-evidence comparison is vacuously satisfied.
- The documented wave-2 interaction (`pick-u1-compiler: 1` with exactly the scan failure naming the five doc files) matches the merged-lane resolution (`merged-compiler: 0`); the intermediate state is explained, not hidden.
- The one non-green final run (`final-typecheck: 2` on `@tailwindcss/node` missing) has its cause in the report: the rebase pulled a new dependency and the worktree install predated it; fixed by the config `setup` install and rerun green. Agreed: environmental, not a leaf or base red. No retry/known-red judgment needed.
- Independent spot checks by this seat on the reviewed head: compile with `csp-embed-fonts.json` `{source:"data:",kind:"font"}` + `csp-embed-youtube.json` exits 0 with `font-src data:` and `frame-src https://www.youtube.com` in `public/_headers`; `data:` with kind `image` exits 1 naming `csp-embed-img.json` and the font-only rule; `write-policy --embed` exits 2; `build-entry --embed` exits 1 with `HALT: INVALID_INPUT` naming the flag before any step.
- Repo-wide scan (this seat, beyond the test's `.claude` scope): `--embed` appears only in the two refusal-test files, the three refusal-code files, and `fixtures/internal-gate-function/recordings/` transcripts — exactly the criterion-2 allowance. `docs/reference-index.md` names neither `--embed` nor the freshness pre-check, so no stale index pointer exists.

## Judgment against plan, design, criteria

- D1/discovery: `discoverEmbedNotes` is root-level, regular files, `/^csp-embed-.+\.json$/`, sorted — root-only proven by the `src/` exclusion test; sort order proven by the malformed-order test (alpha fails before zeta); multiple-notes deterministic ordering is exercised by the byte-equal test's two notes. The walk itself carries only the wrong-name test, so plan D1's open-for-the-plan item ("carry the walk's discovery tests") is fully satisfied; the sort coverage the plan parenthetical asks about exists in substance across these two tests.
- D2/refusals: `write-policy`/`verify-csp-freshness` exit 2 with `removed` + flag; `build-entry` halts `INVALID_INPUT` naming `--embed` inside `parseArgs` before the value read (so a valueless `--embed` is also refused) and before any step. The embeds channel is fully gone from `Args`/`ContributionInputs`/forwarding; no consumer remains (grep confirms only the owned files ever referenced it).
- D3/`data:`: verbatim-source branch gated on kind `font` with a file-naming failure otherwise; `compile.ts` correctly untouched (`data:` renders bare).
- D4/registry: entry matches the locked shape exactly (routes `["build-verify"]`, blocking, args binding the four placeholders in order, timeout 15000, `artifacts: []`); position verified directly after `form-declarations` (index 16 of 22). `gate-input-sources`/`live-list` green prove the placeholders bind through declared route inputs.
- D5/docs: all five files carry no `--embed`; the pre-check paragraph and command block are gone from post-build-gate.md while the descriptive gate bullet survives without a `scripts/` path on its line (one-gate-path scan green); the checklist line is scoped to build-verify; whole-skill-default loses its checklist line; the note-writing rule sits in setup.md and the guide; the guide's stale `same input flags as the pre-build run` claim is corrected to the registry launch — the sibling-claims lesson was applied in substance (no LESSONS.md line removal in this leaf, none required).
- D6/D7: one-gate-path criterion 6 retitled with only the parity assertion (the freshness assertion is gone; the parity leaf owns the remainder per the locked split); spine/live-worker-proof write notes as root `csp-embed-<n>.json` with no flags, proven by `final-csp-spine` 20/20.
- Design exclusions respected: no refusal of unknown build-entry keys (E1's rejected widening absent); no parity work; `data:` refused for non-font kinds. The `default`/`page-assembly-finalize` freshness gap is the stated locked cut, recorded in plan and report.
- AREA.md files: none in the diff, none affected; the changed behavior's doc pages are the five edited files themselves, all verified above. No dead pointers found.
- Test quality: no test mocks its unit (real CLIs over mkdtemp projects; the gate-runner test drives the real `executeVerificationGates` with only sibling gates stubbed, not the unit). No model-choice proxies anywhere — every assertion is a mechanical contract. The wrong-name exclusion has its violation demo recorded at planning; the refusal and discovery cases are naturally red on base. The one expectation correction at planning time (the scan-test exclusion of `csp-build-materialization.test.ts`) has a real source: that file asserts the absence of `--embed`, not its use — scan hygiene, documented in the commit. The `dist-dir.js` copy addition in the gate test setup is test-authoring, recorded in plan.
- Locked decisions: none changed. The implementation notes record the wave regrouping, the intra-leaf pick order and the install resolution — all within the notes rule, no decision weakened.

## Test-Change trailers

`git log --format="%(trailers:key=Test-Change,valueonly)" base..head` shows 8 path citations, all in the plan-time commit `3dc725b140`, one per changed test file with content descriptions; no implementation commit touched a test file, so no further trailer was due. (B owns the formal trailer audit; noted here for completeness.)

## Findings

None.

## Nits

None held. Considered and dismissed: (a) the registry entry omits the optional `description` key — precedent exists (`metadata-boundary`), no consumer reads it, and the static contract makes no claim; (b) `discoverEmbedNotes`'s `existsSync` guard duplicates the font walk's shape — a consistent two-line pattern, not a defect; (c) the cross-wave red/green coupling of the scan and one-gate-path tests — inherent to the live-scan design, resolved inside the leaf, recorded in the plan notes.

## Verdict

ready — base `c2340677df`, head `8ca0e66d85`.

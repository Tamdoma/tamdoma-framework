# Split rebuttal B

Slot B, 2026-12-04. I read `split-merged.md` only. Main is still `a68771f027`. Lines I do not mention, I accept.

`split-merged.md` does not say what D1, T1 and T2 are, and I may not read `review-D.md`. I answer D2, D3, D4, M1 and the D note in X4 from what the merged file states. I cannot assess the rest.

Rerun, from the repo root, with `S=issues/chart/lean-tests/slots/split-B-scripts`:

```
python3 $S/table.py > $S/table.json
python3 $S/classes.py $S/table.json --accept-d > $S/classes-d.json
python3 $S/digest.py $S/classes-d.json P1
```

## 1. Disagreements

**B1 · X2 counts my P2 wrong.** It says "P2 runners 4 with 6 held". Of the 12 runners, 4 are in the class and 8 are not.
- Evidence: `classes.json`, class P2. Six have a recording stamp or a verified test that names them. `run-formspark-build-wiring-proof.ts` is the seventh held: `removal-pins.test.ts:96` reads it. `run-offer-reservation-proof.ts` is the eighth: `check-offer-reservation-proof.test.ts:7` imports it, and that test is risk-flagged.
- Consequence: a list built as "12 minus 6" deletes two runners whose importers stay. `tsconfig.hooks.json` includes `.claude/workflow/**/*.ts` with tests, so `hooks:typecheck` in cheap goes red.

**B2 · X2, "C's three dedups" is not a complete list, and two of the three save nothing.**
- The same rule finds more. I wrote C's rule as a predicate (class P6 in `classes.py --accept-d`). It finds 9 runner commands that verify runs directly and a verified test also starts. I read all nine. Seven are true double runs with the exit code asserted, and two are false hits.
  - True: `test:script-execution-gate` and `validators:verify-render-coverage-fixtures` (`scratch-root-inventory.test.ts:585` and `:538`, exit asserted at `:556` and in the case at `:571`). `test:cast-draft-changelog`, `test:cf-domain-purchase:fixtures`, `test:satellite-network-blueprint`, the first half of `test:lens-connector` (`scratch-writer-isolation.test.ts:87-102`, exit asserted at `:318`). `skills:scan` (`scan-skill-shape.test.ts:536`).
  - Also true: `scratch-root-inventory.test.ts:537` starts `bun test` on `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`, which `validators:verify-mockup-coverage-fixtures` runs.
  - False: `integrations:verify` (the test runs it in a temp repo with planted bad cases) and `test:satellite-fixture-network` (the path is in a file list, not a command).
- The two spec dedups are loads, not runs. `emdash-kit/e2e.spec.ts` and `motion-probe.spec.ts` each hold `const underBun = ...` and skip the suite under Bun (the comment "bun test also matches *.spec.ts ... the suite below is skipped there"). Ignoring them in the `bun test` line saves no run. The collapse leaf sets root ignores for every spec anyway (X9).
- A third spec is worse off than those two. `dev-build-emdash/test/e2e.spec.ts` is loaded by `test:emdash-conversion` and skipped there, and its Playwright script `test:e2e:emdash-conversion` is not in the verify closure (`table.json`, `verify_scripts`). So it never runs in verify. It belongs on `emdash-test-audit`'s list as an unrun test.
- Direction matters. In every true case the second run sits inside a hooks hygiene test that needs the run to look for leftover files. Dropping the script line makes that hygiene case the only run of the runner. Both hygiene files are on `hook-lane-test-audit`'s list (`areas.json`). If that audit deletes or changes the case, the runner runs nowhere, and the wiring check does not notice, because it tracks test files and not runner commands.
- Consequence if it stays as "three dedups in step 1": an uneven class (3 of 10 members), two edits with no gain, and one runner whose only run can be audited away.
- What I recommend: runner double runs become audit verdicts (duplicate of a named test, with the plant) in the leaf that owns the hygiene test. If A keeps them in step 1, take all eight true ones, and each audit brief must list the hygiene case as protected.

**B3 · X10 follows B2.** If the dedups stay in the class leaf, I agree it waits for `verify-pin-unlock`. It then also edits `test:emdash-kit` and `test:audit-design-impeccable`, lines the emdash and site-build audit leaves own. If the dedups move to the audit leaves, the class leaf deletes only whole files with their own lines and keeps no blocker.

**B4 · X5 misstates my N1 list.** My rule already holds pitch: `areas.py` matches `dev-create-pitch`, `write-draft-pitch-copy` and `workspaces/pitch/`, and my wait row carries the 3 pitch runner lines. Those folders hold 0 test files, and so do `arch-design-landing-wireframe` and `write-draft-landing-copy`. `.claude/skills/write-data-led-pr-campaign` does not exist.
- The real difference between B and C is 3 test files under `.claude/workspaces/seo/data-led-pr-campaign/tests/`, plus one live-site file that I had in class P1 (see part 2).
- Consequence: the operator question should ask one thing: does data-led-pr-campaign wait for N1?

**B5 · X8, "one `meta.json` schema" for recordings.** Three stamp forms are tracked today: 244 `meta.json`, 12 `evidence.json`, 5 `PROVENANCE.md`. 21 test files read `capture_command`. `unit-outcome-spine.test.ts:374` asserts it inside `evidence.json`, and that file is a walk-control replay that must stay byte-unchanged.
- Fixtures 1a took "stamp model, date, commit, capture command". It did not take one file form.
- Consequence: one schema means hand-editing 17 stamp files and the tests that read them, against "re-recorded never hand-patched" and against the protected replays.
- What I recommend: the criterion asks for the four facts in whichever stamp file the recording has. I accept C's prep-validator step at spine start.

**B6 · X4 with D accepted, the hand list of sweep inputs is already incomplete.** `record-expectations.ts` imports `./fixture-ctx`, `../scripts/render-sites` and `../../_shared/libraries/site-design` (its import lines 42 to 63). The list in X4 names none of the last two.
- Consequence: a change to `render-sites.ts` or `site-design` skips the sweep.
- What I recommend: the trigger computes the import closure of `record-expectations.ts` and adds `renderers/` and the expectation files. No hand list. Standing-design already says a check never keeps a hand-copied list of another file's entries.

**B7 · X3 with D3 accepted, the agreed spine criterion breaks for `walk-replay-fixture-trim`.** The Agreed section says "no byte-identical copies".
- Evidence (script over `git ls-files -s .claude/hooks/tests/fixtures/unit-outcome`): 940 PNGs. The `seeded-files.json` manifests name 470 (23.7 MB). Those 470 are only 358 distinct files, so 112 named PNGs equal another named one and must stay. The other 470 (23.7 MB) are each a byte copy of a named file and can go, if a deletion run shows no test reads them.
- Consequence: the criterion as agreed cannot pass. For this leaf it must read "no file that no manifest names and no test reads".
- Second consequence: `unit-outcome` keeps at least 32.1 MB until lean-walk-control (23.7 MB of PNGs plus 3 transcripts of 8.4 MB). The "15 to 25 MB" in fixtures 1a cannot be met by this chart. Report the measured total. It is not a cap.

**B8 · P2 (M1) is listed as a pitfall with no split change.** `release-branch.yml` runs `release-build.ts` on every push to main, so each of the 22 leaves ships its deletions when it merges.
- If the answer is "ship as they merge": no change. The grant is recorded once at handoff for the epic, since N5 is still pending.
- If the answer is "hold until the cuts are done": that is an operator step on the workflow, or one small first leaf that owns `release-branch.yml`. It is not part of the collapse.
- One answer to rule out now: adding tests to `RELEASE_DROPS`. Consumers get a `framework:verify:cheap` (`release-build.ts` lines 72 to 74 rewrite it), and it would then name test files they no longer have.

## 2. Rerun with D2 and D4 accepted and C's dedups added

D4 changes nothing. My P2 already holds every runner that a recording stamp or a verified test names, including `run-excluded-worker-proof.ts`. P3 does not change.

D2 as a predicate: a P1 file leaves the class when it calls `existsSync`, `statSync`, `lstatSync` or `accessSync`, parses JSON or YAML, imports a `.json` file, or computes a hash.

| Class | Before | With D2, D4, dedups | Change |
|---|---|---|---|
| P1 pins | 26 files, 2,025 lines | 19 files, 1,181 lines | 7 leave |
| P2 runners | 4 files, 1,816 lines | 4 files, 1,816 lines | none |
| P3 unrun | 16 files, 1,979 lines | 16 files, 1,979 lines | none |
| P6 double runs | 0 | 2 spec loads, 9 runner lines, 1 `bun test` rerun | new |
| Files deleted in step 1 | 46 files, 5,820 lines | 39 files, 4,976 lines | P6 deletes no file |

P1 members that leave under D2 (7): `browser-hook-registration`, `gate-route-binding-replay`, `no-design-blocked-surface`, `thin-docs`, `vendored-skill`, `merge-wiring`, `ingest-recording`. Four files that were already out (risk-moved or held) now leave by D2 instead: `removal-pins`, `selftest-reruns`, `skills-typecheck-switch`, `page-data-guidance`. Risk-moved is now 5 files, 367 lines. Held is 0.

**P1 fresh sample** (seed `lean-tests-split-B-rebuttal-2026-12-04`, 10 of 19): 8 right, 1 wrong, 1 right but in the wrong place.

| File | Verdict | Reason |
|---|---|---|
| `hooks/tests/hooks-selftest-hermeticity.test.ts` | wrong | a source scan that keeps tests off the real `.spec`. It is a guard, not a wording pin |
| `hooks/tests/blueprint-team-record.test.ts` | right, note | text scan of blueprints for a required record. The ledger names the run-time halt `MISSING_BUSINESS_DATA: team` as the catcher |
| `write-satellite-content/test/reader-focused-copy.test.ts` | right | checks that docs point at a rule by name |
| `hooks/tests/heading-only-instructions.test.ts` | right | regex over doc text |
| `design-bootstrap-image-slots/test/scaffold.test.js` | right | regex over `SKILL.md` and two subroutine docs |
| `hooks/tests/variant-handoff-examples.test.ts` | right | regex over doc examples |
| `hooks/tests/page-plan-flag-docs.test.ts` | right | checks docs and blueprints hold a flag name |
| `hooks/tests/verify-fail-blocks.test.ts` | right | words and their order in `SKILL.md` |
| `.claude/workflow/scripts/residue-close-docs.test.ts` | right | checks that docs name two commands |
| `test-audit-live-site/test/analysis-instructions.test.ts` | right label, wrong place | wording pin, but its folder waits for N1 under both readings (cut-rule 2a) |

One wrong label is inside the limit of two, so the predicate stands. Two files move out by hand: the hermeticity scan to `hook-guard-test-audit`, and the live-site pin to the N1 wait. P1 is then 17 files, 967 lines, and step 1 deletes 37 files.

The same 2a rule touches P3. Two members touch walk control by my rule: `retirement-retry.test.ts` (imports `hook-state` and `validate-orchestrator-work`) and `check-residue-acceptance.test.ts` (names it in text). If the walk-control wait covers unrun tests too, P3 is 14 files. A decides with the true walk-control list.

**P6 sample** (all 12 entries read, so no draw): 10 right, 2 wrong.

| Entry | Verdict | Reason |
|---|---|---|
| `emdash-kit/e2e.spec.ts` under `test:emdash-kit` | right, no gain | loaded twice, run once: the suite skips under Bun |
| `motion-probe.spec.ts` under `test:audit-design-impeccable` | right, no gain | same guard |
| `test:script-execution-gate` | right | same command at `scratch-root-inventory.test.ts:585`, exit asserted |
| `validators:verify-render-coverage-fixtures` | right | same command at `scratch-root-inventory.test.ts:538`, exit asserted |
| `test:cast-draft-changelog` | right | same command at `scratch-writer-isolation.test.ts:87`, exit asserted |
| `test:cf-domain-purchase:fixtures` | right | same file, line 92 |
| `test:satellite-network-blueprint` | right | same file, line 97 |
| `test:lens-connector` (first command) | right | same file, line 102 |
| `skills:scan` | right | `scan-skill-shape.test.ts:536` runs the scan on the real tree, exit asserted |
| `verify-fixtures.test.ts` rerun | right | `scratch-root-inventory.test.ts:537` starts `bun test` on a verified file |
| `integrations:verify` | wrong | the test runs it in a temp repo with planted failures |
| `test:satellite-fixture-network` | wrong | the path sits in a file list |

Two wrong of twelve is at the limit. The predicate needs one more condition before it is used as a class: the test runs the command with the repo root as its working folder.

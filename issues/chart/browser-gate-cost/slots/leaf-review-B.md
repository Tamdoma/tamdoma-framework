# Slot B leaf review

Evidence below is better-than-training, inspected 2026-11-20 on framework main `011c893c24` or Buffalo `f772a0b07` as named. References to chart decisions are practitioner evidence from the same date.

## motion-arms-after-fonts

- **F1.** The brief says the shared runner and the HTML fixture both await `initMotion()`. In Buffalo `kit/fixtures/motion-runtime/init-failure.html` awaits the call; `scripts/motion-runtime-fixtures.js` waits for the page to publish `__initThrew`. Use that distinction so the implementer does not run the observer a third time. Criterion 3 makes named suites the outcome. Keep byte parity and observable failure rollback/reduced-motion behavior there, and move the suite names to Proof. Three cold observations in criterion 2 are explicitly required by C1.

## first-paint-parallel-pairs

- **F2.** Criterion 2 names the `test/hero-first-paint` cases and only preserves their verdicts and lines. The design binds pooled versus serial findings **as a set**. State that as the outcome for the same build and settings, including simultaneous findings and sentinel failure. Keep the runner name under Proof. Main `verify-first-paint.js::main` emits individual findings; identical exit codes do not prove the same findings survived pooling.
- **F3.** Readiness O11 is factually wrong about the CLI. `run-verification-gates.ts::parseArgs` also accepts `--window` and `--opened_at` and requires both in selector mode. Correct the flag list. The settled lack of a single-gate filter and choice of proof still hold.

## lighthouse-family-sample

- **F4.** Readiness O4 says there was no live Lighthouse run. `test/lighthouse-floor.test.ts::runGate` runs the real CLI on a passing page and a no-paint page and asserts two launches. Its `makeProject` currently emits build records but no page map. Correct O4 to distinguish real local probes from outside calls, and include valid maps in those fixture projects, or the new map failure will mask the browser checks.
- **F5.** Criterion 3 covers absence and JSON parse failure only. The picked contract also rejects an invalid map. `composition-page-map-resolver.js::readPageMap` turns a valid JSON object into empty entries, while `routeFileFor` assumes a valid string array. A malformed row could instead throw or produce a false singleton sample. Include a parseable wrong-shape map in the criterion; use main's existing page-map validation and retain the valid ambiguous-source behavior.
- **F6.** Criterion 4 requires a receipt-boundary hook test, but the design assigns only the skill test file. Name the existing `.claude/hooks/tests/gate-input-scope.test.ts` proof surface or explicitly allow that proof from the owned skill tests. The production change is only the registry entry, as `verification-gates.ts::gateInputs` already accepts file artifacts.

## first-paint-reuse

- **F7.** Criterion 4 says a deleted route is measured on the next run. `verify-first-paint.js::listHtmlFiles` cannot return it. Require that a completed save drops it and that it runs if reintroduced; a still-present failed route reruns at the next opportunity. Criterion 3 also needs the lock's `.build-origin.json` exception, or a timestamp-only rebuild contradicts criterion 1. Buffalo `route-verdicts/index.cjs::sharedOutputsHash/save`.
- **F8.** Criterion 6 names a fixture suite; the design omits the fixture change needed to keep its contract. Main `test/hero-first-paint/run.js` constructs an isolated copy of the gate without Playwright. Buffalo adds the helper to that explicit file list. Without it the process dies on an unresolved helper before emitting `FIRST_PAINT_PLAYWRIGHT_MISSING`. Own the mirror hunk and express the criterion as preserved failure codes, findings and exit statuses.

## lighthouse-reuse

- **F9.** Correct readiness O4 as in F4. The existing suite exercises real local Chromium. Committed LHRs alone establish verdicts, but cannot count executions by `verify-lighthouse-floor.js::main`. Exercise the selection/reuse dispatch with a counted report provider or observe the checker on cold and warm inputs. Criterion 3 should explicitly exclude the timestamped root `.build-origin.json`, as Buffalo `sharedOutputsHash` does.

## contrast-reuse

- **F10.** Buffalo's only change to `subroutines/verify/text-contrast-measurement.md` in `f772a0b07` is the page-unit repair derivation. It contains no reuse/report-fields hunk. Main already points to the landed `render-coverage.md` derivation. Drop the instruction to port that prose; if the additive report fields need describing, edit only Step 3. Preserve the census read by `test/declared-surfaces/e2e.spec.ts`.
- **F11.** Criteria 2 and 3 conflict for an HTML edit that introduces the first dark-mode rule. `measure-text-contrast.ts::emittedSchemes` scans HTML as well as CSS; the scheme setting then changes for every route. Qualify “only that page” with unchanged effective settings. Exclude `.build-origin.json` from shared-output invalidation. Criterion 5 is just a test command; use it as Proof for retained measurement/verdict behavior.

## capture-review-reuse

- **F12.** There are no hand-authored stub manifests to update in `.claude/hooks/tests/finished-site-review.test.ts`. Its stub case runs the actual CLI and reads the generated manifest. Assert the new fields on that output and leave the old recordings tied to their inputs. Also correct the design interface: `finished-site-review.md` Step 3 adds `capture_id` to `site-review.json`; Step 4 emits `coverage_basis` in the log. Requiring a new JSON coverage field would change Buffalo's contract.
- **F13.** Criterion 7 names three test suites as its outcome. Replace it with the preserved file-format/census/width and capture-output behavior; keep the commands as Proof. Scope criterion 6's dead-reviewer claim to the same capture/review directory, as the design explicitly excludes cross-directory carry. Exclude `.build-origin.json` from criterion 3's non-HTML invalidations. Buffalo `captureFinishedSite/priorPass` and `sharedOutputsHash`.

## site-review-rerecord

- **F14.** Main has no `recordedPin` variable. In `finished-site-review.test.ts::describeRecording`, `TEST_VERIFY_PIN` already checks the child at Opus; the two literal Sonnet expectations check launcher provenance, `meta.source.model` and `session.argv`. `capture.ts::runSession` uses `LAUNCH`. Align that launcher and those two assertions with the approved pin and retain the child-tier assertion. Express criterion 3 as provenance/replay of each round, not a comparison to a nonexistent symbol.
- **F15.** `capture.ts::preflight` runs site capture on the same project but in a different output directory, then deletes it. Running this preflight between the two acceptable rounds points the shared cache at a removed directory and erases the warm evidence before the reviewer runs. Perform the capture preflight before the cold round only, or isolate its project/store. Preserve the original consumer lane in replay metadata: `finished-site-review.test.ts::materializeRecordedPaths` currently derives it from the recording-directory basename, but the warm snapshot has a different basename and the same lane.
- **F16.** Criterion 2 says “one repair entry” and “observed assembly unit,” which could pass on a merged dispatch or the wrong nonempty unit. Match the picked proof exactly: in the unacceptable run require one **render-coverage `failing_checks`** entry whose `items` name both seeded member routes, with the **expected** assembly unit ID and path from the fixture manifest. Individual rendered-review repairs remain separate until dispatch. Require both original upstream producers' operator dispositions and no staged compose/writer repair. Source: `repair-loop-closure/forks/rerecord-placement.md`, Taken/corrections, and main `finished-site-review.test.ts` emit/dispatch replay.

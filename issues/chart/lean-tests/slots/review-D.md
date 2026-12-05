# Slot D: lean-tests review

## Decisions I would change, worst consequence first

**D1 · flaky 3a: trigger the frozen sweep on its inputs, not just `renderers/` and Bun.** Keep it out of ordinary verify. Include the sweep driver, expected outputs, fixture builders and seeds. Tier 1, framework commit `1aceeb0dc7` (2026-11-04): restoring 1.12.x coverage changed only `test/record-expectations.ts` and two expectation JSONs. The proposed rule would skip the very check that verifies that repair. The current-renderer spine does not exercise 1.12.x.

**D2 · cut-rule 1a: use “no source import and no spawn” to find candidates, not authorize deletion.** Send any file that checks a real artifact, parsed contract or digest to the case audit. Tier 1, isolated run of `design-satellite-homepage/test/vendored-skill.test.ts` (2026-12-04): the file matches the predicate and contains wording checks. Its license case passed with the shipped `LICENSE.txt` present and failed with only that file removed. Deleting the whole file as wording loses that check without naming a replacement.

**D3 · fixtures 1a: withdraw the blanket cut of 940 unit-outcome PNGs.** Keep deep trimming, but preserve manifest-backed inputs until the replay owner replaces them. Tier 1, four `rendered-review/*/recording/seeded-files.json` manifests name 470 PNG entries. In a read-only mount, the nav-wrap “seeded snapshot materializes whole” case passed intact and failed with only one `404-1440.png` hidden (2026-12-04). The replay reads and hashes the bytes. Deleting them as unread breaks a protected walk-control test.

**D4 · cut-rule 1a / regrowth 2a: exempt capture commands still needed by kept recordings.** Remove a driver once its replay retires or has a working recapture path. Tier 1, `fixtures/outcome-spine/stage-7/meta.json`, `unit-outcome-spine.test.ts` and `run-excluded-worker-proof.ts` (2026-12-04): the protected replay consumes that recording, and its documented capture command is the proposed deletion. Verify can stay green while the next required recapture loses its driver. Keep this existing command outside verify, not a new proof runner.

## Keep but tighten

**T1 · flaky 1a:** Keep root-cause fixes and the temporary retry. Report first-run red, final red and rescued runs over the same merge population and comparable windows. A rescue becoming a persistent failure lowers the rescue rate without fixing anything. `lean-scoreboard/baseline/fix-loop.md` already defines all three and the two-window comparison.

**T2 · wiring 3a:** Check static ownership in `cheap`; check actual nonempty execution when each root runs at merge. A leaf running only `cheap` cannot attest that merge roots ran. Bun 1.4.5 already rejects a root with no matching tests; use its exit rather than running the roots twice.

## Material missed before handoff

**M1 · N5 is a pre-merge decision, not a later release chore.** The active `.github/workflows/release-branch.yml` publishes on pushes to `main`; `release-build.ts` does not exclude the test and fixture trees. GitHub Actions run `47291565964` succeeded for the current main commit on 2026-12-04. Ask the operator to authorize the release of these deletions, or hold the first merge that removes shipped files. Waiting until after merge is too late to control what reaches the release branch.

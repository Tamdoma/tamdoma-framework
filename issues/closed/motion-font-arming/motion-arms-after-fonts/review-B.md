# Slot B review — motion-arms-after-fonts

2026-11-20 · Initial review · Verdict `ready`

- Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`
- Reviewed head `0977bcd96ba7f169a6514377834a76e9af3b7c81`
- Reviewed tree `b3e19396ed830d3fc7d0a7d2c893cbeceee2956a`

No fixes or nits.

## Findings and verification

| Criterion | Evidence |
| --- | --- |
| 1 | `bun run test:sb-hero-first-paint` passed on the reviewed tree. The frozen observer produced the named hidden finding at 1440×900, and the new kit passed. The final fixture was present for this run. [Green log](implementation/check-font-shift-retuned2-1795212120693-3197236.log) |
| 2 | All three runs per copy passed their assertions. Each invocation had to recreate the target route's pass-A trace after the fixture deleted it. Pass A releases fonts at DOMContentLoaded through the existing host guard and waits for the font set before reading candidates. [Green log](implementation/check-font-shift-retuned2-1795212120693-3197236.log) |
| 3 | B ran the omitted `bun run test:motion-coverage` on HEAD. Astro and Pitch passed, including reduced motion and init-failure rollback. The planned MPA command passed its planted drift probe and integration gates. Vocabulary accepted 76 corpus cases and nine drift cases. Direct byte comparisons confirmed the kit and pin match each other and Buffalo's port, the frozen observer matches the base kit, and the woff2 matches its base fixture. [Motion coverage](implementation/check-review-b-motion-coverage-1795212277858-3556492.log), [MPA](implementation/check-mpa-navigation-1795211203236-2616527.log), [Vocabulary](implementation/check-motion-vocab-fixtures-1795211171092-2612655.log) |
| 4 | Each old-copy run required one re-copy line after its findings. The hidden run with a kit-equal source copy had identical finding lines and no advice. The kit runs exited zero without advice. The gate compares source bytes and its wording conditions the remedy on the site copy being an unmodified older kit copy. [Green log](implementation/check-font-shift-retuned2-1795212120693-3197236.log) |

Planning's red suite failed on the old-copy cases. B also ran the current suite from a temporary copy of HEAD with immediate arming substituted for the font wait. The suite exited 1 with exactly the three kit-copy cases reporting `FIRST_PAINT_HIDDEN` for the moved item at 1440×900. The old-copy and equal-source-copy cases still passed. The temporary copy was removed. [Planning red](implementation/check-font-shift-case2-1795210770155-2170551.log), [Deliberate break](implementation/check-review-b-break-font-arming-1795212436042-3712460.log)

`akrogon verify` reused green receipt `013b0fdc-fb99-4435-9478-c5623bdc534c` for the identical tree on `bab70d63f1` and HEAD. The retained first-paint log has 30 passing checks, correcting the report's count of 33. The worker MPA, byte-identity and vocabulary logs cover unchanged inputs. Planned runners and configuration still execute their cases. No proof-command correction was needed. [Configured check](implementation/check-cheap-1795212164760-3249346.log)

The kit keeps reduced motion synchronous, invalidates pending arming on teardown, and uses default observer options. The Pitch observer, shared vocabulary, sequential gate execution and lack of verdict reuse follow the leaf's exclusions. The post-build recovery row matches the emitted advice. The motion mount guide still describes the layout bindings correctly, and the kit and guide paths resolve. No AREA files changed. No grant, paid launch or live mutation appears in the plan, report, kept logs or timing records.

## Test-Change trailers

Paths below are relative to `.claude/skills/dev-build-astro/`.

- T1 · `9ff40b2b0c` · `test/hero-first-paint/run.js` adds the criteria 1, 2 and 4 cases without changing prior expectations. The kept red and green logs back the citation.
- T2 · `9ff40b2b0c` · `test/hero-first-paint/motion-observer-pre-leaf.js` is byte-identical to the base kit and supplies the old-copy input.
- T3 · `9ff40b2b0c` · `test/hero-first-paint/site/src/pages/font-shift.astro` supplies criterion 1's real font swap. The trailer overstates the viewport coverage. The criterion and final evidence cover the desktop fold crossing.
- T4 · `9ff40b2b0c` · `test/hero-first-paint/site/public/fonts/merriweather-latin-400-normal.woff2` is byte-identical to the cited distinct-15 site-10 font on the base.
- T5 · `bab70d63f1` · `test/hero-first-paint/site/src/pages/font-shift.astro` adjusts the lead height and snaps the armed opacity under the frozen animation clock. The preceding red run, final green run and B's deliberate break support the cited criterion 1 input fix.
- T6 · `0977bcd96b` · `test/mpa-navigation/src/scripts/motion-observer.js` follows lock D5's byte parity requirement. The direct byte comparison and the MPA drift probe back the citation.
- T7 · `0977bcd96b` · `kit/fixtures/motion-runtime/init-failure.html` follows lock D5 by awaiting async initialization while preserving the rollback expectation. The shared runner observes the result in the green Astro motion log.

## Merge verification — 2026-11-20

Attempt `0510f28e-df67-49ad-9ee6-02fea6f25b62` presented the reviewed head `0977bcd96ba7f169a6514377834a76e9af3b7c81` on rebase target `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. The worktree was clean and the applied head matched the prompt.

Land's merge receipt `e578c21c-6d2d-4dcd-88fe-f260d32d4bfe` recorded `bun run framework:verify` exiting 1. `hooks:selftest` logged the satellite record replay test exceeding its 120-second limit and setup or teardown hook timeouts in the landing-composition and producer-consumer-bindings suites. `test:satellite-network` logged `CHAIN_TEST_FAILED` with `exit null` for four recorded-audit subprocesses. Their durations matched the timeout wrapper's limits. The first-paint, MPA and motion coverage checks passed. [Land log](implementation/check-verify-1795213804940-4121666.log)

No changed path explains these failures. The affected tests exercise unchanged recording replay, audit refusal and hook flows. The merge-base's previous merge receipts include the same satellite review timeout followed by a green retry (`6724397c-1627-4847-9a3d-f8db0a2ae8dd`, then `0becda00-4f99-40f9-abfa-2fcf1a242531`). B launched the single unchanged retry with `akrogon verify --attempt 0510f28e-df67-49ad-9ee6-02fea6f25b62`, run `c625de8f-c63e-48b2-8ac1-26a6a4f7fa8b`.

The retry completed green on the same base and head. `bun run framework:verify` exited 0, including both previously red suites and the leaf's first-paint and motion checks. Disposition `inconsistent`. [Retry log](implementation/check-verify-1795214682372-824891.log)

The first `merged --check` invocation stopped at `mkdtemp` with `ENOENT` because its inherited temporary directory had disappeared. Running the same invocation with a fresh temporary directory returned `ok` for the tested head.

# slow-tests and hook-guard-successor: slot B (read only; one static classifier run, no test runs)

## 1. slow-tests
Counts: classify-heavy.ts over every test root on main, joined to case times in the latest green land log (shared-workflow-trim-area check-verify-1796566562944, core 776.9 s). 90 heavy files of 885. 1,209 heavy cases, 4,058 s of 8,249 case-seconds.
| area (phase) | heavy files | cases | seconds | cases of 20 s or more |
|---|---|---|---|---|
| emdash (check.fix) | 36 | 378 | 2,662 | 44 (2,420 s) |
| satellite-render (plan) | 16 | 184 | 477 | 3 (70 s) |
| satellite-chain (plan) | 4 | 24 | 330 | 4 (208 s) |
| site-build (merged) | 7 | 44 | 327 | 6 (191 s) |
| shared-workflow (merged) | 4 | 36 | 93 | 1 (36 s) |
| deploy (merged) | 5 | 308 | 71 | 0 |
| hook-lane (check.fix) | 4 | 50 | 34 | 0 |
| hook-cli (merged) | 6 | 27 | 30 | 0 |
| kept spines, hook-guard, satellite-plan, other | 8 | 158 | 34 | 0 |
- F1. 58 heavy cases take 20 s or more: 2,924 s, 72% of heavy time. The other 1,151 heavy cases total 1,134 s.
- F2. The classifier misses 17 cases of 20 s or more (731 s) in files it calls light: network-plan 134 s, fixture-weave-recorder-repair 135 s, one-client-link-e2e 119 s, storefront-evidence 111 s.
- Q1 pick (c), a sharper (b): nominate by time, not by classifier. One script lists every case of 20 s or more in the latest green land log: 75 cases, 3,654 s, 44% of all case time, 0.6% of cases. Add (a)'s wall-clock-bound class, exceptions and fast-replacement duty. (a) alone deletes 1,151 fast cases for 1,134 s (deploy: 308 cases, 71 s) and misses F2.
- What the cut breaks. Kept spines: 2 of the 75 (`dev-build-emdash/test/spine.test.ts` 124 s, `client-voice-spine.test.ts` 30 s), exempt. Emdash: 17 of its 44 slow cases match a keep reason in the leaf's case table (K2 7, K4 4, K3 3, K6 2, K1 1; 600 s); the rest sit in files kept whole, including C-protected local-dev-deadline (report.md:157), client-acceptance (:172) and static-parity (:211, crash recovery). P1-P11 rows (design.md:171-185) are hook checks; only P10 and P11 can sit in heavy files.
- Operator's part: the Taken must say slow cases lose the cut-rule 1a keep reasons (regression catcher, crash, race; cut-rule.md:51) and emdash brief C4. Without that line B refuses the deletes and the loop restarts.
- Q2 pick (c): as (a), with two changes. Emdash's 44 cases (66% of slow time) are cut in emdash-trim-area's current check.fix by door note: brief C3 already allows "deleted", and its open F4 is about these same cases. `slow-case-cut` then owns merged areas only, at most 19 cases, with no blocker; hook-lane has none. (b) waits on every open leaf.
- W1. slow-tests.md:8 glosses P1-P11 as login, money, data loss, outside contract. Those four are brief criterion 2's risk areas (emdash brief.md:14), not the P rows. As written, a risk-area only-catcher outside P1-P11 gets no replacement.
- W2. slow-tests.md:8 "nominates by script": the classifier gives one verdict per file (classify-heavy.ts:470-483), not per case.
- W3. slow-tests.md:11 blocks `slow-case-cut` on hook-lane-trim-area, which has no slow case.

## 2. hook-guard-successor
Pick (a). Facts hold: 77 listed files all on main; b8c13cabc9 and c765fb1975 exist and are not on main; `verify-area-collapse` state.yaml:21 names the old leaf. Exclude these 8 whole files (69 stay), so no two leaves edit one file (split.md:17):
- E1. `validate-handoff-fixtures.test.ts`: check and test deleted (split.md:24).
- E2. `context-embed.test.ts`: `context-embed` unreachable, cut (admission.md:19, :25).
- E3. `validate-body-blocks.test.ts`: warn-only, deleted with its test (classes.md:26; member at slots/map-B.md:126).
- E4. `validate-yaml-frontmatter.test.ts` (flag C): split, the fatal schema-load branch stays (classes.md:26).
- E5. `frontmatter-fence-closure.test.ts`: imports `validate-tool-budget`, `skill-naming`, `validation-profile` (:17, :18, :20), all classes 1a.
- E6. `content-path-matching.test.ts`: cases at :159, :169, :179 drive the body-block, batch and section-contract validators.
- E7. `scan-skill-shape.test.ts`: size cases T03-T05, T21, T24, T25 (:128-323) test `checkSize`, a fixed cap (slots/map-B.md:127).
- E8. `rule-pipeline-order.test.ts`: pins `context-embed` in the rule order (:174, :182, :233).
- The cherry-picks touch none of the 8. Hook-guard has 2 heavy files and no slow case, so fork 1 adds nothing here.
- Rejected: (b) judges 8 files twice; (c) is the template that took 30 hours; (d) has no date.
- W4. Fork :6 says a Taken "names" the checks. classes.md:26 gives only counts ("7 warn-only checks and 4 fixed caps"); members are in slots/map-B.md:126-127. The design must cite both.
- W5. Not excluded but reserved: `block-ledger.test.ts:201` expects `selection-writer`, which wrong-stops.md:29 narrows; `browser-path-policy.test.ts` awaits its normal verdict.

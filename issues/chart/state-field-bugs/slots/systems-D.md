# Systems notes, slot D

Counts ran at framework head `ec13eefd10` on 2026-11-17. Not read: LESSONS.md body, closed leaves, earlier CHART.md files, verifier source. Claims about verifier internals come from seed text.

## 1. Stocks

- S1. Checks. 108 `verify-*` and 39 `check-*` scripts, 38,214 lines (`git ls-files '.claude/**/verify-*' '.claude/**/check-*' | grep -v test`). 50 gates in 8 `verification-gates.json` files, all 50 blocking. dev-build-astro alone has 35 `verify-*` scripts and 18 gates.
- S2. Tests. 828 test files, 321,529 lines, against 238,362 lines of non-test code under `.claude`.
- S3. Process text. 104 skills, 557 subroutine files, 267 package.json scripts.
- S4. Lifecycle records. 317 charts, 382 closed leaves, 192 lesson bullets, 913 merge attempts.
- S5. Consumer installs behind head. Seeds cite releases `7427df845` and `cdaafb3ca`. Sites set up before a contract existed are a separate stock inside this one (#677, #684, #646).
- S6. Hand-kept copies of one contract. Not counted. Seed evidence: #642 (role list), #657 (one string in four scripts), #653 (usage in three runbooks), #666, #667, #664, #639.

## 2. Flows

- F1. Commits: 3,493 in 30 days, 1,096 in 7 days. By prefix: test 1,673, fix 835, feat 460. Fixes run at 1.8 per feature.
- F2. Checks: 17 files added, 8 deleted in 30 days. Net +9.
- F3. Merge queue: 573 merged, 320 red. 35% of attempts fail verify.
- F4. Seed inflow: 43 seeds from three sources. 10 name Korvat, 13 name the technical SEO run, 12 are lesson-derived (`grep -l` over `issues/seeds`). Two client runs produced half the batch.
- F5. Drain to consumers: release plus `framework:update`. It moves framework-owned paths only. No migration step exists for consumer project files (#677, #684).

## 3. Reinforcing loops

- L1. Gate growth. A site defect is reported, a leaf adds a blocking check with a narrow source pattern, a correct site with a different shape fails, the operator accepts residue, a seed is filed, a leaf adds an exception. Each turn adds check code and never removes a check. Symptoms: #647 (cites closed #452, #453, #483 as still reproducing), #651 (closed #458 fix missed the `_approved/` path), #642, #654, #655, #660, #662.
- L2. Test weight. Every fix adds tests (F1). The suite gets heavier, so verify moves to 17 parallel lanes, which a 22 GB machine cannot run (#633). Red merges (F3) lead to more test machinery, which is where #665 and #668 to #672 come from. Inference: part of the 35% red rate is load, not defects. #633 cites closed #470 and #495 as possibly the same.
- L3. Contract moves faster than installs. Each new required artifact turns older sites into hard failures with no recovery command (#677, #684). The operator works by hand, the walk stays parked, later phases cannot run (#676, #678).
- L4. Lessons become checks. 12 of 43 seeds ask for a new check on something a lesson noted once, with "Urgency: Not provided". Each one grows S1 and S2 and feeds L1 and L2.

## 4. Balancing loops

- B1. Residue acceptance. Meant to let a human override a wrong gate. It is the working pressure valve, but it does not advance the phase (#680), cannot apply to a halt (#651), and leaves the gate unchanged, so the next site pays again. It corrects the run, not the rule.
- B2. Seed to leaf. It fixes the reported case. The signal is "this case failed", not "this check is wrong by design". #647 and #651 show the same check coming back after a closed fix.
- B3. Verifier self-tests. 30 of 108 verify scripts carry a self-test. They pin current behavior, including wrong behavior: #646 pins the fail-open pass, #633 pins the parallel runner, #657 pins the `document` listener.
- B4. Verify at merge. Slow and noisy (35% red), so it cannot tell a real regression from load.
- B5. Missing loop. Nothing measures a gate's false-fail rate or retires a gate.

## 5. Root mechanisms

- R1. Checks assert source shape or a declared file, not built output. They fail correct builds and pass broken ones. Seeds: #646, #647, #651, #654, #655, #657, #660, #662, #683, #682.
- R2. One fact kept in several places by hand. Seeds: #642, #653, #657, #636, #637, #638, #639, #663, #664, #666, #667, #672.
- R3. No path for state that predates a contract, and no path backward in a walk. Seeds: #677, #684, #676, #678, #680, #661, #646, #675.
- R4. One name carries two meanings, or one field is read for a purpose its writer did not intend. Seeds: #652 (`manifest_path`), #634 (revision hash after rewrite), #631 (peer spend charged twice), #673, #649.
- R5. Suite size against machine size. Seeds: #633, #665, #669, #670, #671.

R1, R2 and R3 explain 30 of 43. Feature gaps outside these: #632, #648, #679, #681.

## 6. Cuts

- C1. Cut source-pattern checks where a dist-level check already proves the claim. Nav closure: read links from the built HTML and delete the nav-spec residency rule and the intent file (#646, #662). Architecture checks 8, 12, 13, 19: delete if the built page or the Astro build already fails on the defect. Harder after: an early gate reports later, at build. Already catches it: `astro build` and the post-build gates.
- C2. Cut the pre-page-gate checks that need pages (#647 checks 16, 18). The same checks run after assembly.
- C3. Cut every hand-kept copy. Import the role list (#642). Generate CLI usage in runbooks from the script, or delete it and point to `--help` (#653). Delete the catalog key-inputs columns instead of adding a checker for them (#667). Harder after: readers open one more file.
- C4. Cut the fail-open branch. A gate with nothing to check reports "not run" as a recorded skip, never a pass (#646). No new code path, one status.
- C5. Do not add the checks asked for in #668, #669, #672. Fix the instance. A lesson line already covers each. Adding them feeds L2.
- C6. One rule for pre-contract state: a gate that needs an artifact a site cannot have names one recovery command (#677, #684, #676). This replaces three special cases.
- C7. Cap verify concurrency by machine memory and delete the test that pins `--parallel` (#633). Harder after: slower verify on small machines.

## 7. Effect on this session

- E1. Regroup by mechanism for three charts and keep the rest. Chart "dist-level gates" takes R1 seeds from astro-build-gates and nav-schema-verifiers. Chart "pre-contract state and walk recovery" takes R3 seeds. Chart "single source" takes R2 seeds from emdash-env-docs and skill-catalog-drift. Seeds are the proof cases.
- E2. Signposts question raised: may a leaf delete a blocking gate or check with no replacement when a later gate already proves the claim? Options: a) yes, deletion is the default fix for R1. b) repair only. Pick a.
- E3. Second question: for lesson-derived seeds, fix the instance only, or add the check? Pick instance only.
- E4. Third question: is a gate's false-fail history evidence for retiring it? This needs a count of residue acceptances per gate, which I did not find recorded.

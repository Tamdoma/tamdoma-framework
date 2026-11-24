# Signposts return: slot B

## Facts measured (issues/verify-runs.jsonl, merge-attempts.jsonl, git)

- F1. Leaf scope never runs the full suite: 1934 leaf runs are all `cheap`, 1494 merge runs are all `verify`. "Never red at leaf scope" (#849, #850) means "never run there".
- F2. Since 11-21, 171 of 184 merge verifies ran with no other merge verify, and 85 were red. Red follows host pressure: 29 of 39 red in the top CPU quartile, 14 of 37 in the lowest.
- F3. akrogon#148 (run temp on tmpfs) landed. Commit 18669087e4 (11-23 10:25Z) restored the 300 s and 15 s limits. Only 3 merge attempts since: 1 red (log gone), 2 merged.
- F4. About 18 closed leaves targeted this already (verify-flakes, suite-regrowth, test-cost and others). Red rate is still 73 of 150. Leaves add tests and nothing removes them.

## M: missed questions

- M1. Is the merge gate the session's constraint? (a, recommended) merge-suite-truth lands first, other charts hand off after. (b) Any order. Steers all 34 seeds.
- M2. Does the suite have a size rule? (a, recommended) `framework:verify` has a time budget, a leaf that adds a test removes or merges one, and nested whole-suite reruns go (`verify-history-free.test.ts` reruns `test:satellite-content`). (b) No rule. Steers every leaf's done-criteria.
- M3. Where does a diff first meet the full suite? (a) Merge only. (b, recommended) The leaf runs the lanes its diff touches. (c) Full verify per leaf. Steers #798, #849, #850, #851. Cost policy.
- M4. A cause removed elsewhere with thin proof (F3)? (a, recommended) Chart the structural part and watch a named count of merge runs. (b) Chart full fixes. (c) Drop. Steers #849, #850.
- M5. Who owns fixes inside akrogon (verify scope, load admission)? (a, recommended) File to akrogon, chart the framework side. (b) Chart both here. Steers M3, #849, #850.
- M6. Hard limit for money and live zones? (a, recommended) No proof buys a domain or changes a live zone, `auto_renew` defaults off, approval shows renewal cost. (b) Renew on. Steers #852, #853, #855. Spend policy.

## S: signposts to change

- S1. Signpost 7 names last session's charts. Order by constraint: merge suite, phase and gate integrity (#836, #859, #801, #802, #858, #854, #848), data loss (#800, #856, #860, #861), website build, spend.
- S2. Signpost 5a: a replay proof runs in its owner's lane and replaces the narrower tests it covers.
- S3. Signpost 2: add the satellite unit. Status comes from input content, never from run time (#860) or bytes another worker can write (#800).
- S4. Signpost 6: state whether live networks get a one-off repair (#855 http, #802 uncommitted files).
- S5. Signpost 4: name #856 as a hard safety guard, so 4a keeps it.

## N: operator-only needs

- N1. Cloudflare token scope for zone settings and DNS, and a named network for the #855 proof.
- N2. Payment-method confirmation and a renewal policy (#852, #853).
- N3. Last session's N3 correction is still pending. It names walk files that #838 and #839 build on.
- N4. Paid budget: 16 of 30 sessions used today, 6 open charts wait on re-records, and design seeds (#840, #841, #846, #857, #863) add more.
- N5. Approval to change akrogon or `issues/config.yaml` `checks` under M3b or M5b.

## D: drop or delivered

- D1. #798 is delivered by commit 83bee6e921. Not measured: four remaining `.rejects` in `deploy-core.test.ts`.
- D2. #849, #850: reported cause addressed (F3). Watch, no new limit change. Low confidence: 3 runs.
- D3. Not delivered: #836 (`path-security.ts:55` unchanged), #851 (test still passes `env: {}`).

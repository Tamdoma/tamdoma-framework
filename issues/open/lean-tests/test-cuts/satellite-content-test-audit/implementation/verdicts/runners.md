# Runner verdicts (A6, D12) — satellite-content-test-audit

Recorded by F1 at 971aa84d97. Codes as for case verdicts. Survivors stay exactly as written (wiring 2a).

## runners: package.json

- verdict: test:satellite-content | code: KEEP | reason: the line is the only runner of the 38-file content test folder (839 kept cases across vn1, vn2, ua-uh, ui) and also runs three `_shared/libraries` test files outside this leaf (ranked-window, provider-ranking, network-text), so it guards those outside files too; no whole content test file was deleted, so every scanned path still exists (plan N3)
- verdict: test:drip-cadence | code: KEEP | reason: the bun test half runs the two kept cadence files (proposal-boundary 27, recorded-cadence-chain 1 kept, ui.md); per the ui.md runner note the custom runners only partly overlap those cases, and `run-fixture.ts` alone proves the crash-rerun recovery (6 `crash` asserts, 0 in either kept test file); no plant shows a kept case catches every runner assert, so cutting the runners is unproven (D6: deletion unproven stays)

Cut-rule evidence (D4/D12), whole-repo `git grep` at HEAD excluding issues/: no tracked test names `test:satellite-content` or `test:drip-cadence` (only package.json lines 144, 145, 200, 201); no `meta.json`, `evidence.json` or `PROVENANCE.md` names `run-fixture.ts` or `run-real-inputs.ts`; the only reference to either runner is package.json line 145. No line is cut, so package.json is unchanged and both runner files stay.

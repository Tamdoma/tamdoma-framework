# Review B: identity-text-truth

Date: 2026-12-03
Phase: check.review
Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`
Reviewed head: `3989c1c5725d0b6825b1c2554e3ea2588f0d7afd`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading the peer's review. No branch edits or commits made.

## Criteria and scope

- **C1:** Read all 80 per-id/per-field verdicts and reasons against the final pool and base diff. Every required cell is recorded, references resolve, and changed/kept labels agree with the diff. The rewritten methods describe treatment of cited sources without promising a source class or displayed record. Retained pricing, agreement terms, upkeep and quality language describes subject matter or reading posture. In particular, ed-06's topic describes cost components without naming a price range, fee schedule or displayed breakdown artifact. I accept the recorded choices, including the explained borderline calls. This is a semantic review, with no text-match or similarity gate.
- **C2:** Purpose states the complete rule once in the existing pool-description paragraph. Read the full skill and unchanged quickref, plus the home/about page-kind contracts and the page-brief copying path. The rule matches the new pool behavior and existing consumer contract. No other documentation change is needed. No AREA.md changed.
- **C3:** Only the four text fields change in the pool. All 20 ids, their order, record count and schema version remain unchanged. The selection implementation is unchanged: identity seed inputs contain no pool text, eligible records sort by id, and hashing selects by seed and length. Therefore unchanged seeds and blacklists select unchanged ids. Existing shape, content-ban, opening, distinctness and selection-pin assertions remain intact.

The deployed-snapshot limitation and recorded fixture exclusions are preserved as the brief and design require. No schema, consumer, runner configuration, lockfile or test selection changed.

## Test-Change trailers

Commit `3989c1c5725d0b6825b1c2554e3ea2588f0d7afd` has one trailer:

> Test-Change: .claude/skills/arch-define-entity/test/select-identity.test.ts validPersona fixture literals updated verbatim to ed-03's rewritten topic_focus and research_method; source: design.md leaf-architecture line requiring fixture copies at select-identity.test.ts:74-75 track the pool rewrite; no existing expectation changed.

Accepted. This is the sole changed test path under `src/test-files.ts`'s rule. The cited design explicitly requires these two fixture updates, and both equal the final ed-03 values. No assertion, case, skip or filter changed. No proof-command correction occurred.

## Verification evidence

Reused the implementation's completed evidence and read its logs through `akrogon log`. No missing evidence, code change or specific concern warranted another run.

- Planned `akrogon run-check --name c3-proof -- bun run test:entity-identity`: `check c3-proof: 0`, `implementation/check-c3-proof-1796300930807-2307704.log`. All 52 tests across six files passed, including the real generator/planner/prep integration and all criterion-3 pins. The final pool edit was at 12:28:18 UTC, fixture edit at 12:28:45 UTC, and this run started at 12:28:50 UTC. The clean reviewed commit contains those edits. No later change to the test, pool, helpers or runner invalidates the run.
- `akrogon verify` on the reviewed committed head: setup and cheap completed successfully. Logs: `implementation/check-setup-1796300989772-2309955.log` and `implementation/check-cheap-1796301010231-2309955.log`. The cheap log identifies the exact base and head and contains completion for all configured stages. Verify run record `047f0d1e-0d72-4571-b7ae-6b5f5880650b` identifies this leaf, the reviewed SHA and leaf scope; its saved status is `0`.
- No planned check was skipped, filtered or disabled. No covered, live or paid operation was launched in this review, and no paid session appears in the supplied proof.

No lessons were removed or added. No reusable Nit remains.

## check.repair — 2026-12-03, red merge exit

Entry: `merge-exit=red`, run `6d6a0ed9-88e3-44a3-95b7-4716adb51116`, top `3989c1c5725d0b6825b1c2554e3ea2588f0d7afd`. The run record names base `a565da8da13ad2248cb2fedc4c9f981f94279c8b` and command `bun run framework:verify`. State supplies no `refusal` or `base_verdict`. Both initial reviews have no Fixes or operator actions.

### F1 — stale planner persona hashes, repaired by B

Real source: the planner's fresh draws consume the rewritten identity pool. The unchanged `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline` compares their persona artifacts with hashes recorded before this leaf. Consequence: merge verification fails despite the required text rewrite. This is a stale expectation, contradicted by brief criterion 1 and design's new-draw behavior, not a product defect. B changes no product code and owns this expectation correction under the repair split.

The original merge log `implementation/check-verify-1796302034985-2346349.log` reports 308 planner tests passing and this one failing. The merge runner's narrow retry in `implementation/check-verify-1796302036370-2346349.log` reproduces the same mismatch. Old site-1 hash: `3f2c43053dba072f3aff00c5d815ee61df2ca0357de562b934db926c2160561c`; actual: `d0d2f7e7b1abe1c2b9d2292eb8b226fe09c037bcb6aa7129211dc13d8d3c26a0`.

Used the existing test's real staging and planner, temporarily adding an output capture without changing assertions. `implementation/plumbing-baseline-capture.json` preserves the complete hash map and the four differing persona contents, with old and new hashes. The instrumentation was removed before acceptance runs. Exactly four persona hashes differ, with the same file set. `check repair-hash-cause: 0`, `implementation/check-repair-hash-cause-1796302138148-2837555.log`, proves substituting only base identity text into each captured persona reproduces its exact old hash. All other fields, ids, draws and artifacts therefore retain their prior expectations. Recorded snapshot fixtures remain untouched.

Correction commit: `563656203535d191cc6be1de5fcbcb320706c4ba`, changing only four hashes and their capture note in `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`. Its `Test-Change:` trailer cites brief criterion 1 and the real capture. No assertion, case, filter or accepted shape was widened.

Evidence, read back with `akrogon log`:

- Before: `check repair-baseline-before-path: 1`, `implementation/check-repair-baseline-before-path-1796302108641-2835546.log`. Same site-1 mismatch on rejected head, with capture-only instrumentation. The first attempted command omitted Bun's required `./` path prefix and selected no tests (`check-repair-baseline-before-1796302102888-2834403.log`); it proves nothing and was corrected before this run.
- After correction: `check repair-baseline-green: 0`, `implementation/check-repair-baseline-green-1796302138897-2837629.log`, with the original test restored.
- Deliberate break: appended `Broken.` to ed-17's `site_reason`, without changing the corrected fixture or assertions. `check repair-baseline-break: 1`, `implementation/check-repair-baseline-break-1796302149867-2838149.log`, rejects site-1's changed persona (`11b1ad1f09d6780e1287dd5c35143e9a4050eff586157e9dacd41bbc2d3fad14`). Reverted the break immediately.
- Final unchanged test file: `akrogon run-check --name repair-planner-green -- bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`. `check repair-planner-green: 0`, `implementation/check-repair-planner-green-1796302162124-2838404.log`, all 22 tests passing, no filter.
- Planned criterion-3 command repeated after restoring the pool: `akrogon run-check --name repair-c3-green -- bun run test:entity-identity`. `check repair-c3-green: 0`, `implementation/check-repair-c3-green-1796302160195-2838405.log`, 52 tests passing. Criteria 1 and 2 retain the initial semantic review because their final inputs are unchanged.
- `akrogon verify` on committed repaired head `563656203535d191cc6be1de5fcbcb320706c4ba`: green, run `7bb14c69-b4d2-4bee-b4b7-47982c09cd4a`. `verify setup: 0`, `implementation/check-setup-1796302180042-2839981.log`; `verify cheap: 0`, `implementation/check-cheap-1796302200233-2839981.log`. Only leaf checks ran here; the command owns the next full merge verification.

### Other merge failure

`capture refuses a module worker that registers only with its options` timed out inside the original browser test runner, then passed the merge runner's narrow retry (1 pass, 0 fail) in `implementation/check-verify-1796302036370-2346349.log`. The leaf touches no capture/browser implementation or inputs to that scenario. No main-code trace establishes a persistent defect. Judgment: inconsistent, not a leaf Fix or uncovered main red. No branch change made for it.

No paid/live operation launched. No open operator action, handed-to-A item or reusable Nit held by B. Temporary instrumentation and the deliberate product break are removed. Final branch is clean. Disposition: repaired and ready to return to merge.

# Slot B review

Date 2026-11-19. Phase `check.review`. Verdict **fix**.

- Base `327272b9269a8793f4256ffe6218dc5b0a26da73`
- Reviewed head `9658d20b99bc9cc30bfadc34c90b53e594bad73e`

## Fixes

- **F1. The connector's required reply conflicts with the new pause reply.** The skill executes provisioning inline under `SKILL.md:71-73`, and `SKILL.md:135-142` tells that same worker to return only `DONE` and `Log:`. A worker dispatched on a fresh project reaches Step 2 and reads both that requirement and `provision.md:69,129-143`, which require the reply to start with `HALT: LENS_PROJECT_ID_PASTE_REQUIRED`. Following the parent format drops the halt signal because `.claude/hooks/infrastructure/halt-signal.ts:11-15` recognizes only a line starting with `HALT:`. The other two planned pauses face the same conflict. Scope the parent's existing `DONE` format to completed runs and direct provision pauses to their typed reply. This is the reply contract in criterion 2 and the design's binding pause shape.
- **F2. Return omits the pause log's named residue.** `provision.md:138-143` specifies a PARTIAL log and a HALT reply but leaves out `coverage.residue` and the unrun steps. On the Step 4 scenario named in criterion 2, the Return contract alone gives no instruction to list Steps 5–8 in the log. The same criterion explicitly requires that shape in Return, as well as in the individual steps and Final Step. Final Step at line 127 includes the residue but only says to name the code. State there that the reply starts with `HALT:` and state the named residue in Return or explicitly point to the Final Step's pause log contract. Plan D5 skipped the Return residue requirement. The frozen test at `test/provision-pause.test.ts:79-91` is green on this head because its Return case checks the reply blocks and `PARTIAL`, with no assertion for the residue field or a reference to its definition. Use the existing runner to demonstrate that the literal log contract still applies at Return.
- **F3. The new DNS halt rows give a retry that can repeat the CNAME pause indefinitely.** An operator follows `SKILL.md:106` by saving the CNAME for a new external mockup hostname and re-invoking provision. Step 3 reads and re-PUTs the same hostname (`integrations/lens/commands/ensure-mockup-host.ts:21-24,45-69`). The Lens API serves saved state on GET and same-host PUT (`lens@1e2170169`, `workers/api/src/handlers/partnerMockupHostname.ts:284-322,876-884`), and refresh is the operation that rechecks and promotes it (`:711-755`). DNS changes alone therefore leave a pending response, so `provision.md:79-94` ends the rerun at Step 4 before issuing Step 5. The same restart can send a Step 5 propagation retry (`SKILL.md:107`) back to Step 4. The pre-existing Step 4 wording is the source of the error now exposed in both new operator-action rows. State how an operator-confirmed retry reaches Step 5 within the existing provision route. This is the usable next operator action requested by the brief and plan D1/D3.

## Verification

- Read the kept P1 and P2 logs for the reported commands on the reviewed head. `check c-pause: 0 implementation/check-c-pause-1795105699713-920613.log` has 7 passing cases. `check c-lens: 0 implementation/check-c-lens-1795105704823-920821.log` has 65/65 fixtures and 56 passing tests, including `halt-code-inventory` and both missing-review-evidence fixtures. The script still runs the full connector test directory. The frozen test blob matches the plan test commit. No planned runner, lockfile, test or helper was filtered or changed after these proofs.
- Read the planned red logs. The base has seven failures. The Step 5 doctor-code reuse, missing DONE block, missing CNAME row and shortened Step 4 residue each fail their planned case. The missing row also fails the inventory fixture.
- The leaf's `akrogon verify` receipt in `issues/verify-runs.jsonl`, run `085aa7f1-f63e-4b44-b30d-7eebfcfa5a94`, matches head and tree `df04aec99f6ecf6509681dcb0132fab60b03265b`. Setup and configured `cheap` exited 0. `git diff --check` passed. Existing green evidence was reused.
- All three D1 codes have matching library and table entries. Step 5 uses a dedicated propagation code and doctor keeps its HTTPS-probe code. The changed documentation and its index, shared log contract and halt matcher references resolve. The diff has no AREA changes. The hook reorder and live worker adherence remain outside this proof.
- Readiness has no grants. All 12 local check starts and ends match 12 kept logs. No live or paid proof was launched.

## Test-Change trailers

None in `327272b9269a8793f4256ffe6218dc5b0a26da73..9658d20b99bc9cc30bfadc34c90b53e594bad73e`. The only path matched by `src/test-files.ts` is the new `provision-pause.test.ts`, added in `8d93ca658`. No existing test changed.

## check.repair 2026-11-19

The two initial reviews together had three fixes. Slot A's N1 is covered by F1. Repaired head `28eda9411abdcd8cd224272039931788eab0daf5`.

- **F1** repaired in `77e4c0f41`. Before, the parent handoff said “Return only” above the `DONE` block. It now says “For a completed run, return only” and points planned provision pauses to the subroutine's Return section. That section starts the pause reply with its `HALT:` line and keeps the completed reply.
- **F2** documentation repaired in `c8bbb53ac`. Before, Final Step said to name the halt code, and Return named only `result: PARTIAL` and the halt reply. Both now require `result: PARTIAL`, `coverage: { residue: [...] }` naming each unrun step, and the reply starting with `HALT: <CODE>`. The proof update remains listed below.
- **F3** repaired in `28eda9411`. Before, any pending hostname went back to the CNAME pause on re-invocation. Both DNS halt rows now ask the operator to confirm the saved CNAME for the same hostname when re-invoking. Step 4 directs a pending response with that confirmation to the existing refresh command. A fresh pending response without confirmation still takes the CNAME pause. A confirmed retry with `promoted: false` takes the propagation pause. This follows the Lens source trace above and was verified against the shipped instructions. Live worker behavior remains unverified under the design's limit.

Kept runs on the repaired head, read with `akrogon log`:

- `check repair-setup: 0 implementation/check-repair-setup-1795106051977-1037862.log`. Frozen setup succeeded under the install lock.
- `check c-pause: 0 implementation/check-c-pause-1795106058848-1038273.log`. Planned P1 passed 7 tests.
- `check c-lens: 0 implementation/check-c-lens-1795106063048-1038275.log`. Planned P2 passed 65 fixture cases and 56 tests, including the halt-code inventory and the missing-review-evidence cases.

The repair diff passes `git diff --check`. Its only tracked changes are the two documentation files. The planned test blob is still `331e7965dfd64c5fa184b5e8f2f65842c1510918`.

### Handed to A

- **F2, criterion 2 proof.** Extend the existing Return case in `provision-pause.test.ts` to catch missing literal `coverage.residue` in the Return pause log contract. Use the existing Bun runner (P1) to show the case fails with the Return residue requirement removed and passes with it restored, then rerun P2. The planned test expectation is A's repair responsibility. Criterion 2 in `brief.md:14` is the source for the test change.

## check.review re-check 2026-11-19

Verdict **ready**. Base `327272b9269a8793f4256ffe6218dc5b0a26da73`. Reviewed head `d3fccb8acd53d9a02a170c7521b03fc5c7ee8b58`.

- `git range-diff 327272b92..9658d20b9 327272b92..d3fccb8ac` shows the original two commits unchanged, the three B documentation fixes, and A's test commit. F1 and F3 remain repaired, and the F2 documentation still requires named residue in Return. A's commit adds one scoped assertion on that section's literal log shape and changes no documented behavior or prior expectations. No blocking findings or reusable nits remain.
- Criterion 2's new assertion caught the deliberate removal of Return residue while the other six tests passed. Read `check fix-red-return-residue: 1 implementation/check-fix-red-return-residue-1795106112868-1050483.log`.
- Both planned commands ran after the test commit. `check c-pause: 0 implementation/check-c-pause-1795106117695-1051904.log` shows 7 passes. `check c-lens: 0 implementation/check-c-lens-1795106121990-1052004.log` shows 65/65 fixtures, including `halt-code-inventory` and the missing-review-evidence fixtures, and 56 passing tests. No test, fixture, dependency or runner configuration changed after those runs.
- Leaf verify receipt `b5a933ca-1d35-4fcc-af9d-7ae011ff5a51` matches the reviewed head and tree `3f8b24b1f3a9e9691395a4b2a5128cf0243ffac4`. Setup and `cheap` exited 0. `git diff --check` passed. The kept results cover this head.
- All 21 check starts and ends match the 21 kept logs. Live provisioning remains unverified per the design.

### Test-Change trailer

`d3fccb8ac` carries the sole trailer in the repair range: `.claude/skills/dev-lens-connector/test/provision-pause.test.ts added one assertion to the Return case requiring \`coverage: { residue: [...] }\`; no existing expectation changed. Source: brief.md criterion 2 (Return states the pause shape with residue), review-B F2 handed to A.` The path matches the test-file rule and brief criterion 2 directly requires the literal residue shape the test now checks.

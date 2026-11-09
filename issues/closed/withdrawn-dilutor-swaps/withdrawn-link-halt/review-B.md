# Review B: withdrawn-link-halt

Date: 2026-11-08. Phase: check.review, initial blind review.

Base: `654ed8b6a2d920d8d03204aa5ca57e1d715e2786`.
Reviewed head: `5b1bfc3c78742cd0fd3a9a97ac3bf21495b5744e`.
Verdict: **fix**.

## F1 — Fix: suppressed swaps still enter unrelated page repair briefs

Source: the existing content-repair dispatch for a page with both an unrelated finding (for example `unknown_proper_noun`) and a pending refresh whose selected replacement has since been withdrawn. This combines the real repair lane with the withdrawn-selection state expressly covered by brief criterion 4.

`updateFindings` now suppresses the withdrawn replacement at `verify-network.ts:1144`, but `repairBrief` at `verify-network.ts:2680` independently resolves the same choice and projects it into `update.ideas` as an applied swap. It does not apply the withdrawal rule. The applied-outcome branch immediately above also retains withdrawn replacements. `assemble-page.ts:246` turns those entries into swap contexts, and its assembly path at lines 465 and 523 requires removal of the original URL and insertion of the selected replacement. The repair worker therefore cannot finish the unrelated correction without performing the suppressed swap to a withdrawn URL.

Consequence today: an emitted unrelated page repair still requires a forbidden replacement, despite having no `dilutor_swap_pending` item. This violates criterion 4's requirement that unrelated actionable repairs remain available and the design's suppression of repairs that cannot act. The present T5 puts the unrelated noun on page-05, outside every swap group, so it misses this interaction.

Reproduction on the reviewed head used the existing fixture helpers and real `runVerify` entry point, then read the emitted repair brief with assembly's actual `swapContexts` consumer:

1. Configure site-1 open and site-2 deployed. Give page-01 a body link to W and an unknown proper noun.
2. Record both W and SWAP_W in `withdrawn_dilutors`. Give page-01 a pending grouped refresh W → SWAP_W with a valid, current choice file.
3. Verify exits 0 and emits the noun repair without any swap item, as intended.
4. The emitted noun repair brief nevertheless produces `{ replaceUrl: W, dilutorUrl: SWAP_W, ... }` in `swapContexts`. The assertion that this unrelated repair has no suppressed swap fails.

Evidence, read back with `akrogon log`:

`check b-mixed-page-proof-arg: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-mixed-page-proof-arg-1794148654422-2154262.log`

The log records the emitted swap context and the failing test `review B: suppressed withdrawn swap must not enter an unrelated page repair` (1 fail, 4 assertions). The temporary test copy and fixture directories were removed in cleanup. No tracked file changed. An earlier stdin-based invocation (`b-mixed-page-proof`) executed no proof and supplies no evidence.

Repair: apply the same withdrawal eligibility when building page repair briefs, including pending-choice projection and already-applied entries. Preserve the unrelated repair. Add a regression at the existing verify/assembly boundary showing this same-page case red before and green after the repair. No new machinery or live action is needed.

Source trace:

`check b-flow: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-flow-1794148522280-2080311.log`

`check b-swap-enforcement: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-swap-enforcement-1794148588692-2117514.log`

## Verification and scope

Read brief, design, plan, implementation report, reference index, runbook, verify phase, repair-links and dilutor-choice contracts. Reviewed all three changed files and followed resolution, repair-brief and assembly consumers. No AREA.md changed. No lesson removal is present. The runbook's halt and remedy match the implementation, but its assertion that non-actionable swaps emit nothing also requires F1's repair.

Body scanning uses exact parsed targets outside the generation-hash gate. Coverage is per emitted site/page/URL repair, rejected ideas add none, and peers are read without joining the writable set. Halt ordering follows the overlap halt and waits for other repair buckets. Existing tests cover peer isolation, deployed remedies, rejected ideas, tainted candidates, sibling pages and logged uncovered rows. No additional blocking finding or Nit.

Read back the implementation's kept proof logs rather than repeating unchanged checks:

- `check withdrawn-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-withdrawn-tests-1794148381373-1985081.log` — all 6 new cases passed.
- `check verify-network-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-verify-network-suite-1794148385349-1986562.log` — 150 pass, 0 fail, including the existing clean-network case.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-cheap-1794148405963-1989520.log` — configured check passed. Completed leaf verify receipt `bcd27539-05cf-4f07-b2f8-f37fd2b840bf` matches the reviewed head and tree `34dede119dbedb71ba07b5003358e4fd8f63650f`, setup 0, cheap 0.

The unfiltered planned suite ran after the test commit and includes every planned case. No test, helper, runner configuration or assertion was changed after that proof. The implementation's narrower `-t withdrawn` run also executes all six new cases. No planned cases were skipped by a runner change. The recorded deliberate-break log `check-t6-sibling-violating-red2-1794148274635-1924437.log` was read and fails at the sibling coverage assertion as reported. No proof-command correction is material to the unfiltered suite proof.

No covered live or paid operation occurred. `grants` and `retained` are empty. The diagnostic proof used the configured locked install first, with no dependency changes. No operator action is open.

## Test-Change trailers

Target range: `654ed8b6a2d920d8d03204aa5ca57e1d715e2786..5b1bfc3c78742cd0fd3a9a97ac3bf21495b5744e`.

Commit `e4de11491b2b0b4ae31aa8fd9138ac5dcc66487a`:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — new describe proves brief criteria 1-5 for verify-network's withdrawn_dilutors scan
```

Accepted against the brief and installed `src/test-files.ts`: this existing test path matches the path rule, and the commit only adds cases and fixture helpers. No existing expectation was changed or deleted. The implementation commit changes no test file.

## 2026-11-08 check.repair — F1

Starting head: `5b1bfc3c78742cd0fd3a9a97ac3bf21495b5744e`. Repaired head: `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`.

Read both initial reviews. A has no Fix. B's F1 is repaired without changing a locked decision, test expectation or proof command. No operator action or handoff to A remains. A's informational Nit has no demonstrated current source and does not change this repair's scope. B holds no reusable Nit.

Commits:

- `bc3bb8894522c0566e215ca6e949715c070c2355` adds the F1 reproduction test, committed before product changes. Its `Test-Change` trailer cites the existing content-repair lane and F1. The test exercises real verify output and real assembly for pending and applied withdrawn replacements on pages that also need noun repairs.
- `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a` excludes withdrawn replacements from both page-brief paths. Normal repairs remain usable without performing the suppressed swap. No other code changed.

Appended one implementation-note line to plan.md because brief criterion 4 and the design require suppression through the repair consumer, which the initial plan omitted. The initial implementation filtered finding emission but left the independent repair-brief projection unchanged. Search of every `resolveDilutorEntry` and `dilutor_url` use in verify-network found the two brief paths now covered; the resolution writer remains unchanged under D8. This is F1's first repair, not a repeated repair round.

Final regression evidence, read with `akrogon log`:

`check b-f1-proof-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-f1-proof-red-1794149017966-2378348.log`

On the original product code, assembly rejects the unrelated noun correction with `dilutor_swap_pending` and `dilutor_swap_count_mismatch` for the withdrawn replacement.

`check b-f1-proof-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-b-f1-proof-green-1794149031062-2386350.log`

Same test and assertion after the repair: 1 pass, 10 assertions. Both pages assemble successfully, retain their original W link and gain no withdrawn replacement. Earlier iterations exposed incomplete fixture inputs (the saved planned dilutor, footer-site client-link absence and client URL); those inputs were corrected before the final red/green pair. No expected result changed. Those earlier runs are not final proof.

The planned proof B did not write also passes after the repair:

`check verify-network-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-verify-network-suite-1794149042151-2391674.log`

The exact planned unfiltered command `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` reports 151 pass, 0 fail. This reruns all six original criterion proofs because verify-network and its test inputs changed. No live or paid proof is needed. Every dependency-using proof followed the configured locked install. Temporary fixture roots use the existing afterEach cleanup. The tracked worktree is clean and `git diff --check` passes.

Final gate: `akrogon verify` reports `verify leaf 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a: green`. Receipt `ee03e9fd-5e7d-4a57-9732-b015ff0e2ff0` matches this head and tree `4f463c846e7bb1de14bdd93641605e3e6b0f5ff0`, with setup 0 and cheap 0.

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-cheap-1794149084452-2406503.log`

F1 is resolved. Final repair verdict: **ready**. No Fix, operator action or item handed to A remains. Request merge.

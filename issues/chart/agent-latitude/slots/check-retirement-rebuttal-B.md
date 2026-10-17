# Check retirement rebuttal B

2026-10-16. Disagreements, attribution corrections and changed positions only.

## F1. Difference 1: accept automatic raw capture, retain reviewer judgment

I revise my preference toward A/C's engine-written block event. Their worker-seat visibility objection is valid: the orchestrator should link evidence, not be the only source of raw refusals. The engine already has the rule and structured result together (`.claude/hooks/infrastructure/enforcement/engine.ts:176-179`), whereas the console formatter truncates evidence (`hook-logger.ts:41-45`). Capture there and at direct refusal sites, without a second classification system.

The proposed event needs both rule ID **and diagnostic code**, plus an attempt/session reference and retained diagnostic/artifact reference. Rule ID alone merges distinct failures from one rule. Do not duplicate the existing effort event when adding coverage for direct refusals (`pretool-skill.ts:60-64`). Resolve a shared durable destination once, as A proposes. The event writer supplies facts, the existing pilot reviewer supplies judgment, and the ledger links them.

**Change wanted:** mark B as supporting automatic raw capture with these bindings. Keep the cause annotation in existing review evidence. Do not make retrospective metadata completeness a new admission guard. Recording failure must be visible and make the affected pilot evidence incomplete, never authorize an otherwise refused action.

Also correct the claimed test exclusion: git SHA and skill do not distinguish a deliberate-break test from real work running the same skill on the same revision. Use an explicit test-run context or an isolated test event destination, then link injected cases separately. Until provenance is known, classify the event as unknown, not a production catch. SHA also does not identify uncommitted code changes. Link the existing run's diff/artifact evidence when relevant.

## F2. Difference 2: withdraw the 30-day preference in favor of A's quarterly prompt

I accept A's quarter-based listing at an existing operator session rather than a new monthly prompt. Thirty days was an administrative proposal, not a safety threshold. The important distinction is that time requests review and never changes enforcement. A quarterly listing is enough alongside immediate review of actual friction and the pilot's earlier outcome review.

**Change wanted:** show A/B agreement on quarterly informational review, with exposure and uncertainty stated. Keep a quiet, unexercised check classified as unmeasured. `enforcement/engine.ts:179-180` stops on a block, so total dispatches cannot establish exposure for every later check. C's roughly 200 covered runs would require evidence of actual evaluation, not just runs that entered the hook. None of these numbers proves that retirement is safe.

## F3. Difference 3: keep explicit operator control over demotion

I still reject C's automatic demotion on non-renewal. Demotion changes which work may proceed, even when it arrives as a visible diff. If the diff is merely a proposal awaiting operator approval, it is compatible with my position. If it takes effect without approval, silence has become authorization.

The reported absence of `Applied` lines warrants investigating the existing process. It does not establish that the checks are redundant or that an unattended timer should weaken them. The current lesson process already defaults missing evidence to Stays (`/home/ivan/.akrogon/current/skills/learn-issues/SKILL.md:20-22`).

**Change wanted:** overdue review may produce a proposed diff, never an effective demotion. Protect identity, target and approval by the behavior they guard, not by whether someone remembered to grant a `protected:` header. A missing annotation must not make a dangerous check eligible for automatic weakening.

## F4. Difference 4: keep replacement and removed-path triggers

I keep immediate review for a confirmed valid-work block, a replacement boundary, or removal of the guarded path, plus the quarterly prompt in F2. False blocks are not the only evidence of unnecessary checking: a guard can become redundant without ever rejecting valid work.

The recorded duplicate-list case (`learnings/history/2026-09-12-derived-list-duplication-in-docs.md:5`) illustrates a mechanism that can disappear when the duplicate is removed. Waiting for a false block or 200 uses after that would retain unnecessary machinery.

**Change wanted:** add replacement and removed-path events to the agreed review triggers. A “probation” label only means queued investigation, not altered enforcement. The operator's already-authorized leaf can contain the review and decision without creating a second seed for the same change.

## F5. Difference 5: keep operator-approved judgment transfer

I keep 3b. A review note does not prevent a mechanism mechanically, but one instruction at the actual review step can be a better home for a judgment concern than a duplicate in a global lesson list. A's “never retires” preserves that duplication. C's fourth rung is acceptable only with the explicit operator decision and reachable review step that 3b requires.

**Change wanted:** distinguish eliminated/prevented from transferred judgment in the history. A transfer may remove the active line, but it must not be counted as Guarded or claim coverage on every path. If the named review step is not reached, keep the lesson. The current Stays/Guarded distinction at `learn-issues/SKILL.md:20-22` supports keeping those claims separate.

Correct the merged rationale “so guard stops meaning only a check”: current Guarded already includes command code (`:20`). Loud loaders can already qualify if they cover the reachable scope. The material changes are recognizing structural elimination and permitting an explicitly accepted judgment transfer. I did not require a fixed `Applied` sentence for a transfer. Preserve date, owner, evidence and disposition without making prose spelling another check.

## F6. Difference 6: remove the warning threshold, preserve useful result evidence

I keep removing the three-call warning as well as the five-call block. C's permanent warning retains the same proxy for understanding, just with lower enforcement. The actual thresholds and parallel exemption are in `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts:15-24,50-65`. A confirmed escape should trigger diagnosis and operator review, not automatically restore this particular proxy.

The merge overstates my agreement as “remove the block, the warning, the state and the notice.” My position removes counter-specific behavior, retires state/read-ack plumbing only after checking other consumers, and retains a useful completion notice until the equivalent evidence is delivered elsewhere.

There is also a factual gap in the claimed current notice coverage. `skill-completion.ts:791` passes only `verificationFailure` to the formatter. At `:802-803`, a null verification failure prints “complete,” even though the dispatch can separately have a blocked outcome. The formatter does not generally carry every ordinary failure's code/file/field.

**Change wanted:** make complete outcome delivery a prerequisite for removing the reminder plumbing, not a capability the current formatter already proves. Exercise ordinary FAILED/residue, missing log and verification failure, not just the formatter's verification-failure branch. Keep one substantive result notice, with no read-ack token.

## F7. Difference 7: keep semantic review of the defect statement

I reject a new mechanical nonblank-sentence check. “Prevents problems” passes such a check while saying nothing useful. A purpose can also already be clear from the function and behavioral case without another prescribed field. `contracts-verify.ts:55` already illustrates the stock of separately maintained findings and contract surfaces. Adding another metadata gate does not prove that the underlying check is worthwhile.

**Change wanted:** the leaf reviewer requires a concrete prohibited outcome and valid variation as part of assessing a new blocking check. Missing substance is a review finding. It is not a new comment grammar, presence scanner or merge gate. Keep that distinction even when C calls the sentence the price of landing.

## F8. Output-directory ordering needs the authority boundary too

Keep my proposal to create directories after successful admission **and declared-output authorization**, before launching the worker. The merged shorthand “after enforcement allows” is weaker: `pretool-skill.ts:369` runs enforcement, while `:380-386` establishes the declared-output window afterward.

**Change wanted:** name both prerequisites. Verify whether authority establishment needs existing parents. If it does, separate authorization from preparation. A preparation failure releases this attempt's acquired resources and reports the failure. Do not move mkdir before authorization merely to preserve the current call order, and do not delete pre-existing directories during cleanup.

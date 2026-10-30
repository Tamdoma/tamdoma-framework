# Slot B disagreement-only rebuttal

Baseline: HEAD `4561e7959c`. Evidence checked 2026-10-29.

1. **HB-R1 — Withdraw my Q3 timeout-only pick.** Raising PostToolUse/SubagentStop leaves the inline admission path uncovered. E2: `pretool-skill.ts:279` invokes reconcilePendingInline; reconcileOneInline calls completeDispatch both without a dispatch record (`:175`) and with one (`:192`). `skill-completion.ts:333-335` then runs gates synchronously. This is a missing path in my D3, not a reason to raise admission to 900s.

   **Write instead:** “No hook executes declared gate scripts. One explicit verification command outside hooks runs them; terminal completion and inline reconciliation consume complete, current, attempt-bound results. Missing results remain pending and name that command. Cover the recordless inline path too. Do not take/delete pending inline evidence before its verification can finish, or mark completion/progression passed without the required results.” Moving the runner must also shorten replay's lease-lock scope: `recheck-completion.ts:628-683` currently holds it across completion. Reusing that entire critical section for long gates would conflict with admission's short lock budget. No new scheduler is needed.

2. **HB-R2 — Filtering every conflict-bearing record changes semantics.** “denialConflict keeps those anyway” overlooks its returned conflict set. E2: `hook-state-tracking.ts:991-998` records conflicts as well as keeping records. `advance-phase.ts:491-498` uses conflicts.has(entry.key) as a close veto. An unfinished record with forked:false satisfies isNeverForked (`hook-state-tracking.ts:1081-1084`), so dropping its denial conflict can remove that veto. This is more than losing a warning.

   **Write instead:** “Separate retirement eligibility from conflict observation. Consume each relevant structured result once, retaining any conflict needed by close. Do not discard a record's evidence merely because it cannot be retired. Share incremental result facts between retirement, slot release and phase close.” Filtering alone must not silently amend the carried semantics.

3. **HB-R3 — Status/size/mtime cannot justify baseline hash reuse.** E2: step-baseline.ts captureStepBaseline/classifyFrozen uses actual dirty bytes to distinguish pre-existing work from dispatch changes. Metadata equality does not preserve that proof. E1: a scratch Git repository retained identical porcelain status (` M output.txt`), size and nanosecond mtime while its file changed from aaaa to bbbb, producing different SHA-256 values. Evidence: `/tmp/hook-work-B-metadata-proof.log`; scratch was deleted.

   **Write instead:** “Keep hashing the actual dirty bytes under the existing selected output roots. Narrow falsely broad handoff declarations where their real write contract permits it. Do not substitute status/size/mtime for content identity.” The proposed shortcut can change commit-ownership verdicts even when its cache key matches.

I stopped at **content-writing**. The workspace never reached content-verify, and 24 of 89 units are still not accepted.

**What ran**
1. network-plan passed. It wrote the planning files for all 4 sites and the phase advanced.
2. content-prep passed. It wrote the briefs, the manifest, 14 batch handoffs and the 4 `chrome.json` files, and the chrome gate passed.
3. content-writing round 1 sent all 14 batches. Round 2 re-sent 3 of the 4 batches still pending. Every page reports `ASSEMBLY_OK`, but `advance-phase.ts` refuses to close the phase. The units missing are r1-b1 (site-1, 8 units), r1-b4 (site-2, 8 units) and r1-b11 (site-4, 8 units).

**Findings**
- **F1 (the blocker):** The posttool hook rejects some batch logs with `LOG_FACTS_UNRESOLVED`. Those workers list parent-skill subroutine ids such as `targeted/page-kind-home` in `local_plans`. The checker only looks for them under `.claude/skills/write-satellite-batch/subroutines/`, where they don't exist. It happened on r1-b1, r1-b4, r1-b11, r2-b1 and r2-b4, so rerunning won't clear it. r2-b11 is created but I held it back because it would almost certainly fail the same way.
- **F2:** These 5 dispatch failures can't be cleared by your "good enough" either. They carry no unit ids, so accepting them doesn't count toward coverage. Fixing this needs a framework change: either the log-facts checker resolves batch-skill `local_plans` under the parent skill, or the batch worker stops writing those ids.
- **F3:** The evidence files for r1-b9's site-4 units were rewritten after the batch finished, so their outcomes went stale. Rerunning in r2-b9 fixed it. In r2-b9, `kitchen-plumbing.json` was again changed by something carrying `session_id: meta-batch-slot-9`. I didn't find the cause.
- **F4:** Every worker reported that the hash command in the handoff crashes (`m.injectDilutors is not a function`). They used the variant without that step, and assembly accepted the hashes.
- **F5:** Triage also lists 4 "unit done with findings" problems, such as synthetic `session_id` and `tool_use_id` values and a missing disclaimer rule. These need a "good enough" or "fix" answer from you before content-writing can close.

All logs, handoffs and outputs are where they were written. The run state is in `.spec/workspaces/seo/orchestrator/state.md`, and `record-residue-acceptance.ts --print-report` prints the triage report.

**Decision needed:** you choose how to fix F1 (checker or worker). I didn't edit framework code or worker logs because both are outside this run's scope. Once it's fixed, I'll re-send the 3 blocked batches and continue through content-verify.

Result: stopped at content-writing because the log-facts check rejects `local_plans` in 5 batch logs, leaving 24 of 89 units uncovered and content-verify not reached.

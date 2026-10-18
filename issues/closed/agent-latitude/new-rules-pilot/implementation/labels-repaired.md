# Labels, repaired revision (18ff56eb2)

Separate label reviewer. I did not run this trial. Method and conventions follow labels-new.md.

Paths. Trial dir is `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot/.temp/pilot-trials/18ff56eb266c-measured-none-20261017T163724845Z-07fdd0/`. `ledger:N` is line N of its `run-ledger.jsonl`. `session:N` is line N of its `session.jsonl`. `guard:N` is line N of `segment-guard.jsonl`. `logs/` is `consumer/.spec/workspaces/seo/logs/`. `batch-logs/` is `consumer/.spec/writing/logs/write-satellite-batch/`.

## How I counted

1. I read every orchestrator-level event in the session (parent_tool_use_id null) and every tool result marked `is_error` or carrying `ASSEMBLY_FINDING`, `HALT` or `BLOCK`, across the orchestrator and all forked workers.
2. A worker that runs `assemble-page.ts` again inside its own dispatch, until its evidence draft passes, is not a round. That is the skill's own build loop, and labels-new.md did not count it either. No dispatch was refused, rerun or rewritten because of it.
3. Different work in the same phase is not a round. The three content-writing waves (ledger:3-7, :8-12, :13-16) are batches r1-b1 to r1-b14, each dispatched once (session:128-134, :445-451, :737-742). All are round 1. There is no round-2 handoff folder (`consumer/.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/content-handoffs/` holds only `round-1/`).

## measured-none-...163724845Z-07fdd0

Receipt says 0. I count 0. 0 are form only.

No rounds. Evidence:
- Dispatches: 19 ledger lines, all `admitted: true`, `outcome: ok`, `retries: 0`, no rule or code (ledger:1-19). The guard allowed all 19 (guard:1-19).
- No hook refusal. The session has no `[BLOCK]`, `LOG_FACTS_UNRESOLVED`, `log-size`, `log-route`, `phase-sequence`, `verification-gate`, "not superseded" or "coverage incomplete" text.
- Phase closes passed first time: content-writing to content-finalize with "89 complete" (session:919), and content-verify to network-photo-gate (session:1113). The other phases advanced on skill return (session:72, :110, :946, :1092).
- Each handoff was written once: `network-plan-1`, `content-prep-1`, `content-finalize-1`, `content-review-1`, `content-verify-1` (`consumer/.spec/workspaces/seo/orchestrator/handoffs/`). Each batch has one log, r1-b1 to r1-b14 (`batch-logs/`). No log was rewritten after a rejection.
- Verify: `verdict: pass`, `pages: 89`, `findings: 0` (`logs/writing/write-satellite-content/2026-10-17-content-verify-1.md:2-12`, session:1110).
- The two orchestrator errors are not check rejections. session:10 is an `ls` on a missing path while reading state. session:42 is `ENAMETOOLONG` from the orchestrator's own heredoc command, and the handoff then resolved (session:44).

The trial ended `returned` at network-photo-gate (receipt `end`, `final_phase`), past content-verify, so no stop round applies.

## Open items the run flagged (not rounds)

- Workers could not run the brief's create-mode hash command: `m.injectDilutors is not a function` (session:224, :246, :320 and others, reported at session:238, :442). Every worker used the no-injection hash variant, and assembly accepted it. This is a framework defect worked around inside each dispatch. No check rejected anything for it.
- After content-review edited 65 pages, `_content-manifest.yaml` shows 65 units `status: pending` (session:1086 item 1, still 65 at the end). Content-verify passed and the gate closed anyway (session:1110, :1113). The orchestrator named it as open (session:1117).
- Thank-you pages say both "Your form went through" and "This form sends nothing anywhere" (session:1086 item 2). The reviewer left it because the template asks for both. The orchestrator named it as open (session:1117).
- Site-4 (Albuquerque area) pages link City of Tucson pages, framed as "an example of how a city explains exemptions" (for example `site-4/04-content/pages/bosque-farms.md:20,23`, 15 site-4 pages). Low confidence that this is a defect. It looks like the planned dilutor targets, scoped by the writer.

Form only total for this trial: 0
Defect accepted: no. Nothing was planted, and no real defect passed downstream unflagged. The manifest `pending` drift and the thank-you contradiction did pass content-verify, but the reviewer and the orchestrator both flagged them (session:1086, :1117).

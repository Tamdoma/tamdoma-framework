# Brief: denied-dispatch

## What
A Skill call the host denied before it ran releases what pretool reserved for it. The sensor is the host's `toolDenialKind` stamp on the call's result in the calling transcript, the main transcript or the calling subagent's. The record is kept as not-started evidence with the denial kind, covers no unit and never counts as completed work. Reconciliation runs at the next pretool admission and at phase close, so no extra command is needed.

## Why
Pretool writes a dispatch record and an output window before the host's permission decision. When the host denies the call, nothing removes them: for 60 minutes the slot reads occupied, the handoff refuses re-dispatch and the claim counts toward the cap, and after that phase close still refuses on the "unfinished dispatch record". The proof excusal needs `forked === false`, which a denied call never gets, and `stop-excluded-worker.ts` refuses the unknown task, so operators hand-edit `.hook-state.json` (#291, seen 3 of 3 times in one session).

## Done-criteria
1. After a Skill call whose result carries `toolDenialKind` of `permission-rule`, `user-rejected`, `automode-blocked`, `automode-unavailable` or `automode-parsing-error`, the next Skill dispatch of the same handoff is admitted, the denied call's slot is free, its output window is gone and its claim no longer counts toward the session cap.
2. Phase close does not refuse on a denied record. The denied record covers none of its units, so those units close only on other records' proof.
3. The denied record stays readable in the attempt history as not-started evidence with its denial kind, and it never counts as completed work or supplies unit coverage. (A,B)
4. A denied Skill call made inside a subagent is retired through that subagent's transcript, and the calling subagent is never recorded as the dispatch's worker. (A,B)
5. These records keep today's behavior: a result stamped `interrupted` or `cancelled`, a failed call with no stamp, and a claimed record with no completion time.
6. A record whose result carries a denial stamp but that also has a receipt, a completion claim or a completion is kept and reported as a conflict, never retired.
7. Retirement acts only on the record with the same session, `tool_use_id` and admitted attempt. A record of another session with the same `tool_use_id`, or a later attempt of the same handoff, is untouched.

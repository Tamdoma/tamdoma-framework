# Handoff tests: proposed final shape after operator answer (A draft for one focused check)

Operator 2026-10-07, verbatim: "1 ok | 2a | 3 - blepsis you have access to, Claude will be running these tasks, but you need to instruct Claude inside of the handoffs to create tests for itself by spawning subagents that will be writing. Is that clear? | n3 - invent the project | N4 - pick one randomly"
Tree A1-A10 approved as proposed. Debate no.

## T1 Self-made writer tests
- Each leaf that changes a writer, reviewer or research skill proves it with its own test script that spawns real runs: `claude -p --model <skill pin> --effort <skill pin> --output-format json`, in a scratch consumer built from the invented project, running the real skill entry so hooks and kept scripts run.
- Not Agent-tool subagents: akrogon's claude harness sets `CLAUDE_CODE_SUBAGENT_MODEL=sonnet` with `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` (`akrogon config` harnesses.claude), so an Agent subagent cannot run Opus and its effort is unpinned.
- Proof P2 (A, 2026-10-07, Claude Code 2.1.292): `claude -p --model {claude-sonnet-5-5|claude-opus-5-5} --effort {high|medium} --output-format json "Reply with the single word OK."` returned OK for all four pin pairs. Model is shown in JSON `modelUsage` keys, effort in the session transcript (`"effort":"high"`), tokens and cost in `usage`/`total_cost_usd`. Limit: proves pin selection and evidence fields, not skill behavior.
- Committed tests replay output recorded from one real run (standing-design chain rule). The live run is one per changed prompt, never a merge requirement.

## T2 Invented projects (N3, N4)
- The door writes one invented project per lane to `issues/chart/client-voice-writing/fixtures/<lane>/` at the registered root, read-only for leaves. A leaf copies what it needs into its scratch consumer or its own test fixtures.
- website: Hollow Brook Physical Therapy, Summit NJ, PLB, places Summit, New Providence, Chatham, Berkeley Heights, Madison. Voice: brand/voice.md with approval declaration (random pick).
- landing: Ledgerline, bookkeeping for independent restaurants, national, offer a free month-end close review. Voice: owner-approved copy only, no voice.md (random pick).
- pitch: Northgate Studio pitching a website rebuild to Hollow Brook. Voice: Northgate's brand/voice.md with approval declaration (random pick).
- satellite: Summit Movement Notes, an editorial satellite whose voice owner is its editorial_identity.
- Real public sources (competitor reviews, Reddit, town facts) are real. Invented testimonials are marked as fixture data and never published.

## T3 Reviewer pin test becomes agent-judged
- writer-model 2a said the operator judges blind. Standing design makes leaf work agent-owned. Planted defects give ground truth, so A8 scores objectively: each planted defect fixed or removed, clean passages byte-identical, approved text unchanged, structure kept, plus tokens, cost and wall time per pin. Cheapest pin that passes wins. Records what stays unproven (taste).

## T4 Proof P1 (A, 2026-10-07, blepsis 0.1.0)
- `blepsis open_tab https://www.google.com/maps/search/physical+therapy+Summit+NJ`, Google consent wall (gl=HR) cleared with "Reject all", opened the listing "Summit Physical Therapy Inc", Reviews tab, read 3 reviews (author present, relative date, text). Cleanup: tabs closed, the navigated tab only through CDP `/json/close` because blepsis has no close op and `window.close()` fails after navigation. `blepsis list_tabs` shows only the pre-existing about:blank.
- Limits: consent cookie now set in blepsis's dedicated profile, so later runs may skip the wall. Google localizes to the machine's region. Selectors (`a.hfpxzc`, `div.jftiEf`, `.wiI7pd`) are Google-internal and may change.

## Check
Report only disagreements or gaps with file:line evidence, under 15 lines, codes F1..Fn:
1. Is `claude -p` from a test script the right way to honor "spawning subagents that will be writing", given the harness force flag? Any hook, lease or slot rule it breaks (session lease, effort-guard, slot claims)?
2. Is T3 a fair change to writer-model 2a, or must the operator judge?
3. Is the pitch voice owner right (the pitching agency's voice.md)? Anything wrong in T2 or the proofs.

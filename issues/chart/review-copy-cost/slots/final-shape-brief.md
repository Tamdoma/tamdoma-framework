# Final-shape check: review-copy-cost, round "map picks 2026-11-19"

You are a named consultant (slot letter in your prompt). One focused check of A's picks after your rebuttals. Read only the fork files below (and code they cite if you need to check a claim). Report only where a pick below is wrong on facts, cannot be built as written, or conflicts with a lock or another Taken answer, each with path:line evidence. Agreement and taste stay out. Under 400 words.

Corrections marked against slots/map-merged.md:

1. [changed] repeat-decider and review-process: the verify decision, the website-lane change, the batched-edit line and the selected-page rewrite step (a1) are ONE paid leaf, repeats-move-to-verify, re-recording review/website (review and verify pair), verify/website and the website/rewrite chain once (probe PR3: website/rewrite re-records only as a whole chain, capture-website.ts:876-891,1209-1211).
2. [new] repeat evidence is a separate CLI under test-verify/scripts (manifest plus optional `--units`), so check-writing-pages.ts findings and exit codes stay as they are; consumer splitter plus table rows plus grouping.
3. [changed] writer-outcomes a, despite probe PR1 showing only a rewind reaches the refusal; supersede in skill-completion.ts at passing website review completion; c2 rewritten. B dissent recorded.
4. [new] agent-launches: no PreToolUse matcher for Agent exists today (probe PR2, .claude/settings.json; pretool-skill.ts:600 returns early for non-Skill); the leaf adds one and maps the session through resolveDispatchByAgent (hook-state-tracking.ts:1043). C dissent (prompt line) recorded.
5. [new] split: issue review-cost-groundwork (handed now, sources empty) and issue review-cost-runs (#729 owner, waits on N1 grants).
6. [changed] review-pin: planted repeat in the Q2-2a packet is within-page (A's reading); all four lanes.

Files: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/forks/{repeat-decider,review-process,writer-outcomes,agent-launches,split,review-pin,pin-tests,ledger-order}.md

Reading rule: read process text by named section for the step you are answering, locate the section before reading, batch independent reads with bounded output, and read content you already hold at most once per session; changed content, content you have not read and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Cite process text by section, code by path:line.

Return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/slots/final-check-<your letter>.md, then run:

hc send t1xr "done <your letter>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/slots/final-check-<your letter>.md"

# apply-change-context (#731)

## Question

1. How should the shared "write the log" step reach every apply-change worker? 1a builder injects the shared skeleton when the selected subroutine names it; 1b copy Step 6 into write-content's wrapper; 1c wrapper says "Read this first".
2. Should the skeleton text change? 2a add one line: a no-change run still writes the log with no affected files; reply format stays with each parent SKILL.md; 2b also add the `DONE`/`Log:` reply.
3. Which recordings are re-recorded? 3a both (write-content, compositions) plus one write-content no-change case; 3b write-content only.

### Carries

Signposts 3a, 4a, 5a, 6a (forks/signposts.md). No seed decision section.

## Findings

- Rendered context for a synthetic write-content apply-change handoff holds only the wrapper line; shared Steps 1-6 absent (A, B, C rendered on main 2026-11-19; A's render at scratchpad ac-render.md).
- context-build.ts:322-334 reads only the parent skill's subroutines; :337-343 injects forms/formspark the same way (B, C; A confirmed).
- Consumer transcripts /home/ivan/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-d985-437f-a0c4-53da791f3c4e/subagents/: 8 apply-change forks made zero Read calls; the 3 skips are agent-a43a69074f97a834e, agent-a1efc2c3fd54a54f9, agent-ab39f8c4068eb5f0c (B F3).
- Committed recordings passed only because their workers Read the shared file; their worker.log.md files predate the log-facts header (A, B, C; C P8).
- 11 wrappers point at the shared skeleton; arch-research-keywords/subroutines/targeted/apply-change.md is not a wrapper (C P7; A confirmed, 0 references).
- Skeleton Step 5 halts AFFECTED_FILES_UNAVAILABLE when the list "cannot be determined", ambiguous for a no-change run (B, C rebuttals).
- Parent SKILL.md files own the reply (write-content/SKILL.md Return Format; design-create-compositions/SKILL.md:382-386) (B rebuttal; A confirmed).
- Merged notes: slots/fork-merged.md; rebuttals slots/fork-rebuttal-B.md, slots/fork-rebuttal-C.md.

## Taken

A's pick under full autopilot, 2026-11-19, not operator words: **1a 2a 3a**.

Reason: 1a fixes all 11 wrappers where the context is built (signpost 3a), precedent context-build.ts:337-343. 2a removes the one ambiguity matching a skip shape; the reply keeps one owner. 3a: both recordings' context changes, so both are stale under the recorded-output rule; the no-change case exercises the early-end shape. The paid re-record is its own leaf (signpost 4a).
Rejected: 1b (fixes 1 of 11, duplicate text), 1c (keeps the optional hop that failed), objective reminder or hook retry (wrong layer), 2b (two owners of the reply), 3b (stale compositions recording), rewording write-content's "skip unrelated post-dispatch sequencing" (C; once injected the log step is inside the route).
Standing dissent: C prefers 2b (reply and facts header in the skeleton).
Binding avoidance mechanisms: the injection keys on the selected subroutine naming `_shared/subroutines/targeted/apply-change.md`, asserted on arch-research-keywords; the re-record leaf states that one passing run does not prove the skip rate is gone.

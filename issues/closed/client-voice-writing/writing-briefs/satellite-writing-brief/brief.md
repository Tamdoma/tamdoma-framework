# Brief: satellite-writing-brief

## What
Satellite writers (write-satellite-content, write-satellite-batch) write each page in the satellite's own editorial voice from its `editorial_identity`, with a short brief instead of word bans:
- The LLM-tic lists (`arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`, `arch-define-entity/data/voice-pools/universal-bans.json`), the `banned_tokens` brief field, the substring matching and the reroll budgets are removed, along with every reader of those lists, including the satellite audit's `check-llm-tic`.
- The persona the brief carries matches what the page-kind subroutines read. Today `prepare-briefs.ts:797` sends `editorial_identity` while `page-kind-home.md:5-15` expects fields the brief schema forbids, and `personaPromptFragment` is called only by tests.
- Satellite paragraph repair loses its mechanics.

## Why
The bans are older-model tic controls, not footprint controls. They block real words: "landscape" blocks a landscaping page. And the writer never receives the persona its subroutines ask for. Scope fork 1a puts satellites under the new stance with their own voice owner.

## Done-criteria
1. A real satellite writer brief and its spawned context contain no banned-token list, and no reroll runs on a word match. No remaining reader references the two deleted list files.
2. Every persona field a page-kind subroutine reads exists in the brief the writer receives, sourced from `editorial_identity`. `personaPromptFragment` is either the producer the writer uses or deleted.
3. The satellite brief states voice from `editorial_identity` (site reason, topic focus, research method, voice), facts only from supplied facts and provider context, the page's job from its page kind, and clear sentences, with no counts or bans. It never uses the client's voice.
4. Injected links, assembly markers and proper-noun allowlists keep working: a page written by the new brief passes satellite content-verify.
5. Spine stage 4 (satellite write) is recorded from one real run on the satellite fixture at claude-sonnet-5-5/high, with the child's model and effort proven from its transcript, (C) and replayed in `bun run hooks:selftest`. The existing satellite live replays (`run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`) are re-recorded where their recorded input changes. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)

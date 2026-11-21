# Leaf final check B: review-copy-cost

Slot B, 2026-11-19.

## 1. Agent lookup: holds, with one gap to state

- Registry: buildable. The registry reads raw SKILL.md frontmatter and already branches on `frontmatter.context !== 'fork'` (skill-registry.ts:472, :484). `background: true` is a plain frontmatter key on 22 skills (for example write-batch and meta-batch-slot-1) and absent on write-review-copy. No accessor for `background` exists, so the leaf adds one beside `isInlineSkill`.
- Unbound while running: yes for a foreground fork. The forked receipt, which carries the worker's `agent_id`, "arrives at worker completion" (posttool-skill.ts:108-111, :133). Main-thread events carry no agent id (pretool-bash-lease.ts:25).

Gap: with background forks filtered out, an unbound background worker falls to "none, non-skill subagent, allowed". That is safe only if a background fork's receipt binds at launch. I did not confirm that on main. Fix: add to the design's stop rule that the plan confirms a background fork is bound while it runs, and if it is not, the filter keeps background dispatches and the leaf reports the ambiguity. No criterion change otherwise.

## 2. No re-record on a pin move: holds

Every other check on a write-review-copy recording uses a recorded pin, not the live one:

- `expectedChild` comes from the recording's own expected file (fixtures/client-voice-spine/replay.ts:50).
- Hand constants: website-rewrite.test.ts:33, client-voice-spine.test.ts:472, :2281, website-writer-voice.test.ts:18-19.

The only live comparisons touching this skill are the ones recorded-pin-tests removes: client-voice-spine.test.ts:1877, local-area-facts.test.ts:63 and `V2_MOVED_PIN_LINES` (test-satellite-network-blueprint.ts:463). Live `skillPin` calls in other suites (composition-spine, csp-spine, finished-site-review, writer-proof and others) read other skills.

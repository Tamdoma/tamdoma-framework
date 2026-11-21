# Final-shape check, slot C: review-copy-cost

1. **`forks/agent-launches.md` § `Taken` (`resolveDispatchByAgent`) cannot work as written on foreground `context: fork` skills (including `write-review-copy`).**
   - `write-review-copy/SKILL.md` frontmatter is foreground `context: fork` (no `background: true`).
   - `dispatch.agent_id` is bound only by `persistForkedSkillReceipt` in `.claude/hooks/posttool/posttool-skill.ts:128,146,156`; `.claude/hooks/posttool/subagentstart-lifecycle.ts:1-43` only writes the ledger and never binds `dispatch.agent_id`.
   - For foreground forked skills, `PostToolUse:Skill` arrives at worker completion (`posttool-skill.ts:133-134`; `.claude/hooks/posttool/subagentstop-skill.ts:12-14`). While `write-review-copy` is running and calling `Agent(...)`, `dispatch.agent_id` is `undefined`, so `resolveDispatchByAgent(sessionId, agentId)` (`.claude/hooks/infrastructure/hook-state-tracking.ts:1043-1051`) returns `null` and silently allows every launch.
   - Fix: when `PreToolUse:Agent` has a non-empty `agent_id` and `resolveDispatchByAgent` returns `null`, resolve against open (`completed_at === undefined`) `skill_dispatches` for `session_id` (or fail closed when an open foreground fork in `session_id` omits `Agent`), and test the unbound-foreground-fork state rather than only a pre-bound `agent_id` fixture.

2. **`forks/writer-outcomes.md` § `Taken` & `forks/split.md` § `Taken` — `c2` breaks `reviewed-pages-stay-complete`, and `repeats-move-to-verify` misses `blocked-by reviewed-pages-stay-complete`.**
   - `.claude/hooks/tests/website-rewrite.test.ts:194-263` (`c2`) runs `batch-lane create` on the frozen committed recording's `unit-outcomes.json`, never running `skill-completion.ts`.
   - On that frozen recording, `c2`'s re-emit assertion stays true until `website/rewrite` is re-recorded; rewriting `c2` to expect no re-emit inside `reviewed-pages-stay-complete` will fail red, whereas re-recording `website/rewrite` in `repeats-move-to-verify` after `reviewed-pages-stay-complete` lands breaks the old `c2`.
   - Fix: keep `c2` unchanged in `reviewed-pages-stay-complete` (prove rebinding with its own boundary test), add `blocked-by reviewed-pages-stay-complete` to `repeats-move-to-verify` in `forks/split.md` § `Taken`, and update `c2` in `repeats-move-to-verify` with the new recording.

3. **`forks/writer-outcomes.md` § `Taken` — unspecified `before.json` path and planted-page hash drift.**
   - Name `<log_path stem>.before.json` (`write-review-copy/SKILL.md` § `Step 3: Record the structure`) explicitly as what `skill-completion.ts` reads (harness checks in `capture-website.ts:881-883` and `capture-review.ts:386` write separate `.temp/` before files).
   - Also note `capture-website.ts:877` mutates `sports-injury.md` *after* `batch-lane sync rewrite` (`:861`), so its pre-review hash will not match `unit-outcomes.json` and will legitimately remain non-rebound on `website/rewrite`; account for that when updating `c2`.

4. **`forks/review-process.md` § `Taken` — `capture-website.ts` `rewrite` has no `a1` verify+repair step.**
   - `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:868-905` plants the cross-page repeat and runs `write-review-copy --units` directly before extraction. Re-recording `website/rewrite` under `a1` requires updating the `rewrite` case to run the new scoped repeat-evidence + `content-writing-verify` (+ `write-batch` repair) step; otherwise the planted repeat stays in `sports-injury`.

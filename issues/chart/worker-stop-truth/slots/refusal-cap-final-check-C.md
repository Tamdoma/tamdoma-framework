# refusal-cap final-shape check — slot C

Three concrete disagreements on the marked corrections in `refusal-cap-final-shape.md`:

1. **Item 1 (`Binding [C 2]`) — `handoff_path` is absent from the worker's first prompt in real recorded forks.**
   - **Evidence:** In `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/transcript-child.jsonl` (`arch-create-analytics-config`, args `.temp/proof-34b/csp-spine/handoffs/analytics.json`), `.claude/hooks/tests/fixtures/client-voice-spine/recordings/stage-4-pitch/accept/` (`write-draft-pitch-copy`), and `missing-prospect-noun/` (`write-draft-pitch-copy`), `dispatch.handoff_path` does not appear anywhere in the worker's first prompt (in `csp-spine/stage-1`, not even the basename `analytics.json` appears). Those skills pass `"$ARGUMENTS"` only into `` !`... inject-context.ts ... "$ARGUMENTS"` ``, which inlines the `## Handoff` JSON without echoing the handoff path (same pattern in `.claude/skills/write-draft-pitch-copy/SKILL.md` and `.claude/skills/admin-emdash-fleet/SKILL.md`).
   - **Consequence:** Unbound matching on `handoff_path` alone finds 0 matches and silently skips refusal on every foreground or `claude -p` run of those skills.
   - **Fix:** Match the worker's first prompt against `dispatch.handoff_path` **or** non-empty `dispatch.log_path` (all 3 recordings carry `"log_path": "..."` verbatim inside the inlined `## Handoff` JSON, and `dispatch.log_path` is already on `SkillDispatch`).

2. **Item 1 (`Binding [C 2]`) — a bare `handoff_path` match still falsely matches a child `Agent` whose prompt names the parent's handoff.**
   - **Evidence:** Item 1 claims *"A child `Agent` of a worker never matches, because its first prompt is the worker's own text, not the Skill prompt."* That only holds if the matcher explicitly requires the Skill-fork prompt header (`Base directory for this skill:`, present at the start of all 129 recorded fork prompts inspected) or excludes agents listed in any ledger entry's `launched_agents`.
   - **Consequence:** Without that guard, a child `Agent` spawned by a worker with a prompt referencing the worker's handoff path (or log path) matches the parent's open unbound dispatch and is wrongly denied at `SubagentHandback` or refused at `SubagentStop` for the parent's obligations.

3. **Item 5 (`Stated limit [B R3]`) — a `not-offered` worker suspended on its own running shell gets *no* stall notice today.**
   - **Evidence:** Both `.claude/hooks/posttool/subagentstop-skill.ts` (`handleSubagentStop`: `if (recorded.handback !== null) queueShellStallNotice(...)`) and `.claude/hooks/posttool/posttool-skill.ts` (`if (stillLatest === true && held.handed_back === true) queueShellStallNotice(...)`) gate the shell stall notice strictly on a delivered handback.
   - **Consequence:** A `not-offered` worker (`default` mode, `p11`) has `handback === null` and suspends silently — it does not get the existing stall notice. Correct the stated limit so the leaf and `#858` close comment do not claim a notice that does not fire.

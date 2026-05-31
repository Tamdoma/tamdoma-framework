# Position

The browser layer should be implemented as browser-core dry-run recording first, not as a global pack. ChatGPT PR generation is highly stateful: login state, model picker state, long thinking, operator checkpoints, and variable response shapes all make it unsuitable for a flat pack on day one (`.claude/docs/browser-packs.md`).

# Recommended Direction

Record every run under `.spec/workspaces/seo/browser-automation/runs/<run-id>/` with `manifest.json` and `log.md`. The run log should capture the exact actions, the no-stop invariant, checkpoint outcomes, and the final files written. This gives the framework evidence without pretending the workflow is deterministic.

The no-stop rule should be carried as a run-scoped invariant: while ChatGPT is actively generating, do not press stop. If it stops prematurely or loses context, ask it to resume and continue watching.

# Risks

- Promoting too early to a browser pack will either lose branching behavior or smuggle control flow into a flat ops recipe.
- Not recording the no-stop invariant risks repeating the prior stop mistake.
- Recording too much account data can leak private browser state.

# Simpler Alternative

Only save final files and skip browser evidence. I reject this because the user explicitly asked for browser actions and packs according to the framework mechanism.

# Checklist

- [ ] Use browser-core only.
- [ ] Record run manifest and log.
- [ ] Preserve no-stop invariant.
- [ ] Link browser evidence to final deliverables.
- [ ] Keep credentials out of logs.

## Detailed Planning Notes

The browser recording issue should be treated as an auditability issue, not a convenience feature. This workflow uses an external, stateful UI at `chatgpt.com`; without run evidence, it is difficult to know what prompt was submitted, whether ChatGPT was still thinking, which output was copied, and which files came from which conversation. The browser run folder is the framework's memory for that external interaction.

The no-stop invariant must be explicit. The live run included an accidental stop, then the operator corrected the process: do not stop ChatGPT under any circumstance while it is thinking. That should become a run-scoped browser rule. "Wait longer" and "tell it to resume" are acceptable. Pressing stop is not, unless a future operator instruction explicitly supersedes the invariant for a specific run.

The run manifest should be structured enough for later review: workspace, blueprint name, run id, target URL, ChatGPT conversation URL, prompt snapshot path, selected angle path, research QA path, final deliverable paths, start/end timestamps, browser-core operation summary, checkpoint outcomes, and promotion status. The log can be more narrative, but the manifest should be predictable.

The browser evidence should not become a transcript dump by default. It should capture enough to prove process and extraction without storing unnecessary private account data. If screenshots or snapshots are captured, they should be purposeful: login/model confirmation, response completion state, and output extraction evidence.

The workflow should make completion detection conservative. ChatGPT can stream for a long time, pause, or show controls that look like stop buttons. The browser worker should poll for stable completion indicators and avoid treating slow generation as failure. If the model stops early or an answer is truncated, the next action is a resume prompt, not a stop or restart.

This issue should start after the prompt and artifact contracts are known, because run evidence needs to reference those artifacts. It can be implemented before final deliverable generation, but its manifest fields should already know what final paths will be linked.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.

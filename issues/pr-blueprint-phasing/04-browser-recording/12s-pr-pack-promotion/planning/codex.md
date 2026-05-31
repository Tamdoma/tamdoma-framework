# Position

Do not create a browser pack for the full PR workflow yet. The framework pack contract is intentionally flat, while the ChatGPT PR workflow is full of branches: logged-in checks, model availability, long responses, operator decisions, and varied output shapes (`.claude/docs/browser-pack-authoring.md`).

# Recommended Direction

Treat the first blueprint version as dry-run recorded. After repeated successful runs, promote only stable setup operations into a project recipe, then possibly a candidate pack. The likely stable pack is "open ChatGPT and prepare model state," not "run a whole PR campaign."

# Risks

- A premature pack would either fail often or smuggle control flow into a manifest where it does not belong.
- If promotion notes are not captured, later pack authors will not know which operations proved stable.
- If credentials or account state leak into pack inputs, the pack becomes unsafe.

# Simpler Alternative

Never consider browser packs. I reject this because the operator asked for the framework mechanism, and the framework has a healthy promotion ladder. We should use the ladder, just not skip its rungs.

# Checklist

- [ ] Keep full workflow as dry-run recording.
- [ ] Identify stable setup recipe candidates.
- [ ] Require repeated evidence before candidate pack.
- [ ] Keep packs flat and credential-free.
- [ ] Do not encode operator checkpoints in packs.

## Detailed Planning Notes

This issue exists to prevent a subtle framework mistake: confusing "we recorded browser actions" with "we should create a browser pack now." The browser pack docs are clear that packs are flat reusable recipes. The full ChatGPT PR workflow is not flat. It has login state, model selection uncertainty, prompt-dependent output, long-running response monitoring, operator decisions, and variable extraction formats.

The promotion plan should classify browser behavior into three buckets. Bucket one is record-only dynamic behavior: prompt submission, waiting for long answers, operator checkpoint branches, resume prompts, and varied markdown extraction. Bucket two is project recipe candidate behavior: repeated setup actions that might be useful within the SEO workspace but are not globally proven. Bucket three is future pack candidate behavior: stable, typed, flat operations with repeated evidence and no secrets.

The likely reusable candidate is a narrow ChatGPT preparation flow: open ChatGPT, verify logged-in state, navigate or open a new chat, select the desired model/thinking mode if the UI is stable, and capture state. Even that may remain a project recipe if ChatGPT's UI changes often. The full PR campaign should not become a pack in this blueprint version.

The promotion evidence should live with run logs. After each run, the browser phase should record which actions looked stable, which actions were dynamic, and why no pack was promoted. That turns pack creation into an evidence-backed later decision rather than a guess.

The implementation should be strict about pack constraints. No `if`, no loops, no implicit retry, no credentials, no operator checkpoint, no "wait until ChatGPT is done" as a custom control-flow blob. If a behavior needs judgment, it stays in skill logic or run recording, not a pack manifest.

I would also keep this issue behind browser-core recording in the start order. You cannot make a credible promotion decision until at least one run has been recorded in the correct shape.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.

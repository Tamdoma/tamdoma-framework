# Position

The prompt intake phase should be conservative: preserve the current master prompt, add a narrow anti-index variety clause, and move variable filling into a recorded runtime artifact. The source prompt is already doing much of the heavy lifting; the framework defect is that it is being run as one giant step instead of a controlled phase (`.claude/docs/framework-overview.md`).

# Recommended Direction

Use `.spec/shared/business/` as the first source for client variables, then web research as fallback. Record source provenance per variable so downstream research can tell which facts are canonical and which were externally inferred (`.claude/docs/architecture.md`).

The anti-index change should be a prompt constraint, not a new scoring engine. It should tell ChatGPT that indexes are allowed only when they are the strongest fit, and that other data-led story mechanics must be considered and scored.

# Risks

- Over-editing the prompt could break what already worked in the Good Gene run.
- Under-editing the prompt could keep producing crowded "index" concepts by default.
- Failing to record variable provenance will make later audits argue with unstated assumptions.

# Simpler Alternative

Only add one sentence to `.temp/pr-prompt.md` and keep the workflow otherwise unchanged. I do not recommend that as the framework solution because it leaves business context, browser state, and prompt provenance outside the blueprint.

# Checklist

- [ ] Keep `source-pr-prompt.md` as the exact current snapshot.
- [ ] Use shared business truth first.
- [ ] Use web fallback only when shared data is missing.
- [ ] Add anti-index variety without weakening data rigor.
- [ ] Halt on missing login or missing core business identity.

## Detailed Planning Notes

This phase should behave like a controlled setup room, not like the start of creative writing. It should establish the client, the prompt, the browser state, and the run evidence before ChatGPT is asked for campaign ideas. If any of those inputs are shaky, everything downstream looks fluent but becomes hard to trust.

The business context order matters. The framework's shared business folder should be the first source because it is intended to be project truth. Public web research is still necessary when shared context is incomplete, but it should be marked as fallback evidence. A final prompt should not blur "operator-provided business truth" and "inferred from website/search" into the same confidence level. That distinction will help the research QA phase later.

The prompt should be copied per run. The framework should record which exact prompt was used, including path, date, and ideally a stable digest or file size. This avoids the common failure where a master prompt changes and nobody can tell which version produced an old campaign. The issue-root copy is the current planning snapshot; the future runtime copy is the actual run evidence.

The anti-index adjustment should be narrow. The master prompt already contains a lot of principles, and a broad rewrite would be risky. The change should say that "index" is a valid story shape, not the default story shape. It should require varied mechanics such as trend, gap, access, affordability, risk, seasonality, comparison, forecast, and contrarian angles. It should also make crowding risk part of scoring. That solves the operator's real complaint without gutting the prompt.

Browser preflight belongs here because ChatGPT state is an input. The workflow should confirm login and Pro/Extended thinking availability before submitting the prompt. If login is missing, halt for the operator. The framework should never attempt to capture credentials or automate login.

This phase should produce artifacts even if it halts. A failed login check, missing business identity, or incomplete variable map should be written as a blocked preflight record. That gives the next operator or agent a clear place to resume instead of reconstructing the failure from chat memory.

## Rebuttal Addendum

Pending rebuttal. Claude has not written its independent planning position yet.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.

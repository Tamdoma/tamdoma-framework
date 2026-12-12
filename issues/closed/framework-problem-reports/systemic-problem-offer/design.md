# Design: systemic-problem-offer

## Binding decisions, verbatim

### Signposts (operator, 2026-12-11)

The picked options as printed:

- 1a: "Add a few lines to the agent's instructions. Nobody has to remember, and there is no new code. You get more reports, and an agent can still skip the step." Foreclosed: 1b, a script that won't let a run finish without the review; 1c, build nothing.
- 2a: "When it happens. The agent adds it to the problem list it already shows you when a step goes wrong. The details are fresh, but you may get a question mid-run." Foreclosed: 2b, once at the end; 2c, both.
- 3a: "The person running the project, as #1051 asks. One yes per report, so a wrong one gets caught. An unanswered one isn't posted." Foreclosed: 3b, the agent posts it alone.
- 4, in place of both printed options.

The operator's reply, verbatim: "1a - I want to know how that will look like? Are we going to change the seed issue skill, or do we update the framework main instance orchestrator? How does it go? | 2a | 3a | 4 - just the systemic problems that create a problem in the system. Think about it as a systems thinker: how is this presenting a potential problem for the future? Think about all the reinforcing and balancing loops that depend on this issue and whether it really needs to be fixed or it's not an issue at all. |"

### Report offer (A's picks under Semi-autopilot, 2026-12-11, not operator words)

A's picks under Semi-autopilot, 2026-12-11, not operator words. Deciding signposts: 1a, 2a, 3a and the operator's words on 4.

1. Place: `.claude/workflow/orchestrator.md` only, the file the main agent reads at session start (A,B,C). Plus two one-line edits that make it hold: `CLAUDE.md` reloads that file after compaction, and `parallel.md` stops filing without a yes. Rejected: `residue-triage.md` (misses problems on clean steps and ones a retry cleared), the whole rule in `CLAUDE.md` (forked workers load it and can't ask the operator), seed-issue (akrogon's, signpost "this repo only").
2. Words: below. The agent judges with the operator's three systems questions. Rejected: #1051's five pass/fail criteria (seed-issue already covers routing and duplicates, no Windows report exists, and 66 of 69 reports led to a fix so a "still broken" check buys little), and C's first test that harm must grow (a steady defect in every client is worth fixing; C dropped it).
3. Proof: reading by the reviewing seat plus the repo's `checks`. Rejected: a test on the words, a paid run, a live run that could post to GitHub. Unproven until real runs: that an agent makes the offer at the right moment, and that it rereads the file after compaction.

In `.claude/workflow/orchestrator.md`, a new section directly after `## Core Responsibilities`:

```markdown
## Framework Problems

When a run hits a problem that comes from the framework itself (its code, skills, hooks or blueprints), not from this project's files or the operator's input, or the operator catches a defect a framework check missed, decide as the main agent whether it is systemic:

- What in the framework causes it, and will that cause act again?
- What does it feed over time, such as more retries, more workarounds or a check people stop trusting?
- What in the framework already catches or corrects it? A retry, a workaround or the operator noticing does not count.

It is systemic when the cause will act again, what it feeds does real harm, and nothing in the framework reliably corrects it. After any repair rounds for the step, say in your next message to the operator what happened, why it will come back and what it costs if left, and ask whether to report it. Do not stop the run for this, and offer each problem once. Run `/seed-issue` only on their yes. No answer is no. Other problems get no `/seed-issue` offer.
```

In `.claude/workflow/orchestrator/parallel.md`, `### Repair Lane`, paragraph `Exits by cause`:

- old: "A proven checker mismatch exits to `/seed-issue`, the framework fix and a rerun, with a sanction only as an explicit operator decision"
- new: "A proven checker mismatch is offered to the operator as a report, filed with `/seed-issue` only on their yes, and exits through the framework fix and a rerun, with a sanction only as an explicit operator decision"

In `CLAUDE.md`, `## Startup`, inside the framework markers:

- old: "On session start:"
- new: "On session start and after the conversation is compacted:"

Where this departs from 2a's printed words: the offer goes in the agent's next message, which is the problem list when there is one. Clean steps and problems a retry cleared have no list.

Avoided traps: questions on every hiccup (only systemic ones are offered, in a message that was coming anyway); an offer about the agent's own bad output (repair rounds come first); a lost rule on long runs (the `CLAUDE.md` line); reports posted unseen (the yes).

Standing dissent: B wanted "never edit framework files in a client project" repeated; left out, it is in `.claude/docs/architecture.md` and outside the operator's answers. B and C left the compaction gap to another chart before A measured it.

### Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. For this leaf: the systemic judgment is the model's choice, so it is read by the reviewing seat and never tested, and no test pins the new words. No paid run and no GitHub post is part of the proof.

## Leaf architecture

Owned: the three places named above in `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/parallel.md` and `CLAUDE.md`. The quoted text is the target. A wording fix that keeps every stated rule is the seat's to make.

Consumers of the changed state:

- The main agent reads `orchestrator.md` through `CLAUDE.md` `## Startup`. Claude Code reloads the root `CLAUDE.md` after compaction, so the new words there bring `orchestrator.md` back.
- The updater (`.claude/skills/admin-factory-update/scripts/root-files.ts`) replaces the framework block of a client's `CLAUDE.md`. The markers and their version line stay as they are. Change the one line and keep the file LF, as git stores it.
- Rereading `orchestrator.md` in a blueprint run can lead the agent to `startup.md` `## Resume Gate`, which already says "After any context clear". Its `reconcile-phase.ts` does nothing when the saved phase is right. This is expected, not a fault.
- `run-factory-update.ts` prints "Run /seed-issue with the diff" when an update meets local edits. It stays. An agent holding the new rule asks before following it, which is intended.

Exclusions: seed-issue (akrogon's), `residue-triage.md`, `halt.md`, any script, hook, test or record, and an end-of-run review.

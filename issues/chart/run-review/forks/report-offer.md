# The report offer

## Question

1. Where do the new lines go: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/residue-triage.md`, both, or elsewhere?
2. What exactly do they say, so the agent judges systemic problems as the operator described and asks before posting?
3. What proves it works, without posting to GitHub and without a script that judges wording?

### Carries

- Signposts 1a, 2a, 3a and the operator's words on 4, forks/signposts.md `## Taken`.
- This repo only. seed-issue is akrogon's and does not change.
- No new script, hook, ledger or record.

## Findings

Notes: slots/report-offer-A.md, -B.md, -C.md, merged in report-offer-merged.md, rebuttals report-offer-rebuttal-B.md and -C.md. Three rebuttal points by B (missed defects, a retry is not a correction, no extra stop) and three by C (wording of "report", repair rounds first, verdict words) are in the text below.

- Tier better-than-training, A, 2026-12-11: in the Claude transcripts on this machine, main runs in client projects show 81 chat compactions and 8 later reads of `orchestrator.md`. Whether the summaries kept its rules was not measured.
- Tier better-than-training, https://code.claude.com/docs/en/memory, read 2026-12-11: "Project-root CLAUDE.md survives compaction: after `/compact`, Claude re-reads it from disk and re-injects it into the session."
- `root-files.ts` replaces the framework block of a client's `CLAUDE.md` on update. A client with edits inside that block is already refused today, so this edit adds no new stop.
- The release branch holds all three files (git ls-tree origin release, 2026-12-11).
- No test names the edited sentences: tests that read `orchestrator.md` check the amend skill name and the mini-blueprint row; `parallel.md` readers check the rewrite lane.
- seed-issue posts with no confirmation of its own (`## Submit and finish`).

## Taken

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

Final check, 2026-12-11 (slots/leaf-review-B.md, -C.md): taken from B, the project-files clause, the repair-rounds wording and the explicit yes in parallel.md; from C, "as the main agent", offering each problem once, "is told to" and the positive criterion 2. C withdrew "not this chart" on the `CLAUDE.md` line. Not taken: B's "Main instance only" in `CLAUDE.md`, because the old line already reached workers and the section now names the main agent. The CRLF both saw is in this checkout only. Git stores the file with LF, so a leaf's worktree gets LF.

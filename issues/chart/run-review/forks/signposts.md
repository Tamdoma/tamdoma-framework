# Signposts: run-review

Original. Asked 2026-12-11 in door t4vv, for run-review only. The session's earlier record stays in issues/chart/verify-signal/forks/signposts.md.

## Question

This round decides how far we go with #1051: when an agent hits a framework bug during a client run, how does that bug get reported to us? It covers one chart. I pick everything after it. Your standing rules stay: remove before adding, change this repo only, no new scripts without a reason. The needs sheet is empty.

I also have to correct myself. I said about half the reports were dead, so #1051 would add noise. All 19 dead ones came from your account, 12 of them automatic test reports. Of CastrumS's last 69 closed reports, 66 led to a fix. So I no longer recommend the "still broken on main?" check.

### 1 · How much should we build?

CastrumS already asks the agent for bug reports by hand after a run. #1051 asks the framework to do it every time.

Research: better-than-training · closing notes of #895 to #1057, read 2026-12-11 · 66 of 69 led to a fix · removed "too much noise" as a reason to build nothing

- **1a (recommended)** Add a few lines to the agent's instructions. Nobody has to remember, and there is no new code. You get more reports, and an agent can still skip the step.
- **1b** Add a script that won't let a run finish without the review. It can't be skipped, but every clean run pays for it too. Removing it later means a new release to every client.
- **1c** Build nothing and close #1051. CastrumS keeps asking by hand, and forgotten bugs stay unreported.

```
affects 2 decisions in 1 chart
1a  run ──> bug ──> agent offers a report ──> run goes on
1b  run ──> last step ──> review ──> finished
                          no review ──> STOP
1c  run ──> finished ──> someone remembers to ask, or not
```

How to choose: 1a is the safe one. Pick 1b only if a skipped review would really cost you.

Pitfalls avoided: 1a avoids a script stopping good runs. 1b avoids a forgotten review. 1c avoids extra reports.

Steers: run-review (text or script, what proves it works).

### 2 · When should the agent bring it up?

A long run gets its chat shortened on the way, and the framework clears most problem records after each step. By the end, the agent may not remember a bug from the start.

Research: better-than-training · `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `deleteBlueprintPhaseRecords`, read 2026-12-11 · most problem records are deleted as each step closes · made 2a the pick over the end review #1051 asks for

- **2a (recommended)** When it happens. The agent adds it to the problem list it already shows you when a step goes wrong. The details are fresh, but you may get a question mid-run.
- **2b** Once, at the end, as #1051 asks. No interruptions, but early bugs can be lost.
- **2c** Both. Catches the most, and asks you the most.

```
affects 2 decisions in 1 chart
     step 1      step 2      step 3      end
2a   bug ─> ask  ok          bug ─> ask
2b   bug         ok          bug         ask once
2c   bug ─> ask  ok          bug ─> ask  ask again
```

How to choose: pick 2b if people leave runs alone and hate questions.

Pitfalls avoided: 2a avoids forgotten bugs. 2b avoids interruptions. 2c avoids both gaps in catching, at the price of more questions.

Steers: run-review (where the lines go, whether the agent must keep a list).

### 3 · Who says yes before a report is posted?

A posted report lands on GitHub and becomes work for you.

Research: practitioner · Daniel Stenberg, who runs curl, https://daniel.haxx.se/blog/2025/07/14/death-by-a-thousand-slops/, read 2026-12-11 by B and C · once AI reports came in freely, only about 5% were real · made 3a the pick

- **3a (recommended)** The person running the project, as #1051 asks. One yes per report, so a wrong one gets caught. An unanswered one isn't posted.
- **3b** Nobody. The agent posts it alone. Nothing is missed, but you sort out the wrong ones.

```
affects 2 decisions in 1 chart
3a  bug ──> draft ──> person: yes ──> GitHub
                      person: no  ──> dropped
3b  bug ──> GitHub ──> you sort it out
```

How to choose: 3a is the safe one. Pick 3b if runs happen with nobody watching.

Pitfalls avoided: 3a avoids wrong reports reaching you. 3b avoids reports waiting for an answer.

Steers: run-review (the wording of the offer, what happens when nobody answers).

### 4 · Which bugs count?

Some bugs go away when the agent tries again. #1051 names one: a step refused to close, then closed on a retry.

Research: better-than-training · search of all framework reports, read 2026-12-11 · that bug appears only inside #1051, so nobody reported it on its own · made 4a the pick

- **4a (recommended)** Every framework bug, even one a retry fixed. These are the ones people forget. Expect a few that were only bad luck.
- **4b** Only bugs that stopped the run or hurt the client's site. Fewer reports, but the small repeating ones stay hidden.

```
affects 2 decisions in 1 chart
                              4a        4b
stopped the run               report    report
hurt the client's site        report    report
went away on a retry          report    -
the client's own mistake      -         -
```

How to choose: pick 4b if you want fewer reports for now.

Pitfalls avoided: 4a avoids a repeating bug staying hidden. 4b avoids one-off flukes.

Steers: run-review (what the agent looks for, how many reports you get).

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check: B prefers one offer at the end, because clean runs shouldn't get questions. C agrees with 2a. B says building nothing is fine if only CastrumS wants this. Both wanted a "still broken?" check, but they were working from my wrong number.

## Findings

Consultant returns: slots/signposts-B.md, slots/signposts-C.md (no rebuttal pass).

A's checks, 2026-12-11:

- `gh issue list --search "author:CastrumS"`: 400 reports since 2026-10-26, 390 closed as completed, 1 duplicate, 1 not planned, 8 open. Closing comments of the 69 closed reports numbered #895 to #1057: 66 "delivered by <leaf>", and #954 (decided not to change), #914 (already fixed), #896 (not a defect).
- The 48 reports #1010 to #1057: 29 by ivanjuras, 18 by CastrumS, 1 by mblazeka00. The 19 closed as dead on 2026-12-10 are all by ivanjuras, 12 of them titled "Test rescued by rerun". A's statement to the operator that this noise argued against #1051 was wrong, and both briefs carried it through INTAKE.md.
- `deleteBlueprintPhaseRecords` deletes the closing phase's dispatch records and non-failed attempts. Failed attempts outlive the close.
- `.claude/workflow/orchestrator/parallel.md` sends "a proven checker mismatch" to `/seed-issue`; `.claude/docs/architecture.md` says framework fixes travel through `/seed-issue`. seed-issue is a machine skill from akrogon, not shipped by the framework.
- A title and body search of those 400 reports found no Windows report.

## Taken

Operator, door t4vv, 2026-12-11, verbatim: "1a - I want to know how that will look like? Are we going to change the seed issue skill, or do we update the framework main instance orchestrator? How does it go? | 2a | 3a | 4 - just the systemic problems that create a problem in the system. Think about it as a systems thinker: how is this presenting a potential problem for the future? Think about all the reinforcing and balancing loops that depend on this issue and whether it really needs to be fixed or it's not an issue at all. |"

Account: 1a, 2a, 3a, and a free-text 4 that replaces 4a and 4b. The session prioritizes a few lines of instructions, an offer when the problem happens, the person's yes before posting, and only systemic framework problems judged by the agent. It gives up a script that guarantees the step, an end-of-run review and reports of one-off faults. Traps avoided: 1a a script stopping good runs; 2a forgotten bugs; 3a wrong reports reaching the operator.

A's reading of 4: the test is the agent's own reasoning at the moment it meets a problem, so a retry that clears the problem neither counts it in nor out.

A's answer to the question in 1: the framework's orchestrator instructions change; seed-issue does not, because it is akrogon's and files what someone already chose to file.

## Needs

none

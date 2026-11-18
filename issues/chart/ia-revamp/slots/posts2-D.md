# Social posts, round 2: builders audience (slot D)

2026-11-16. 21 text-only drafts, first person. The post is the body in `>` lines, and its first line is the hook. No threads: every X post fits one post. The client is "a local service business" at most. CTA target is tamdoma.ai, "Get a founder's first take".

Angles used (P1-P7): P1 = B2, P2 = B3, P3 = B6 with B5, P4 = B1, P5 = B4, P6 = B9, P7 = B8. B7 is dropped. Round 1 covered its numbers (A5), and it teaches the least on its own.

## Check before posting
- C1 "3 of 88" is from the brief. I found the checksum fix (provider-marking PM8) and not the count. Confirm it against the capture report.
- C2 The literal `PENDING` value is from the brief. I did not find it in the readiness files I searched. Confirm the wording.
- C3 P1 and P6 describe fixes that the fork records as taken (PM8, PM9). Confirm both are built before posting. If not, write "the fix I am building".
- C4 P3 says a reviewer recorded a verdict per keyword. That is the provider-marking leaf's check step. Confirm it ran.
- C5 P4: "three consultant models from three different companies" is true of the consultants. The lead model shares a maker with one of them, so do not write "four makers".
- C6 The site lines ("Get a founder's first take", a written first take within one working day) are from the brief. I did not open the site.

---

## P1 The agent retyped the data

### P1 Facebook
Hook: My agent changed 3 of 88 files while saving them. 2 of the 3 looked normal.
> My agent changed 3 of 88 files while saving them. 2 of the 3 looked normal.
>
> The step was simple. A script reads a web page and prints structured data. The agent saves that data to a file.
>
> I assumed "save" meant copy. It did not. The agent read the output and typed it out again. In 3 of 88 saves, what it typed was not what the script printed. 2 of those passed every shape check I had.
>
> The fix was not a better prompt. The script now prints a checksum of its own output. The save step recomputes the checksum from what it was handed and refuses to save on a mismatch.
>
> What I took from it: a model rewrites by default. If a step has to pass data through unchanged, do not ask the model to be careful. Make a changed copy impossible to save.
>
> If you build agents, list every place where a model carries data from one tool to another. Each one can do this.

- CTA: "Where does a model carry data between two tools in your workflow? Tell me and I will say how I would check it."
- Note: text only. Post in builder and agency-owner Groups where rules allow. Answer comments in the first hour.

### P1 X (single post)
Hook: My agent changed 3 of 88 files while saving them.
> My agent changed 3 of 88 files while saving them. 2 looked normal.
>
> It was retyping tool output instead of passing it through.
>
> Fix: the tool prints a checksum, the save step recomputes it and refuses a mismatch.
>
> Don't ask a model to copy carefully. Make a bad copy unsavable.

- CTA: none in the post. Link to tamdoma.ai in a reply.
- Note: keep the link out of the main post.

### P1 LinkedIn (text post)
Hook: My agent changed 3 of 88 files while saving them. 2 of the 3 looked completely normal.
> My agent changed 3 of 88 files while saving them. 2 of the 3 looked completely normal.
>
> I run an agentic workflow that builds websites for local service businesses. One step reads web pages and saves what is on them. Later steps decide things from those files.
>
> The step looked safe. A script reads the page and prints structured data. The agent takes that output and calls a second script to save it.
>
> I assumed the agent would hand the output over untouched. It did not. It read the output and typed it again. Most of the time the retyped version was identical. In 3 of 88 saves it was not. 2 of those 3 had the right shape, the right fields and believable values. No format check would catch them.
>
> I did not fix this with a stricter prompt. "Copy exactly" is a request, and a model can fail a request.
>
> The fix is in the scripts:
>
> 1. The page script prints a checksum of its own output.
> 2. The save script recomputes the checksum from what it receives.
> 3. If they differ, it refuses to save and names the item.
>
> A retyped page can no longer be saved as good.
>
> Three things you can use today:
>
> - A model paraphrases by default. Treat every hand-off through a model as a possible edit.
> - Check the result, not the file shape. All 3 bad files had a valid shape.
> - Where data must pass through unchanged, make a changed copy impossible to save. Do not rely on the model being careful.
>
> If you have agents moving data between tools, count how many of those hand-offs you can prove were exact.

- CTA: "If you want a second pair of eyes on your agent pipeline, the link is in the first comment."
- Note: link in the first comment, not the body. Stay for 60 to 90 minutes and reply.

---

## P2 Approvals cannot be relayed

### P2 Facebook
Hook: "The human approved it" is the easiest sentence for an agent to get wrong.
> "The human approved it" is the easiest sentence for an agent to get wrong.
>
> In a multi-agent setup, approvals travel. I say yes to one agent. It tells another, "the operator approved". Two hops later nobody knows what I said, or whether I said it.
>
> So in my workflow an approval cannot be relayed. When one agent tells another that I approved something, the second agent opens my own session transcript and checks that I typed those words. It then quotes them word for word in the record.
>
> Two more rules sit next to that one.
>
> Every paid step has a written grant with a hard bound. One of today's reads "at most $5.00 and 80 requests". Another allowed 6 recorded runs, and the work log counts them down to "this is the last grant run".
>
> And when an approval is missing, the field holds the literal value PENDING, and the tool refuses to start.
>
> One thing to copy: store approvals as the exact quote plus a number, never as the word "approved".

- CTA: "How do your agents know you really said yes? I am curious what others do."
- Note: text only. A question at the end fits Groups well.

### P2 X (single post)
Hook: In my agent setup, "the human approved" is never taken on trust.
> In my agent setup, "the human approved" is never taken on trust.
>
> The receiving agent opens my own transcript and checks I typed the words.
>
> Every paid step has a written limit: dollars, requests or runs. No approval means the field says PENDING and the tool will not start.

- CTA: none. Link in a reply.
- Note: single post.

### P2 LinkedIn (text post)
Hook: One agent told another "the human approved". My rule: go and check that the human typed it.
> One agent told another "the human approved". My rule: go and check that the human typed it.
>
> Once you have more than one agent, approvals start to travel. I approve something in one session. That agent passes it on. The next agent passes it on again. Each hop can shorten it, widen it or get it wrong.
>
> "Approved the test run" becomes "approved the runs". Nobody lied. The message was just retold.
>
> Here is how I stopped that.
>
> 1. Approvals cannot be relayed. An agent that is told "the human approved" opens my own session transcript and finds the words I typed. If the words are not there, there is no approval.
> 2. The record holds my exact words, in quotes, with the time. Not a summary.
> 3. Every paid step has a written grant with a bound. Dollars, API requests or runs. One grant from today: at most $5.00 and 80 requests. Another: at most 6 recorded runs. The work log counts each use, and one entry reads "this is the last grant run".
> 4. A missing approval is a literal PENDING value in the file. The tool reads the file and refuses to start.
>
> The fourth rule matters most. An agent cannot talk its way past a file that says PENDING. The check is in the tool, not in the agent's judgment.
>
> What you can take without building any of this:
>
> - Write approvals as a quote plus a number. "Yes, up to $5 and 80 requests" can be checked. "Approved" cannot.
> - Count spend against the grant in the log, every time, whatever the outcome.
> - Put the stop in the tool, so it does not depend on the agent remembering.
>
> Money and direction stay with a person. The agents do the rest.

- CTA: "I write a first take on agent processes for teams that ask. Link in the first comment."
- Note: link in first comment. Reply for the first 60 to 90 minutes.

---

## P3 Every check passed and the output was wrong

### P3 Facebook
Hook: Every check passed. The output said "mosquito mosquito control".
> Every check passed. The output said "mosquito mosquito control".
>
> My workflow picks a main keyword for each service of a local business. Search numbers for one town are small and come in steps, so many keywords tie.
>
> My script broke ties by alphabet. It picked "mosquito mosquito control" and "exterminator and fleas" as main keywords. The file was valid. The numbers were real. Nothing failed. I found it by reading the output.
>
> The first idea for a fix was a word list: a good keyword contains a hiring word. That fails too. "Wasp removal" has no such word and is a fine thing to hire someone for. A list built for one trade breaks in the next.
>
> What I do now: scripts check what a script can know. The file is complete, the keyword is in its group. A reviewer agent judges the rest. It records a verdict for every keyword against four written tests.
>
> A regex cannot tell you a phrase is nonsense. Something that can read has to.

- CTA: "What was your worst 'all checks green, output wrong' moment?"
- Note: text only. The quoted keywords are the hook, keep them in line one.

### P3 X (single post)
Hook: All checks passed. Main keyword picked: "mosquito mosquito control".
> All checks passed. Main keyword picked: "mosquito mosquito control".
>
> Ties were broken by alphabet. Valid file, real numbers, nonsense result.
>
> Scripts can check that output is complete. Whether it is good needs a reader. I use a second agent, one verdict per item.

- CTA: none. Link in a reply.
- Note: single post.

### P3 LinkedIn (text post)
Hook: Every check passed. The main keyword was "mosquito mosquito control".
> Every check passed. The main keyword was "mosquito mosquito control".
>
> This is the failure I worry about most in agent work. No error, no red test. Just output that looks finished and is wrong.
>
> What happened: my workflow picks one main keyword per service for a local business. For a single town the search numbers are small and reported in steps, so a lot of keywords tie. My script broke ties by alphabet.
>
> Results included "mosquito mosquito control" and "exterminator and fleas". The file had the right shape. Every number was real. Every automated check was green. I caught it because I read the output.
>
> The tempting fix is another automated check. I considered a word list: a good keyword must contain a hiring word such as "company" or "service". One of my reviewer models pointed out that "wasp removal" fails that list and is a perfectly good keyword. A roofer or a plumber would need a different list again.
>
> So I split the work by what each side can know.
>
> Scripts check function: the file is complete, each keyword belongs to its group, nothing is blank, costs are recorded. Strict format only where text is run exactly as written, such as commands, numbers and paths.
>
> A thinking agent judges quality: a reviewer reads every main keyword and records a verdict against four written tests. It names who you hire. It names the whole service. It has no filler words. It reads like normal words.
>
> Two things to take away:
>
> - If your check demands exact words, it will pass nonsense and block good work. Check function with code and quality with a reader.
> - Green tests tell you the output is valid. Somebody still has to look at whether it is right.

- CTA: "Link to how I work is in the first comment."
- Note: link in first comment. Good one to ask builders for their own examples.

---

## P4 One model agrees with itself

### P4 Facebook
Hook: One model reviewing its own work mostly agrees with itself. So I use three from different companies.
> One model reviewing its own work mostly agrees with itself. So I use three from different companies.
>
> Every open question in my workflow goes through the same steps. Three consultant models, each from a different company, look at the real code and data. Each writes its own answer first. Then each reads the others and writes where it disagrees. Then each checks the final wording.
>
> A lead picks, with reasons. A disagreement that loses is not deleted. It stays in the record, marked "held", with the name of who held it. One consultant's view is given extra weight where a new idea is needed.
>
> A real example from today. One consultant wanted a fixed word list to spot hiring keywords. It was rejected in writing, because the list only works for pest control.
>
> You can try a small version of this tomorrow. Ask a second model from another maker to find what is wrong with the first one's answer, and make it cite the file and line.

- CTA: "Do you use a second model to review the first? What changed when you did?"
- Note: text only. Do not name the model makers unless you want that discussion.

### P4 X (single post)
Hook: One model reviewing itself mostly agrees with itself.
> One model reviewing itself mostly agrees with itself.
>
> I send every open question to three models from three different companies. Each answers alone, then rebuts the others in writing. A lead picks with reasons. Losing views stay on record as "held".

- CTA: none. Link in a reply.
- Note: single post.

### P4 LinkedIn (text post)
Hook: I stopped asking one model to check its own work. Three models from three companies now argue in writing.
> I stopped asking one model to check its own work. Three models from three companies now argue in writing.
>
> A model that wrote an answer tends to defend it. Asking the same model "are you sure?" mostly gets you the same answer with more confidence.
>
> In my workflow every open question, I call it a fork, goes through three rounds.
>
> 1. Map. Three consultant models, each from a different company, read the real code and data. Each writes its own answer without seeing the others.
> 2. Rebut. Each reads the merged answers and writes only where it disagrees, with file and line.
> 3. Final check. Each checks that the final wording says what was decided and can be built.
>
> A lead model picks, and has to give reasons. Disagreements that lose are kept in the record as "held", with who held them. One consultant is weighted more where the question needs a new idea.
>
> A real case from today. The question: how do we tell a "ready to hire" search from an "I am just reading" search? One consultant proposed a fixed list of hiring words. It was rejected in writing. The list fit pest control and would break for a roofer or a plumber, and one of our own tests already used a good keyword that the list would refuse.
>
> A single model would have shipped the list.
>
> What you can use without my setup:
>
> - Have a model from a different maker review the first model's answer.
> - Make the reviewer write only disagreements, each with evidence you can open.
> - Keep the losing arguments. They are the first place to look when the decision turns out wrong.
>
> A person still approves money and direction. The argument just means fewer bad ideas reach that person.

- CTA: "If you are setting up multi-model review, I can give you a written first take. Link in the first comment."
- Note: link in first comment. Reply for 60 to 90 minutes.

---

## P5 Record real runs

### P5 Facebook
Hook: I do not mock my agents in tests. I record one real run and replay it.
> I do not mock my agents in tests. I record one real run and replay it.
>
> A mocked model answer tests what I imagine the model will say. It does not test the agent.
>
> So for each test case I run the real thing once. A real model session and real paid API calls. Everything is saved: the plan, every API answer, the model's output and the cost. The tests then replay that recording.
>
> When I change the agent's instructions, the recording is out of date and I record again. Saved API answers are loaded first, so a new recording makes no new paid calls. API cost: $0. The model run costs about $0.86.
>
> For scale, the API answers in that recording cost $0.63 to buy the first time.
>
> The replay test also fails when the plan no longer matches the recording, which tells me when to record again.
>
> If you test agents, save the paid answers the first time. It makes every later test run close to free.

- CTA: "How do you test agents that call paid APIs?"
- Note: text only. Real prices get replies from builders.

### P5 X (single post)
Hook: I do not mock my agents in tests.
> I do not mock my agents in tests.
>
> I record one real run: real model session, real paid API answers. Tests replay it.
>
> When instructions change I record again. Saved API answers are reused, so the re-record costs $0 of API and about $0.86 of model time.

- CTA: none. Link in a reply.
- Note: single post.

### P5 LinkedIn (text post)
Hook: I test agents by recording one real run. A re-record costs me $0 in API fees and about $0.86 in model time.
> I test agents by recording one real run. A re-record costs me $0 in API fees and about $0.86 in model time.
>
> The usual way to test an agent is to mock the model: write the answer you expect and check the code around it. That tests your guess about the model. The model's real behaviour, with your real instructions, is never in the test.
>
> What I do instead:
>
> 1. Run the real skill once for each test case. Real model session, real paid API calls, real business data.
> 2. Save all of it. The plan, every API answer, the model's output, the model and API cost.
> 3. Tests replay the recording. They check what the scripts build from it.
> 4. When the instructions change, the recording is stale. I record again.
>
> The part that keeps this cheap: saved API answers are loaded into the new run first. If the agent asks the same question, it gets the saved answer and no paid call is made. On my last re-record the API cost was $0 and the model run was about $0.86. Buying those answers the first time cost $0.63 for 7 requests.
>
> The replay test fails when the plan or the input list no longer matches the recording. So the test itself tells me when a recording is out of date.
>
> Each recorded run is also counted against a written limit, for example at most 6 runs for one piece of work. Recording is cheap. It is not unlimited.
>
> What you can use:
>
> - Save paid API answers the first time you buy them, keyed by the request.
> - Record real model output for tests and write down what makes a recording stale.
> - Put a number on how many recorded runs a task may use.
>
> A test that never ran the real model does not tell you much about the agent.

- CTA: "Link to how I work is in the first comment."
- Note: link in first comment.

---

## P6 Shell timeouts break agents

### P6 Facebook
Hook: A 4-minute pause in my agent took 10 minutes. The cause was a shell timeout.
> A 4-minute pause in my agent took 10 minutes. The cause was a shell timeout.
>
> My agent had to wait 240 seconds between two batches of work. The wait was chained after a save command, in one shell call.
>
> The tool allows one call 120 seconds by default. The call hit the limit and was moved to the background. The measured gap was 606 seconds, not 240.
>
> Nothing crashed. The work was just late, and my timing test failed.
>
> The fix is plain. The wait script now sleeps for at most about 100 seconds per call. Then it prints how much wait is left and the exact command to run again. The agent repeats it until the wait is done. No call needs more than the default limit.
>
> If you build agents that run shell commands: any single call that can outlast the tool's timeout will go wrong at some point. Split long waits into short calls that say what to run next.

- CTA: "Has a tool timeout ever quietly changed what your agent did?"
- Note: text only. Small and practical, good for builder Groups.

### P6 X (single post)
Hook: My agent's 4-minute pause took 10 minutes.
> My agent's 4-minute pause took 10 minutes.
>
> The wait ran in one shell call. The tool's limit is 120 s, so the call got backgrounded.
>
> Fix: each wait call sleeps under 100 s, then prints the time left and the same command to run again.

- CTA: none. Link in a reply.
- Note: single post.

### P6 LinkedIn (text post)
Hook: A planned 240-second pause in my agent measured 606 seconds. No error anywhere.
> A planned 240-second pause in my agent measured 606 seconds. No error anywhere.
>
> One step in my workflow has to wait between two batches of work. The wait was 240 seconds. I wrote it the obvious way: save the result, then wait, in one shell call.
>
> The agent's shell tool gives one call 120 seconds by default. The call ran past that and was moved to the background. The pause that should have been 4 minutes came out at about 10.
>
> Nothing failed loudly. The run finished. Only a timing check on the recording showed it: one gap of 245.6 seconds, which passed, and one of 606.4 seconds, which did not.
>
> The other option was a 600-second timeout for that one call. I dropped it. It keeps a long call in the design, and the next long wait breaks the same way.
>
> The fix I took:
>
> 1. The wait script sleeps for at most about 100 seconds per call.
> 2. It prints how much wait is left, and the exact same command.
> 3. The agent runs that command again until the script says the wait is done.
>
> No call needs more than the default limit, so there is nothing to background.
>
> What you can use:
>
> - Find every tool call in your agent that can run longer than the tool's timeout. Each one will misbehave eventually.
> - Do not raise the timeout. Make the call short and repeatable.
> - Have the script print the next command. The agent then does not need to remember where it was.
> - Measure the timing in a test. I only knew because the recording had timestamps.

- CTA: "If your agents run long jobs and sometimes stall, I can give you a written first take. Link in the first comment."
- Note: link in first comment.

---

## P7 The pipeline

### P7 Facebook
Hook: In my agent workflow nothing gets built until its open questions are closed.
> In my agent workflow nothing gets built until its open questions are closed.
>
> Most agent projects I see start with "build this" and hope. Mine starts with a list of what is not decided yet.
>
> The steps:
>
> 1. My notes become a chart of open questions.
> 2. Each question is argued by several models and settled, with reasons.
> 3. Settled questions become small contracts. Each has a brief, a design and a readiness file that holds the spending limits.
> 4. Separate agents plan, build, review and merge. The one that builds is not the one that reviews.
> 5. A watcher runs every 20 minutes and keeps the work moving. It never restarts a piece that stopped for a human decision.
>
> The last rule is the one people skip. An agent that restarts work a person paused will spend money the person did not approve.
>
> If you take one thing: write down the open questions before any agent writes code.

- CTA: "What does your agent do when it is stuck waiting on you?"
- Note: text only. Post last in the week.

### P7 X (single post)
Hook: How I get agents to finish real work.
> How I get agents to finish real work:
>
> Notes become open questions. Settled questions become small contracts with spending limits. Separate agents plan, build, review, merge.
>
> A watcher checks every 20 minutes. It never restarts work that stopped for a human decision.

- CTA: none. Link in a reply.
- Note: single post.

### P7 LinkedIn (text post)
Hook: My agents do not start with "build this". They start with a list of what is not decided.
> My agents do not start with "build this". They start with a list of what is not decided.
>
> Here is the whole pipeline I ran today, in order.
>
> 1. Chart. My notes become a chart of open questions. Nothing is built at this stage.
> 2. Settle. Each question goes to consultant models from different companies. They answer, rebut each other and check the final wording. A lead picks with reasons.
> 3. Contract. A settled piece of work becomes a small contract. It has a brief that says what is done and how we will know, a design, and a readiness file with every approval and spending limit.
> 4. Plan, build, review, merge. Each is done by a separate seat. The agent that builds does not review its own work.
> 5. Watch. A watcher runs on a 20-minute timer and checks every open piece of work. If one has stalled, it gets it moving.
>
> One rule in step 5 matters more than the rest. The watcher never restarts work that stopped for a human decision. If a piece is waiting for me to approve money or pick a direction, it waits.
>
> Without that rule an always-on agent is a way to spend money you did not approve.
>
> Today this pipeline caught four things before they reached a client: an agent retyping data, a nonsense keyword that passed every check, a shell timeout that stretched a 4-minute pause to 10, and a word list that only worked for one trade. I wrote about each one this week.
>
> None of those were caught by a smarter model. They were caught by structure: written questions, separate reviewers, checks in scripts, and a person on money and direction.
>
> If you take one thing: before any agent writes code, write down what is still undecided. Most agent failures I see are an undecided question that an agent answered on its own.

- CTA: "Machines do the work. 50+ years do the thinking. If you want a founder's first take on your agent process, the link is in the first comment."
- Note: post last. It points back to the other posts, so they must be up. Link in first comment.

---

## Posting order for the week
One angle per day on all three platforms.

| Day | Angle | Why here |
|---|---|---|
| 1 | P1 | Strongest hook, one clear fix. |
| 2 | P3 | Second "silent failure" story, widens the point. |
| 3 | P2 | Approvals and spend, the most unusual rule. |
| 4 | P6 | Short and practical. |
| 5 | P5 | Testing, with real prices. |
| 6 | P4 | Multi-model review. |
| 7 | P7 | The whole pipeline, points back to the week. |

- LinkedIn: put the link in the first comment and stay for 60 to 90 minutes.
- X: one post a day. Links go in a reply.
- Facebook: page reach is low, so share P1, P6 and P7 into builder or agency-owner Groups. Three Group posts, not seven.
- No posting hours are given, because the research in the brief has none.

# Check retirement, blind notes slot C

Repo read at main 35ac65ec9, 2026-10-16. Outside source read today: Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them" (2016-05-27), https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html.

Where blocks are recorded today, because everything below builds on it: hook blocks are only printed (`emit` to stdio, `.claude/hooks/infrastructure/hook-logger.ts:36-46`) — they survive inside session transcripts and nowhere else; the one structured exception is the effort guard's decision file under `.spec/orchestrator` (machine state, not repo evidence). Contracts-verify findings exist only inside verify run logs, indexed from outside by `issues/verify-runs.jsonl` (command, exit, log path, leaf, sha). Test reds have the richest record: `issues/red-records.jsonl` (opened/notice events with unit, provenance, first-seen sha) and `issues/timings.jsonl` (6,122 rows of per-check timings). Completion failures live in dispatch records and triage problems in hook state (machine-local). So today "when did this check last catch something real" is answerable for tests (red-records), partially for verify findings (grep of logs), and not at all for hook blocks — the largest blocking surface has the worst memory. That asymmetry drives Q1.

# Q1 Recording what a check catches

## Pick

Two records, both small, neither a new registry of checks:

1. **Defect prevented: written where the check already lives, at creation.** Every blocking check names the defect it prevents in the place its author already writes — the rule file's header comment (hook rules already carry one, e.g. `pending-log-read.ts:1-7`), the finding kind's doc entry (contracts-verify), the test's name or a one-line comment (tests), the gate's entry in its skill's `verification-gates.json`. No inventory file: a retirement reviewer enumerates checks from the rule folders and gate files themselves, which cannot be forgotten the way a registry entry can. A check that cannot state its defect in one sentence at creation does not land — that is the admission price, paid once by its author, in prose the next reader was going to need anyway.
2. **Last catch: one append-only block ledger for the surfaces that today record nothing.** The enforcement engine is the single chokepoint for hook blocks: when a rule result blocks, the engine appends one line to `issues/check-blocks.jsonl` (modeled on `red-records.jsonl`'s event shape, which already proves the format in this repo): timestamp, repo-relative file or skill, rule id and block code, git sha. Contracts-verify findings need no new record — they are already retrievable through `verify-runs.jsonl`'s log paths, and the review greps those logs by finding kind. Tests need none: red-records is their ledger. The hook ledger is the only genuinely new record, and it is written by the one engine call site, not by 34 rule files.

"Real catch" versus "block on valid work" is **not** recorded at block time — nobody knows it then. It is classified at review time (Q2), by the reviewer sampling a check's recent blocks and reading what happened next, which is already recorded: the subsequent commit (git log on the named file), the fix-round cause word in the pilot ledger, a residue acceptance. A block after which the artifact's behavior or content changed to fix something real counts real; a block after which only declarations, formatting or the check itself changed counts form. The classification is judgment over ~10 sampled blocks, recorded as the review's outcome line (Q2), not as per-block bookkeeping every agent must maintain in the hot path.

Defect prevented by the ledger itself: retirement reviews conducted on memory and vibes (today's only option for hook checks). Valid variation it must accept: blocks during a deliberately broken deliberate-break test run — they land in the ledger like any other, and the sampler must be able to see and exclude them, which the sha and skill fields allow. Removal: if two review cycles pass and nobody has read the ledger, delete the append (one call site) and admit the review is judgment-only; the file is append-only evidence, so nothing downstream breaks.

## Rejected options

- A central check registry (one file listing every check, its defect and its last catch): a fourth declaration of facts the rule files already state, guaranteed to drift, and systemic-structure's "no new registry file" binding is against exactly this shape.
- Recording real-vs-form at block time by asking the blocked agent: the blocked party grading its own blocker, at the moment it least wants bookkeeping, on every block. Label quality would be worse than sampling later.
- Counting catches per check from test names or finding kinds alone: test reds already have red-records, but a passing suite records nothing when a check catches a defect *in a test* — that is a fixture doing its job, not evidence about production value. Production catches are the hook and verify blocks; count those.

## Evidence

- practitioner (repo code) · `.claude/hooks/infrastructure/hook-logger.ts:36-46` (emit is print-only), `pretool-skill.ts` guard-decision append (one structured exception, machine-local), `issues/red-records.jsonl` (18 rows, opened/notice events with provenance), `issues/verify-runs.jsonl` (159 runs with log paths), `issues/timings.jsonl` · the recording gradient above, and the working event-ledger precedent to copy.
- practitioner (outside) · Google Testing Blog (above) · Google's flakiness tooling quarantines automatically but explicitly warns quarantine "could easily mask a real race condition" — recording exists so a human decision has data; the recording itself decides nothing. Worth hearing because they run the largest known corpus and still keep a human-owned bug per quarantined test.

## Pitfalls and what removes each

The ledger becomes a new stock that grows without being read (the map's R1 loop in miniature). Removed by Q2's cadence being the only reader and by the ledger's own sunset test being the same as any check's: if two reviews pass without opening it, delete the append. A second pitfall: sampling bias — blocks on work that was then abandoned look like false positives. The sampler reads the linked leaf outcome in `log.jsonl` before classifying.

## Question I would ask

Should contracts-verify findings get the same one-line append (kind, file, sha) so sampling covers them without log archaeology, or is grep over `verify-runs` logs at review time enough? It roughly doubles the ledger's value for one more call site, at the price of touching a second tool.

# Q2 Who retires a quiet check, on what evidence

## Pick

A scheduled review, an operator decision, and an automatic demotion that the operator can renew — in that order, because each piece covers the failure of the previous one:

- **Trigger (the "while"):** exposure-based, not calendar alone. A check becomes reviewable when it has had the opportunity to catch and didn't: 90 days since its last real catch *or* its last review, whichever is later, **and** at least ~200 covered runs in that window (dispatches for a hook rule, verify runs for a finding kind, test runs for a test — all countable from `log.jsonl`, `verify-runs.jsonl`, `timings.jsonl` and the Q1 ledger). A rarely-exercised check (a skill dispatch that happens monthly) cannot go quiet in 90 days in any meaningful sense; the run floor is what stops the calendar from retiring it.
- **Evidence pack:** an agent prepares it; nobody self-certifies. It shows: blocks in window (count + the real/form classification of a sample of up to 10, per Q1), last real catch with its artifact, what the check still uniquely covers (or which newer check/loader now covers it), and the cost side if measurable (its share of fix rounds labelled form-only in the pilot ledger's cause words).
- **Outcomes:** keep; demote to a reviewer note (the check stops blocking, its defect sentence moves into the relevant skill or review doc as a named thing to look for — judgment replaces enforcement); retire (delete). 
- **Decision and default:** the operator decides in batch at a scheduled review (align it with the existing learn-issues pass — same sitting, same diff discipline). But if a check comes due and is not reviewed within one further window, it demotes itself to a note automatically; the operator renews it back to blocking with a one-line keep decision recorded at review. This is the outflow the system has never had: retention becomes the action requiring a human, not removal. Changing what blocks stays an operator decision in substance — non-renewal is a decision by letting the date pass, made visible in the review list before it happens, never a silent code change mid-run (demotion lands as an ordinary diff the operator sees).
- **Protected class, exempt from automatic demotion and from quiet-counting entirely:** checks whose failure is rare by design and catastrophic or irreversible when it fires — identity/target/approval before protected actions (pilot-locked), secret handling and redaction, version pins on outside tools, destructive-operation confirmations, anything guarding money, DNS or production deploys. Membership is a named list in the check's own header (`protected: <scenario in one line>`), granted sparingly at the same review; a protected check is reviewed for *still being able to fire* (a deliberate-break test) instead of for catches. Silence is its success state, and the review asks "if this fired tomorrow would it work", not "when did it last fire".

Defect prevented: two symmetric ones — dead checks taxing every run forever (today's state: 0 "Applied" lines show the lesson ratchet only turns one way), and a quiet guard on a rare catastrophe being deleted for the sin of working. Valid variation: a check that catches something real on its first review cycle keeps blocking with no ceremony beyond the evidence pack noting it. Removal of the mechanism itself: if two review cycles produce no demotions and no retirements because everything is either catching or protected, the cadence is ceremony — fold the list into the learn pass permanently and drop the separate review.

## Rejected options

- Pure automatic demotion/removal on the window: a check that fires rarely because it works (deterrence is unobservable in block counts) gets deleted for succeeding, and nobody with context ever saw the decision. The pilot's own outcome set exists because silent success and silent failure look identical.
- Pure operator-per-check decisions with no trigger: 34 hook files, 23 finding kinds and hundreds of tests will never each get a hearing; this is today's equilibrium and the stock only grows. The trigger and the default-demotion are what make the review happen at all.
- Retire by age of the check or by the age of its authoring leaf: age correlates with nothing; exposure and catches are the evidence.

## Evidence

- practitioner (repo records) · merged Agreed facts from this session's counts: nothing drains the guard stock, no check carries a last-caught record or retirement rule (A,B,C); `learnings/` has 0 "Applied" lines in 159 history files (A count, re-grepped by me today: 0) — the existing manual outflow exists on paper and has never once run, which is the strongest available evidence that a purely manual trigger will not fire either.
- better-than-training · Google Testing Blog (above) · at scale, automatic quarantine (removal from the critical path) plus a filed bug for a human is the working pattern; the tool does not delete, and the warning that quarantine can mask a real bug is why demotion here lands as a reviewer note with the defect named, not as silence. Where it flips: Google's corpus gives statistical flakiness detection we cannot replicate at 433 leaves; we have judgment where they have volume, hence sampled classification instead of rates.
- lock · pilot Taken 1a/4a · cause words per repair round by a separate reviewer are already the pilot's evidence discipline; Q2's evidence pack reuses that muscle instead of inventing a second classifier.

## Pitfalls and what removes each

The protected list becomes a refuge: every check author claims catastrophe. Removed by granting protected status only at review, never at creation (a new check starts unprotected whatever its author writes; the header line is a claim the review confirms), and by the deliberate-break test a protected check must pass to stay listed. The second pitfall is review theater — packs rubber-stamped in batch; removed by the sample being read aloud in the pack (ten blocks, named artifacts), which is hard to fake quickly and easy to spot-check.

## Question I would ask

What is the operator's batch size for one sitting — if a review presents 40 due checks, does the sitting decide all 40 or does the queue carry over with demotion suspended for the carried ones? The answer determines whether the trigger window should also cap how many checks can fall due in one cycle (stagger by creation date) so the first review is not a 200-item wall.

# Q3 The lesson rule's Retire clause

## Pick

Yes, change it — from "a running mechanical guard on every reachable path" to a short ladder, cheapest sufficient rung first, with the same evidence bar at every rung (a leaf lands it, the `Applied ... by <file:line>: <what stops it>` line is appended in the same diff):

1. **The mechanism is deleted** — the illegal state cannot be produced (a field removed, a writer replaced by a typed module).
2. **A reader or writer fails loudly at the point of use** — a loader that refuses the bad shape, a script that halts named on the bad input. The file-shapes loader is this rung's template.
3. **A mechanical guard** — today's only rung (hook rule, contracts-verify finding, blocking test).
4. **A review note** — allowed only when the lesson is judgment-shaped (learn-issues' "Stays" class already exists for these): the lesson line retires only if the note lands where the decision is actually reviewed (the skill doc or checklist the actor or reviewer reads at that moment), not into `learnings/` itself.

Changes in akrogon terms, seeded not edited here: the Retire clause text swaps "running mechanical guard covering the mechanism on every reachable path" for "the cheapest mechanism that stops the failure on every reachable path, from the ladder, with the path evidence in the history file"; `learn-issues`' Checkable definition's second clause ("no running guard covers every reachable case") becomes "no running mechanism from the ladder stops it", and its Guarded outcome renames to match (the word "guard" stops meaning only rung 3). The "every reachable path" bar does not move — what changes is what counts as covering a path. A loud reader covers every path that reads; it does not cover a path that writes bad data for a non-reading consumer, and the history file must say which paths exist, exactly as a guard claim would be checked today.

Defect prevented: lessons whose cheapest true fix is a parser or a deletion currently cannot retire, so they either sit forever (stock growth with no signal) or pressure someone into building a hook rule to satisfy the clause — the R1 loop's headwaters. Valid variation: a lesson whose mechanism is a banned call detectable as a fixed pattern still retires via rung 3, unchanged. Removal of the ladder itself: if rung-4 retirements start correlating with re-seeded same-cause lessons (the Match rule surfaces exactly that), rung 4 narrows or goes at the next seed change.

## Rejected options

- Keep mechanical-guard-only: it is the clause that manufactured a large part of today's check stock (every checkable lesson's only exit was a new guard), and read against the 0-Applied count it has produced neither retirements nor, demonstrably, coverage — the stock grew anyway through charts. Keeping it while adding check retirement (Q2) sets the inflow rule against the outflow rule.
- Retire on any landed fix without the path evidence: reintroduces "we fixed it somewhere" retirements; the file:line Applied entry with the mechanism named is the part of the current clause that works and stays.

## Evidence

- practitioner (akrogon rule) · `~/.akrogon/current/skills/lesson-rule.md` (Retire) and `learn-issues/SKILL.md:21-29` (Checkable, Guarded, Stays) read today · the taxonomy already has the judgment class ("Stays") and the applied-line ritual; only the middle rung definition is missing.
- practitioner (repo) · the two strongest retirements available as templates are not guards: `ProjectDeployConfig` load-parse (wrong shape cannot be read at all) and the recordings (a fake cannot lie because it must play a real answer). Neither would satisfy today's Retire clause for a lesson about their file classes, which shows the clause, not the mechanisms, is the constraint.

## Pitfalls and what removes each

Rung-shopping: authors declare rung 4 for everything because it is cheapest. Removed by the ordering being evidence-bound — the Applied line must name why the rungs above do not apply (no program reads it; no state to delete), and a rung-4 retirement for a machine-parsed file is rejectable at review on sight.

## Question I would ask

Who may judge "every reachable path" for rungs 2 and 4 — the leaf's slot B as part of normal review (my assumption), or does the operator want Applied-line claims sampled at the learn pass like the Q2 packs? The clause's cost depends entirely on that answer.

# Carried proposals from admission

**(a) `pending-log-read` call-count block: remove the block, keep the warning.** The defect it was built for — an orchestrator spawning onward without reading a completed skill's log — is now prevented structurally twice over: completion itself reads the log's facts and records the outcome before progression (`skill-completion.ts:253-337`), and the tool result carrying `DONE + Log:` lands in the orchestrator's own context whether it opens the file or not. What the count adds today is a hard stop at 5 calls (`pending-log-read.ts:39-58`) whose trigger is arithmetic, not risk: a fan-out of five parallel dispatches after one completion is blocked identically to five negligent ones (the parallel-phase exemption at `:17-25` already carves around its own false positive). It also blocks on *any* skill's unread log, so one stale pending read taxes unrelated work — a form-only block by the Q2 sort, with no record of a real catch to weigh (Q1's ledger would be its first evidence either way). Demote to the existing warning at 3 calls, permanently; if logs going unread ever shows up as a real escape in the pilot ledger, that is the evidence to re-block with. Valid variation it must accept: batch dispatch of independent skills whose logs are read at the checkpoint, which the warning tolerates and the block does not.

**(b) Output directories before admission passes: change — move creation after admission.** The defect is small but real: a refused dispatch leaves directories it created (`pretool-skill.ts:315-341` creates declared output dirs before `runEnforcement` at `:369`), so a block is not side-effect-free and a later "did anything run?" read of the tree can mislead. Nothing in admission or the enforcement rules reads those directories (the output window opens after, `:381-385`); the mkdir block can move to just before the window opens with no consumer affected. This is B's proposal and I agree with it as stated; my only addition is that it should ride with the admission leaf regardless of the pilot, since it is correct under both rule sets and costs one moved block. Removal condition for the pair: neither change is a check, both are one-time corrections, so the retirement question does not arise — which is itself the tell that they never needed this fork's machinery.

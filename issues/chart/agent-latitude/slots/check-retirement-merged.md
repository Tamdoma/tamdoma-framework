# Check retirement, merged notes

2026-10-16. From [A](check-retirement-A.md), [B](check-retirement-B.md), [C](check-retirement-C.md). Tags name the slots whose own notes hold the line.

Path correction (B): the output-directory code is `.claude/hooks/pretool/pretool-skill.ts:315-339`, not `.claude/hooks/infrastructure/enforcement/pretool-skill.ts` as the brief and the admission carry said.

## Where blocks are recorded today (A,B,C)

- Hook blocks: printed only (`hook-logger.ts:41-46`; `exitBlock` stderr and exit 2 at `:254-257`). They survive only in session transcripts. Block codes differ from rule ids (rule `pending-log-read` emits `pending-log`). The engine stops at the first blocking rule (`engine.ts:136-179`), so a later rule's silence is not exposure (B).
- One structured exception: `effort-guard-decisions.jsonl` (`pretool-skill.ts:60-64`), under git-ignored `.spec/` (`.gitignore:4`), so per checkout (A,C).
- Gate failures: hook state as triage problems (`skill-completion.ts:1113-1138`, `hook-state-tracking.ts:1313-1352`), machine-local and cleared on rerun (A,B,C).
- contracts-verify: printed and exit 1 (`contracts-verify.ts:1215-1223`), no reason field (`phase-contracts-coverage.ts:71-76`); the run logs are indexed by akrogon's tracked `issues/verify-runs.jsonl` (159 runs) (A,B,C).
- Tests: akrogon's tracked `issues/red-records.jsonl` (18 events) and `issues/timings.jsonl` (6,132 rows) (C).
- `issues/log.jsonl` (3,065 rows) and `merge-attempts.jsonl` (132 rows): phase moves and merge outcomes, no check id or cause (A,B).
- Residue acceptance accepts one run, not a check's future blocks (`residue-triage.ts:198-222,433-457`) (B).
- Zero structured `prevents`/`defect`/`lesson` fields on checks; two comments cite a history file (A).
- Result: the largest blocking surface, hook rules, has the worst memory (C).

## Q1. What a check records

Options:
- **1a. Defect sentence with the check, one block line from the hook engine, cause judged later by a separate reviewer (A,C; B on the sentence and the later judgment).**
  - Sentence: one plain sentence in the place the check already lives: rule file, gate entry in `verification-gates.json`, coverage kind table, test name (A,B,C). No registry file and no comment grammar (B,C). A adds a non-blank presence check; C makes it the price of landing a new check.
  - Block line: one append-only JSON line per hook block, written by the engine where a rule blocks plus the few direct block sites: time, rule id (not block code), skill, file or log path, git sha (A,C). Precedent: `red-records.jsonl` event shape (C) and the effort-guard file (A).
  - Cause: not decided at block time (A,B,C). The separate reviewer reads what happened next (the following commit, the pilot cause word, a residue acceptance) and classifies at review. A: only blocks that already cost a repair round, or that a review pulls. C: a sample of about 10 per check at review. Unknown stays unknown (A,B,C).
  - contracts-verify and tests need no new record: their logs and akrogon's ledgers already exist (C; A agrees by proposing none).
  - Cost: one append helper and a rule id at about 20 block sites; one sentence per check (about 11 rules, 5 gate files, 23 coverage kinds). Labels cost review time only.
- **1b. The orchestrator attaches each refusal to the existing run ledger, including refusals before a dispatch record exists; the reviewer adds a linked judgment note per block when needed (B).** Uses existing homes. Cost: the orchestrator does the bookkeeping, and refusals the orchestrator never sees (worker seats) are missed.

Rejected (all slots): the blocked agent labels its own block (biased; pilot 4a); counting reds as catches (environment and valid-work blocks look the same); a central check registry with last-catch timestamps (a fourth copy of facts that drifts); residue acceptance as a false-positive label (the operator may accept a real defect) (B); mining transcripts (three harness formats, no rule id) (A).

Evidence:
- Tier 2: Sadowski et al., "Tricorder: Building a Program Analysis Ecosystem", ICSE 2015 (read 2026-10-16): per-result "Not useful"/"Please fix" feedback from the person who sees it; "We define an effective false positive as any report from the tool where a user chooses not to take action to resolve the report." (A)
- Tier 2: Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them", 2016-05-27: automatic quarantine plus a human-owned bug; quarantine "could easily mask a real race condition" (C).
- Tier 2: Ewaschuk, "Monitoring Distributed Systems", SRE book 2017; Software Engineering at Google ch. 12 (behavior tests survive valid changes) (A,B).

Pitfalls:
- The ledger written into a leaf worktree's `issues/` or `.spec/` is lost on worktree cleanup, and an `issues/` file in a worktree makes `akrogon phase` refuse the move. Removed by resolving one shared path once at the writer: the registered checkout's `issues/` or the Git common directory (A; C named `issues/check-blocks.jsonl` without saying which checkout).
- The ledger grows unread. Removed by C's sunset: if two reviews pass without opening it, delete the append (C).
- A deliberate-break test run fills the ledger with planned blocks. Removed by the sha and skill fields that let the sampler exclude them (C).
- Labels become a format check. Removed by pilot 4a's binding: no check on the word's format (A,B).
- Abandoned work looks like a false block. Removed by reading the leaf outcome in `log.jsonl` before classifying (C).
- A catch before the predicate changed is history, not proof the current check catches it (B).

## Q2. Who reviews, on what evidence, what outcomes

Agreed (A,B,C):
- Outcomes: keep, demote to a note for the reviewer, retire (delete with its exclusive tests, keeping a behavior case in the surviving owner when the defect is still possible (B)).
- Protection class (identity, target, approval; C adds secrets, outside-tool pins, destructive, money, DNS, production deploys) is exempt from the quiet path. It is reviewed on whether it still fires on a known-bad case, never on catches.
- A note lands where the reviewer reads at that moment, not in a growing global list.
- A confirmed block on valid work triggers review at once (A,B; C's trigger is quiet only).
- The worker never disables a check because it blocks its task (A,B,C).

Options:
- **2a. False blocks first, quiet second, operator decides (A).** One confirmed false block puts the check on probation: `/seed-issue` with its ledger lines, and a chart picks fix, note or retire. Quiet for a quarter is listed at chart open beside `akrogon flaky` as an intake candidate, information only. Reason: blocking checks must have essentially zero false blocks (Tricorder), and the operator's pain is false blocks. Cost: none new; reuses seeds, charts and the chart-open listing (the listing itself is an akrogon change).
- **2b. A 30-day review prompt at the next operator session, operator decides, no automatic change (B).** Review shows exposure where known (eligible runs, blocks, catches, valid-work blocks, unknowns, escapes); "quiet" with no exposure count means unmeasured. Cost: a small recurring decision.
- **2c. Exposure trigger, batch operator review, automatic demotion on non-renewal (C).** Due after 90 days since the last real catch or review and at least about 200 covered runs. An agent prepares the evidence pack (sample of 10 blocks, last real catch, what still uniquely covers it, cost). The operator decides in batch at the learn-issues pass. A due check not reviewed within one more window demotes itself to a note by an ordinary visible diff; the operator renews with one line. Protected status is a `protected:` header line, granted only at review. Reason: 0 `Applied` lines show a manual outflow never fires; retention should be the action needing a human. Cost: a cadence, an evidence pack per due check, and a demotion diff.

Rejected (all slots): automatic removal on a window; requiring a fresh real incident to justify a guard (B); a calendar review that blocks merges when overdue (B); retirement by age (C); a numeric false-block rate for blocking checks (A: Tricorder applies 10% to review-time warnings, essentially zero to build-breaking checks).

Evidence:
- Tier 2: Tricorder, ICSE 2015: build-breaking analyses "the effective false positive rate must be essentially zero"; review-time "< 10%"; "A rate ≥ 10% puts the analyzer on probation... If the rate goes above 25%, we may decide to turn the analyzer off immediately"; "warnings shown when building are often ignored"; review gives "peer accountability" (A).
- Tier 2: Ewaschuk, SRE book 2017: "Every page should be actionable"; configuration "rarely exercised (e.g., less than once a quarter for some SRE teams) should be up for removal" (A). B reads the same source as supporting no fixed retirement threshold; B's 30 days is an administrative choice, not researched.
- Tier 2: Fowler, "Eradicating Non-Determinism in Tests", 2011: quarantine fast, fix soon (A).
- Tier 3: 0 `Applied ... by` lines in 159 history files; 158 active bullets; 13 about checks blocking valid work (A,C).

Pitfalls:
- Quiet is not evidence when the guarded path never ran. Removed by an exposure count (B,C) or by never triggering on quiet alone (A).
- The protected list becomes a refuge. Removed by granting it only at review with a deliberate-break case (C).
- Review theater: packs approved in bulk. Removed by naming the sampled blocks and artifacts in the pack (C).
- Probation becomes a bypass. Removed by keeping the check blocking until the operator picks an outcome (A).
- Notes accumulate. Removed by deleting a note when its concern is gone or duplicated (B), and placing it at the code it concerns (A).

## Q3. Lesson rule Retire clause

Agreed (A,B,C): change it. The line retires when a leaf removes the mechanism or a reader or writer fails loudly at the point of use or a running guard stops it, on every reachable path, with the `Applied <date> by <file:line>: <what stops it>` line kept. Partial coverage keeps the line. Seeded in akrogon, also covering `learn-issues/SKILL.md:20-29` (Checkable and Guarded definitions) so "guard" stops meaning only a check (B,C).

Options on review notes:
- **3a. A review note never retires a lesson (A).** A note restates the lesson elsewhere; the mechanism is still live.
- **3b. A review note retires a judgment lesson only by explicit operator decision, recorded as a judgment transfer, when the named review step is the one live home (B).**
- **3c. A review note is the fourth rung, for judgment-shaped lessons, when the note lands where the decision is reviewed; the `Applied` line must say why higher rungs do not apply (C).**

Evidence: lesson rule `lesson-rule.md:8`; `learn-issues/SKILL.md:20-29` (Stays class exists for judgment lessons) (B,C); operator "Elegance first" (A,B); Alexis King, "Parse, don't validate", 2019-11-05 (A); Software Engineering at Google ch. 12 (B); templates that are not guards: `ProjectDeployConfig` load-parse and the shared-contracts recordings (C); history cases `2026-09-12-derived-list-duplication-in-docs.md:5`, `2026-09-18-as-unknown-cast-test-fixtures.md` (B).

Pitfalls: rung shopping (removed by the `Applied` line naming why higher rungs do not apply (C)); declaring victory by narrowing scope (removed by the reviewer showing what can still recur (B)); a loud reader claimed without proof (removed by a known-bad case failing loudly in the leaf's criteria (A)).

## Carried from admission

(a) `pending-log-read` call-count block. Defect it was built for: dispatching onward without knowing a previous result (A,B,C). Completion already reads the log facts and records failure (`skill-completion.ts:253-337`), sends a notice with outcome and evidence path (`:790-812`), and after admission 3a a failed record blocks phase close (A,B,C). The count checks form, not understanding; its parallel exemption (`pending-log-read.ts:17-24`) carves around its own false block (C).
- **Remove the block, the warning, the state and the notice (A,B)**, once every completion path gives the orchestrator outcome, failure code, file, field and log path (A); remove read-ack plumbing only after checking other consumers (B): two replay scripts read the state (A).
- **Remove the block, keep the warning at 3 calls permanently (C)**; re-block if the pilot ledger shows an escape.

(b) Output directories before admission: **move creation after enforcement allows (A,B,C).** A refused dispatch leaves directories today (`pretool-skill.ts:315-339` before `runEnforcement` at `:369`); nothing in enforcement reads them (A,C); the output window opens after (`:380-385`) (B,C). A mkdir failure becomes a named refusal (A) and releases any slot claim or window opened by the attempt (B). Ride with the admission leaf regardless of the pilot (C). B asks the leaf to confirm output authority does not need the directories first.

## Open questions

1. One-time sweep: retire lessons whose cited mechanism no longer exists in code, after the Q3 change (A).
2. Should contracts-verify findings get the same one-line append, or is grep over `verify-runs` logs enough (C)? Who writes their defect sentences (A)?
3. Do framework hooks run in pi and codex seats? If not, the ledger's scope must say so (A).
4. How long are rejected artifacts and verify logs kept for classification (B)?
5. Which operator session owns the review, and what batch size per sitting (B,C)?
6. Who judges "every reachable path" for a loud reader or note retirement: the leaf's B review, or sampled at the learn pass (C)?
7. Does a judgment transfer remove the lesson line or leave a pointer (B)?

## Points where slots differ

1. Who writes the block line: the hook engine (A,C) or the orchestrator into the run ledger (B).
2. The quiet trigger: none, list after a quarter (A); a 30-day prompt (B); 90 days plus about 200 covered runs (C).
3. Automatic demotion of an unreviewed due check (C) versus never automatic (A,B).
4. What starts a review: false blocks first (A); any of false block, replacement, removed path, or the date (B); quiet with exposure (C).
5. Review notes retiring a lesson: never (A); operator-approved judgment transfer (B); fourth rung with stated reason (C).
6. `pending-log-read` warning: remove (A,B) or keep at 3 calls (C).
7. A non-blank presence check on the defect sentence (A) versus no mechanical check (B,C).

## After rebuttals

From [B](check-retirement-rebuttal-B.md) and [C](check-retirement-rebuttal-C.md), 2026-10-16.

1. Block line: settled on the engine (A,B,C). B joins with bindings: the line holds rule id and diagnostic code, session and attempt reference, and a pointer to the full diagnostic or artifact; a deliberate-break test run is marked by explicit test-run context or its own destination, since sha and skill cannot tell it from real work; a write failure is visible, makes pilot evidence incomplete, and never allows a refused action; the effort-guard record is not duplicated. contracts-verify findings also get one line each (C; A accepts): 150 of the 151 verify logs that `issues/verify-runs.jsonl` points to no longer exist (checked 2026-10-16), so grep at review time cannot work.
2. Quiet trigger: A and B settle on a quarterly informational listing; quiet with no exposure count is "unmeasured" (B). C holds exposure, approximated from covered-skill dispatch counts in `log.jsonl` (hook rules) or verify runs (finding kinds), not a per-rule counter.
3. Automatic demotion: still split. C holds demotion of a due check not renewed after one presentation, amended so a presented but unreached check restarts its window once. B: an overdue review may produce a proposed diff, never an effective demotion; protection follows the guarded behavior, not a `protected:` header. A agrees with B.
4. Review triggers compose (B,C; A agrees): a confirmed valid-work block, a replaced boundary, a removed guarded path, and the quarterly listing. "Probation" means queued investigation only; enforcement does not change until the operator decides (B).
5. Review notes and lessons: settled on 3b (A,B,C). C moves to B; A moves to B. A judgment-class lesson (learn-issues "Stays") may move to the one live review step that uses it, by operator approval of the uncommitted learn diff (`learn-issues/SKILL.md:31`); the history records it as a transfer, never as Guarded; a Checkable lesson never retires on a note; if the step is not reached, the lesson stays. The line is removed and the history entry is the pointer (C). B corrects the merged reason: Guarded already includes command code (`learn-issues/SKILL.md:20`); the real changes are recognizing removal of the mechanism and the operator-approved transfer.
6. `pending-log-read`: settled on removing the block, the warning and the counter state (A,B,C; C moves). B corrects two lines: the current notice does not carry every failure (`skill-completion.ts:791,802-803` print "complete" when there is no verification failure, even for a blocked outcome), so full outcome delivery is a prerequisite proven on ordinary failure with residue, missing log and verification failure; one substantive result notice stays, with no read-ack token; read-ack plumbing goes only after its other consumers are checked.
7. Defect sentence presence check: B holds no mechanical check (a reviewer requires a concrete outcome and a valid variation; "prevents problems" passes a presence check). C moves to A's presence check. A moves to B: this chart's own rule is that a blocking check needs a recorded defect, and none is recorded for a missing sentence. Split: A,B against C.
8. Output directories: created after admission and after the declared-output window is set (`pretool-skill.ts:369`, `:380-386`), before the worker starts; if setting the window needs the parents, the leaf separates authorization from preparation; a failure releases this attempt's slot claim and window and reports the error; existing directories are never deleted (B; A,C agree).
9. Open questions answered by C: hooks run in all three seats' harnesses today, and the line carries the session id; classification works from the ledger line, git and `log.jsonl`, with no new retention rule; batch size defaults to 10 per sitting until the first sitting measures itself; the leaf's slot B judges "every reachable path". The one-time lesson sweep is accepted by C.

# Check retirement, slot A blind notes

2026-10-16. Code read at main 9bc74b0bb. Written before reading B or C.

Framing challenge: the operator's stated pain is checks that block valid work ("blocking everything simply because something was not properly done in a deterministic way"). A quiet check costs code and attention, but it blocks nobody. So the review should be driven first by false blocks, then by quiet. The fork's Q2 asks only about quiet checks.

## Q1. How a blocking check records the defect it prevents and its last real catch

**Pick A1: one block line at the hook block points, one `prevents` sentence per check, and the pilot's cause word added by the separate reviewer.**
1. Static: each blocking check carries one plain sentence naming the defect it prevents and, when one exists, the lesson history path or issue it came from. Places: the rule object in `enforcement/rules/*.ts`, each entry in a skill's `verification-gates.json`, and the coverage kind table (`phase-contracts-coverage.ts:46-70`). The only mechanical check is that the sentence exists and is not blank (operator principle "Function over form").
2. Dynamic: every hook block appends one JSON line: time, check id (the rule id, gate id or coverage kind, not the block code, since codes differ from rule ids today, e.g. rule `pending-log-read` emits `pending-log`), skill, session, handoff or log path, and the refusal message. Writers: the enforcement engine where a rule returns blocks (it knows `rule.id`), the direct block sites in `pretool-skill.ts` and `index.ts`, and the gate failure path (`skill-completion.ts:1458-1471`). One existing precedent: `effort-guard-decisions.jsonl` (`pretool-skill.ts:60-64`).
3. Label: the pilot's cause words (real defect, form only, machine or environment, missing approval or input, unknown) written by a separate reviewer (pilot 4a), only for blocks that cost a repair round or that a review pulls. Unlabeled blocks stay unknown. "Last real catch" is the newest line labeled real defect for that check id.
4. Cost: one small append helper, a check id at about 20 block sites, one sentence per check (about 11 rules, 5 gate files, 23 coverage kinds). Labels cost reviewer time only where a round was already spent.

Rejected:
- A2 mine session transcripts for `[tamdoma][BLOCK]` lines. No new code, but three harnesses with three transcript formats, transcripts outside the repo, and the rule id is missing from the line.
- A3 the blocked agent labels its own block at block time. Biased: it wants to proceed, and pilot 4a already decided the worker cannot judge its own rejection.
- A4 block counts per check, no cause. Cannot tell a real catch from a block on valid work. A noisy wrong check looks busy and useful.

Evidence:
- Tier 2 practitioner: Sadowski et al., "Tricorder: Building a Program Analysis Ecosystem", ICSE 2015 (read 2026-10-16). Each result carries "Not useful" and "Please fix" feedback from the person who sees it. "We define an effective false positive as any report from the tool where a user chooses not to take action to resolve the report." Feedback opens a bug against the analyzer's owner, who has "bug reports and click logs" to find the cause.
- Tier 3 code: no block log exists. `emit` writes to the console only (`hook-logger.ts:41-46`); `exitBlock` writes stderr and exits 2 (`:254-257`). Gate failures persist only in hook state as triage problems (`skill-completion.ts:1113-1138`, `hook-state-tracking.ts:1313-1352`). contracts-verify findings print and exit 1 (`contracts-verify.ts:1215-1223`), with no reason field (`phase-contracts-coverage.ts:71-76`). `issues/log.jsonl` (3,065 rows) and `merge-attempts.jsonl` (132 rows) record phase moves with no check id or cause.
- Tier 3 code: zero structured `prevents`, `defect` or `lesson` fields in `.claude/` checks; two comments cite a `learnings/history` file (`dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:38`, `dev-build-emdash/scripts/verify-go-live.ts:7`).
- Tier 3 code: `.spec/` is git-ignored (`.gitignore:4`), so `effort-guard-decisions.jsonl` lives per checkout.

Pitfalls:
- A ledger under `.spec/` dies with each leaf worktree (worktree cleanup removed 13 GB on 2026-10-16). Removed by writing to one path shared by all worktrees of the repo (the Git common directory, or the registered checkout), resolved once at the writer.
- Labels drift into a new form check. Removed by pilot 4a's binding: no automatic check enforces the word's format.
- The record turns into a second state machine. Removed by keeping it append-only and read by people and review agents only. No hook reads it to decide anything.
- A check id that changes on rename loses its history. Removed by using the rule id or gate id that already exists; a rename is a new check.

## Q2. Who reviews, on what evidence, with what outcomes

**Pick A1: blocking checks must have essentially zero false blocks. One confirmed false block puts the check on probation. Quiet alone never retires a check.**
1. False block (first and main path): a block labeled "form only" on valid work, confirmed by the separate reviewer (the operator settles a dispute), gets `/seed-issue` with its ledger lines. The chart for it picks one of three outcomes: fix the check so the valid variation passes, turn it into a review note for the reviewing seat, or remove it. The operator decides, since changing what blocks stays an operator decision. "A while" here is zero: one confirmed false block is enough.
2. Quiet (second path, information only): a check with no block line for one quarter is listed beside `akrogon flaky` at chart open as an intake candidate the operator can confirm. A quiet check is reviewed only when it also costs something (a code fix it needed, a false block, a large share of a validator). Quiet is never an automatic trigger.
3. Protection class: identity, target, approval and secret checks (the set kept in both pilot arms, pilot 3a) are exempt from the quiet path. Their evidence is a known-bad case that must still be refused (the existing deliberate-break test rule), not real catches. A protection check stays while its known-bad case is refused.
4. Review note: a demoted check becomes one line the reviewing seat reads at check.review, beside the code it concerns, never a growing global checklist.
5. Cost: no new reviewer role and no schedule. It reuses `/seed-issue`, charting and the chart-open intake listing. The quiet listing is one small script over the ledger.

Rejected:
- A2 automatic demotion after a quiet window, operator reviews after (C's map position). Quiet is weak evidence: a check can be quiet because nothing reached it. Automatic demotion of a target or approval check removes a protection with no evidence of harm.
- A3 a fixed review calendar for every check (for example quarterly). A recurring ritual that reviews 40 checks to act on a few. The false-block path finds the costly ones on its own.
- A4 a numeric false-block rate threshold (Tricorder's 10% probation, 25% off) for blocking checks. Tricorder applies 10% to review-time warnings; for build-breaking checks it says "the effective false positive rate must be essentially zero". Our hook refusals are build-breaking checks, so one confirmed false block is the right trigger, not a rate.

Evidence:
- Tier 2 practitioner: Tricorder, ICSE 2015: build-breaking analyses: "the effective false positive rate must be essentially zero". Review-time results: "We still enforce a very low effective false positive rate here (< 10%)". "A rate ≥ 10% puts the analyzer on probation, and the analysis writer must show progress toward addressing the issue. If the rate goes above 25%, we may decide to turn the analyzer off immediately." Also: "warnings shown when building are often ignored", while review time gives "peer accountability, where the reviewer will see if the author chose to ignore analysis results".
- Tier 2 practitioner: Rob Ewaschuk, "Monitoring Distributed Systems", Site Reliability Engineering, Google, 2017 (read 2026-10-16): "Every page should be actionable." "Data collection, aggregation, and alerting configuration that is rarely exercised (e.g., less than once a quarter for some SRE teams) should be up for removal." This supports a quarter as the quiet window, and only as a candidate list.
- Tier 2 practitioner: Martin Fowler, "Eradicating Non-Determinism in Tests" (2011, read via search summary 2026-10-16): quarantine a bad check fast so the rest keep their signal, and fix it soon. Supports probation with an owner.
- Tier 3 history: 13 LESSONS.md bullets describe checks blocking valid work (examples: lines 5, 137, 159), 0 `Applied ... by` lines in 159 history files. The false-block path already happens informally through lessons and seeds; the ledger makes it visible and counted.

Pitfalls:
- Probation becomes a reason to bypass. Removed by keeping the check blocking until the operator picks an outcome; probation only opens the issue.
- A review note grows into a new rule list. Removed by placing each note at the code or skill section it concerns and counting notes in the same ledger review.
- A rare protection retired for being quiet. Removed by the protection-class exemption and its known-bad case.
- The quiet listing becomes noise at chart open. Removed by listing only checks quiet for a quarter, once, as candidates, never as blockers.

## Q3. Lesson rule Retire clause

**Pick A1: change "lands a running mechanical guard" to "stops the mechanism on every reachable path", in this order of preference: remove the fragile part, a reader that fails loudly where the data is used, or a mechanical guard. A review note does not retire a lesson.**
1. Proposed wording for the seed: "the leaf that stops a lesson's mechanism on every reachable path, by removing the mechanism, by a reader that fails loudly at its point of use, or by a running guard, removes the line and appends `Applied <YYYY-MM-DD> by <file:line or commit>: <what now stops it>`."
2. A review note restates the lesson somewhere else. It does not stop the mechanism, so the line stays.
3. Seeded in akrogon (the lesson rule is akrogon's); not edited here.
4. Cost: one seed issue and one changed sentence in akrogon.

Rejected:
- A2 keep the guard-only clause. It has never fired: 0 `Applied` lines in 159 history files, 158 active bullets. It also rewards adding guards, and 13 active lessons are about guards blocking valid work. That is the reinforcing loop this chart exists to break.
- A3 allow a review note to retire a lesson. It moves the text, the list does not shrink in effect, and the mechanism is still live.

Evidence:
- Tier 1 operator principle "Elegance first": "The best option removes the fragile part instead of guarding it or stacking on top of it."
- Tier 2 practitioner: Alexis King, "Parse, don't validate" (2019-11-05): parse once at the boundary where the data is used.
- Tier 3: lesson rule Retire clause (`/home/ivan/.akrogon/current/skills/lesson-rule.md`); counts from `learnings/` on 2026-10-16.

Pitfalls:
- "Loud reader" claimed without a test. Removed by the same rule as a guard: the `Applied` line names the file:line, and the leaf's done-criteria show one known-bad case failing loudly.
- Lines whose mechanism disappeared long ago stay forever. See question 2 below.

## Carried from admission

(a) `pending-log-read` call-count block: **remove**, after the completion message carries the outcome.
- Defect it prevents: the orchestrator dispatches more work without knowing a previous dispatch failed.
- Why remove: after admission 3a a failed dispatch record blocks phase close until superseded or accepted (`advance-phase.ts:758-761`), and after admission 2a completion checks every DONE against outputs. Completion already sends a notice line with the outcome, the failed names and the evidence path for background dispatches (`skill-completion.ts:790-812`). Counting Skill calls since a Read (`pending-log-read.ts:15,50-57`) checks the form (a Read happened), not the function (the orchestrator knows the outcome). The rule already needed its own repair issue (`issues/closed/hook-ergonomics/pending-log-semantics/brief.md:7`: blocks at five calls, no cancel path).
- Condition: every completion path, foreground and background, gives the orchestrator the outcome, failure code, file, field and log path (admission 2a run log fields). Then delete the rule, the `pending_log_reads` state, its counter and the NOTICE at `skill-completion.ts:819-827`. Two replay scripts also read that state (`run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`); the leaf updates them.
- Valid variation it must accept: an orchestrator that never opens a success log.

(b) Output directories created before admission: **change**.
- Defect of the current order: a refused dispatch still leaves empty output directories (`pretool-skill.ts:315-339` runs before `runEnforcement` at `:369`), and a mkdir failure is only a warning (`:331-337`), so the skill starts and fails later with a less clear error.
- Change: create the directories only after enforcement allows (after the block return at `:372-377`), and make a mkdir failure a named refusal with the path. No enforcement rule reads these directories (the `existsSync` calls in `manifest-enforcement.ts:123` and `context-embed.ts:53` read other paths; checked by reading, low risk).
- Valid variation it must accept: a directory that already exists.
- Removal: none needed; this is one moved block of code.

## Questions the fork does not ask

1. Should a one-time sweep retire lessons whose mechanism no longer exists in code? Many of the 158 lines cite code that has since changed. An agent can check each cited mechanism and retire with `Applied <date> by removal <commit>`. This is the fastest way to shrink the list, and it needs the Q3 wording first.
2. Who owns the `prevents` sentence for contracts-verify's 23 coverage kinds, which are repository checks rather than hooks? I would put it in the kind table and treat a coverage finding that blocks valid work through the same false-block path.
3. Do framework hooks run in the pi and codex seats? If not, blocks there are invisible to the ledger. The ledger's scope should say so.

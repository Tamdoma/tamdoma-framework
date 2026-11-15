# Rule fate

## Question

Presented to the operator on 2026-11-11 by A (door t3k) as printed below. Questions 1 and 2 keep the option codes of the draft that B answered blind (1a to 1d, 2a, 2b). Questions 3 and 4 were added after B's rebuttal. Every question here changes what blocks or approves a paid call, so A does not answer any of them under autopilot. No reply is on record yet.

This round settles what happens to one writing check, the em-dash rule. It came up because report #595 says the rule counts wrong. I am not answering this one myself. It changes what gets refused, and you said you decide every such change. The chart waits for your reply and nothing is built before it.

### 1 · What should happen to the em-dash rule?

The validator is a script that reads a text and refuses it when listed patterns show up too often. Its em-dash rule allows 2 long dashes (`—`) per paragraph and 12 per 1,000 words. The count is wrong in both directions. Three dashes in one 200-word paragraph pass. One dash in a 21-word changelog is refused. The only real work the script stops is the client changelog draft: a refused changelog is not written. One more place uses the same rule by reading: in the backlink audit an agent checks the two reports against the rule text. Checked in `humanizer-validator/scripts/lib/rule-runner.ts` and by running the script.

Research: better-than-training · the rule runner, the rule text and its caveat file, read and run 2026-11-11 · the rule text says "Do not ban em dashes outright" and the caveat says "No single rule in this contract is dispositive on its own", yet the script lets this one rule refuse a text alone · this put removal first and repair second. practitioner · Google's Tricorder paper (2015) and the SRE book (2017), as cited in the earlier check-retirement decision, not re-read · a check that blocks must almost never block wrongly, and a check that never catches anything real is removed · supports 1a.

- **1a (recommended)** Remove the rule. Nothing counts dashes afterwards, and one dash no longer stops a changelog. Reason: a dash count cannot tell whether a text reads badly, and no block of a real changelog is on record. Cost: 18 files and folders change in four places, and question 3 applies.
- **1b** Keep the rule and fix the count for this rule only. Every dash counts. Free and small. Cost: the rule gets stricter, the one-dash refusal on short text stays, and the counting code gets a special case for one rule.
- **1c** Keep the rule and fix the count for all seven counted rules at once. One line of code. Cost: 35 saved files would newly fail another rule on bold labels such as `**Note:**`, which are valid text.
- **1d** Change nothing now. The rule is decided later together with the whole validator, in the check review chart already on this session's list. Free. Cost: #595 stays open and the wrong count stays.

How to choose: 1a if you agree the rule does not earn its place. 1d if you already expect to drop the whole validator, because then the same files are changed once and not twice. 1b only if you want dash counting to stay as a blocker.

Pitfalls avoided: A leftover mention of the rule: the work order lists every file, and two existing checks already go red on a half-done removal (B tried this on a temporary copy). Tests that use the em-dash rule as their example move to a rule that stays. No new line telling writers to avoid dashes is added.

### 2 · Where are the other eight rules decided?

The same script holds eight more rules: word lists, phrase lists and formatting marks. Six share the counting fault. Some have faults of their own: `enhanced` is refused because it contains `enhance`, and "where is a" trips the hard block for "here is a".

Research: better-than-training · B's count over 1,977 saved Markdown files, 2026-11-11 · fixing the count for all seven rules adds 35 failing files, all on valid bold labels · the other rules need their own decision and not a quick fix here.

- **2a (recommended)** In the check review chart later in this session. This chart passes on its evidence: the eight rules, the one caller, the 35-file count, and the fact that the refusal message is usually empty. Reason: this chart was opened for #595 only. Cost: the six other counts stay wrong until then. They let text through and block nothing new.
- **2b** Here, now. One reply from you would settle the whole validator. Cost: this chart grows well past #595 and needs another research round before any work order is written.

How to choose: 2a is the safe one. 2b if you already know you want the validator gone.

Pitfalls avoided: The evidence getting lost between charts: it is written into this chart's record and named in the handover note that the check review chart starts from.

### 3 · If you pick 1a: how far does the removal reach, and may one paid test run?

Removing the rule also changes the instruction text that the backlink audit agent reads. Seven saved model sessions, kept as test evidence, read the old text. No test goes red, because the tests compare saved reports and never the instructions. But the saved sessions no longer show how a model acts on the new text. One fresh paid session would show it: `capture-analysis-validation.ts`, one Claude session on Sonnet at medium effort. No dollar figure is on record for it. It counts against the USD 15 cap you set for this session. About USD 4 of that cap is promised to an earlier chart, and nothing has been spent so far.

Research: better-than-training · B's read of the seven saved sessions and of the replay tests, A's read of the capture script and its saved metadata, 2026-11-11 · the saved sessions read the rule text, the replay tests never compare it, and the capture is one session with no recorded cost · this is why the paid run is asked here and not assumed.

- **3a (recommended)** Remove the rule in both places and run the one paid session after the change. Reason: it is the only choice that removes the rule everywhere and also shows the audit agent still works on the new text. Cost: one paid session, price not on record.
- **3b** Remove the rule in both places, with no paid session. Free. Cost: the work order says plainly that the audit agent's behavior on the new text is not proven.
- **3c** Remove only the script block for the changelog. Free. The audit agent keeps checking dashes by reading, and the audit's own fixture checker keeps its dash counter. Cost: the rule lives on in one place.

How to choose: 3a is the safe one. 3b if you do not want to pay and accept the gap. 3c only if you want the audit to keep the dash rule.

Pitfalls avoided: A paid run without your yes: it is named here, named again at the handoff review, and written into the work order's grant. A green replay called fresh proof: the seven old sessions stay as history and are not edited.

### 4 · If you pick 1a: does the dash advice in the copied humanizer skill file go too?

The contract folder holds `SKILL.md`, a copy of an outside skill (`blader/humanizer`). One section tells its reader to cut em dashes and shows a before and after example. It is advice. It holds no count and refuses nothing.

Research: better-than-training · search of `.claude` for files that name this `SKILL.md`, 2026-11-11 · no file outside its own folder names it · this is A's reason to leave it. B answers that a search cannot prove nobody loads it.

- **4a (A recommends)** Leave the file as it is. It stays identical to its outside source. Cost: one piece of dash advice remains in the repo.
- **4b (B recommends)** Remove the dash parts from it. Cost: the copy differs from its source from then on.

How to choose: 4a if advice may stay as advice, which your earlier check-reduction decision allows. 4b if removing the rule should leave no dash advice anywhere.

Pitfalls avoided: none beyond the two costs above.

Reply `1a 2a 3a 4a`, or a numbered free-text answer. Questions 3 and 4 need an answer only if you pick 1a.

Challenge check
- B agrees with 1a and 2a.
- B disagrees on 4. It would remove the dash advice, because the file tells its reader to rewrite the listed patterns, and that is model instruction even without a count.
- B holds that 3c must be your own explicit pick. A had planned to fall back to it if you declined the paid session. B is right, so declining the paid session now means 3b and never 3c.
- B corrected one line of the merged notes. Its test of the removal ran on a temporary copy of the checks and fixtures. It ran no model, no changelog pipeline and no full test suite.
- The case for 1d: deciding one rule now and eight later changes the same files twice if the validator is dropped anyway.
- Why not turn the rule into a warning: in the changelog skill the script's answer is only pass or refuse and its message is switched off, so a warning would have no reader.

### Carries

- Signposts Taken (forks/signposts.md): remove a whole class of repeat failures first, then run time, then tokens. This repo only. A live network stays as it is. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- agent-latitude `forks/check-retirement.md` Taken 1.3 and 2: the keep test, the outcomes keep, demote and retire, and the operator's decision on each. No registry and no presence check.
- writer-checker-rule-source `forks/check-reduction.md` Taken, binding avoidance mechanisms: a retired refusal goes at every owned call site with its finding code, its remedy and its mandatory writer and reviewer wording. Before a predicate is deleted the leaf names what still catches the defect, or states that nothing does and why that is accepted.
- Closed leaf `issues/closed/content-authoring/humanizer-exemptions/`: blockquotes are exempt, tables are scanned.
- Related: slots/map-merged.md.

## Findings

Slots: blind notes in slots/rule-fate-A.md and slots/rule-fate-B.md, merged in slots/rule-fate-merged.md, B's rebuttal in slots/rule-fate-rebuttal-B.md (F56 to F58). Tags cite a line that slot wrote. V is `.claude/skills/_shared/libraries/humanizer-validator/`, C is `.claude/skills/_shared/libraries/humanizer-contract/`, K is `.claude/skills/cast-draft-changelog/`, AUD is `.claude/skills/test-audit-backlink-portfolio/`. HEAD `8f33da9f14`.

The fault
- better-than-training, V `scripts/lib/rule-runner.ts` `matchesForParagraph` and `runPatternRule`, read and run 2026-11-11 (A,B): one match per pattern present in a paragraph (`lowerText.includes`), not per occurrence. `runPatternRule` compares `matches.length > per_paragraph`. V `kit/rules/em-dash.yaml` has one pattern with caps 12 per 1,000 words and 2 per paragraph, so the paragraph cap never trips.
- Probe P1 below (A). B reproduced the same result on its own.
- All seven density rules share the fault (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells). The two hard-fail rules (chatbot-artifacts, knowledge-cutoff) do not (A,B).
- No fixture reaches the paragraph cap. `known-fail/em-dash` holds three dashes in seven counted words and fails on file density by either count. A per-occurrence count changes no verdict in V's 27 fixture folders (A,B, each with its own probe).
- Matching is a case-folded substring. `enhanced` hits `enhance`, `where is a` hits the hard fail `here is a` (A,B).
- better-than-training, C `rules/em-dash.md` and C `caveat.md`, read 2026-11-11 (A): "Do not ban em dashes outright" and "No single rule in this contract is dispositive on its own."

Who is blocked
- better-than-training, K `scripts/humanizer-wrapper.ts` `runHumanizer`, read 2026-11-11 (A,B): the one script caller that blocks real output. It passes all nine ids and `--quiet`, is reached from `run-dry-run.ts` and `atomic-write.ts`, and exit 1 becomes `HUMANIZER_BLOCKED`. With `--quiet` the refusal usually carries no evidence text (B, checked by A in V `scripts/run-validator.ts`).
- `test-verify` scripts import only V's `markdown-body.ts`, `paragraph-splitter.ts` and `types.ts`. Website, landing, pitch and satellite copy do not run the validator (A,B).
- No block of a real changelog is on record. The repo holds no real changelog output (A).
- better-than-training, AUD `subroutines/validation/anti-ai-smell.md`, `scripts/check-analysis-completion.ts`, `scripts/verify-validation-fixtures.py`, read 2026-11-11 (B; A's fact agent confirmed the Python required set): the audit does not call V. An agent loads C's index and rules and applies pass 1 by reading. The completion script checks saved verdicts and hashes. The Python fixture checker has its own counter, `line.count("--") > 2 or line.count("—") > 2`, and a required rule set that includes `em-dash`.

Probes
- Probe P1 (A, free, local, 2026-11-11). Command: `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts --stdin --rules em-dash` on one 200-word paragraph with three `—`, and the same CLI on short texts. Identity: the local user, no key. Result: the 200-word paragraph passes with exit 0. A 21-word changelog with one em dash exits 1. One bullet with "here is a" exits 1. A 22-word bullet with "enhanced" exits 1. Cleanup: scratch file deleted. Limits: stdin texts written for the probe, no real changelog, no run through K's pipeline.
- Probe B-P1 (B, free, local, 2026-11-11, slots/map-B.md): a per-occurrence count over 1,977 saved Markdown files. Em-dash only adds 0 failing files. All seven rules add 35 failing files, every one on `formatting-tells`, the inspected ones valid bold labels. None of those files is validated by this script today. Limits: saved files, not changelog output.
- Probe B-P2 (B, free, local, 2026-11-11, slots/rule-fate-B.md F49): on a temporary copy outside the repo. Removing em-dash from C's index alone turns `verify-rule-consistency.ts` red. Deleting C `rules/em-dash.md` alone turns the consistency script and the Python checker red. Editing `anti-ai-smell.md` alone turns nothing red. With the adapter, its fixtures, the contract id and file, the Python required id and dash cases removed, and the drift and collect-all tests moved to rules that stay, the retained V fixtures, the consistency script, both collect-all tests and the Python fixtures pass. Cleanup: B deleted its copy. Limits, corrected by B F58: the merged file's words "a complete one" are wrong. This was the temporary executable and fixture retirement probe. It exercised no model-facing prose, not K's pipeline and no whole verify lane, and it proves no fresh model behavior.

Holders under 1a (B F48 H1 to H18; A's shorter list agrees where it overlaps)
- Delete: V `kit/rules/em-dash.yaml`, V `kit/fixtures/known-pass/em-dash/` and `known-fail/em-dash/`, C `rules/em-dash.md`, C `exceptions.md` (its one section serves only the em-dash budget), AUD `kit/fixtures/validation/anti-ai-smell/02-team-em-dash-density/` and `03-client-em-dash-density/`.
- Edit: V `INDEX.md`, V `scripts/verify-rule-consistency.ts` (the hard-coded `blockingRuleIds` and the drift cases), the three V drift fixtures (they use `em-dash.yaml` by name and move to a rule that stays), V `scripts/collect-all.test.ts`, C `INDEX.md`, C `rules/formatting-tells.md` (names the deleted fixtures), K `scripts/humanizer-wrapper.ts` (id list), AUD `subroutines/validation/anti-ai-smell.md`, AUD `scripts/verify-validation-fixtures.py` (required set and dash loop), AUD `kit/fixtures/validation/INDEX.md`.
- Disputed: C `SKILL.md` (B H12). The list above is therefore not B's complete list (B F56).
- Verify lanes that cover these: `validators:verify-fixtures` and `test:cast-draft-changelog` in `framework:verify:rest-d`, `validators:rule-consistency` in rest-b (B).

Recordings
- better-than-training, committed transcripts, read 2026-11-11 (B F50): seven saved sessions read C's index, the em-dash rule file and `anti-ai-smell.md`. Five under `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/` (analysis-happy, analysis-second, analysis-v1-prior, analysis-prior-ask/ask, analysis-prior-ask/reuse), AUD `kit/fixtures/recordings/pass-two-review-notes/` and AUD `kit/fixtures/recordings/coverage-unavailable-guard/whole-skill-analysis/`.
- better-than-training, replay sources, read 2026-11-11 (B F51): AUD `scripts/verify-analysis-completion.ts`, the spine `replay.ts` and `backlink-audit-spine.test.ts`, AUD `test/coverage-unavailable.test.ts`. They compare saved report bytes, verdicts and metadata, never instruction bytes. No test turns red under 1a and no test proves today's model behavior.
- better-than-training, AUD `scripts/capture-analysis-validation.ts` and `kit/fixtures/recordings/pass-two-review-notes/meta.json`, read 2026-11-11 (A): one `claude -p` session, `claude-sonnet-5-5` at medium effort, tools Read, Write, Glob, Grep, Bash, built from committed HEAD into `.temp/proof-34b/consumer-pass-two-review`. The script refuses a dirty tree. Neither the metadata nor `session.json` records a cost, a duration or a budget limit.
- B F52: one bounded new capture after the change is enough for the changed validation instruction. The seven old sessions keep their history and are not re-recorded. A agrees.

1b shape, if picked
- B F53, A agrees: the smallest honest shape is one `em-dash` rule-id branch in `matchesForParagraph`, a second counting behavior in the runner. Proof pair: 300 neutral words with two dashes pass and three fail, so only the paragraph cap decides. A's 200-word pair would also trip density and is dropped.

Practitioner
- practitioner, Tricorder (Sadowski et al., ICSE 2015) and the SRE book (2017), as cited in agent-latitude check-retirement Taken 2.4, not re-read: blocking checks need near-zero false blocks, and rarely exercised alerts are removed (A). No outside search on em-dash detection accuracy was run. The question is this repo's own check.

Positions and standing disagreement
- A and B both recommend 1a and 2a to the operator. Both reject 1b and 1c. 1d is the second choice of both (A: the cheaper total path if the operator means to drop the whole validator. B: an honest deferment if the operator declines retirement and fresh proof).
- C `SKILL.md`, standing disagreement. B (F56): full 1a removes its em-dash instruction text (the description entry, section 14 with its example, the full-example claim). The coverage row `humanizer | no_libraries` in `.claude/hooks/tests/context-loading-coverage.md` describes the skill's own library loading and does not prove no consumer loads the file. A: leave it. It is mirrored style advice with a recorded upstream source, it holds no count and no refusal, and a search of `.claude` on 2026-11-11 found no file outside its folder that names it. A accepts B's point that the coverage row proves nothing here. Question 4 puts it to the operator.
- Script side only (B F57): removing V and K enforcement while the audit keeps the rule is a different policy choice. It is option 3c and needs the operator's explicit pick. It is never a fallback when the paid capture is declined. A accepts this and withdraws the fallback written in the merged file.
- Deleting C `exceptions.md`: no disagreement.

Recorded only, not this chart
- B F54, confirmed by A with `git ls-files --eol`, 2026-11-11: in this checkout AUD `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/report-team.md` and `report-client.md` are CRLF in the working tree and LF in the index, so the completion replay fails here before any change. The capture script seeds from the same folder (`SEED_DIR`), so the leaf checks those two files before a capture. Whether the capture fails on them was not tested.

## Taken

Settled 2026-11-13T12:14:55Z by the operator's answer to framework-check-review forks/named-removals.md, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key` ("c2 - all recommended" = `checks 1a 2a 3a 4a 5a 6a 7a`, paid test with a USD 2 hard stop). Question 2 there answered 2a, so per that chart's `wait:` line: 1 = 1a (the em-dash rule goes with all nine), 2 = 2a (the other eight decided there, all removed), 3 = 3a (named-removals question 3, USD 2 hard stop), 4 = 4a (named-removals question 4). The work is one leaf of framework-check-review; #595 goes into that leaf's `sources`.

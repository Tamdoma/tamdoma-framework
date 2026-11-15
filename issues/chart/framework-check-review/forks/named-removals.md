# Named removals: which checks stop blocking

## Question

Presented to the operator on 2026-11-11 by A (door t3k) as printed below. The round's questions 1 to 7 are numbered for the operator. The draft that B answered blind used other codes: its Q1 is question 2 here, Q2 is question 5, Q3 is question 1, Q4 is question 6, Q5 is question 7. Questions 3 and 4 here were added after B's notes and rebuttal (reach of the humanizer removal, and the parked chart's question 4). The draft's Q6 (copied-rule checks) and Q7 (skill size) are not asked: both slots picked keep, recorded in CHART.md Off route. Every question here changes what blocks or approves a paid call, so A does not answer any of them under autopilot. No reply is on record yet.

This round settles which checks stop refusing work. You asked whether the framework needs so many scripts and checkers, so I looked at what the records show. Hook refusals are rare: 26 in about 26 days over three repos (this one and two client projects), and 7 of them were wrong (question 1). Phase checks leave no record of how often they refuse. The place that fails most is the merge check: 284 of 787 merges went red, with no cause on record, and those records sit in akrogon, outside this repo. So the record does not support removing checks as a group. It supports the named changes below. Each one changes what gets refused, so you decide each one and I answer none. Nothing is built before your reply.

Two more checks were looked at and left alone, because no record shows them refusing good work: the checks that keep a copied rule sentence equal to its code definition, and the 500-line limit for a skill file. One mismatch you should know: the skill contract text calls that limit "a pressure signal, not a functional limit", but the scanner refuses above 500. I changed neither.

### 1 · May a helper agent read the mockup selection script?

A hook is a small script that runs before every shell command. One hook stops helper agents from recording which mockup the client chose, because only the main session may do that. It refuses any command that contains the file name `select-mockup.ts`. It has refused 7 times on record. All 7 were helper agents only reading the file with `grep`, `cat` or `sed`. Two of the 7 happened today, to my own fact-finding agent. Checked in `.claude/hooks/pretool/pretool-bash-lease.ts` line 26 and in the block ledger.

Research: better-than-training · the hook code, the 7 ledger rows read in full, and two free probes (A's and B's), 2026-11-11 · no second guard exists, and A's first candidate rule let one real launch through in B's probe · this is why 1a approves a repair with a proof duty and not a finished rule.

- **1a (recommended)** Repair it. A helper agent that only reads the file passes. A helper agent that runs the script stays refused. Reason: every refusal on record is wrong. Cost: no text rule can sort every possible shell command. The exact rule is proven against a list of launch forms before the work order is written. If no rule keeps all of them refused, I come back to you and the hook stays as it is.
- **1b** Keep it as it is. Nothing new can slip through. Cost: helper agents keep getting refused for reading, and must find another way each time.

How to choose: 1a is the pick if false refusals bother you. 1b if you want zero added risk on the selection guard.

Pitfalls avoided: A repair that opens a hole: the work order must show the 7 recorded commands passing and every known way of running the script still refused, among them the form B found.

### 2 · What should happen to the writing-style checker?

It is a script with nine rules. It refuses the client changelog draft when listed words, phrases or marks show up. Seven rules count things, such as long dashes or hedging words. Two refuse on one hit: assistant phrases such as "As an AI" and knowledge-cutoff phrases. The matching is wrong in both directions. `enhanced` is refused because it contains `enhance`. One dash in a 21-word changelog is refused, and three dashes in 200 words pass. The refused writer gets no message. No refusal of a real changelog is on record. Checked in `humanizer-validator/scripts/lib/rule-runner.ts` and `cast-draft-changelog/scripts/humanizer-wrapper.ts`.

Research: better-than-training · the runner and the wrapper read by A and B, and the findings of the parked dash-rule round, 2026-11-11 · presence and substring matching, no real block on record · this put full removal first. practitioner · Google's Tricorder paper (2015) and the SRE book (2017), as cited in the 2026-10-16 check-retirement decision, not re-read · a check that blocks must almost never block wrongly · supports 2a.

- **2a (recommended)** All nine rules stop refusing. The rule texts stay as writing advice. Reason: a count cannot tell whether a text reads badly. Cost: no script stops an assistant phrase in a changelog any more. Only a person reading the draft does.
- **2b** Only the seven counting rules go. The two one-hit rules stay, matched on whole words. Cost: the script and its test files stay alive for two phrase lists.
- **2c** Keep all nine and repair the counting. Cost: 35 saved files would newly fail on valid bold labels such as `**Note:**`.
- **2d** Decide nothing here. The parked dash-rule round stays as it was asked.

How to choose: 2a if you agree a script should not judge style. 2b if an assistant phrase reaching a client is the one thing you want a script to stop.

Pitfalls avoided: Two answers for one rule: with 2a, 2b or 2c your answer here also settles the dash rule, and the parked round needs no reply. The refusal coming back as an instruction: the work order deletes the "run the checker and fix what it finds" steps from the changelog skill and adds none. Deleting too much: three other checks borrow small text-reading parts from the same folder, and those parts stay.

### 3 · If 2a or 2b: how far does the removal reach, and may one paid test run?

The same nine rules refuse in a second place. In the backlink audit (the workflow that reviews a site's links and writes two reports), an agent reads the rule texts and must fail a report that breaks them. Changing that instruction means seven saved model sessions, kept as test evidence, no longer show how a model acts on the new text. One fresh paid session would show it: `capture-analysis-validation.ts`, one Claude session on Sonnet at medium effort. No dollar figure is on record for it. It counts against your USD 15 cap. About USD 4 of that cap is promised to an earlier chart, and nothing has been spent.

Research: better-than-training · B's read of the audit's instruction file `anti-ai-smell.md`, its fixture checker and the capture script, 2026-11-11 · the audit applies the rules as a must-pass first check, and the capture hands that file to its model session · this is why the reach and the paid run are asked and not assumed.

- **3a (recommended)** Both places, and the one paid session runs after the change. Reason: the rules go everywhere and the audit is shown to still work. Cost: one paid session, price not on record.
- **3b** Both places, no paid session. Free. Cost: the work order says plainly that the audit agent's behavior on the new text is not proven.
- **3c** The changelog only. Free. Cost: the audit keeps failing reports on these rules.

How to choose: 3a is the safe one. 3b if you do not want to pay and accept the gap. 3c only if you want the audit to keep the rules. If you decline the paid run, say 3b or 3c. I will not pick for you.

Pitfalls avoided: A paid run without your yes: it is named here, named again at the handoff review, and written into the work order's grant. A green replay called fresh proof: the seven old sessions stay as history and are not edited.

### 4 · If 2a or 2b: does the copied humanizer skill file keep its rewrite advice?

The rules folder holds `SKILL.md`, a copy of an outside skill (`blader/humanizer`). It tells its reader to rewrite the listed patterns, long dashes among them. It holds no count and refuses nothing. This replaces question 4 of the parked dash-rule round.

Research: better-than-training · search of `.claude` for files that name this `SKILL.md`, 2026-11-11 · no file outside its own folder names it · this is A's reason to leave it. B answers that a search cannot prove nobody loads it.

- **4a (A recommends)** Leave the file as it is. It stays identical to its outside source. Cost: rewrite advice for these patterns remains in the repo.
- **4b (B recommends)** Cut the rewrite orders for these patterns from it. Cost: the copy differs from its source from then on.

How to choose: 4a if advice may stay as advice, which your earlier check-reduction decision allows. 4b if no text should tell a model to rewrite these patterns.

Pitfalls avoided: none beyond the two costs above.

### 5 · What should happen to the Phase Contracts tables?

A blueprint is the step-by-step plan for one kind of project, such as a local business website. At its end sits a table called Phase Contracts. It lists each promise one step makes to the next and which check backs it. 13 blueprints and 5 extensions (add-on plans) carry one, 20 to 92 lines each. No running project reads these tables. Only the merge check reads them. It has 20 kinds of finding for them, such as a missing row or a label used twice, and it refuses the merge on any of them. Three authoring skills must keep the tables up to date. Checked in `.claude/workflow/scripts/contracts-verify.ts` and `.claude/hooks/infrastructure/phase-contracts-coverage.ts`.

Research: better-than-training · both slots' read of the checker, its one non-test caller and the extension test, and the block ledger, 2026-11-11 · the tables have no run-time reader, 1 of 10 real ledger rows from this checker is a table finding, and three route checks in the same file read something else · this put deletion ahead of keeping the tables as text, and added the extensions.

- **5a (recommended)** The 20 table findings stop refusing. The tables and the duty to write them are deleted, in blueprints and extensions. Reason: the tables repeat what the real checks already do, and nothing reads them. Cost: nothing checks any more that every promise in a blueprint names a check that exists. A person reviewing the blueprint finds a promise without a check, or nobody does.
- **5b** The findings stop refusing, and the tables stay as plain text. Cost: unchecked tables go stale, and a later agent may trust them.
- **5c** Keep the tables and the refusals. Cost: merges keep failing on table rows and wording.

How to choose: 5a if the real checks are enough for you. 5c if you want every promise forced into a written row.

Pitfalls avoided: Deleting real checks with the tables: three checks that confirm each step points at a real skill route stay, and the work order must show them still refusing a bad route. The tables coming back as an instruction: the authoring skills lose the duty. A stopped client project: these checks run only at merge, so no project is stopped on them.

### 6 · What should happen to the old-copy page test?

One test checks out a copy of the code from before an old refactor. It builds satellite pages (pages for the small sites that link to a client's site) with the old page builder and with today's, and compares them byte for byte. It proved that the refactor changed nothing. Today it turns red at any intended change to page output. It took 13 seconds in a recent run, and it timed out once at 61 seconds against a 60-second limit. Checked in `body-binding.test.ts` line 348.

Research: better-than-training · the test and the current page-builder tests read by B, the timing records, 2026-11-11 · three current tests cover the same outputs, and one of them computes its expected result with the code under test · this added the planted-defect proof before any deletion.

- **6a (recommended)** Fold it and delete it. First, three planted defects must each turn a named current test red: a wrong page body, a wrong swapped link, a wrong client link. Then the old-copy comparison is deleted. Cost: the old program stops being a broad check of the whole output for its two sample inputs.
- **6b** Keep it. Cost: a sure false red at the next intended output change.

Pitfalls avoided: A current test that agrees with a bug because it shares the buggy code: where a planted defect moves the expected result with it, that test first gets a hand-written expected result.

### 7 · May the image test ignore probes from this machine?

One test proves that building a site downloads no remote image. It starts a local listener and fails if anything at all contacts it. A local tool on this machine sometimes probes that port. The test then fails, about 1 run in 40, though the build did nothing wrong. Checked in `dev-build-astro/test/remote-image/run.js` lines 49 to 57 and 92 to 96.

Research: better-than-training · the listener code and the earlier flaky-tests chart's record (unnamed-verify-reds), 2026-11-11 · the listener counts every request and never reads who it was addressed to · this is the rule that chart worked out and left for your yes.

- **7a (recommended)** The listener prints and ignores a request that has only a path and is addressed to the listener's own address and port. A real download still fails the test, and so does any other host or port. Reason: the false red comes from another program, not from the build. Cost: a build that sent a path-only request to the listener's own address would not be counted.
- **7b** Keep it. Cost: about 1 false red in 40 runs.

Pitfalls avoided: An exception that grows: the work order must show both allowed address forms passing and printed, and a full web address, a tunnel request, another port and a missing address each still failing.

Reply `checks 1a 2a 3a 4a 5a 6a 7a`, or a numbered free-text answer that starts with `checks`. Questions 3 and 4 need an answer only with 2a or 2b. A reply without `checks` still goes to the parked dash-rule round.

Challenge check
- B agrees with every recommended option except 4, where it recommends 4b.
- Question 1: B accepts no specific matching rule yet. A's first rule let through a launch written inside a `bun -e` program. B holds that 1a approves the repair intent only, and that the hook stays until a rule is proven. The option says so.
- Question 3: B holds that declining the paid run is not consent to 3c. The round says so.
- Size limit: B says the contract text must not be rewritten to match the scanner without your word. Both stay unchanged.
- The case for 2b: an assistant phrase in a client document is a real defect, not style. Under 2a only a human read catches it.
- The case for 5c: the tables are the only place that forces an author to say which check backs each promise.
- Why no hook rules go as a group: nothing on record shows them refusing good work beyond question 1.

### Carries

- Signposts Taken (forks/signposts.md): remove a whole class of repeat failures first, then run time, then tokens. This repo only. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. A network still being built must be able to receive fixes and a live network stays as it is. Every win found is charted. A rule a chart touches must first earn its place, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text. Paid proofs: N1, each call named to the operator before it runs.
- agent-latitude `forks/check-retirement.md` Taken: each blocking check names the outcome it prevents and one valid variation it accepts. Outcomes are keep, demote to a note at one live review step, retire. A review starts on a confirmed block on valid work, a replaced boundary, a removed guarded path or the quarterly listing. Protection checks are never retired for quiet. Tests count as blocking checks (1.3 names "test name").
- writer-checker-rule-source `forks/check-reduction.md` Taken, binding avoidance mechanisms: a retired refusal goes at every owned call site with its finding code, its remedy and its mandatory writer and reviewer wording. Before a predicate is deleted the leaf names what still catches the defect, or states that nothing does and why that is accepted. No keep-test checker, registry or comment format is added.
- humanizer-occurrence-count `forks/rule-fate.md` Question: parked with the operator, questions 1 to 4, no reply on record. Its option 1d and its question 2 option 2a send the whole validator to this chart.
- unnamed-verify-reds `forks/repairs.md` Taken Q1: the recorder rule of Q5 here, left for the operator in this chart.
- Standing design (installed `assets/standing-design.md`): writer and checker share one rule definition, a kept second copy says why and has an agreement test. A test exists only as the proof of a done-criterion or as the red-first reproduction of a proven bug. A duplicate test is deleted only after naming the test that still catches the same bug.
- Map: slots/map-merged.md, slots/map-A.md, slots/map-B.md. Fork notes: slots/named-removals-A.md, slots/named-removals-B.md, slots/named-removals-merged.md, slots/named-removals-rebuttal-B.md.
- Operator corrections: none.

## Findings

Full notes: slots/named-removals-merged.md (A's merge with slot tags), slots/named-removals-rebuttal-B.md (B's one rebuttal). Summary of what the round rests on, with attribution.

- Picks. A and B picked the same option blind on every draft question: humanizer all nine stop refusing, tables retired and deleted, `selection-writer` repaired, parity test folded, recorder rule, copied-rule checks kept, size rule kept (A,B).
- Question 1, `selection-writer`. `pretool-bash-lease.ts:26` refuses when `agentId` is set and the command text matches `/select-mockup\.ts/` (A,B). Seven real ledger rows, all read-only commands: five on 2026-10-17, two on 2026-11-11 from this session's own fact agent (A). No second guard: `validate-selection-fields.ts` covers Write and Edit only, and `select-mockup.ts` has no caller check (A,B). No command parser exists in the hooks (A).
- Question 1, mechanism is open. A's first rule `/\b(bun|node)\b[^;&|\n]*select-mockup\.ts/` passed A's probe and failed B's: a `bun -e` program with a `;` inside its quoted text that starts the script through `Bun.spawnSync(process.execPath, ...)` is refused by the old rule and passed by the new one (B, rebuttal R1). A accepts. Candidate not yet probed by B: refuse when the script name appears and any launcher word appears anywhere in the command. The rule is settled and proven before the leaf is written. Until then the hook stays as it is (A,B).
- Question 2, humanizer. Nine rules in `humanizer-validator/kit/rules/*.yaml`: two hard-fail (`chatbot-artifacts`, `knowledge-cutoff`), seven density rules, all thresholds `state: seeded` (A, agent). The only run-time caller of the script is `cast-draft-changelog/scripts/humanizer-wrapper.ts`, exit 1 blocks, no retry (A,B). `test-verify/scripts/proper-noun-core.ts`, `render-ready-core.ts` and `check-writing-pages.ts` import parsing parts from the validator folder, so the folder is not deleted whole (B, A check by grep).
- Question 3, reach. The backlink audit applies the same rules as a must-pass first pass by an agent reading `anti-ai-smell.md` ("Hard-fail the analysis phase when rendered reports contain kit-defined hard-fail prose tells or exceed calibrated density caps", line 37), with its own fixture checker `scripts/verify-validation-fixtures.py` (B, A check). A's blind notes had this wrong. The capture `capture-analysis-validation.ts` hands `anti-ai-smell.md` and the humanizer index to its model session (lines 147 to 148, A check). No dedicated changelog capture or affected changelog recording was found (B, a bounded finding, not proof of absence).
- Question 4. Carried from humanizer-occurrence-count forks/rule-fate.md question 4. A leaves the copied `SKILL.md`, B would cut its rewrite orders. `humanizer-contract/SKILL.md` is on the duty-text trace either way (B).
- Question 5, tables. 23 finding kinds in `phase-contracts-coverage.ts:50-136`. Kinds 1 to 20 read the tables. Kinds 21 to 23 come from `checkPhaseRoutes` (`contracts-verify.ts:913`) and `checkMockupPublicationRoute` (`:929`), which read routes and skill frontmatter (A,B). The parser's only non-test importer is `contracts-verify.ts` (A). `hooks/tests/extension-verify-gates.test.ts` runs the same table checks over extensions, and five `extension.md` files carry Coverage tables (B, A check by grep). 13 blueprints carry the section, 20 to 92 lines (A). `validateBlueprintRows` requires three literal strings that sit inside that section in five blueprints (A,B). Ledger: 10 real `contracts-verify` rows, one a table kind (A). `contracts-verify` runs in `framework:verify:cheap` and exits 1 on any coverage finding (A).
- Question 6, parity test. `body-binding.test.ts:348-435` builds a worktree at `c13538d8c` and compares pages byte for byte (A,B). Survivors named by B in `assemble-page.test.ts`. `expectedFinalBody` calls the production link injector, so one survivor is not independent (B).
- Question 7, recorder. `run.js:49-57` logs every request, `:92-96` fails on any entry, the Host header is not read (A,B). Scope as unnamed-verify-reds forks/repairs.md Taken Q1.
- Not asked. Copied-rule checks: each is the agreement test for a kept second copy, the standing design's shape, and `checkSubroutines` also checks the vendored-skill reference and forbidden fields (A,B). B withdrew its map proposals P4 and P5. Skill size: `scan-skill-shape.ts` `checkSize` refuses above 500, `workflow/skill-shape-contract.md:43` calls the guideline "a pressure signal ..., not a functional limit", `dev-build-astro/SKILL.md` has exactly 500 lines, no tracker file exists (A). B: neither text nor scanner is changed without the operator (rebuttal R3). A accepts.
- Stored findings. None of the asked changes stores a finding in project state: the changelog refusal is synchronous and the rest run at merge (A). B's rule stands for any leaf that finds stored state: prove a stopped run continues, with no hook-state reset.

Observations run in this exchange, all free:

- 2026-11-11, A. Command: `bun probe.ts` in a new scratchpad folder outside the repo. Inputs: the seven `selection-writer` rows of `.git/tamdoma-blocks.jsonl` not marked as test rows, 8 planted read commands, 16 planted launch commands, 2 print-only commands, 2 evasions. Identity: none needed. Version: HEAD f754f69c54. Result: 15 of 15 reads pass, 16 of 16 launches refused, 2 print-only forms refused, 2 evasions pass (the old rule refuses one of them, the copied script). Cleanup: folder deleted. Limits: a pattern match on text only, no hook was run, and B's later counterexample shows the launch list was not complete.
- 2026-11-11, B (rebuttal R1). A harmless `select-mockup.ts` in a new temp folder, launched through a `bun -e` program with a quoted `;`. Result: old match true, A's pattern false, exit 0, stdout `LAUNCHED`. Cleanup: folder removed. Limits: the real selector was not run.
- 2026-11-11, side effect. A's fact agent ran two read-only commands that named the script and was refused both times. That appended two real rows to this repo's block ledger (session c0745bf5, 18:49Z).

Final-shape check, 2026-11-13 (round: operator reply 2026-11-13T12:14:55Z). Brief slots/named-removals-final-check-brief.md, returns slots/named-removals-final-check-B.md, -C.md, -D.md. Consultants restarted with an empty context on chart entry (B t1pp codex gpt-6.1-sol high, C t1pq pi meta/muse-wonder-full-1.0 high, D t1pr claude claude-fable-5-2 medium).

- K1 proposed by A: refuse a fork's command when it names `select-mockup.ts` and holds any of `bun bunx node nodejs npx deno tsx ts-node npm pnpm yarn chmod` as a word. A's free probe, 2026-11-13, HEAD 81ee7dd920, bun 1.4.4, pattern test in a scratchpad folder (no hook run, no ledger write): the 7 ledger rows and 14 more read forms pass, 34 launch forms refused, 4 print-only forms refused, `cp` newly passes. Cleanup: folder deleted after this record. Limits: text only; the launch list was A's.
- K1 fails the lock (B,C,D). Free probes on harmless scratch scripts: a wrapper script `run-ts <script>` that execs bun ran it, old rule refuse, K1 pass (B F3); `install -m 755 <script> <copy> && <copy> select` in one call ran a copy, K1 pass (D F2a, C F2); direct execution after a `+x` set by an earlier glob `chmod` passes K1 and was refused by the old rule (C F1); `setfacl`, symlinks and `cat >`, `tee`, `ln` copies pass (C,D). Extensionless `bun .../select-mockup select` runs the script and passes both rules (C F4, D F3). Reads K1 still refuses: grepping the file for `bun`, `bunx tsc --noEmit`, `bun build`, `bun run hooks:typecheck | grep` (B F4, C F5, D F4). No text rule seen so far keeps every known launch refused (A,B,C,D).
- Subagent shells carry the same environment variable names as the main session (A, 2026-11-13, `env | cut -d= -f1` in the main session and in a subagent). Nothing in the environment tells a fork apart today.
- K2 needs plumbing (B F5, C F6, D): `SkillLaunch` in `session-trace.ts` has no budget field and `buildArgv` emits only its named fields. B imported the real `buildArgv` with `maxBudgetUsd: 2` and got an argv without the flag. The leaf adds an optional field and a conditional push; `session-trace-argv.test.ts` compares full argv for launches without it (D).
- K2 stop overshoot (B F2, C, D): the earlier record (skill-rewrite-tooling forks/run-harness-proof.md P3, 2026-10-05) shows the cap ends the run after the turn in progress: cap USD 0.01, spend USD 0.084. B: a spend above USD 2 until a turn ends widens the approval and needs the operator. D: one extra Sonnet turn is cents.
- K2 cost record (D F6): a budget stop exits 1, `launchSkillSessionAsync` throws with stderr only before writing `result-<session>.json`, and `runSession` deletes its temp folder, so the spend of a stopped run is lost. Same on the 30-minute timeout. The leaf keeps the result JSON on the non-zero path for this launch.
- K2 scope (C F7): the cap covers the one `claude -p` process. Bash is in the capture's allowed tools, so a nested `claude -p` would sit outside it. Nothing in the prompt asks for one.
- Recordings (agent, 2026-11-13): 15 `session.json` recordings under the audit's `kit/fixtures/recordings/`, not 7. Which of them consume `anti-ai-smell.md` is open for the leaf.

Charting proofs, 2026-11-13, A (door t3k), all free, HEAD 7f6b9be9a4 (nine photo-generate commits after 81ee7dd920, none touching these surfaces), bun 1.4.4, identity the local user, logs in the door's scratchpad `proofs/`:

- P-SW1 `bun test --timeout=30000 ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/block-ledger.test.ts`: 21 pass, 0 fail. Limits: today's refusal, code and prefix only.
- P-PC1 `bun test --timeout=60000 ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts`: 97 pass, 0 fail. Limits: today's table and route checks.
- P-PT1 `bun test --timeout=90000 ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts`: 138 pass, 0 fail. Limits: which plant each survivor catches is the leaf's criterion.
- P-RL1 `bun run test:remote-image`: exit 0, self-test and run checks PASS. Limits: the local probe did not occur in this run.
- P-RP1 `bun test --timeout=30000 ./.claude/hooks/tests/check-review-edit-selection.test.ts`: 3 pass, 0 fail. What the checker compares was read from `check-review-edit.ts` `comparePage`.
- P-HR1 `bun run test:cast-draft-changelog`: exit 0, all fixtures PASS. P-HR2 `bun run test:backlink-validation-fixtures`: "validation fixture verification passed".
- P-HR3 `claude --version; claude --help`: 2.1.323 lists `--max-budget-usd <amount>`, print mode only. Limits: help text; the stop-after-turn behavior was last observed on 2.1.289 (skill-rewrite-tooling forks/run-harness-proof.md P3).
- Reads (Explore agents, spot-checked by A): no recording or replay under `test-audit-backlink-portfolio` binds a hash of skill files; `capture-analysis-validation.ts` overwrites `pass-two-review-notes` and needs a clean committed tree; `verify-analysis-completion.ts` loads `anti-ai-smell/06-team-chatbot-artifact/expected.json`; `validate-skill-deps.ts` is named by no file outside `issues/` and `hooks/index.ts` imports validations by name; `check-skill-deps-sync.ts` is named by no script either (recorded only).
- P-HR4 `bun run test:backlink-analysis-completion`: red in the main checkout, 6 sha-mismatch lines. Cause: the two `01-clean-both-reports` seed reports are CRLF in this working tree and LF in the index (`eol=lf`); the committed bytes hash to the recorded `report_sha256`, the CRLF bytes do not. Limits: not run on a fresh checkout.
- Cleanup: none needed; tests remove their temp folders.

Remaining disagreements: question 4 (A 4a, B 4b). Question 1's matching rule (no rule accepted by B yet).

## Taken

Operator's answer, 2026-11-13T12:14:55Z, in door t3k, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`. "c2" was this round as re-presented that day in plain words after a blind check by consultants B, C and D (all three picked 1a 2a 3a 4a 5a 6a 7a). The recommendation it accepts was `checks 1a 2a 3a 4a 5a 6a 7a, with a $2 hard stop on the paid test`.

- 1: 1a. Repair intent approved; the hook stays as it is until a matching rule keeps every known launch form refused (Findings, B's challenge).
- 2: 2a. All nine humanizer rules stop refusing; rule texts stay as advice. Also settles humanizer-occurrence-count forks/rule-fate.md (recorded there).
- 3: 3a. Both places, one paid capture (`capture-analysis-validation.ts`, one Claude Sonnet session, medium effort) after the change, with a tool-enforced stop of USD 2 and no paid retry. Basis: D found recorded Sonnet sessions at USD 0.57 to 0.72; B found `session-trace.ts` passes no budget flag today and `claude --max-budget-usd` exists, so the leaf adds the enforced ceiling before the run.
- 4: 4a. The copied `SKILL.md` stays identical to its source.
- 5: 5a. Tables and authoring duty deleted in blueprints and extensions; the three route checks stay and must still refuse a bad route.
- 6: 6a. Planted-defect proof first, then delete the old-copy comparison.
- 7: 7a. Path-only requests to the listener's own address and port are printed and ignored; everything else still fails.

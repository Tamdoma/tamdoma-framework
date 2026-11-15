# Design: humanizer-refusals

## Binding decisions, verbatim

From issues/chart/framework-check-review/forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z, door t3k, verbatim `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`; "c2 - all recommended" accepts `checks 1a 2a 3a 4a 5a 6a 7a, with a $2 hard stop on the paid test`):

- 2: 2a. All nine humanizer rules stop refusing; rule texts stay as advice. Also settles humanizer-occurrence-count forks/rule-fate.md (recorded there).
- 3: 3a. Both places, one paid capture (`capture-analysis-validation.ts`, one Claude Sonnet session, medium effort) after the change, with a tool-enforced stop of USD 2 and no paid retry.
- 4: 4a. The copied `SKILL.md` stays identical to its source.
- Foreclosed: 2b keep the two one-hit rules on whole words (keeps the script and its test files alive for two phrase lists); 2c repair the counting (35 saved files would newly fail on valid bold labels); 2d decide nothing; 3b no paid session; 3c changelog only; 4b cut the copied file's rewrite orders.
- Pitfalls avoided, binding: the refusal coming back as an instruction (the work order deletes the "run the checker and fix what it finds" steps and adds none); deleting too much (three other checks borrow small text-reading parts from the same folder, and those parts stay); a paid run without the operator's yes (named in the round, at the handoff review and in this grant); a green replay called fresh proof (the old sessions stay as history and are not edited).

From issues/chart/framework-check-review/forks/selection-guard.md `## Taken` (operator 2026-11-13T15:10:28Z, door t3k, verbatim "1a | 2b"):

- **2b** USD 1.50, so one more turn most likely stays under USD 2. A run stopped by the cap is not retried and its proof is cut at handoff. Reading recorded with the answer: the capture runs with `--max-budget-usd 1.50`; a stop is final with no paid retry, and the leaf then lands with the audit agent's behavior on the new text stated unproven (as 2c). The leaf adds a budget field to `SkillLaunch` and `buildArgv`, proves it in the recorded argv, and keeps the result JSON and `total_cost_usd` on a non-zero exit.
- Foreclosed: 2a USD 2 (spend may pass USD 2 by the turn in progress); 2c no paid run.
- Facts carried: the cap ends the run after the turn in progress (skill-rewrite-tooling forks/run-harness-proof.md P3, cap USD 0.01 ended at USD 0.084); recorded Sonnet sessions of this capture cost USD 0.57 to 0.72; the cap covers this one `claude -p` process, and a nested `claude -p` through Bash would sit outside it (nothing in the prompt asks for one).

Carried: humanizer-occurrence-count forks/rule-fate.md `## Taken` (settled by the same answer: 1a the em-dash rule goes with all nine, 2a all removed, 3a and 4a as named-removals 3 and 4). writer-checker-rule-source forks/check-reduction.md Taken: a retired refusal goes at every owned call site with its finding code, its remedy and its mandatory writer and reviewer wording; before a predicate is deleted the leaf names what still catches the defect, or states that nothing does and why. What still catches it here: in the changelog, only the operator reading the unpublished draft catches an assistant phrase (accepted in 2a); `runDryRun` keeps preflight, proof reconciliation, claim sourcing and link checks. In the audit, the pass-2 notes stay as the advisory record, bound to each report by `report_sha256`.

Model pin: signposts N1 (issues/chart/form-delivery/forks/signposts.md `## Needs`) says every paid `claude -p` proof runs `--model claude-opus-5-5 --effort medium`. The operator's later, specific 3a approval names this capture as one Sonnet session at medium effort, which is the capture's existing `LAUNCH` pin. The capture keeps `claude-sonnet-5-5` medium (the ecommerce-keywords precedent: a capture keeps its pin). The seats follow N1 (ISSUE.md).

Exclusions: `humanizer-contract/SKILL.md` (the copy of `blader/humanizer`) stays byte-identical (4a). `test-audit-design-impeccable` keeps its own `HARD_FAIL_MATCH` code and fixtures, which belong to its separate contract. Other named-removals questions belong to the check-review issue.

Decided at the leaf review (B,C,D, 2026-11-13): the anti-ai-smell pass-1 result file goes. Keeping it would make the agent load and count the nine rules to write a verdict-shaped file that can never fail, and the gate would need a per-stem exception: the refusal back as an instruction. The pass-2 notes already are the advisory record. B's free scratch probe: the gate with `RESULT_STEMS = ["source-citation"]` over recorded notes, citation results and committed LF reports exited 0, and a corrupted citation SHA then exited 1 naming `analysis/source-citation-team.json`. Old recordings that carry the file keep passing, because the gate reads only named stems.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 to 4 are proven at real boundaries with existing runners: the changelog fixtures (`test:cast-draft-changelog`, `test/run-fixtures.ts`) gain a sourced draft holding a formerly refused phrase (must pass) and keep the unsourced-claim and bad-link cases (must fail). The audit's fixture checker (`test:backlink-validation-fixtures`) keeps its citation fail fixture. The spine test's completion-gate break proves criterion 3's gate half. `session-trace-argv.test.ts` covers criterion 4's argv and the non-zero paths, with one deliberate break each. Fixture cases that only prove a humanizer refusal are false expectations after 2a and are deleted with that reason. No machinery.

Recorded model outputs whose instructions this leaf changes (B R5, checked 2026-11-13):
- `kit/fixtures/recordings/pass-two-review-notes/`: the anti-ai-smell stage alone. Re-made by criterion 5's one fresh call through the real consumers (`verify-analysis-completion.ts`, `check-analysis-completion.ts`), never hand-patched.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/` (`analysis-happy`, `analysis-second`, `analysis-v1-prior`, `analysis-prior-ask`, `review-promote`): whole analysis-route sessions that read `whole-skill-analysis.md`. The changed text is step 19 (anti-ai-smell) and the step 20 checklist, which run after the report render (steps 16, 17) and the citation check (step 18). The outputs of earlier steps stay valid input for the spine's deterministic stages. The only replayed output whose step changes is the pass-1 file, which no checker reads after this leaf. The spine's provenance cases bind capture command, revision, model and effort, not instruction bytes, so they stay green. Not re-proven: whole-route agent behavior on the new step 19; criterion 5's stage capture is the only model evidence, within the grant.

## Leaf architecture

Owned surfaces, changelog side (`.claude/skills/cast-draft-changelog/`):
- `scripts/humanizer-wrapper.ts`: deleted, with `HUMANIZER_BLOCKED` and `HUMANIZER_CONFIG_HALT`.
- `scripts/run-dry-run.ts`: the wrapper call goes. `run-changelog.ts` calls `runDryRun`.
- `scripts/lib/halt-codes.ts`: the two halt codes go.
- `SKILL.md`, `subroutines/validation/post-render.md`, `kit/quickref.md`: the humanizer steps and halt codes go.
- `test/run-fixtures.ts`: humanizer cases go, and the criterion 1 case is added.

Owned surfaces, validator library (`.claude/skills/_shared/libraries/humanizer-validator/`):
- Deleted: `run-validator.ts`, `rule-runner.ts`, `validator-core.ts`, `rule-loader.ts`, `report-emitter.ts`, the nine `kit/rules/*.yaml`, the fixtures, `collect-all.test.ts`, `verify-validator-fixtures.ts` and `verify-rule-consistency.ts`. (D)
- Kept: `markdown-body.ts`, `paragraph-splitter.ts`, `skip-marker.ts` (imported by `paragraph-splitter.ts`) and `types.ts` (`ValidatorHalt`), imported by `test-verify/scripts/render-ready-core.ts`, `proper-noun-core.ts` and `check-writing-pages.ts`. (D)
- `SKILL.md` and `INDEX.md`: rewritten to describe only the kept text-reading parts. Today they describe the deleted runner, its blocking exits and the rule table. `.claude/hooks/tests/context-loading-coverage.md` is regenerated by `bun .claude/hooks/tests/scan-context-loading.ts` and checked by `hooks:verify-libraries`. (B,C,D)
- `package.json` loses `validators:verify-fixtures` and `validators:rule-consistency`, and their places in the `framework:verify:rest-b` and `rest-d` lists.
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` loses the cases for `run-validator.ts --stdin` and `humanizer-wrapper.ts`.

Owned surfaces, audit side (`.claude/skills/test-audit-backlink-portfolio/` unless named):
- `subroutines/validation/anti-ai-smell.md`: the hard-fail sentence "Hard-fail the analysis phase when rendered reports contain kit-defined hard-fail prose tells or exceed calibrated density caps" and the pass-1 output go, with the finding codes `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`, `RULE_SCHEMA_MISMATCH` and `VALIDATION_FAIL: anti-ai-smell`. The pass-2 notes stay. (D)
- `SKILL.md` (analysis table row, and the dispatch row "Block rendered reports with humanizer pass-1 hard fails"), `subroutines/phases/whole-skill-analysis.md` (step 19 and the step 20 "all four analysis/ result files" checklist), `kit/INDEX.md`. (C,D)
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` lines 131 and 193 (the anti-ai-smell clearing promise). (B,D)
- `scripts/check-analysis-completion.ts`: `RESULT_STEMS` becomes `["source-citation"]`. (B,C,D)
- `.claude/hooks/tests/backlink-audit-spine.test.ts`: the break "completion-check stage: a recorded agent result that no longer matches its report goes red" corrupts `analysis/source-citation-team.json` instead of the pass-1 file. (C)
- `scripts/verify-validation-fixtures.py`: `load_humanizer_rules` and its counters.
- `kit/fixtures/validation/anti-ai-smell/`: the fail fixtures `02` to `09` go. Kept: `01-clean-both-reports`, the capture's seed, whose report bytes the recording binds by `report_sha256`. `kit/fixtures/validation/INDEX.md` loses their rows; `verify_case` reads it as a live contract. (B,D)
- `scripts/verify-analysis-completion.ts`: the pass-1 artifacts, the `06-team-chatbot-artifact` case and the three pass-1 `expectFailNaming` cases go. (C,D)
- `.claude/skills/_shared/libraries/humanizer-contract/`: `INDEX.md`, the nine rule texts, `two-pass-audit.md`, `caveat.md` and `exceptions.md` keep the rule content as advice and lose blocking wording. Seven rule files lose their "Failure fixtures" pointers to the deleted fixtures, including `formulaic-sentences.md`, whose pointers to `10` to `12` already lead nowhere. The tenth rule, `filler-substitutions`, is read by `r1-r7-execution-method.md` and `client-voice-spine/replay.ts`. It is changed only where it says something blocks. (D)

Owned surfaces, paid capture:
- `.claude/workflow/scripts/lib/session-trace.ts`: an optional budget field on `SkillLaunch`. `buildArgv` pushes `--max-budget-usd <value>` only when the field is set. On a non-zero exit, `launchSkillSessionAsync` throws an error that carries the parsed `subtype` and `total_cost_usd` when stdout holds a result JSON, for every caller, and marks the cost unknown otherwise. Today it throws with stderr only before `result-<session>.json` is written, and `runSession` deletes its temp folder. (B,C)
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`: `LAUNCH` gains the 1.50 budget. `ARTIFACTS`, the `verifyArtifacts` stem loop and the prompt's "all four analysis JSON" follow the pass-1 removal; the prompt's mention of `humanizer-contract/INDEX.md` follows that file's new role. Before `consumer.dispose()` (which empties the consumer folder), the capture writes the criterion 5 receipt under the repository's `.temp/` outside the consumer and the recording folder, and prints its path. It overwrites the recording only after `verifyArtifacts` passes, so a failed run leaves the committed recording as it was. (B,C,D)

Facts checked at charting (HEAD 7f6b9be9a4 for proofs, holder lines at 81ee7dd920, 2026-11-13):
- These pass today: `test:cast-draft-changelog` (proof P-HR1) and `test:backlink-validation-fixtures` (proof P-HR2).
- `claude --help` on 2.1.323 lists `--max-budget-usd <amount>`, print mode only (proof P-HR3). A cap stop on 2.1.323 exits 1 with a result JSON on stdout holding `subtype: error_max_budget_usd` and `total_cost_usd` (proof P-HR5, 2026-11-13: a USD 0.01 cap ended at USD 0.15 after one turn). The capture still tells a stop by `subtype`, not by exit code. (D)
- The capture builds its acceptance consumer from committed HEAD. A dirty tree stops it. It overwrites `run-artifacts/`, `input/`, `session.json` and `meta.json` of `pass-two-review-notes`. Session timeout `SESSION_TIMEOUT_MS` is 1,800,000 ms, and a timeout kill can leave no result JSON (run-harness-proof.md P4). (B)
- Before building the consumer, the capture calls `acceptConsumerTrust(CONSUMER)`, which sets `projects[<consumer root>].hasTrustDialogAccepted = true` in the user's Claude trust store (`satellite-replay-consumer.ts` `writeTrust`). Dispose does not undo it. The consumer path is fixed, so earlier captures of this script wrote the same entry. Recorded in the grant. (B)
- The seed reports `report-team.md` and `report-client.md` of `01-clean-both-reports` are CRLF in the main checkout's working tree and LF in the index (`eol=lf`), so `test:backlink-analysis-completion` is red in that checkout only; the committed bytes match the recorded `report_sha256` (proof P-HR4). The leaf runs the replay in its own worktree before its change and does not commit a line-ending change to a file it keeps.
- The capture's seed `01-clean-both-reports` holds no tell, and changing the seed is outside the grant's `stop_line`, so criterion 5 cannot fail on the retired behavior. (D)

Held dissent: D would let the leaf land with the behavior stated unproven on any outcome that leaves no valid new recording, as on a cap stop. A keeps B's reading: the operator approved landing unproven for a cap stop only (selection-guard 2b), and a completed session that fails the artifact check is evidence against the new text, which the operator decides.

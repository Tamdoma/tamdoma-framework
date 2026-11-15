# Leaf review, slot D

2026-11-13, HEAD 7f6b9be9a4. No repo edit apart from this return, no paid call, no model launch, no ledger write. Facts come from code I read and from three read-only Explore helpers whose cited lines I spot-checked where a finding rests on them. Disagreements only.

## humanizer-refusals

R1. **The gate that refuses is not an owned surface, and the pass-1 question can be decided now: the file goes.** Draft: design "Owned surfaces, audit side" and "Open for the plan". Evidence: `check-analysis-completion.ts` `RESULT_STEMS = ["validation-pass-1", "source-citation"]`, and its loop fails any stem whose `status` is not `"pass"` or whose `findings` is not empty. That script is the analysis exit gate (blueprint `backlink-portfolio-audit.md` line 193). The design names it only inside the open question. Decision: drop the stem. Readers of the file are only `check-analysis-completion.ts`, `verify-analysis-completion.ts` (artifact list, the `06-team-chatbot-artifact` case, three `expectFailNaming` cases), the capture (`ARTIFACTS`, `verifyArtifacts`, the prompt's "all four analysis JSON"), `whole-skill-analysis.md` step 19, `anti-ai-smell.md`, and `backlink-audit-spine.test.ts` (plants a failure in `validation-pass-1-team.json`). Keeping it means the agent still loads and counts nine rules to write a file that can never fail, and the gate needs a per-stem split. That is the refusal coming back as an instruction. Old recordings that carry the file keep passing, because the checker reads only named stems. Fix: add `check-analysis-completion.ts` and `backlink-audit-spine.test.ts` to owned surfaces, state the drop, and name the finding codes that go: `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`, `RULE_SCHEMA_MISMATCH`, `VALIDATION_FAIL: anti-ai-smell`.

R2. **Holders missing from the design.** Draft: design owned-surface lists. Evidence (search of the repo outside `issues/`):
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` lines 131 and 193 ("`validation/anti-ai-smell` have cleared").
- `test-audit-backlink-portfolio/kit/fixtures/validation/INDEX.md` (rows for fixtures 02 to 09) and `SKILL.md` dispatch row ("Block rendered reports with humanizer pass-1 hard fails").
- `humanizer-contract/rules/*.md`: 7 files point at the fail fixtures `02` to `09` that the leaf deletes (for example `banned-words.md` "Failure fixtures"). `formulaic-sentences.md` already points at folders `10` to `12`, which do not exist.
- `humanizer-validator/SKILL.md` and `INDEX.md`: they describe the deleted CLI. Say they go.
- `.claude/hooks/tests/context-loading-coverage.md` row `humanizer-validator`. Check whether a test compares that file to the skill tree.
- `humanizer-validator/scripts/lib/skip-marker.ts`: `paragraph-splitter.ts` imports it, so it is a fourth kept file. `validator-core.ts`, `rule-loader.ts`, `report-emitter.ts` go and are not named.
Fix: add them.

R3. **Criterion 5 has two branches and at least four outcomes.** Draft: brief criterion 5. Evidence: `capture-analysis-validation.ts` `verifyArtifacts` fails when a result is not `pass` with empty findings or an artifact is missing; `SESSION_TIMEOUT_MS` kills at 30 minutes; a non-budget non-zero exit throws. None is "completes" or "the cap stops it", and no retry is allowed, so the criterion cannot pass in those cases and the leaf ends failed. Also: the stop is assumed to exit non-zero (seen on 2.1.289 only), and "the recorded argv shows it" exists only when the session completes. Fix: second branch reads "any outcome that leaves no valid new recording", detected by `subtype` and not by exit code, with the argv reported from `buildArgv`. "Restored" stays, because the capture overwrites the recording only after `verifyArtifacts` passes.

R4. **The one paid run cannot fail on the retired behavior.** Draft: brief criterion 5 and design "Criterion 5 is the one fresh model call". Evidence: the capture seeds `01-clean-both-reports` (`SEED_DIR`), a report with no tell, which passed under the old rules too. A green run shows the agent finishes the stage on the new text. It does not show that a report holding a tell is no longer failed. Changing the seed is outside the grant (`stop_line`: prompt and input beyond what the text change requires). Fix: state this limit in criterion 5's success branch and in the report, in the same words as the stopped branch states its gap. Do not call the green run proof that tells no longer fail.

## phase-contract-tables

R5. **Facts off at HEAD.** Draft: design "Owned surfaces". Evidence: 11 fixture `extension.md` files carry the tables, not 12 (`hooks/tests/fixtures/extension-verify-gates/`; `fail-schema` and `fail-subroutines-key` have none). `extension-verify-gates.test.ts` `phaseContractFindings` does table parsing only (`parseCoverageOnlyPhaseContracts`); route checks there are `phaseSubroutineFindings`. So "its table use goes, its route use stays" has no route use to keep: the function goes whole. `contracts:verify` never parses `extension.md`, so the extension Coverage table is checked by that test alone.

R6. **Decide the open question and add missed holders.** Draft: "Open for the plan" and the duty-text list. Evidence: `compact-boundary-resume.md` "Phase Contracts Annotation" names the `resume-state-park-and-dispatch` blocking row, which exists only in the table in `_template.md`. It refers to the tables, so the section goes. Missing holders: `meta-create-extension/subroutines/finalize/routed-report.md` ("Phase Contracts impact gate"), `journey-strategy-audit.md` prose outside the section ("mirrors the 21 adjacent transitions in `## Phase Contracts`"), the halt code `PHASE_CONTRACT_UPDATE_REQUIRED` in `meta-update-skill-subroutines/SKILL.md`, and the inline table fixture in `scan-section-shape-alignment.test.ts`.

R7. **Failure codes defined only in the tables stay in code.** Draft: nothing says so. Evidence: `validate-handoff-schema.ts` emits "Missing required PCC-DLPR-003 input", and `data-led-pr-campaign` scripts and tests hardcode PCC ids. None reads the tables. Fix: one exclusion line saying these strings stay unchanged, so the implementer does not chase them.

## recorder-local-probe

R8. **"A request with no Host" is not counted today for HTTP/1.1.** Draft: brief criterion 2. Evidence, free probe on node v26.13.1 with the same `http.createServer` shape: `GET /a HTTP/1.1` with no Host got `400 Bad Request` and the handler never ran; `GET /b HTTP/1.0` with no Host reached the handler. So criterion 2's no-Host case passes only for HTTP/1.0, and an HTTP/1.1 no-Host request is dropped before `proxyLog`. Fix: say "an HTTP/1.0 request with no Host", or decide that the leaf also counts the 400 case.

R9. **Where the new test runs is undecided.** Draft: design "a test beside it for criteria 1 and 2". Evidence: the folder holds no test file, and `test:remote-image` is `node proxy-control.js && node run.js`. No `bun test` glob covers it. Fix: decide now that the proof is a node step inside the `test:remote-image` chain, as `proxy-control.js` is, so no new script entry is needed.

## parity-test-fold

R10. **Criterion 2's reach is ambiguous.** Draft: design "`expectedFinalBody` or the case that uses it". Evidence: `assemble-page.test.ts` uses `expectedFinalBody` at about 45 sites directly and about 35 through `seedClean`. Rewriting the helper touches most of the file. Fix: only the (c) survivor, "body-position client link replaces the sentinel and stays judged", gets a hand-written expected body. The helper stays. Also add the fact that this file runs under `test:satellite-content`, not `test:satellite-network`.

## selection-writer-message

R11. **The open question is answerable now.** Draft: "Open for the plan: confirm no other reader parses the diagnostic text". Evidence: outside tests, `.diagnostic` is only written (`pretool-skill.ts`, `block-ledger.ts`). No script reads it. Replace the open line with that fact.

## review-promise-alignment

R12. **Content tests read the owned files.** Draft: design "Charting found no test that hashes or byte-compares these files". Evidence: `write-satellite-content/test/direction-instructions.test.ts` requires `lanes/satellite.md` to hold `direction.section_intents` and `content-review`; `topic-fact-docs.test.ts` requires `topic_facts` and `topic_bindings`; `reader-focused-copy.test.ts` scans SKILL.md, quickref and all lanes for two retired phrases. Add them as facts. Criterion 1 also omits `page_missing` (`compareLane`), which the check does compare.

## skill-deps-remnant

none

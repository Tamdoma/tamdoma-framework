# Slot B review

Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`. Reviewed head `40a90b2e6e22f51fb5da8820e1d6f70d0882502d`. Verdict `fix`.

## Fixes

- **F1.** Remove the guidance prose assertions from `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts:979`. Keep the row and class checks. The required leaf proof reads the instruction written by the implementation seat and makes the test result depend on words such as `re-crawl`. The test would reject equivalent wording such as “another crawl” and accepts the same keywords with the opposite advice. The fork locks the meaning and assigns that judgment to the reviewing seat. The model-choice rule in standing design and this leaf's design interpretation both prohibit using a keyword match to judge the meaning. Keep the semantic read as criterion 1's proof of the guidance.
- **F2.** Correct the unchanged-input claims in `plan.md` D4 and criterion 2 and in `implementation/report.md` criterion 2. The technical SEO blueprint runs triage at `.claude/workspaces/seo/blueprints/technical-seo-audit.md:71`, and the skill tells the agent to read and execute that subroutine at `.claude/skills/test-audit-technical-seo/SKILL.md:389`. The changed row is therefore a changed model instruction. Calling this an unchanged-input case misstates which revision the existing recordings can prove. Criterion 2 and signpost 5a require preserving those recordings as evidence of their original inputs and deferring proof of current wording to the held `triage-rule-edges-rerecord` leaf, whose draft names this leaf as a prerequisite.

## Evidence

- Read the changed Guidance cell at `spider-findings-triage.md:125` against the fork's Taken decision. It retains `warning` / `review-needed`. With a Report-Only response, a direct header check confirms the stage and the crawl still reports missing CSP. Once the enforcing header ships, the finding clears. The ingest contract and the existing `security-missing-header` emitter still use the named enforcing-header selector. The blueprint and skill still point to the live triage subroutine. No AREA or index pointer changed.
- The diff is the Guidance cell plus the planned test case. The crawl configuration, emitters, neighboring rows and committed recordings are unchanged. The model's generated wording remains unproven here, as criterion 2 requires. No covered launches appear in the check logs or timing entries.
- The planned `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` ran the full file with the added case. Its report and kept logs show red on the old guidance, red with a deliberate severity change, and green with 10 passes after the doc edit. The test commit predates the green run, and the final commit changes only the doc. No runner, test filtering or disabling changed.
- Read back `check csp-row-red: 1 implementation/check-csp-row-red-1795273915514-2873040.log`, `check csp-row-red-class: 1 implementation/check-csp-row-red-class-1795273943051-2881176.log` and `check csp-row-green: 0 implementation/check-csp-row-green-1795273996016-2902607.log`. Configured verify on the committed head recorded `check cheap: 0 implementation/check-cheap-1795274023618-2904937.log`, corroborated by `issues/timings.jsonl`. No rerun was needed.

## Test-Change trailers

- `0abc8a1a5c` — `Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts new case for plan criterion 1 (missing-CSP row states the three Report-Only points, keeps warning/review-needed); no existing expectation changed`. The existing file matches `src/test-files.ts` and the diff only adds a case. Criterion 1 supplies the source for the class assertions. The guidance assertions have the issue in F1.
- `40a90b2e6e` — no trailer, doc-only commit.

## 2026-11-21 check.repair

- **F2 repaired in the lifecycle artifacts.** Before, D4 and the criterion 2 records described the model input as unchanged. After, they identify the edited row as a model instruction, tie existing recordings to their original inputs, and name `triage-rule-edges-rerecord` as the owner of the new wording evidence. Verified against the blueprint's `seo-analysis` phase, the skill's inline subroutine dispatch rule, and the held re-record brief. This repair changes only the leaf's plan and report outside the product worktree. Product head remains `40a90b2e6e22f51fb5da8820e1d6f70d0882502d` and the earlier criterion proof still applies to that head.

### Handed to A

- **F1 — correction of a test expectation.** Remove the guidance wording assertions from the planned ingest test and keep the row and class assertions. Align the criterion 1 proof records with the remaining test and the reviewer reading the guidance against the fork. Rerun the planned focused test after editing it.

## 2026-11-21 check.review after repair

Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`. Prior reviewed head `40a90b2e6e22f51fb5da8820e1d6f70d0882502d`. Reviewed head `b74e15dbacdec82c95d08451bd697c45d018a82c`. Same base. Verdict `nits`.

- **F1 resolved.** The repair removes all four guidance wording assertions and retains the row-existence, `warning` and `review-needed` assertions. No test is skipped or filtered. The retained class assertions are covered by the earlier deliberate class break. The unchanged Guidance cell still matches the fork's Taken decision when read directly.
- **F2 resolved.** The plan and report identify the edited guidance as a model instruction and keep the existing recordings tied to their original inputs. The held re-record owns proof of wording on a run. No covered operations ran.
- The repair commit carries `Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts removed the four guidance-claim assertions only; row-existence and class assertions kept — review-B F1: keyword match on model instruction wording is a proxy for the fork-locked semantic read; the reviewing seat holds that read`. F1 and the fork support the removal.
- Read back `check csp-row-f1: 0 implementation/check-csp-row-f1-1795274283426-3136363.log`. The planned Bun command ran all 10 tests in the file, including the renamed case. Configured verification passed on the committed repair head. Receipt `d361044c-dee9-478e-a0a5-5028b7e7a951` matches its tree and records `check cheap: 0 implementation/check-cheap-1795274356511-3173714.log`. No additional run was needed.

### Nit

- **N1.** The plan's read-first entry still has the old test title, and D3 still mentions claim tokens despite the report saying D3 was updated. The criterion proof mapping, implementation notes, and checked test agree on the current proof, so the stale summaries do not block. This would block if the operative proof still depended on the removed assertions or the logs did not show the revised case.

# Review B: humanizer-refusals (check.review, initial, blind)

- Base: 8798ff9aaa (AKROGON_BASE). Reviewed head: 0582299733 (9 commits).
- Verdict: **nits**

## Verification evidence

No rerun. Every proof was green on this exact head, and no code changed since (`git rev-parse HEAD` = 0582299733).

- C1 `check-g-c1-changelog-1794604138788-338610.log` exit 0: `FORMER_CHATBOT_PHRASE_{DRY_RUN,WRITE}_PASS`, `FORMER_SHORT_BODY_DASH_{DRY_RUN,WRITE}_PASS`, `WRITE_UNSOURCED_CLAIM_FAIL`, `WRITE_MALFORMED_LINK_FAIL` all PASS, 0 FAIL lines.
- C2 `check-g-c2-proper`, `check-g-c2-unit` (47 pass), `check-g-c2-libs` exit 0.
- C3 `check-g-c3-fixtures`, `check-g-c3-completion`, `check-g-c3-spine` (50 pass) exit 0. Gate half deliberate breaks recorded at planning (`c3-break-gate-no-citation`, `c3-break-spine-no-citation`, `c3-break-checker-citation-miss`, all exit 1).
- C4 `check-g-c4-session` (8 pass), `check-g-c4-tsc` exit 0. Five deliberate breaks recorded at planning on the sketch.
- C1-3 text half `check-g-retirement` (7 pass). 4a `check-g-contract-skill` exit 0.
- `cheap` `check-cheap-1794604174571-346476.log` green. Report states `akrogon verify` green on 0582299733.
- Proof freshness: the test files last changed in a3fc2ca05e and 95120c1462, both before the g-* runs on the final head.

## Criterion 5 and grant count audit

- One `c5-capture` launch in `issues/timings.jsonl` (run 462a7c0f, exit 0, 23.5 s), one `check-c5-capture-*.log`, one count line (1 of 1). The `c5-rehearsal` used a fake `claude` and reached no paid stage. Count matches. Cost 0.1832396 USD, under the 1.50 cap.
- Receipt `.temp/capture-analysis-validation/receipt-2026-11-13T20:59:11.195Z.json` exists in the worktree, outside the consumer and the recording folder. Its argv holds `--max-budget-usd 1.50`.
- `meta.json` revision c1a42cec88. `git diff --stat c1a42cec88 HEAD` over the skill, the contract and `workflow/scripts/lib` shows only recording files, so no model-facing input changed after the capture.
- D14: the transcript's tool inputs read only `anti-ai-smell.md`, `source-citation-check.md`, `humanizer-contract/INDEX.md` and `citation-resolver-contract.md`. It never reads the replay scripts or `recordings/`.
- Outcome A holds. The report states the scope limit (seed holds no tell, and C3 shows the non-refusal).

## Plan conformance

- D1, D2: the wrapper, both halt codes and every changelog humanizer step are gone. The steps are renumbered and "steps 1-5" is correct.
- D3, D4, D5: the four kept `scripts/lib` files are unchanged. SKILL.md and INDEX.md describe only those files. The package scripts and rest-b/rest-d entries are gone. A repo grep for deleted names outside fixtures, recordings, learnings and issues finds only the guard test itself, plus unrelated `report-emitter` files in other libraries.
- D6 to D11: anti-ai-smell.md is advisory notes only. `RESULT_STEMS = ["source-citation"]`. The 02-09 fixtures and INDEX rows are gone. The contract rules are `advisory`, pass 2 and `blocks_phase: false`. `caveat.md` and `exceptions.md` hold no blocking wording, so leaving them unchanged is correct. Every remaining "hard-fail" in the backlink skill belongs to citation, temporal or render checks, which stay as today.
- D12, D13: `buildArgv` pushes the budget only when it is set. `SessionExitError` carries the cost. The receipt is written in `finally` before `dispose()`. The recording is overwritten only after `verifyArtifacts`.
- AREA.md: none in the diff. Docs: no page under `docs/` names the humanizer. The changed behavior's own pages (changelog SKILL.md, post-render.md, quickref.md, backlink SKILL.md, whole-skill-analysis.md, blueprint) match the code.

## Test-Change trailers (`8798ff9aaa..HEAD`)

117 trailers. Every old test-path file changed or deleted (115, by `src/test-files.ts`) has one, checked by script.

- a3fc2ca05e (4): `run-fixtures.ts`, `verify-analysis-completion.ts`, `backlink-audit-spine.test.ts`, `session-trace-argv.test.ts`. Each cites named-removals 2a or the brief's C4. Removed `HUMANIZER_FAIL`, `HUMANIZER_ENVELOPE_BODY_ONLY` and `HUMANIZER_TEMP_FILE_CLEANUP` are false expectations after 2a. Accepted.
- 95120c1462 (1): `humanizer-retirement.test.ts` maxBuffer. The source is a real ENOBUFS (`check-c123-red-retirement-text`). No expectation changed. Accepted.
- b64a7ef0e6 (1): `scratch-writer-isolation.test.ts`. Both scripts are deleted by 2a. Accepted.
- 3f2f850d98 (8): recording files, sourced by the real `c5-capture` run and its receipt. Accepted.
- 0582299733 (103): trailer-only commit for validator and anti-ai-smell fixtures deleted in U2 and U3, citing 2a and D3/D10. akrogon accepts a later empty commit carrying them (`src/phase.ts:551`). Accepted.

## Findings

No Fix.

- **N1** `backlink-portfolio-audit.md:193-194`: line 193 now says "both pass-2 notes exist", and line 194 repeats it with the sha binding. Harmless duplication. Deferred because both lines are true and no reader acts differently. It would become a Fix only if the two lines started to disagree.
- **N2** `capture-analysis-validation.ts`: the receipt's `try/finally` starts after `createAcceptanceConsumer`, so a consumer-build failure writes no receipt. This was planned (D13) and the report states it. Deferred because no paid session can be reached before that point, and the one paid run did write its receipt. It would become a Fix if a launch could happen before the consumer build.
- **N3** `humanizer-retirement.test.ts` is a text-token guard (for example `/humanizer/i` over the changelog skill, and `pass[- ]1` over the audit instruction files). Benign future wording could trip it. Deferred because it fails on nothing today and it enforces the planned C1-C3 text criteria. Evidence for promotion: a legitimate doc edit going red.

## Lessons

None recorded. N1 to N3 apply only to this leaf. The ENOBUFS correction belongs to A and has no second reachable site: the other repo `git ls-files` calls are path-scoped or run in temp roots.

## check.repair 2026-11-13 (B)

Head 0582299733, unchanged. Fixes for this head: A's F1. B raised none.

- **F1 (A)** repaired. `implementation/report.md` lacked the outcome-A scope statement brief criterion 5 requires.
  - Before: `grep -n -iE 'no tell|holding a tell|criterion 3 shows' implementation/report.md` returned nothing.
  - After: the "Criterion 5: paid capture" section now carries the line "Scope of outcome A: this shows the agent finishes the anti-ai-smell step on the new text over a seed report with no tell. It does not show that a report holding a tell is no longer failed; criterion 3 shows that."
  - report.md is a leaf artifact outside the repo, so there is no commit. No code, test or proof input changed, so no proof is rerun.
- Correction to my check.review entry: it said "The report states the scope limit". That was wrong before this repair. F1 was a real gap.

Handed to A: none. Operator actions: none. Lessons: none. The nits (A N1-N3, B N1-N3) all apply only to this leaf.

# Review A: prose-variance (check.review, initial)

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`. Reviewed head: `5da59959c` (commits `d671020be`, `beb4dccc0`, `5da59959c`). Debate: no — no positions or rebuttals expected.

## Verification evidence

- `bun run test:audit-satellite-network` on head `5da59959c` → exit 0, 120 PASS / 0 FAIL (`/tmp/pv-suite.log`). New cases confirmed passing: `varied prose with nav and footer labels passes`, `uniform robotic prose`, `labels-only page with zero sentences passes`, `uniform prose with nav and footer labels`.
- `test_changed` resolved: `AKROGON_BASE=172cdc14c… sh -c ': "${AKROGON_BASE:?…}" && bun run hooks:parity && bun run contracts:verify'` → exit 0 (`/tmp/pv-parity.log`); contracts warnings are pre-existing `test-audit-backlink-portfolio` shape issues, unrelated.
- Behavioral probe (`/tmp/pv-probe.ts`, run on `node-html-parser` v6): `querySelectorAll(PROSE_BLOCK_SELECTOR)` matches descendants under `nav`/`header`/`footer`, and the leaf filter `element.querySelector(SELECTOR) === null` drops the `blockquote` parent while keeping its inner `p`, so nested blocks count once.
- `checkLlmTic` (`audit-core.ts:862-876`): variance now comes from `proseBlockTexts` + `sentenceLengthsFromBlocks` over `htmlFiles(siteDist(siteRoot))`; banned-word path still uses `stripHtml(allHtml(siteRoot))` whole-text; thresholds `0.35`/`0.85` and halt code `LLM_TIC_DETECTED` with `sentence_length_variance:` detail unchanged. Matches D1–D5 and C1–C2.
- Fixtures: `navLinks`/`footerLinks` are additive and opt-in; merge-dependent pages got the shared second sentence (distinct default, site-1/site-2, canonical, home/nested client-link, local-QA). C3 cases a–d covered.
- Doc/index pointers: `docs/reference-index.md` and `SKILL.md` carry no variance claims needing update; `quickref.md` threshold table unchanged, correct. No AREA.md in the diff.
- One stale-claim check: `SENTENCE_VARIANCE_OUT_OF_BOUNDS` grep across all `*.ts`/`*.json` → zero hits; emitted variance halt is `LLM_TIC_DETECTED`.

## Findings

### Fix

- **F1 — `check-llm-tic.md` lists a halt code that does not exist.** Step 3 and the Halt Conditions list of the edited page claim `SENTENCE_VARIANCE_OUT_OF_BOUNDS`, but every `AuditHalt` emitter in the skill was grep-checked and the variance halt is `LLM_TIC_DETECTED` (`sentence_length_variance:<cv>`); the code appears nowhere in code or fixtures. The page was edited in this diff (Steps 2–3) and the instructions require citing the emitted halt. Fix: remove `SENTENCE_VARIANCE_OUT_OF_BOUNDS` from the Halt Conditions list (or document that `LLM_TIC_DETECTED` carries the `sentence_length_variance:` detail). Done criterion: docs reflect live contracts (plan checklist step 4, "grep … for every variance claim").

## Verdict

`fix` — F1 is a concrete doc defect on the page this leaf edited.

## Re-check after check.fix (head `9b4075f1b`)

Repair diff from `5da59959c`: one commit, one line — `SENTENCE_VARIANCE_OUT_OF_BOUNDS` removed from the Halt Conditions list in `check-llm-tic.md`. Nothing else touched.

- **F1 resolved.** The remaining codes are real: `LLM_TIC_DETECTED` from `checkLlmTic`, `TOKENIZER_VERSION_MISMATCH` from `runCli` preflight (`audit-core.ts:341-342`), which `check-llm-tic.ts` invokes.
- No new defects introduced by the repair.
- No check rerun needed: doc-only change; prior runs on `5da59959c` (suite exit 0, 120 PASS; `test_changed` exit 0) cover the untouched code.

Verdict: `ready`. Requesting `merge`.

## Merge evidence

Remote moved under the pass; serialized by fast-forward-only pushes.

- Rebase 1: `172cdc14c`→`ead88a177` (upstream `status-current-state`), head `79c3bd41f`. Checks: parity 17/0 fail, contracts ok, test_changed 0, selftest 1880 tests/0 fail, suite 122 PASS. Push rejected non-FF.
- Rebase 2: `ead88a177`→`a652010f4` (upstream `appended-page-records`), head `11c2b4f57`. Same checks green. Push rejected non-FF.
- Rebase 3: `a652010f4`→`f1ef9590b` (upstream `manual-gate-entry`), head `33af6fc65`. Same checks green. Push rejected non-FF.
- Rebase 4: `f1ef9590b`→`5f8149a9c` (upstream `pitch-workers-dev`), head `adb272e9d`. Same checks green (`/tmp/pv-r7.log`).
- Push: `5f8149a9c..adb272e9d HEAD -> main` fast-forward, confirmed.

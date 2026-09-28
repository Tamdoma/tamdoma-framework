# Implementation report: prose-variance

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`. Head: `5da59959c`. Mode: delegated, 3 units in 2 waves (u1+u3, then u2). All worker worktrees removed before the full suite.

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (+18/-1, commit `d671020be`): added exported `PROSE_BLOCK_SELECTOR`, `proseBlockTexts`, `sentenceLengthsFromBlocks`; `checkLlmTic` variance now uses them over every HTML file. Bans path, guard, halt code/message, thresholds untouched (C1, C2).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (+58/-12, commit `5da59959c`): additive `navLinks`/`footerLinks` options with conditional `<nav>`/`<footer>` rendering, 4 new C3 cases, second-sentence repair of merge-dependent pages (C3).
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` (2 lines, commit `beb4dccc0`): Steps 2-3 state whole-text bans versus prose-block variance (docs).

## Commands run with results

- Baseline at base HEAD (lane, before waves): `bun run test:audit-satellite-network` → `SUITE_EXIT:0` (green baseline, `/tmp/prose-baseline.log`).
- U1 proof (worker temp script, deleted before commit): old `stripHtml` split gave `[8,5,43]` (nav merged into sentence 1, 20 footer links plus loose anchor merged into sentence 2); new helpers gave exactly `[6,5]`; uniform prose gave `[4,4]` (CV 0). Red then green shown.
- U2 red (landed core, unrepaired fixtures): `bun run test:audit-satellite-network` → exit 1, unhandled `LLM_TIC_DETECTED sentence_length_variance:0` at `deterministicCase` (site-2 `[6,6]`). Statically affected: deterministic/runPassingNetwork, canonical, client-link pass (`[3,3]`), all 8 local-QA cases, renderer payload, design-uniqueness case.
- U2 green: same command → exit 0, 120 PASS / 0 FAIL including the 4 new cases.
- B final on lane head `5da59959c`: `bun run test:audit-satellite-network` → `SUITE_EXIT:0`, 120 PASS, 0 FAIL (`/tmp/prose-final-suite.log`); new cases confirmed: `PASS varied prose with nav and footer labels passes`, `PASS uniform robotic prose`, `PASS labels-only page with zero sentences passes`, `PASS uniform prose with nav and footer labels`.
- Changed tests after each pick and final: `: "${AKROGON_BASE:?…}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=172cdc14c…` → exit 0 each time (parity 17 pass; contracts ok with pre-existing `test-audit-backlink-portfolio` warnings, unrelated).

## Known limitations

- U2 observed only the first suite abort directly; later red members were derived statically (suite cannot progress past the first crash). Folded from worker return; B's green run plus the named-case grep covers the set.
- `prefers-color-scheme` fixture second sentence runs 23 words (outside the 12-15 advisory band) because its first sentence is 10 words; CV 0.394, in band.
- Plan open limitation stands: prose directly in unlisted containers is ignored by variance; abbreviations split naively.

## Unverified criteria

None. C1-C5 hold: C1 by U1 proof plus code review of the one-line rewire; C2 by unchanged values plus U3 grep; C3 by the 4 new cases; C4/C5 by the lane runs above.

## Repair (check.fix round 1, review-A F1)

- Before: `5da59959c`. After: `9b4075f1b` (`prose-variance u4: drop bogus halt code`, 1 file, 1 deletion).
- Fix: deleted the `SENTENCE_VARIANCE_OUT_OF_BOUNDS` line from `check-llm-tic.md` Halt Conditions. B confirmed zero emitter hits in code/fixtures before repair; worker confirmed zero hits skill-wide after, with `TOKENIZER_VERSION_MISMATCH` emitters intact.
- Changed tests after pick: parity 17 pass, contracts ok, exit 0. No full-suite rerun: doc-only change, code byte-identical to the green 120 PASS run.

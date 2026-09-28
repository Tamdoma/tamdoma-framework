# Review-B: prose-variance

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`. Reviewed head: `5da59959c`. Blind review; no peer review read. `debate: no`, so missing debate artifacts are expected.

## Diff judged

Three files, +78/-15, matching the report exactly: `audit-core.ts` (+18/-1), `run-fixtures.ts` (+58/-12), `check-llm-tic.md` (2 lines). No `AREA.md` in diff. No `issues/` or `bun.lock` files on the branch. Lane clean.

## Findings

No Fixes. No Nits.

- C1 holds: variance comes from `proseBlockTexts` (D3 leaf selector, nested `blockquote > p` counted once) split per D4 (terminated-only match, same word regex). Bans still use `stripHtml(allHtml(...))`; the rewire is one line.
- C2 holds: defaults `0.35`/`0.85` unchanged in `writeBaseConfig`, `quickref.md`, and code; override lines pre-date the leaf.
- C3 holds: all 4 cases present in `run-fixtures.ts` (:2208, :2220, :2226, :2234); no `expectHalt` removed; removed lines are only the 12 single-sentence originals; overrides untouched.
- Design exclusion holds: no network-comparison file touched; `comparison-log` surface intact.
- Docs: subroutine Steps 2-3 match D3/D4/D2; frontmatter, inputs, outputs, halts byte-identical. Unchanged pages checked: SKILL.md catalog row still accurate, quickref threshold numbers unchanged, its `LLM_TIC_DETECTED` row describes fixture coverage rather than a variance claim. One line as required: no other documented behavior changed.
- Ponytail: minimal diff, installed parser reused, no new dependency or unrequested abstraction.
- Tests are real audit runs on built HTML with literal halt-code assertions; no mocks of the unit under test.

## Verification evidence

- Independent probe on lane head (2-sentence prose + 2 nav links + 20 footer links + loose body anchor + unterminated copyright): 24 blocks found, lengths exactly `[6,15]`. Nav, footer, body anchor, and copyright all excluded. PASS.
- Reviewer rerun of blocking checks: `hooks:parity` 17 pass, `contracts:verify` ok (pre-existing backlink-portfolio warnings only), exit 0.
- Report's suite evidence accepted without rerun: baseline green at base, red-then-green across the core/fixture split, final 120 PASS / 0 FAIL with all 4 new cases named. No code change since, no missing evidence, no specific concern.

## Verdict

`ready`

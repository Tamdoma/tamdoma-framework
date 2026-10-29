# Sub-brief 4: research-instruction and SKILL.md wording (plan D6)

Worktree: /home/ivan/.akrogon/worktrees/framework/qa-disjoint-draws-u4

## 1. Goal

Make the discovery research instructions state the summed network need for the shared QA pools and fix the one SKILL.md line describing network draw exclusions. Plan decision: D6 (doc half).

## 2. Acceptance criteria

1. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` states, for the `local_qa` pattern: `qa_questions`, `qa_topics` and `qa_geo_scopes` are shared pools sized to the summed need of every site in the network — sum the pattern's per-site need across all `local_qa` sites, not just the largest site; `qa_topics` must additionally keep enough topic groups that each group's question count covers the largest site's question count. A shortfall halts `--check`/`--verify` naming the pool and the summed need (`POOL_COUNT_INSUFFICIENT` / `POOL_DRAWS_FAILED`). The fix is more searches with network coverage, not per-site pools.
2. The doc must literally contain the tokens `qa_questions`, `qa_topics`, `qa_geo_scopes`, `local_qa`, `POOL_COUNT_INSUFFICIENT`, `POOL_DRAWS_FAILED` (the criterion-5 doc test asserts exactly these, at `.claude/skills/arch-discover-providers/test/build-pools.test.ts` line ~797). `local_qa` is already in the doc; `POOL_DRAWS_FAILED` is likely the missing one.
3. `.claude/skills/arch-plan-satellite-network/SKILL.md` line ~92: "config-order record exclusions" → wording covering record and QA identity exclusions (e.g. "config-order record and QA identity exclusions").
4. The planned doc test `pool research instructions state the network need for the QA pools` in `test/build-pools.test.ts` passes in your worktree (it greps the doc file itself).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — full file (the existing local_qa bullet and the POOL_COUNT_INSUFFICIENT note at the bottom)
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — the committed `research instructions` test for exact asserted tokens (read only; do not edit)
- `.claude/skills/arch-plan-satellite-network/SKILL.md` line ~92
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `search-pools-citations.md`: extend the `local_qa` bullet (or add a short sentence after it) stating summed sizing and per-group capacity for the shared QA pools; keep the existing bullet style and table intact.
- `SKILL.md`: one-line wording change.
- No code, no test edits.

## 5. Do-not, reasons and exceptions

- Do not rewrite the doc structure or add new sections — one extended bullet/sentence.
- Do not claim pools are per-site or per-geo-file private — `qa_geo_scopes` is one file per geo key whose need sums only across sites sharing that geo key; `qa_questions`/`qa_topics` sum across all `local_qa` sites.
- Do not edit the doc test or any code — docs only.
- Mismatch path: return a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the test's asserted tokens, then extend the `local_qa` bullet in `search-pools-citations.md` (criteria 1-2).
2. Edit `SKILL.md:92` (criterion 3).
3. Run the doc test (section 7).

Advisory size: 2 files, under 6 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name u4-doc-test -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t 'research instructions'
```

## 8. Done-when, evidence and report

`u4-doc-test` exit 0 with the cited `check u4-doc-test: <exit> <path>` line. Commit only your chunk (`docs(qa-disjoint-draws): summed QA pool need in research instructions`), return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Review A: about-sentence-urls

Base: `9b567de7739ada3b7c40e388286846142736859c` — Reviewed head: `9c14150ce` ("about-sentence-urls u1: strip links/URLs before sentence splitting").

Debate: `no`, so no positions/rebuttals expected or present. No `AREA.md` in diff.

## Verification evidence (rerun on head `9c14150ce`)

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 31 pass / 0 fail / 190 expect() calls, including the new unit test and both new e2e cases (AC2 still-flags, AC3 run-14 repro).
- `bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok`; the 6 warnings are all in `test-audit-backlink-portfolio` files untouched by this diff (pre-existing).
- Direct probe of `aboutSentences` on the run-14 body: `"See [Water Information](https://www.cabq.gov/water/) for guidance 3."` → `["See Water Information for guidance 3"]`; anchor kept, URL gone, no "cabq" fragment.
- Report claim "red-at-baseline check reads as no-new-errors per learnings" — verified: `learnings/LESSONS.md` line 23 records exactly that mechanism (`2026-09-13-criterion-names-red-baseline-check.md`).
- Report's remaining red legs (`framework:verify` lint, 4 skill tests, 5 post-lint suites, editorial-identity-e2e) are claimed identical at clean base with same signatures; diff touches only `verify-network.ts` + its test, which the report's evidence covers directly. Accepted.

## Decision/criteria coverage

- D1/D4: preprocessing confined to `aboutSentences`; signature, `normalizeSentence`, `repeatFindings` untouched; no exports, no new module. Confirmed in diff.
- D2 order: footer → inline/image `!?[..](..)` → `[t][ref]` → ref-def lines → autolinks → bare URLs → existing split/filter. Confirmed verbatim.
- D3: images keep alt text (`!?\[..](..)` → `$1`), matching `scanPageLinks` reader-view semantics. Confirmed.
- D5: tests added only in `verify-network.test.ts`; unit test exercises inline/bare/autolink/ref-def/image; e2e covers no-finding and still-flags; existing tests untouched. Confirmed.
- AC1/AC2/AC3: covered by the two new e2e tests + unit test, green locally.
- AC4: targeted suite + parity + contracts verified here; rest per report.
- Docs: grep finds no doc page, `SKILL.md` line, or `reference-index.md` entry claiming sentence-split behavior. No documented behavior changed; checklist item 3 holds.

## Findings

### Fix

None.

### Nit

- **N1 — bare-URL removal swallows the sentence terminator.** `https?:\/\/\S+` is greedy, so `"... at https://x.com/a. Next sentence."` drops the `.` too and merges two sentences into one fragment (verified: `"Notes at https://x.com/a. We file weekly."` → `["Notes at   We file weekly"]`). If two sites shared that prose, the finding's quoted sentence would be the merged fragment rather than either real sentence — a mislabeled but directionally-correct finding, not a false positive. Only reachable via bare URLs, which weaver bodies don't emit (plan's open limitation); the inline-link path is clean (`"See the [guide](https://x/a). We file weekly."` → `["See the guide","We file weekly"]`). Same residual-fragment class applies to autolinks (`"See https://a.example."` → `["See"]`). If ever worth fixing, a trailing-punctuation-safe pattern like `https?:\/\/[^\s]+?\.?(?=\s|$)` or a post-strip of `[.,;:!?]+$` on the match would do it.

## Verdict: nits

## Merge evidence (slot A)

- Rebase: `git rebase origin/main` — no-op; `origin/main` (`9b567de77`) is already the reviewed base, branch ahead by 1. No conflicts; `AKROGON_BASE` unchanged at `9b567de7739ada3b7c40e388286846142736859c` post-refresh.
- `bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (6 pre-existing warnings in untouched `test-audit-backlink-portfolio` files).
- `test` check = parity + contracts — covered above. `test_changed` = same two commands under `AKROGON_BASE` — covered above.
- `bun run hooks:selftest` — 1850 pass / 0 fail / 122 files.
- Advisory checks: none configured.
- Nit N1 converted to lesson `learnings/history/2026-09-29-sentence-url-strip-swallows-terminator.md` + one line in `learnings/LESSONS.md` (registered checkout, left uncommitted for operator).

# Brief U11r: remainder of render-parity (emdash-conversion)

## 1. Goal

Finish worker U11's brief in its retained worktree. U11 stopped without a report (provider 503) after 3 partial uncommitted edits: `pattern-emdash-layout.astro` (10 lines), `write-profile.ts` (+60, a `rewriteStaticRoute` helper adapting kept static routes to the new layout's `seo` props), fixture `BaseLayout.astro` (+1). Review these, keep or rework them, and complete brief-11 C1-C6 (read brief-11 for full text).

## 2. Numbered acceptance criteria

1. Retained 3-file state reviewed; kept parts finished, wrong parts reworked (no blind revert, no blind keep).
2. Main fixture real chain: `crawl-compare` exits 0 with zero issues (brief-11 C1).
3. Landing fixture real chain with `--offer-slug spring-sale`: exits 0 with zero issues (brief-11 C2).
4. Product/category compat (brief-11 C3), media resolution (C4), layout parity (C5) per the original brief.
5. `run-gates.ts` exits 0 on the scratch crawl; e2e still passes; full skill `bun test` + kit suite (if kit touched) + section 7 green (brief-11 C6).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/brief-11.md` (full criteria + owned paths + do-nots, all still binding)
- `implementation/u6r-evidence/` (issue list + HTML pair), `u10-report.md`, `u6r-report.md`
- Retained worktree state: `git diff` on the 3 files, then the same investigation paths as brief-11 section 3

## 4. Change list and needed interfaces

Worktree (retained, do not recreate): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-u11`.
Owned paths: same as brief-11, unchanged.
Landed prerequisites: everything on the lane (worktree HEAD a24bad33e).

## 5. Do-not, reasons and exceptions

- All brief-11 section 5 do-nots still bind (genuine parity only, stable contracts, products stay static, minimal kit touch). Exception: none.
- Do not restart from scratch; the retained edits are the starting point. Exception: rework with recorded reason if an edit is wrong.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: brief-11 rules stand, build on retained state, scratch under $HOME if needed; mismatches come back to A.

## 6. Ordered steps

1. Review the 3 retained edits against the 50-issue evidence; decide keep/rework each with a one-line reason.
2. Brief-11 steps 2-4 (compat, media, parity, both chains to zero).
Advisory size: about 12 files, under 40 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results (wall time), both zero-issue crawls, `run-gates` exit 0, e2e pass, suites + section 7. Commit only owned paths with message "emdash-conversion U11: render-parity remainder"; return the commit ID. Explain each fix as product bug vs fixture gap with one line of evidence each.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
